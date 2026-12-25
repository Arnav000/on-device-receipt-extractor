// Secondary, non-reproducible cloud rows: the same two frozen prompts as eval/cloud.mjs
// (eval/cloud-config.json), sent to a second cloud model through its maker's command-line tool.
// This is an agent with its own system prompt and no temperature control, not an API call,
// so its rows are never the headline (results/HOLDOUT_PLAN.md).
//
// node eval/second-model-cli.mjs --dir <receipt dir> --out <results folder> --model <model id> [--limit N] [--holdout]
//
// One `model-cli -p` process per receipt and row, single turn, no tools, no MCP servers, no
// settings files, no skills or slash commands, no saved session, started in an empty folder.
// The original image file is sent as a base64 image block on stdin (stream-json), after the
// prompt text, the same order eval/cloud.mjs uses. Output files match eval/cloud.mjs, so
// eval/score.mjs scores them like any other row. A process that fails without a result is
// tried again; an answer is never retried, and an error result (a usage limit, say) stops the run.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONFIG, promptFor } from "./cloud.mjs";
import { refuseHoldout } from "./score.mjs";

export function cliArgs(model) {
  return ["-p", "--model", model, "--tools", "", "--strict-mcp-config", "--setting-sources", "",
    "--disable-slash-commands", "--no-session-persistence",
    "--input-format", "stream-json", "--output-format", "stream-json", "--verbose"];
}

export function userMessage(row, imageBytes, mediaType) {
  return JSON.stringify({ type: "user", message: { role: "user", content: [
    { type: "text", text: promptFor(row) },
    { type: "image", source: { type: "base64", media_type: mediaType, data: Buffer.from(imageBytes).toString("base64") } },
  ] } }) + "\n";
}

// Reads the stream-json events of one run. Throws if the session had any tool or MCP server,
// or took more than one turn, because then it is not the row the plan describes.
export function readEvents(stdout) {
  const events = stdout.split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
  const init = events.find((e) => e.type === "system" && e.subtype === "init");
  const result = events.find((e) => e.type === "result");
  if (!init || !result) return null;
  if ((init.tools ?? []).length || (init.mcp_servers ?? []).length) throw new Error(`session had tools or MCP servers: ${JSON.stringify({ tools: init.tools, mcp: init.mcp_servers })}`);
  const served = [...new Set(events.filter((e) => e.type === "assistant").map((e) => e.message?.model).filter(Boolean))];
  return { init, result, served };
}

function runOnce(model, input, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.MODEL_CLI ?? "model-cli", cliArgs(model), { cwd, shell: false, windowsHide: true });
    let out = "", err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, out, err }));
    child.stdin.end(input);
  });
}

export async function run({ dir, out, model, limit = Infinity, log = console.log }) {
  if (!model) throw new Error("--model is required: name the exact model id");
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "second-model-cli-"));
  const images = fs.readdirSync(path.join(dir, "images")).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort().slice(0, limit);
  const command = ["model-cli", ...cliArgs(model).map((a) => (a === "" ? '""' : a))].join(" ");
  for (const row of Object.keys(CONFIG.rows)) {
    const file = path.join(out, row, "predictions.jsonl");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const saved = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)) : [];
    const promptSha256 = crypto.createHash("sha256").update(promptFor(row)).digest("hex");
    if (saved.some((s) => s.promptSha256 !== promptSha256 || s.model !== model)) throw new Error(`${file} holds answers from another prompt or model; a run never mixes them`);
    const done = new Set(saved.map((s) => s.id));
    for (const f of images) {
      const id = f.replace(/\.[^.]+$/, "");
      if (done.has(id)) continue;
      const bytes = fs.readFileSync(path.join(dir, "images", f));
      const input = userMessage(row, bytes, /\.png$/i.test(f) ? "image/png" : "image/jpeg");
      let parsed = null, attempts = 0, last = "";
      while (!parsed && attempts < 3) {
        attempts++;
        const { code, out: stdout, err } = await runOnce(model, input, cwd);
        parsed = readEvents(stdout);
        if (!parsed) last = `exit ${code}: ${err.slice(0, 300)}`;
      }
      if (!parsed) throw new Error(`${row} ${id}: no result after ${attempts} attempts (${last})`);
      const { init, result, served } = parsed;
      if (result.is_error || result.subtype !== "success") throw new Error(`${row} ${id}: error result, run stopped: ${JSON.stringify(result).slice(0, 400)}`);
      if (result.num_turns !== 1) throw new Error(`${row} ${id}: ${result.num_turns} turns, expected 1`);
      if (served.some((m) => m !== model)) throw new Error(`${row} ${id}: served by ${served.join(", ")}, not ${model}`);
      const text = typeof result.result === "string" ? result.result : "";
      const rec = CONFIG.rows[row].kind === "json" ? { id, answer: text } : { id, raw: [text] };
      fs.appendFileSync(file, JSON.stringify({ ...rec, model, servedModel: served, cliVersion: Object.entries(init).find(([k]) => k.endsWith("_version"))?.[1],
        command, promptSha256, usage: result.usage, costUSD: result.total_cost_usd, durationMs: result.duration_ms, attempts }) + "\n");
      log(`${row} ${id} (${served.join(",")}, $${result.total_cost_usd?.toFixed(4)} at list price, ${result.duration_ms} ms)`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const get = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
  const dir = get("--dir"), out = get("--out"), model = get("--model"), limit = get("--limit");
  if (!dir || !out || !model) {
    console.error("usage: node eval/second-model-cli.mjs --dir <receipt dir> --out <results folder> --model <model id> [--limit N] [--holdout]");
    process.exit(2);
  }
  refuseHoldout(dir, args.includes("--holdout"));
  run({ dir, out, model, limit: limit ? Number(limit) : Infinity }).catch((err) => { console.error(err.message); process.exit(1); });
}
