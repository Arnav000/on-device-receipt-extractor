// Step 2 of results/CORD_FINAL_PLAN.md: the one test on the 304 sealed CORD training receipts.
//
// node eval/sealed-test.mjs check  <set>            frozen files, and exactly the planned receipts on disk
// node eval/sealed-test.mjs record <set> before     save the API's model list and the weights' version
// node eval/sealed-test.mjs gemini <set>            ask Gemini for every receipt that has no answer
// node eval/sealed-test.mjs page-failed <set> <id>  count an engine failure of the page; the third scores as blanks
// node eval/sealed-test.mjs record <set> after      the same as before, once every answer is in
// node eval/sealed-test.mjs score  <set> [--to <folder>]   score once
//
// <set> is "sealed --holdout" for the 304 or "rehearsal" for the 300 already read, whose saved answers try out
// check and score. The page's readings come from eval/ondevice.html (out=cord-sealed, rows=canvas1), and the
// earlier parser's cut transcripts from eval/cut512.html. Nothing here prints a receipt, a label or an answer.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FIELDS } from "../src/record.js";
import { CONFIG } from "./cloud.mjs";
import { loadRow, readJsonl, refuseHoldout, report } from "./score.mjs";
import { PROMPT, models, runJson, verdict } from "./gemini-train-dev.mjs";

export const SETS = {
  sealed: { part: "holdout", count: 304, dir: "data/cord/spare-holdout", out: "results/cord-sealed", title: "CORD training receipts, sealed until this test: " },
  rehearsal: { part: "dev", count: 300, dir: "data/cord/train-dev", out: "results/cord-train-dev", title: "REHEARSAL on development receipts, not a result: " },
};
const PLAN = "results/CORD_FINAL_PLAN.md";
const WEIGHTS = { repo: "onnx-community/GLM-OCR-ONNX", sha: "aea46198" };
const EARLIER = "2ff0847";
const TOKENS = 512;
const GIVE_UP = 3;
const WEEK = 7 * 24 * 60 * 60 * 1000;
const ON_DEVICE = "on-device", GEMINI = "gemini-json", BEFORE = "earlier parser";

const lines = (file) => (fs.existsSync(file) ? readJsonl(file) : []);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const files = (s) => ({
  page: path.join(s.out, "canvas1", "predictions.jsonl"),
  cut: path.join(s.out, "first512", "predictions.jsonl"),
  gemini: path.join(s.out, "gemini", "cloud-json", "predictions.jsonl"),
  requests: path.join(s.out, "gemini", "requests.jsonl"),
  pageFailures: path.join(s.out, "page-failures.jsonl"),
  models: (when) => path.join(s.out, "gemini", `models-${when}.json`),
  weights: (when) => path.join(s.out, `weights-${when}.json`),
});

// The files and blobs under "What is frozen" in the plan, so the list has one home.
export function frozenFiles(plan) {
  const table = plan.split("## What is frozen")[1]?.split("\n## ")[0] ?? "";
  const out = [];
  for (const row of table.split(/\r?\n/).filter((l) => l.startsWith("| `"))) {
    const [names, blobs] = row.split("|").slice(1, 3).map((cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
    if (names.length !== blobs.length) throw new Error(`the plan's frozen table has a row with ${names.length} files and ${blobs.length} blobs`);
    names.forEach((name, i) => out.push([name, blobs[i]]));
  }
  if (!out.some(([name]) => name === "src/record.js")) throw new Error("the plan's frozen table names no parser");
  return out;
}

export function changedFiles(frozen, blobOf = (file) => [git("hash-object", file), git("rev-parse", `HEAD:${file}`)]) {
  return frozen.filter(([file, blob]) => !blobOf(file).every((b) => b.startsWith(blob))).map(([file]) => file);
}

function requireFrozen() {
  const changed = changedFiles(frozenFiles(fs.readFileSync(PLAN, "utf8")));
  if (changed.length) throw new Error(`not as frozen in the plan: ${changed.join(", ")}`);
}

export function plannedIds(split, set) {
  const ids = Object.keys(split).filter((id) => split[id] === set.part).sort();
  if (ids.length !== set.count) throw new Error(`the split has ${ids.length} receipts, not the planned ${set.count}`);
  return ids;
}

// Throws unless ids are the planned receipts, each exactly once.
export function requireExactly(name, ids, want) {
  const have = new Set(ids), planned = new Set(want);
  const missing = want.filter((id) => !have.has(id)).length, extra = [...have].filter((id) => !planned.has(id)).length, repeated = ids.length - have.size;
  if (missing || extra || repeated) throw new Error(`${name}: ${missing} receipts missing, ${extra} not in the plan, ${repeated} repeated`);
}

// The earlier parser's transcripts are the page's own, cut only where they are longer than its limit.
export function requireCut(cut, page) {
  const whole = new Map(page.map((r) => [r.id, r.raw[0]]));
  for (const { id, tokens, raw } of cut) {
    const full = whole.get(id);
    // A cut can fall inside a character, which then decodes as U+FFFD.
    const text = raw[0].replace(/\uFFFD+$/, "");
    if (!Number.isInteger(tokens)) throw new Error(`first512: ${id} has no token count`);
    if (tokens <= TOKENS ? raw[0] !== full : !(full.startsWith(text) && text.length < full.length)) throw new Error(`first512: ${id} is not the page's transcript cut to ${TOKENS} tokens`);
  }
}

const planned = (set) => plannedIds(JSON.parse(fs.readFileSync("data/cord/train_split.json", "utf8")), set);

function check(set) {
  requireFrozen();
  const want = planned(set);
  requireExactly("labels", readJsonl(path.join(set.dir, "gold.jsonl")).map((g) => g.id), want);
  requireExactly("images", fs.readdirSync(path.join(set.dir, "images")).map((f) => f.replace(/\.[^.]+$/, "")), want);
  console.log(`Frozen files match the plan. ${want.length} receipts on disk, exactly the planned ones.`);
  console.log(`${CONFIG.keyEnv} is ${process.env[CONFIG.keyEnv] ? "set" : "NOT SET"} here.`);
}

async function record(set, when) {
  if (!["before", "after"].includes(when)) throw new Error("record needs before or after");
  const f = files(set);
  if (fs.existsSync(f.weights(when))) throw new Error(`${f.weights(when)} is already saved`);
  if (when === "before" && (fs.existsSync(f.page) || fs.existsSync(f.gemini))) throw new Error("answers are already in: too late to record before");
  if (when === "after") for (const [name, file] of [["page", f.page], ["gemini", f.gemini]]) requireExactly(name, lines(file).map((r) => r.id), planned(set));
  const res = await fetch(`https://huggingface.co/api/models/${WEIGHTS.repo}`);
  if (!res.ok) throw new Error(`weights: HTTP ${res.status}`);
  const { sha } = await res.json();
  if (when === "before" && !sha.startsWith(WEIGHTS.sha)) throw new Error(`the weights are at ${sha.slice(0, 8)}, not the planned ${WEIGHTS.sha}: stop`);
  await models(f.models(when));
  fs.writeFileSync(f.weights(when), JSON.stringify({ at: new Date().toISOString(), repo: WEIGHTS.repo, sha }) + "\n");
  console.log(`weights: ${sha.slice(0, 8)}, ${sha.startsWith(WEIGHTS.sha) ? "as planned" : `NOT the planned ${WEIGHTS.sha}: there is no verdict`}`);
}

// The plan's model, as the API lists it, or an error: a missing one is replaced by the plan's rule, not here.
export function requireModel(list) {
  const m = list.find((x) => x.name === `models/${CONFIG.model}`);
  if (!m?.methods?.includes("generateContent")) throw new Error(`the API doesn't list ${CONFIG.model} for generateContent: see "The systems" in the plan`);
  return m;
}

export function pageFailed(file, failures, id, want) {
  if (!want.includes(id)) throw new Error(`${id} is not in the plan`);
  if (lines(file).some((r) => r.id === id)) throw new Error(`${id} already has an answer, and an answer is never replaced`);
  for (const f of [file, failures]) fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.appendFileSync(failures, JSON.stringify({ id, at: new Date().toISOString() }) + "\n");
  const n = lines(failures).filter((r) => r.id === id).length;
  if (n >= GIVE_UP) fs.appendFileSync(file, JSON.stringify({ id, row: "canvas1", raw: [""], unanswered: true }) + "\n");
  return n;
}

// Why there can be no verdict, whatever the gap: the plan's rules on time and on the weights.
export function noVerdict({ requests, weights }) {
  const at = requests.map((r) => Date.parse(r.at));
  if (at.length && Math.max(...at) - Math.min(...at) > WEEK) return "the cloud run took more than seven days";
  if (weights && !weights.every((w) => w.sha.startsWith(WEIGHTS.sha))) return "the model's weights are not the planned ones, or moved during the run";
  return null;
}

// Everything that has to hold before anything is scored. Returns what the score needs.
export function gather(set, want, f = files(set)) {
  const gold = readJsonl(path.join(set.dir, "gold.jsonl"));
  const page = lines(f.page), cut = lines(f.cut), gemini = lines(f.gemini);
  for (const [name, rows] of [["labels", gold], ["page", page], ["first512", cut], ["gemini", gemini]]) requireExactly(name, rows.map((r) => r.id), want);
  if (!page.every((r) => Array.isArray(r.raw) && r.raw.length === 1)) throw new Error("page: every receipt needs exactly one reading");
  requireCut(cut, page);
  if (!gemini.every((r) => r.model === CONFIG.model && r.promptSha256 === PROMPT)) throw new Error("gemini: an answer comes from another model or prompt");
  return { gold, page, gemini, rows: { [ON_DEVICE]: loadRow(f.page), [GEMINI]: loadRow(f.gemini), cut: loadRow(f.cut) } };
}

async function earlierParser() {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "earlier-")), "record.mjs");
  fs.writeFileSync(file, execFileSync("git", ["show", `${EARLIER}:src/record.js`]));
  return import(pathToFileURL(file));
}

async function score(set, to = set.out) {
  const rehearsal = set.part === "dev";
  if (rehearsal && path.resolve(to) === path.resolve(set.out)) throw new Error("a rehearsal needs --to, so it can't overwrite the published scores");
  if (fs.existsSync(path.join(to, "scores.json"))) throw new Error(`${to} already has a score: it is worked out once`);
  requireFrozen();
  const f = files(set);
  const { gold, page, gemini, rows } = gather(set, planned(set), f);
  const weights = ["before", "after"].map(f.weights);
  if (!rehearsal) for (const file of [...weights, ...["before", "after"].map(f.models)]) if (!fs.existsSync(file)) throw new Error(`${file} is missing`);
  const requests = lines(f.requests);
  const stop = noVerdict({ requests, weights: rehearsal ? null : weights.map((w) => JSON.parse(fs.readFileSync(w, "utf8"))) });

  const { recordFromLines } = await earlierParser();
  const blank = Object.fromEntries(FIELDS.map((x) => [x, null]));
  // The earlier parser's record goes in as a finished answer, so report() doesn't parse it again.
  const before = Object.fromEntries(Object.entries(rows.cut).map(([id, r]) => [id, { answer: JSON.stringify(recordFromLines(r.transcripts[0]) ?? blank) }]));
  const r = report({ [ON_DEVICE]: rows[ON_DEVICE], [GEMINI]: rows[GEMINI], [BEFORE]: before }, gold, { gaps: [[ON_DEVICE, GEMINI], [BEFORE, GEMINI], [BEFORE, ON_DEVICE]], title: set.title });

  const flips = { fixed: 0, broken: 0 };
  r.scored[ON_DEVICE].forEach((d, i) => d.fields.forEach((x, j) => {
    const old = r.scored[BEFORE][i].fields[j];
    if (x.correct && !old.correct) flips.fixed++;
    if (!x.correct && old.correct) flips.broken++;
  }));
  const version = (when) => JSON.parse(fs.readFileSync(f.models(when), "utf8")).models.find((m) => m.name === `models/${CONFIG.model}`)?.version ?? "missing";
  const unanswered = (saved) => saved.filter((x) => x.unanswered).map((x) => x.id).join(", ") || "none";
  const gap = r.json.gaps[0];
  const result = stop ? `No verdict: ${stop}.` : `Verdict: **${verdict(gap)}**, from the first gap's unrounded interval, ${gap.lo} to ${gap.hi}.`;
  const md = [r.md, rehearsal ? `${result} A rehearsal's verdict means nothing.` : result, "",
    `Against the earlier parser, the frozen one fixes ${flips.fixed} fields and breaks ${flips.broken}.`, "",
    `Unanswered receipts, scored as five blanks. Page: ${unanswered(page)}. Gemini: ${unanswered(gemini)}. Requests sent: ${requests.length}.`, "",
    `${CONFIG.model} was version ${version("before")} before the run and ${version("after")} after it.`, ""].join("\n");
  fs.mkdirSync(to, { recursive: true });
  fs.writeFileSync(path.join(to, "scores.md"), md);
  fs.writeFileSync(path.join(to, "scores.json"), JSON.stringify({ ...r.json, noVerdict: stop, verdict: stop ? null : verdict(gap), flips }, null, 2) + "\n");
  console.log(md);
}

async function main(argv) {
  const [cmd, name, ...rest] = argv;
  const set = SETS[name];
  const usage = "usage: node eval/sealed-test.mjs check|record|gemini|page-failed|score sealed --holdout | rehearsal  [...]";
  if (!set) throw new Error(usage);
  const args = rest.filter((a) => a !== "--holdout");
  refuseHoldout(set.dir, rest.includes("--holdout"));
  if (set === SETS.rehearsal && !["check", "score"].includes(cmd)) throw new Error("a rehearsal only checks and scores: it sends nothing and saves no answer");
  if (cmd === "check") return check(set);
  if (cmd === "record") return record(set, args[0]);
  if (cmd === "gemini") {
    check(set);
    const before = files(set).models("before");
    if (!fs.existsSync(before)) throw new Error("record before comes first");
    requireModel(JSON.parse(fs.readFileSync(before, "utf8")).models);
    return runJson({ dir: set.dir, out: path.join(set.out, "gemini") });
  }
  if (cmd === "page-failed") {
    const f = files(set);
    const n = pageFailed(f.page, f.pageFailures, args[0], planned(set));
    return console.log(n >= GIVE_UP ? `${args[0]}: failure ${n}, now counted as five blanks` : `${args[0]}: failure ${n} of ${GIVE_UP}. Start the page again.`);
  }
  if (cmd === "score") return score(set, args[0] === "--to" ? args[1] : undefined);
  throw new Error(usage);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => { console.error(err.message); process.exit(1); });
}
