// Score one or more rows on one receipt directory, in one pass, with one script
// (results/HOLDOUT_PLAN.md). Prints a Markdown report and writes it, with the numbers as JSON,
// to the output folder.
//
// node eval/score.mjs --gold <receipt dir> --row <name>=<predictions.jsonl> [--row ...]
//                     [--gap <on-device row>,<cloud row>] [--signal <name>] [--out <folder>] [--B 10000] [--holdout]
//
// <receipt dir> holds gold.jsonl. Each predictions line is {"id", "raw": [transcript, ...]} for a
// row that transcribes, or {"id", "answer": "<model text>"} for a row that answers in JSON.
// Fields are re-derived here from those, through src/record.js; saved "fields" are ignored.
//
// Receipts from CORD's train split (id cord-train-*) are reported apart and never counted in a
// headline number: the model may have been trained on them.
// data/cord/holdout is refused unless --holdout is given.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIELDS } from "../src/record.js";
import { isHoldoutPath } from "./guard.mjs";
import { SIGNALS, scoreRows, allBlankRow, accuracy, inventedRate, blankRate, reviewPoint, flaggedReceipts, ece, reliability, bootstrapDraws, interval, CATEGORIES, TRACES } from "./metrics.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SHARES = [0, 0.05, 0.1, 0.2, 0.5];
export const GAP_THRESHOLD_POINTS = 2.0;
export const isSideSet = (id) => /^cord-train-/.test(id);

export function readJsonl(file) {
  return fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
}

export function refuseHoldout(p, allow) {
  if (!allow && isHoldoutPath(p)) throw new Error("holdout refused: pass --holdout only for the one holdout run");
}

// predictions.jsonl -> { id: answer }. Duplicate ids throw.
export function loadRow(file) {
  const out = {};
  for (const p of readJsonl(file)) {
    if (p.id in out) throw new Error(`${file}: ${p.id} answered twice`);
    if (p.error) throw new Error(`${file}: ${p.id} is an engine failure, not an answer; rerun it`);
    out[p.id] = Array.isArray(p.raw) ? { transcripts: p.raw } : "answer" in p ? { answer: p.answer } : (() => { throw new Error(`${file}: ${p.id} has neither raw nor answer`); })();
  }
  return out;
}

const pct = (x) => (x === null || x === undefined ? "n/a" : (100 * x).toFixed(1));
const ci = (r, scale = 100, digits = 1) => (r.point === null ? "n/a" : `${(scale * r.point).toFixed(digits)} [${r.lo === null ? "?" : (scale * r.lo).toFixed(digits)}, ${r.hi === null ? "?" : (scale * r.hi).toFixed(digits)}]`);

// Review curve, flag counts and calibration for one row with a confidence. Shares past the number
// of flagged receipts are marked: there review picks at random among receipts confidence can't
// tell apart, so those points are an expected value, not a measurement of the signal.
export function curveSection(scored, draws, nm) {
  const md = [];
    const docs = scored[nm];
    const flagged = flaggedReceipts(docs);
    const allFields = docs.flatMap((d) => d.fields);
    const wrongFlagged = allFields.filter((x) => !x.correct && x.confidence < 1).length;
    const rightFlagged = allFields.filter((x) => x.correct && x.confidence < 1).length;
    const nWrong = allFields.filter((x) => !x.correct).length;
    md.push(`Review curve, ${nm}: ${flagged} of ${docs.length} receipts flagged; ${wrongFlagged} of ${nWrong} wrong fields and ${rightFlagged} of ${allFields.length - nWrong} right fields flagged.`, "");
    md.push("| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |", "| --- | --- | --- | --- | --- | --- |");
    const curve = [];
    for (const share of SHARES) {
      const k = Math.round(share * docs.length);
      const acc = interval(scored, draws, (s) => reviewPoint(s[nm], share).accuracy);
      const taken = reviewPoint(docs, share).wrongReviewed;
      const random = (k / docs.length) * nWrong;
      const mark = k > flagged ? "random selection, not measurement" : "";
      curve.push({ share, k, accuracy: acc, wrongReviewed: taken, randomWrongReviewed: random, randomSelection: k > flagged });
      md.push(`| ${Math.round(share * 100)}% | ${k} | ${ci(acc)} | ${taken.toFixed(1)} | ${random.toFixed(1)} | ${mark} |`);
    }
    const e = interval(scored, draws, (s) => ece(s[nm]));
    md.push("", `ECE ${ci(e, 1, 3)}. Reliability: ${reliability(docs).map((b) => `[${b.lo.toFixed(1)}, ${b.hi.toFixed(1)}): ${b.n} fields, mean confidence ${b.meanConfidence.toFixed(2)}, accuracy ${b.accuracy.toFixed(3)}`).join("; ")}.`, "");
    return { md: md.join("\n"), json: { flaggedReceipts: flagged, wrongFlagged, rightFlagged, curve, ece: e, reliability: reliability(docs) } };
}

// The report for one set of receipts. rows: { name: { id: answer } }.
export function report(rows, gold, { gaps = [], B = 10000, title = "", signal = "committed" } = {}) {
  const withFloor = { ...rows, "all blank (floor)": allBlankRow(gold) };
  const scored = scoreRows(withFloor, gold, { signal });
  const draws = bootstrapDraws(gold.length, B);
  const names = Object.keys(scored);
  const json = { receipts: gold.length, fields: gold.length * FIELDS.length, bootstrap: B, signal, rows: {} };
  const md = [];
  md.push(`### ${title}${gold.length} receipts, ${gold.length * FIELDS.length} fields`, "", `Confidence for transcript rows: ${signal}.`, "");
  md.push(`Accuracy in percent with a 95% interval from ${B} bootstrap resamples of receipts (all five fields of a receipt move together).`, "");
  const transcriptRows = names.filter((nm) => scored[nm].length && rows[nm] && Object.values(rows[nm]).some((a) => Array.isArray(a.transcripts)));
  md.push(`"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: ${transcriptRows.join(", ") || "none"}. Scoring other rows together can move a field between those two.`, "");

  md.push(`| Row | All fields | ${FIELDS.join(" | ")} | Invented, of fields not printed | Blank, of fields printed | Unusable answers |`);
  md.push(`| --- | --- | ${FIELDS.map(() => "---").join(" | ")} | --- | --- | --- |`);
  for (const nm of names) {
    const all = interval(scored, draws, (s) => accuracy(s[nm]));
    const per = Object.fromEntries(FIELDS.map((f) => [f, interval(scored, draws, (s) => accuracy(s[nm], f))]));
    const inv = interval(scored, draws, (s) => inventedRate(s[nm]));
    const blk = interval(scored, draws, (s) => blankRate(s[nm]));
    const unusable = scored[nm].filter((d) => !d.usable).length;
    json.rows[nm] = { accuracy: all, perField: per, inventedRate: inv, blankRate: blk, unusable };
    md.push(`| ${nm} | ${ci(all)} | ${FIELDS.map((f) => ci(per[f])).join(" | ")} | ${ci(inv)} | ${ci(blk)} | ${unusable} |`);
  }
  md.push("");

  md.push("Wrong fields by category (first that fits; every wrong field has exactly one):", "");
  md.push(`| Category | ${names.join(" | ")} |`, `| --- | ${names.map(() => "---").join(" | ")} |`);
  const counts = Object.fromEntries(names.map((nm) => [nm, Object.fromEntries(CATEGORIES.map((c) => [c, 0]))]));
  const traces = Object.fromEntries(names.map((nm) => [nm, Object.fromEntries(TRACES.map((t) => [t, 0]))]));
  for (const nm of names) for (const d of scored[nm]) for (const x of d.fields) if (!x.correct) {
    if (!(x.category in counts[nm])) throw new Error(`unassigned wrong field ${d.id} ${x.field} in ${nm}`);
    counts[nm][x.category]++;
    if (x.trace) traces[nm][x.trace]++;
  }
  for (const c of CATEGORIES) md.push(`| ${c} | ${names.map((nm) => counts[nm][c]).join(" | ")} |`);
  const wrongTotals = names.map((nm) => scored[nm].reduce((s, d) => s + d.fields.filter((x) => !x.correct).length, 0));
  md.push(`| **all wrong fields** | ${wrongTotals.join(" | ")} |`);
  names.forEach((nm, i) => {
    const sum = Object.values(counts[nm]).reduce((a, b) => a + b, 0);
    if (sum !== wrongTotals[i]) throw new Error(`${nm}: ${wrongTotals[i]} wrong fields but ${sum} categorised`);
    json.rows[nm].categories = counts[nm];
    json.rows[nm].traces = traces[nm];
  });
  md.push("", "Where each wrong amount (not a blank) could have come from:", "");
  md.push(`| Trace | ${names.join(" | ")} |`, `| --- | ${names.map(() => "---").join(" | ")} |`);
  for (const t of TRACES) md.push(`| ${t} | ${names.map((nm) => traces[nm][t]).join(" | ")} |`);
  md.push("");

  for (const nm of names.filter((n) => scored[n][0]?.docConfidence !== null)) {
    const c = curveSection(scored, draws, nm);
    md.push(c.md);
    Object.assign(json.rows[nm], c.json);
  }

  for (const [a, b] of gaps) {
    if (!scored[a] || !scored[b]) throw new Error(`gap ${a},${b}: no such row`);
    const gap = interval(scored, draws, (s) => accuracy(s[b]) - accuracy(s[a]));
    // Rounded before the comparison with the threshold, so float noise (2.0000000000000018) can't move a verdict.
    const round = (x) => Math.round(x * 1e9) / 1e9;
    const lo = round(100 * gap.lo), hi = round(100 * gap.hi), pt = round(100 * gap.point);
    // The plan's rule: the point estimate decides; an interval that contains the threshold adds
    // that these receipts can't settle which side of it the gap falls on.
    const verdict = (pt <= GAP_THRESHOLD_POINTS ? `point estimate within ${GAP_THRESHOLD_POINTS} points: competitive` : `point estimate beyond ${GAP_THRESHOLD_POINTS} points: on-device costs ${pt.toFixed(1)} points`) +
      (lo <= GAP_THRESHOLD_POINTS && GAP_THRESHOLD_POINTS <= hi ? `; the interval contains ${GAP_THRESHOLD_POINTS}, so these receipts can't settle which side of the line it falls on (too close to call)` : `; the whole interval is ${hi < GAP_THRESHOLD_POINTS ? "below" : "above"} ${GAP_THRESHOLD_POINTS}`);
    md.push(`Gap, ${b} minus ${a}, at no review: ${pt.toFixed(1)} points [${lo.toFixed(1)}, ${hi.toFixed(1)}], paired bootstrap; ${verdict}.`, "");
    (json.gaps ??= []).push({ onDevice: a, cloud: b, points: pt, lo, hi, verdict });
  }
  return { md: md.join("\n"), json, scored };
}

function parseArgs(argv) {
  const a = { rows: [], gaps: [], B: 10000, holdout: false, signal: "committed" };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--gold") a.gold = argv[++i];
    else if (k === "--row") { const [nm, ...rest] = argv[++i].split("="); a.rows.push([nm, rest.join("=")]); }
    else if (k === "--gap") a.gaps.push(argv[++i].split(","));
    else if (k === "--out") a.out = argv[++i];
    else if (k === "--B") a.B = Number(argv[++i]);
    else if (k === "--holdout") a.holdout = true;
    else if (k === "--signal") { a.signal = argv[++i]; if (!SIGNALS[a.signal]) throw new Error(`no signal ${a.signal}: ${Object.keys(SIGNALS).join(", ")}`); }
    else throw new Error(`unknown argument ${k}`);
  }
  if (!a.gold || a.rows.length === 0) throw new Error("usage: node eval/score.mjs --gold <dir> --row name=predictions.jsonl [...]");
  return a;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = parseArgs(process.argv.slice(2));
  refuseHoldout(a.gold, a.holdout);
  for (const [, f] of a.rows) refuseHoldout(f, a.holdout);
  const gold = readJsonl(path.join(a.gold, "gold.jsonl"));
  const rows = Object.fromEntries(a.rows.map(([nm, f]) => [nm, loadRow(f)]));
  const sets = [["Headline set: ", gold.filter((g) => !isSideSet(g.id))], ["CORD train-split receipts, kept apart: ", gold.filter((g) => isSideSet(g.id))]].filter(([, g]) => g.length);
  const badIds = gold.filter((g) => !/^cord-(test|validation|train)-\d{4}$/.test(g.id));
  if (badIds.length) throw new Error(`${badIds.length} gold ids are not cord-<split>-NNNN, so the train split can't be told apart: ${badIds[0].id}`);
  // results/HOLDOUT_PLAN.md: 94 headline receipts from CORD's test and validation halves, 6 from train.
  if (a.holdout && (sets[0][1].length !== 94 || gold.length - sets[0][1].length !== 6)) throw new Error(`holdout split is ${sets[0][1].length} + ${gold.length - sets[0][1].length}, not the planned 94 + 6`);
  const out = [`# Scores for ${a.gold}`, "", `Rows: ${a.rows.map(([nm, f]) => `${nm} (${f})`).join(", ")}.`, ""];
  const json = {};
  for (const [title, g] of sets) {
    const ids = new Set(g.map((x) => x.id));
    const sub = Object.fromEntries(Object.entries(rows).map(([nm, r]) => [nm, Object.fromEntries(Object.entries(r).filter(([id]) => ids.has(id)))]));
    const extra = Object.entries(rows).flatMap(([nm, r]) => Object.keys(r).filter((id) => !gold.some((x) => x.id === id)).map((id) => `${nm}:${id}`));
    if (extra.length) throw new Error(`answers without gold: ${extra.slice(0, 5).join(", ")}`);
    // The gap is a headline figure: the train-split receipts get no gap verdict.
    const r = report(sub, g, { gaps: title.startsWith("Headline") ? a.gaps : [], B: a.B, title, signal: a.signal });
    out.push(r.md, "");
    json[title.replace(/[: ,]+$/, "")] = r.json;
  }
  const text = out.join("\n");
  console.log(text);
  if (a.out) {
    fs.mkdirSync(a.out, { recursive: true });
    fs.writeFileSync(path.join(a.out, "scores.md"), text + "\n");
    fs.writeFileSync(path.join(a.out, "scores.json"), JSON.stringify(json, null, 2) + "\n");
  }
}
