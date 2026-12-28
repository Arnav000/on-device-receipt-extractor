// Step 1 of results/CORD_FINAL_PLAN.md: Gemini's JSON row on the 300 CORD receipts already read,
// and its paired gap to the on-device readings saved at 25ba1ee.
//
// node eval/gemini-train-dev.mjs models <out.json>          list the API's models
// node eval/gemini-train-dev.mjs run                        ask for every receipt that has no answer
// node eval/gemini-train-dev.mjs score <old record.js>      score once every receipt has an answer
//
// The prompt, model and requests are eval/cloud.mjs's own, unchanged. This adds only what the plan
// fixes around them: the JSON row alone, a pace and a daily cap that stay inside the free tier, and
// what counts as unanswered. The key is read from the environment and never written or printed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import crypto from "node:crypto";
import { FIELDS } from "../src/record.js";
import { CONFIG, promptFor, run } from "./cloud.mjs";
import { loadRow, readJsonl, report } from "./score.mjs";

const DIR = "data/cord/train-dev";
const OUT = "results/cord-train-dev/gemini";
const ONDEVICE = "results/cord-train-dev/canvas1/predictions.jsonl";
const ONDEVICE_512 = "results/cord-train-dev/first512/predictions.jsonl";
// The prompt hash saved with every answer of the first held-out run.
export const PROMPT = "d7bdba8fcb87ae78fd35bc7f676256286ffeb6c82f87ecb76434d1e8ddce6dbd";
export const DAILY_CAP = 450; // the free limit was 500 a day
const GAP_MS = 4500; // the free limit was 15 a minute
const GIVE_UP = 3;
const LIMIT = 2.0;
const DAY = 24 * 60 * 60 * 1000;

const lines = (file) => (fs.existsSync(file) ? readJsonl(file) : []);
const append = (file, rec) => fs.appendFileSync(file, JSON.stringify(rec) + "\n");
const fatal = (msg) => Object.assign(new Error(msg), { fatal: true });

export function verdict({ lo, hi }) {
  return hi < LIMIT ? "close enough" : lo > LIMIT ? "failed" : "unsettled";
}

// Wraps a post so that every request is logged, paced, and refused past the daily cap.
export function limited(post, log, { now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), cap = DAILY_CAP, gap = GAP_MS } = {}) {
  let last = 0;
  return async (...args) => {
    if (lines(log).filter((r) => now() - Date.parse(r.at) < DAY).length >= cap) throw fatal(`stopped at ${cap} requests in 24 hours, to stay inside the free tier`);
    const wait = last + gap - now();
    if (wait > 0) await sleep(wait);
    last = now();
    const rec = { at: new Date(last).toISOString(), status: "no response" };
    try {
      const res = await post(...args);
      rec.status = res.status;
      const quota = res.status === 429 ? JSON.stringify(res.json ?? "").match(/"quotaId":"([^"]+)"/g) : null;
      if (quota) rec.quota = quota;
      if (quota?.some((q) => /PerDay/i.test(q))) throw fatal("the daily quota is used up; run again tomorrow");
      return res;
    } finally {
      append(log, rec);
    }
  };
}

async function fetchPost(url, body, headers) {
  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(CONFIG.timeoutMs) });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

// One start of the runner. A receipt whose request failed counts one failure and ends this start;
// after GIVE_UP of them it is saved as an empty answer, which scores as five blanks.
export async function runJson({ dir = DIR, out = OUT, post = fetchPost, key, log, limits } = {}) {
  delete CONFIG.rows["cloud-transcript"];
  if (crypto.createHash("sha256").update(promptFor("cloud-json")).digest("hex") !== PROMPT) throw new Error("the prompt is not the first run's");
  fs.mkdirSync(path.join(out, "cloud-json"), { recursive: true });
  const file = path.join(out, "cloud-json", "predictions.jsonl"), failures = path.join(out, "failures.jsonl");
  try {
    await run({ dir, out, post: limited(post, path.join(out, "requests.jsonl"), limits), ...(key ? { key } : {}), ...(log ? { log } : {}) });
  } catch (err) {
    if (!/^request failed/.test(err.message)) throw err;
    const done = new Set(lines(file).map((r) => r.id));
    const id = fs.readdirSync(path.join(dir, "images")).sort().map((f) => f.replace(/\.[^.]+$/, "")).find((x) => !done.has(x));
    append(failures, { id, at: new Date().toISOString(), error: err.message });
    if (lines(failures).filter((f) => f.id === id).length >= GIVE_UP) append(file, { id, answer: "", model: CONFIG.model, promptSha256: PROMPT, unanswered: true });
    throw err;
  }
}

export async function models(file) {
  const all = [];
  let page = "";
  do {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000${page && `&pageToken=${encodeURIComponent(page)}`}`, { headers: { "x-goog-api-key": process.env[CONFIG.keyEnv] } });
    const json = await res.json();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${json?.error?.message}`);
    all.push(...json.models);
    page = json.nextPageToken ?? "";
  } while (page);
  const list = all.map((m) => ({ name: m.name, version: m.version, methods: m.supportedGenerationMethods }));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ at: new Date().toISOString(), models: list }, null, 1) + "\n");
  const m = list.find((x) => x.name === `models/${CONFIG.model}`);
  console.log(`${list.length} models. ${CONFIG.model}: ${m ? `${m.version}, ${m.methods.join(", ")}` : "MISSING"}`);
}

async function score(oldParser) {
  const split = JSON.parse(fs.readFileSync("data/cord/train_split.json", "utf8"));
  const want = Object.keys(split).filter((id) => split[id] === "dev").sort().join();
  const gold = readJsonl(path.join(DIR, "gold.jsonl"));
  const gemini = path.join(OUT, "cloud-json", "predictions.jsonl");
  const old = await import(pathToFileURL(path.resolve(oldParser)));
  const blank = Object.fromEntries(FIELDS.map((f) => [f, null]));
  const rows = {
    "on-device": loadRow(ONDEVICE),
    "gemini-json": loadRow(gemini),
    "earlier parser": Object.fromEntries(Object.entries(loadRow(ONDEVICE_512)).map(([id, r]) => [id, { answer: JSON.stringify(old.recordFromLines(r.transcripts[0]) ?? blank) }])),
  };
  for (const [name, ids] of [["gold", gold.map((g) => g.id)], ...Object.entries(rows).map(([n, r]) => [n, Object.keys(r)])]) {
    if (ids.sort().join() !== want) throw new Error(`${name}: not exactly the 300 receipts`);
  }
  const r = report(rows, gold, { gaps: [["on-device", "gemini-json"], ["earlier parser", "gemini-json"]], title: "CORD training receipts, held out from the current parser: " });
  const saved = readJsonl(gemini), g = r.json.gaps[0];
  const md = [r.md,
    `Verdict on the first gap: **${verdict(g)}** (unrounded interval ${g.lo} to ${g.hi}).`, "",
    `Requests sent: ${lines(path.join(OUT, "requests.jsonl")).length}. Unanswered receipts, scored as five blanks: ${saved.filter((x) => x.unanswered).map((x) => x.id).join(", ") || "none"}.`, ""].join("\n");
  fs.writeFileSync(path.join(OUT, "scores.md"), md);
  fs.writeFileSync(path.join(OUT, "scores.json"), JSON.stringify(r.json, null, 2) + "\n");
  console.log(md);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, arg] = process.argv.slice(2);
  const job = { models: () => models(arg), run: () => runJson(), score: () => score(arg) }[cmd];
  if (!job) { console.error("usage: node eval/gemini-train-dev.mjs models <out.json> | run | score <old record.js>"); process.exit(2); }
  job().catch((err) => { console.error(err.message); process.exit(1); });
}
