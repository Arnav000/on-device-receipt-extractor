// Local server for on-device batch runs (eval/ondevice.html). Serves the repository, lists the
// images of any receipt directory, and appends each receipt's result to a predictions file as it
// arrives, so a run that stops can resume where it left off.
//
// node eval/serve.mjs [--port 8123] [--holdout]
//
// data/cord/holdout/ is refused unless --holdout is given: the holdout is read once, in the run
// results/HOLDOUT_PLAN.md describes, and never by accident while the harness is being built.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isHoldoutPath } from "./guard.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const PORT = Number(args[args.indexOf("--port") + 1]) || 8123;
const ALLOW_HOLDOUT = args.includes("--holdout");

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".jsonl": "application/jsonl", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css" };

// A path inside the repository, or an error. Holdout paths are refused without --holdout.
export function resolveInside(rel, { allowHoldout = false } = {}) {
  const abs = path.resolve(ROOT, "." + path.sep + String(rel).replace(/^[/\\]+/, ""));
  const rel2 = path.relative(ROOT, abs);
  if (rel2.startsWith("..") || path.isAbsolute(rel2)) throw Object.assign(new Error("outside the repository"), { code: 403 });
  if (!allowHoldout && isHoldoutPath(abs)) throw Object.assign(new Error("holdout refused: start the server with --holdout for the one holdout run"), { code: 403 });
  return abs;
}

function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

// The receipts of a directory: every image in <dir>/images, by file name without extension.
function listReceipts(dir) {
  const images = path.join(resolveInside(dir, { allowHoldout: ALLOW_HOLDOUT }), "images");
  return fs.readdirSync(images).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort().map((f) => ({ id: f.replace(/\.[^.]+$/, ""), image: path.posix.join(dir, "images", f) }));
}

function predictionsPath(out, row) {
  if (!/^[\w.-]+$/.test(out) || !/^[\w.-]+$/.test(row)) throw Object.assign(new Error("bad out or row name"), { code: 400 });
  return resolveInside(path.posix.join("results", out, row, "predictions.jsonl"));
}

function doneIds(out, row) {
  const p = predictionsPath(out, row);
  if (!fs.existsSync(p)) return [];
  return fs.readFileSync(p, "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l).id);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/receipts") return send(res, 200, listReceipts(url.searchParams.get("dir")));
    if (url.pathname === "/api/done") return send(res, 200, doneIds(url.searchParams.get("out"), url.searchParams.get("row")));
    if (url.pathname === "/api/save" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { out, row, record } = JSON.parse(body);
      if (!record?.id) throw Object.assign(new Error("record without id"), { code: 400 });
      const p = predictionsPath(out, row);
      if (doneIds(out, row).includes(record.id)) throw Object.assign(new Error(`${record.id} already saved for ${row}`), { code: 409 });
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.appendFileSync(p, JSON.stringify(record) + "\n");
      console.log(`${out}/${row}: ${record.id}${record.error ? " ENGINE ERROR " + record.error : ""} (${record.ms ?? "?"} ms)`);
      return send(res, 200, { ok: true });
    }
    if (url.pathname === "/api/log" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      console.log("page:", body);
      return send(res, 200, { ok: true });
    }
    const file = resolveInside(decodeURIComponent(url.pathname), { allowHoldout: ALLOW_HOLDOUT });
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, { error: "not found" });
    return send(res, 200, fs.readFileSync(file), TYPES[path.extname(file)] ?? "application/octet-stream");
  } catch (err) {
    return send(res, err.code && Number.isInteger(err.code) ? err.code : 500, { error: err.message });
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, "127.0.0.1", () => console.log(`serving ${ROOT} on http://127.0.0.1:${PORT}${ALLOW_HOLDOUT ? " (holdout allowed)" : ""}`));
}
