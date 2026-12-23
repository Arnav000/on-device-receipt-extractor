// Cloud baseline, both rows from the same images in one pass (results/HOLDOUT_PLAN.md):
//   cloud-json:       the model gets the image and the schema and answers as JSON (the headline)
//   cloud-transcript: the model transcribes; src/record.js reads the fields
// Prompts, model and settings come from eval/cloud-config.json, which is committed before any run.
// The original image files are sent, never a downscaled copy.
//
// node eval/cloud.mjs --dir <receipt dir> --out <results folder> [--holdout]
//
// Writes <out>/cloud-json/predictions.jsonl ({"id", "answer"}) and
// <out>/cloud-transcript/predictions.jsonl ({"id", "raw": [transcript]}), one line per receipt as
// it returns, so a stopped run resumes. Score them with eval/score.mjs like any other row.
// A failed request (network error, timeout, HTTP 429 or 5xx) is sent again; an answer is never
// retried, however bad. The API key is read from the environment and never written anywhere.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { refuseHoldout } from "./score.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, "eval", "cloud-config.json"), "utf8"));
const SCHEMA = fs.readFileSync(path.join(ROOT, "schema", "receipt.schema.json"), "utf8").trim();

export function promptFor(row) {
  return CONFIG.rows[row].prompt.replace("{schema}", SCHEMA);
}

export function requestBody(row, imageBytes, mimeType) {
  return {
    contents: [{ parts: [
      { text: promptFor(row) },
      { inlineData: { mimeType, data: Buffer.from(imageBytes).toString("base64") }, mediaResolution: { level: CONFIG.mediaResolution } },
    ] }],
    generationConfig: { temperature: CONFIG.temperature, ...(CONFIG.rows[row].kind === "json" ? { responseMimeType: "application/json" } : {}) },
  };
}

// The text of a generateContent response, or null when it has none (a blocked or empty answer,
// which scores as unusable, not as a failed request).
export function answerText(response) {
  const parts = response?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;
  const text = parts.filter((p) => typeof p.text === "string" && !p.thought).map((p) => p.text).join("");
  return text === "" ? null : text;
}

const retryable = (status) => status === 429 || status >= 500;

// post(url, body, headers) -> { status, json }. Injected so the runner can be tested offline.
export async function ask(row, imageBytes, mimeType, { post, key, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const url = CONFIG.endpoint.replace("{model}", CONFIG.model);
  let lastError;
  for (let attempt = 1; attempt <= CONFIG.maxAttempts; attempt++) {
    try {
      const { status, json } = await post(url, requestBody(row, imageBytes, mimeType), { "x-goog-api-key": key, "content-type": "application/json" });
      // A 200 whose body could not be read (a timeout mid-body, not JSON) is a failed request, not an answer.
      if (status === 200 && json !== null) return { text: answerText(json), usage: json?.usageMetadata ?? null, attempts: attempt };
      if (status === 200) { lastError = new Error("HTTP 200 with an unreadable body"); await sleep(Math.min(60000, 2000 * 2 ** (attempt - 1))); continue; }
      if (!retryable(status)) throw Object.assign(new Error(`HTTP ${status}: ${JSON.stringify(json).slice(0, 300)}`), { fatal: true });
      lastError = new Error(`HTTP ${status}`);
    } catch (err) {
      if (err.fatal) throw err;
      lastError = err;
    }
    await sleep(Math.min(60000, 2000 * 2 ** (attempt - 1)));
  }
  throw new Error(`request failed ${CONFIG.maxAttempts} times: ${lastError?.message}`);
}

async function fetchPost(url, body, headers) {
  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(CONFIG.timeoutMs) });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

export async function run({ dir, out, post = fetchPost, key = process.env[CONFIG.keyEnv], log = console.log }) {
  if (!CONFIG.model) throw new Error("eval/cloud-config.json names no model: set it, commit it, then run");
  if (!key) throw new Error(`no API key in ${CONFIG.keyEnv}`);
  const images = fs.readdirSync(path.join(dir, "images")).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort();
  for (const row of Object.keys(CONFIG.rows)) {
    const file = path.join(out, row, "predictions.jsonl");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const saved = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)) : [];
    const hash = crypto.createHash("sha256").update(promptFor(row)).digest("hex");
    if (saved.some((s) => s.promptSha256 !== hash || s.model !== CONFIG.model)) throw new Error(`${file} holds answers from another prompt or model; a run never mixes them`);
    const done = new Set(saved.map((s) => s.id));
    for (const f of images) {
      const id = f.replace(/\.[^.]+$/, "");
      if (done.has(id)) continue;
      const bytes = fs.readFileSync(path.join(dir, "images", f));
      const mime = /\.png$/i.test(f) ? "image/png" : "image/jpeg";
      const { text, usage, attempts } = await ask(row, bytes, mime, { post, key });
      const rec = CONFIG.rows[row].kind === "json" ? { id, answer: text ?? "" } : { id, raw: [text ?? ""] };
      // The prompt's hash, so a later edit to the config or the schema shows in the saved answers.
      const promptSha256 = crypto.createHash("sha256").update(promptFor(row)).digest("hex");
      fs.appendFileSync(file, JSON.stringify({ ...rec, model: CONFIG.model, promptSha256, temperature: CONFIG.temperature, mediaResolution: CONFIG.mediaResolution, usage, attempts }) + "\n");
      log(`${row} ${id} (${attempts} attempt${attempts > 1 ? "s" : ""})`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const get = (k) => args[args.indexOf(k) + 1];
  const dir = get("--dir"), out = get("--out");
  if (!dir || !out || args.indexOf("--dir") < 0 || args.indexOf("--out") < 0) {
    console.error("usage: node eval/cloud.mjs --dir <receipt dir> --out <results folder> [--holdout]");
    process.exit(2);
  }
  refuseHoldout(dir, args.includes("--holdout"));
  run({ dir, out }).catch((err) => { console.error(err.message); process.exit(1); });
}
