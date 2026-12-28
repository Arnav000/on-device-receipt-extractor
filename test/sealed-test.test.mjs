import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { SETS, changedFiles, frozenFiles, gather, noVerdict, pageFailed, plannedIds, requireCut, requireExactly, requireModel } from "../eval/sealed-test.mjs";
import { PROMPT } from "../eval/gemini-train-dev.mjs";
import { CONFIG } from "../eval/cloud.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "sealed-"));
const write = (file, rows) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, rows.map((r) => JSON.stringify(r) + "\n").join("")); };

// A made-up set of three receipts with every answer in. change() edits the rows before they are written.
function madeUp(change = () => {}) {
  const dir = tmp(), ids = ["cord-train-0001", "cord-train-0002", "cord-train-0003"];
  const fields = { subtotal: null, tax: null, total: 5000, cash: null, change: null };
  const rows = {
    gold: ids.map((id) => ({ id, fields })),
    page: ids.map((id) => ({ id, raw: ["TOTAL 5,000"] })),
    cut: ids.map((id) => ({ id, tokens: 5, raw: ["TOTAL 5,000"] })),
    gemini: ids.map((id) => ({ id, answer: JSON.stringify(fields), model: CONFIG.model, promptSha256: PROMPT })),
  };
  change(rows);
  const f = { page: path.join(dir, "page.jsonl"), cut: path.join(dir, "cut.jsonl"), gemini: path.join(dir, "gemini.jsonl") };
  write(path.join(dir, "gold.jsonl"), rows.gold);
  for (const k of Object.keys(f)) write(f[k], rows[k]);
  return () => gather({ dir }, ids, f);
}

test("nothing is scored unless labels, page, cut transcripts and Gemini each hold every receipt once", () => {
  assert.equal(Object.keys(madeUp()().rows["on-device"]).length, 3);
  for (const k of ["gold", "page", "cut", "gemini"]) {
    assert.throws(madeUp((r) => r[k].pop()), /1 receipts missing/, `${k} missing`);
    assert.throws(madeUp((r) => r[k].push(r[k][0])), /1 repeated/, `${k} repeated`);
    assert.throws(madeUp((r) => { r[k][0] = { ...r[k][0], id: "cord-train-0999" }; }), /1 receipts missing, 1 not in the plan/, `${k} swapped`);
  }
});

test("an answer from another prompt or model, an engine error or a second reading stops the score", () => {
  assert.throws(madeUp((r) => { r.gemini[1].promptSha256 = "x"; }), /another model or prompt/);
  assert.throws(madeUp((r) => { r.gemini[1].model = "x"; }), /another model or prompt/);
  assert.throws(madeUp((r) => { r.page[1].raw.push("TOTAL 1"); }), /exactly one reading/);
  assert.throws(madeUp((r) => { r.page[1].error = "lost device"; }), /engine failure/);
});

test("the split has to give exactly the planned number of receipts", () => {
  assert.deepEqual(plannedIds({ b: "holdout", c: "dev", a: "holdout" }, { part: "holdout", count: 2 }), ["a", "b"]);
  assert.throws(() => plannedIds({ a: "holdout" }, { part: "holdout", count: 2 }), /1 receipts, not the planned 2/);
  const split = JSON.parse(fs.readFileSync(new URL("../data/cord/train_split.json", import.meta.url), "utf8"));
  const sealed = plannedIds(split, SETS.sealed), dev = plannedIds(split, SETS.rehearsal);
  assert.equal(sealed.length, 304);
  assert.ok(!sealed.some((id) => dev.includes(id)));
  assert.throws(() => requireExactly("page", dev, sealed), /304 receipts missing, 300 not in the plan/);
});

test("the earlier parser's transcripts are the page's own, and shorter only where they passed the limit", () => {
  const page = [{ id: "a", raw: ["one two three"] }];
  requireCut([{ id: "a", tokens: 512, raw: ["one two three"] }], page);
  requireCut([{ id: "a", tokens: 513, raw: ["one two"] }], page);
  requireCut([{ id: "a", tokens: 513, raw: ["one tw\uFFFD"] }], page);
  assert.throws(() => requireCut([{ id: "a", tokens: 513, raw: ["one two three"] }], page), /not the page's transcript/);
  assert.throws(() => requireCut([{ id: "a", tokens: 512, raw: ["one two"] }], page), /not the page's transcript/);
  assert.throws(() => requireCut([{ id: "a", tokens: 513, raw: ["two"] }], page), /not the page's transcript/);
  assert.throws(() => requireCut([{ id: "a", raw: ["one two three"] }], page), /no token count/);
});

test("a third engine failure makes a receipt blank, and an answer is never replaced", () => {
  const dir = tmp(), file = path.join(dir, "canvas1", "p.jsonl"), log = path.join(dir, "failures.jsonl");
  assert.equal(pageFailed(file, log, "a", ["a", "b"]), 1);
  assert.equal(pageFailed(file, log, "b", ["a", "b"]), 1);
  assert.equal(pageFailed(file, log, "a", ["a", "b"]), 2);
  assert.ok(!fs.existsSync(file));
  assert.equal(pageFailed(file, log, "a", ["a", "b"]), 3);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), { id: "a", row: "canvas1", raw: [""], unanswered: true });
  assert.throws(() => pageFailed(file, log, "a", ["a", "b"]), /never replaced/);
  assert.throws(() => pageFailed(file, log, "c", ["a", "b"]), /not in the plan/);
});

test("there is no verdict after seven days or when the weights moved", () => {
  const at = (day) => ({ at: new Date(Date.UTC(2027, 0, 1) + day * 864e5).toISOString() });
  const good = { sha: "aea46198ffff" };
  assert.equal(noVerdict({ requests: [at(0), at(7)], weights: [good, good] }), null);
  assert.match(noVerdict({ requests: [at(7.01), at(0)], weights: [good, good] }), /seven days/);
  assert.match(noVerdict({ requests: [at(0)], weights: [good, { sha: "bbbb" }] }), /weights/);
});

test("the cloud run needs the plan's model in the API's list", () => {
  const m = { name: `models/${CONFIG.model}`, methods: ["generateContent"] };
  assert.equal(requireModel([m]), m);
  assert.throws(() => requireModel([]), /doesn't list/);
  assert.throws(() => requireModel([{ ...m, methods: ["embedContent"] }]), /doesn't list/);
});

test("the frozen files are read from the plan, and a change on disk or in the commit is caught", () => {
  const plan = "# P\n## What is frozen\n| File | Blob | |\n| --- | --- | --- |\n| `src/record.js` | `aaa` | x |\n| `b.js`, `c.js` | `bbb`, `ccc` | y |\n\n## Next\n| `d.js` | `ddd` |\n";
  const frozen = frozenFiles(plan);
  assert.deepEqual(frozen, [["src/record.js", "aaa"], ["b.js", "bbb"], ["c.js", "ccc"]]);
  const blobs = { "src/record.js": ["aaa1", "aaa1"], "b.js": ["zzz", "bbb1"], "c.js": ["ccc1", "zzz"] };
  assert.deepEqual(changedFiles(frozen, (file) => blobs[file]), ["b.js", "c.js"]);
  assert.throws(() => frozenFiles("# no table"), /names no parser/);
  const real = Object.fromEntries(frozenFiles(fs.readFileSync(new URL("../results/CORD_FINAL_PLAN.md", import.meta.url), "utf8")));
  assert.equal(real["src/record.js"], "241cb2c");
  assert.equal(real["data/cord/train_split.json"], "0c517a2");
});

test("the sealed set is refused without --holdout, and a rehearsal can't send or overwrite", () => {
  const script = path.join(import.meta.dirname, "..", "eval", "sealed-test.mjs");
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8", cwd: path.join(import.meta.dirname, "..") });
  for (const cmd of ["check", "record", "gemini", "page-failed", "score"]) assert.match(run(cmd, "sealed").stderr, /holdout refused/);
  for (const cmd of ["record", "gemini", "page-failed"]) assert.match(run(cmd, "rehearsal").stderr, /only checks and scores/);
  assert.match(run("score", "rehearsal").stderr, /needs --to/);
});
