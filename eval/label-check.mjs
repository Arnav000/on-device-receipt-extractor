// The blind label check of results/LABEL_CHECK_PLAN.md.
//
// node eval/label-check.mjs draw      pick the fields and the reading order; prints counts only
// node eval/label-check.mjs second    list the fields whose reading differs from the label, sources hidden
// node eval/label-check.mjs score     unblind: label errors by group and direction, and the corrected gap
//
// Add "sealed --holdout" for the 304 of results/CORD_FINAL_PLAN.md's step 2, whose check covers only the fields where the
// two systems differ, so it draws no sample.
//
// items.json says which group each field is in, so nobody judging opens it before "score".
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { FIELDS, normalizeAmount } from "../src/record.js";
import { loadRow, readJsonl, refuseHoldout } from "./score.mjs";
import { scoreRows, accuracy, bootstrapDraws, interval } from "./metrics.mjs";
import { verdict } from "./gemini-train-dev.mjs";

const SETS = {
  dev: { data: "data/cord/train-dev", out: "results/cord-train-dev", sample: 200 },
  sealed: { data: "data/cord/spare-holdout", out: "results/cord-sealed", sample: 0 },
};
let set = SETS.dev;
const SEED = "cord-label-check-1";
const B = 10000;
const A = "on-device", G = "gemini";
const at = (name) => path.join(set.out, "label-check", name);
const hash = (s) => crypto.createHash("sha256").update(`${SEED}:${s}`).digest("hex");
const byHash = (key) => (a, b) => (hash(key(a)) < hash(key(b)) ? -1 : 1);
const keyOf = (x) => `${x.id}/${x.field}`;

function load() {
  const gold = readJsonl(`${set.data}/gold.jsonl`);
  const rows = { [A]: loadRow(`${set.out}/canvas1/predictions.jsonl`), [G]: loadRow(`${set.out}/gemini/cloud-json/predictions.jsonl`) };
  return { gold, scored: scoreRows(rows, gold) };
}

// Every field with both answers and its group, by which system matched the label.
export function pairs(scored) {
  return scored[A].flatMap((d, i) => d.fields.map((x, j) => {
    const y = scored[G][i].fields[j];
    const group = x.correct && y.correct ? "both match" : x.correct ? "only gemini differs" : y.correct ? "only on-device differs" : x.pred === y.pred ? "both differ, same answer" : "both differ, different answers";
    return { id: d.id, field: x.field, label: x.gold, onDevice: x.pred, gemini: y.pred, group };
  }));
}

// Scored rows with some labels replaced. truth: { "id/field": amount or null }.
export function relabel(scored, truth) {
  const fix = (d) => ({ ...d, fields: d.fields.map((x) => {
    const k = `${d.id}/${x.field}`;
    return k in truth ? { ...x, gold: truth[k], correct: x.pred === truth[k] } : x;
  }) });
  return Object.fromEntries(Object.entries(scored).map(([n, docs]) => [n, docs.map(fix)]));
}

// A reading as typed: digits, "-" for not printed, "?" for cannot tell.
export function parseReading(text) {
  if (text === "-") return { value: null };
  if (text === "?") return { unsure: true };
  if (!/^\d+$/.test(text)) throw new Error(`not a reading: ${text}`);
  return { value: normalizeAmount(text) };
}

// The judgement on one label: "right", "wrong" or "cannot tell".
export const judge = (reading, label) => (reading.unsure ? "cannot tell" : reading.value === label ? "right" : "wrong");

const tsv = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t")) : []);

function readings(items, order) {
  const code = Object.fromEntries(order.map((o) => [o.id, o.code]));
  const first = {};
  for (const [c, ...v] of tsv(at("readings.tsv"))) {
    if (first[c]) throw new Error(`${c} read twice`);
    first[c] = Object.fromEntries(FIELDS.map((f, i) => [f, v[i]]));
  }
  const missing = order.filter((o) => !first[o.code]);
  if (missing.length) throw new Error(`not read yet: ${missing.map((o) => o.code).join(" ")}`);
  return items.map((x) => ({ ...x, code: code[x.id], first: first[code[x.id]][x.field] }));
}

function draw() {
  if (fs.existsSync(at("items.json"))) throw new Error("already drawn");
  const { scored } = load();
  const all = pairs(scored);
  const count = {};
  for (const x of all) count[x.group] = (count[x.group] ?? 0) + 1;
  console.log(count);
  const sample = all.filter((x) => x.group === "both match").sort(byHash(keyOf)).slice(0, set.sample);
  const items = [...all.filter((x) => !/^both match|same answer/.test(x.group)), ...sample].map(({ id, field, group }) => ({ id, field, group })).sort(byHash(keyOf));
  const ids = [...new Set(items.map((x) => x.id))].sort(byHash((id) => `order:${id}`));
  fs.mkdirSync(at(""), { recursive: true });
  fs.writeFileSync(at("items.json"), "[\n" + items.map((x) => JSON.stringify(x)).join(",\n") + "\n]\n");
  fs.writeFileSync(at("order.json"), "[\n" + ids.map((id, i) => JSON.stringify({ code: `r${String(i + 1).padStart(3, "0")}`, id })).join(",\n") + "\n]\n");
  console.log(`${items.length} fields on ${ids.length} receipts`);
}

const saved = () => {
  const items = JSON.parse(fs.readFileSync(at("items.json"), "utf8")), order = JSON.parse(fs.readFileSync(at("order.json"), "utf8"));
  const { gold, scored } = load();
  const by = Object.fromEntries(pairs(scored).map((x) => [keyOf(x), x]));
  return { gold, scored, items: readings(items.map((x) => ({ ...by[keyOf(x)], group: x.group })), order) };
};

function second() {
  const { items } = saved();
  const rows = items.filter((x) => judge(parseReading(x.first), x.label) === "wrong").sort((a, b) => (a.code + a.field < b.code + b.field ? -1 : 1));
  for (const x of rows) {
    const two = [x.label === null ? "-" : String(x.label), x.first].sort(byHash((v) => `${keyOf(x)}:${v}`));
    console.log([x.code, x.field, ...two].join("\t"));
  }
  console.log(`# ${rows.length} fields`);
}

function score() {
  // The 300's was worked out with the parser of that day, and this one would change it.
  if (fs.existsSync(at("result.json"))) throw new Error(`${at("result.json")} is already worked out`);
  const { gold, scored, items } = saved();
  const again = Object.fromEntries(tsv(at("second.tsv")).map(([c, f, v]) => [`${c}/${f}`, v]));
  for (const x of items) {
    const wasWrong = judge(parseReading(x.first), x.label) === "wrong", k = `${x.code}/${x.field}`;
    if (wasWrong !== k in again) throw new Error(`${k}: ${wasWrong ? "needs" : "should not have"} a second look`);
    x.final = wasWrong ? again[k] : x.first;
    x.reading = parseReading(x.final);
    x.judgement = judge(x.reading, x.label);
  }
  const draws = bootstrapDraws(gold.length, B);
  const gap = (rows) => {
    const g = interval(rows, draws, (s) => accuracy(s[G]) - accuracy(s[A]));
    const r = (v) => Math.round(v * 1e11) / 1e9;
    return { points: r(g.point), lo: r(g.lo), hi: r(g.hi), verdict: verdict({ lo: r(g.lo), hi: r(g.hi) }) };
  };
  const level = (rows) => Object.fromEntries([A, G].map((n) => [n, accuracy(rows[n])]));
  const truth = (list) => Object.fromEntries(list.filter((x) => x.judgement === "wrong").map((x) => [keyOf(x), x.reading.value]));
  const one = items.filter((x) => /^only/.test(x.group)), different = items.filter((x) => /different/.test(x.group));
  const unsure = [...one, ...different].filter((x) => x.judgement === "cannot tell");
  // Each unsure field settled for one system: its answer becomes the truth.
  const settled = (who) => gap(relabel(scored, { ...truth([...one, ...different]), ...Object.fromEntries(unsure.map((x) => [keyOf(x), x[who]])) }));
  const groups = {};
  for (const x of items) {
    const g = (groups[x.group] ??= { fields: 0, right: 0, wrong: 0, "cannot tell": 0, "wrong, other system right": 0 });
    g.fields++;
    g[x.judgement]++;
    if (x.judgement === "wrong" && ((x.group === "only on-device differs" && x.onDevice === x.reading.value) || (x.group === "only gemini differs" && x.gemini === x.reading.value))) g["wrong, other system right"]++;
  }
  const corrected = relabel(scored, truth([...one, ...different]));
  // As the first readings alone would correct them, before the second look.
  const byFirst = Object.fromEntries([...one, ...different].filter((x) => judge(parseReading(x.first), x.label) === "wrong").map((x) => [keyOf(x), parseReading(x.first).value]));
  const out = {
    groups,
    gap: { asLabelled: gap(scored), corrected: gap(corrected), correctedByFirstReadings: gap(relabel(scored, byFirst)), correctedOneSidedOnly: gap(relabel(scored, truth(one))), withSampleToo: gap(relabel(scored, truth(items))), unsureToOnDevice: settled("onDevice"), unsureToGemini: settled("gemini") },
    accuracy: { asLabelled: level(scored), corrected: level(corrected) },
    fields: items.map(({ code, id, field, group, label, onDevice, gemini, first, final, judgement }) => ({ code, id, field, group, label, onDevice, gemini, first, final, judgement })),
  };
  const { fields, ...summary } = out;
  fs.writeFileSync(at("result.json"), JSON.stringify(summary, null, 1).replace(/\n\}$/, `,\n "fields": [\n${fields.map((f) => "  " + JSON.stringify(f)).join(",\n")}\n ]\n}\n`));
  console.log(JSON.stringify(summary, null, 1));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const job = { draw, second, score }[process.argv[2]];
  if (!job) { console.error("usage: node eval/label-check.mjs draw | second | score [sealed --holdout]"); process.exit(2); }
  if (process.argv[3] === "sealed") set = SETS.sealed;
  refuseHoldout(set.data, process.argv.includes("--holdout"));
  job();
}
