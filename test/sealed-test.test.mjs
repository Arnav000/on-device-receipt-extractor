import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { SETS, alone, changedFiles, frozenFiles, gather, geminiFailed, noVerdict, pageFailed, plannedIds, record, requireCut, requireExactly, requireInTime, requireModel, requireWhole, score } from "../eval/sealed-test.mjs";
import { PROMPT, limited, runJson } from "../eval/gemini-train-dev.mjs";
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
  for (const cmd of ["ready", "check", "record", "gemini", "gemini-failed", "page-failed", "score"]) assert.match(run(cmd, "sealed").stderr, /holdout refused/);
  for (const cmd of ["ready", "record", "gemini", "gemini-failed", "page-failed"]) assert.match(run(cmd, "rehearsal").stderr, /only checks and scores/);
  assert.match(run("score", "rehearsal").stderr, /needs --to/);
});

const VERSION = "3.5-flash-lite-07-2026", SHA = "aea46198ffff";
const listed = (version = VERSION) => ({ models: [{ name: `models/${CONFIG.model}`, version, methods: ["generateContent"] }] });

// Ten made-up receipts, every answer in: the page misses the total on two, Gemini on none, the earlier parser on five.
function finished(change = () => {}) {
  const dir = tmp(), out = path.join(dir, "out"), want = Array.from({ length: 10 }, (_, i) => `cord-train-${String(i).padStart(4, "0")}`);
  const fields = { subtotal: null, tax: null, total: 5000, cash: null, change: null };
  const s = {
    page: want.map((id, i) => ({ id, raw: [i < 2 ? "" : "TOTAL 5,000"] })),
    gemini: want.map((id) => ({ id, answer: JSON.stringify(fields), model: CONFIG.model, promptSha256: PROMPT })),
    requests: [{ at: "2027-01-01T00:00:00Z", status: 200 }], sha: SHA, version: VERSION,
  };
  change(s);
  write(path.join(dir, "gold.jsonl"), want.map((id) => ({ id, fields })));
  write(path.join(out, "canvas1", "predictions.jsonl"), s.page);
  write(path.join(out, "first512", "predictions.jsonl"), s.page.map((r) => ({ id: r.id, tokens: 5, raw: r.raw })));
  write(path.join(out, "gemini", "cloud-json", "predictions.jsonl"), s.gemini);
  write(path.join(out, "gemini", "requests.jsonl"), s.requests);
  for (const when of ["before", "after"]) {
    write(path.join(out, `weights-${when}.json`), [{ sha: when === "after" ? s.sha : SHA }]);
    write(path.join(out, "gemini", `models-${when}.json`), [listed(when === "after" ? s.version : VERSION)]);
  }
  let n = 0;
  const parser = async () => ({ recordFromLines: (t) => (t && n++ >= 3 ? fields : null) });
  let frozen = 0;
  const run = (opts) => score({ part: "holdout", dir, out, title: "made up: " }, { want, parser, B: 400, log: () => {}, frozen: () => { frozen++; }, ...opts });
  return { out, run, frozen: () => frozen, json: () => JSON.parse(fs.readFileSync(path.join(out, "scores.json"), "utf8")), md: () => fs.readFileSync(path.join(out, "scores.md"), "utf8") };
}

test("the score's verdict comes from Gemini minus the page, and is worked out once", async () => {
  const t = finished();
  await t.run();
  const { gaps, verdict, noVerdict: none } = t.json();
  assert.deepEqual([gaps[0].cloud, gaps[0].onDevice, gaps[0].points], ["gemini-json", "on-device", 4]); // 2 of 50 fields
  assert.equal(gaps[1].points, 10);
  assert.equal(none, null);
  assert.equal(verdict, "unsettled"); // the second gap's interval would say failed or unsettled, the reversed one close enough
  assert.ok(gaps[0].lo < 2 && gaps[0].hi > 2);
  assert.deepEqual(t.json().flips, { fixed: 3, broken: 0 });
  assert.equal(t.frozen(), 1);
  assert.doesNotMatch(t.md(), /changed model/);
  await assert.rejects(t.run(), /already has a score/);
  await assert.rejects(finished().run({ to: tmp() }), /one place/);
  await assert.rejects(finished().run({ frozen: () => { throw new Error("not as frozen"); } }), /not as frozen/);
});

test("a page level with Gemini is close enough while the earlier parser is far behind", async () => {
  const t = finished((s) => s.page.forEach((r) => { r.raw = ["TOTAL 5,000"]; }));
  await t.run();
  assert.equal(t.json().verdict, "close enough");
  assert.equal(t.json().gaps[1].points, 6);
});

test("moved weights give no verdict, a changed model is said, and missing records stop the score unwritten", async () => {
  const moved = finished((s) => { s.sha = "bbbb"; });
  await moved.run();
  assert.equal(moved.json().verdict, null);
  assert.match(moved.md(), /No verdict: the model's weights/);
  const other = finished((s) => { s.version = "x"; });
  await other.run();
  assert.match(other.md(), /changed model/);
  const missing = finished();
  fs.rmSync(path.join(missing.out, "weights-after.json"));
  await assert.rejects(missing.run(), /weights-after.json is missing/);
  assert.ok(!fs.existsSync(path.join(missing.out, "scores.json")));
});

test("record before needs the planned weights and model, and comes before any answer; after needs every answer", async () => {
  const set = { part: "holdout", out: path.join(tmp(), "out") };
  const list = (body) => async (file) => write(file, [body]);
  const ok = { sha: async () => SHA, list: list(listed()), want: () => ["a"] };
  await assert.rejects(record(set, "before", { ...ok, sha: async () => "bbbbbbbbb" }), /not the planned/);
  await assert.rejects(record(set, "before", { ...ok, list: list({ models: [] }) }), /doesn't list/);
  await record(set, "before", ok);
  await assert.rejects(record(set, "before", ok), /already saved/);
  await assert.rejects(record(set, "after", ok), /1 receipts missing/);
  const late = { part: "holdout", out: path.join(tmp(), "out") };
  write(path.join(late.out, "canvas1", "predictions.jsonl"), [{ id: "a" }]);
  await assert.rejects(record(late, "before", ok), /too late/);
});

test("half a saved line is named instead of being built on", () => {
  const file = path.join(tmp(), "x.jsonl");
  requireWhole(file);
  for (const [text, line] of [['{"a":1}\n{"a"', 2], ['{"a"\n{"a":1}\n', 1]]) {
    fs.writeFileSync(file, text);
    assert.throws(() => requireWhole(file), new RegExp(`line ${line} is incomplete`));
  }
  fs.writeFileSync(file, '{"a":1}\n{"a":2}');
  assert.throws(() => requireWhole(file), /line 2 is complete.*delete nothing/);
  fs.writeFileSync(file, '{"a":1}\r\n{"a":2}\n');
  requireWhole(file);
});

test("only one Gemini start runs at a time, and a killed one doesn't block the next", async () => {
  const lock = path.join(tmp(), "gemini", "running.lock");
  await alone(lock, async () => { await assert.rejects(alone(lock, () => {}), /already running/); });
  assert.ok(!fs.existsSync(lock));
  await assert.rejects(alone(lock, async () => { throw new Error("stopped"); }), /stopped/);
  fs.writeFileSync(lock, "123");
  assert.equal(await alone(lock, () => 7, () => false), 7);
});

test("the cloud run is refused once seven days have passed since its first request", () => {
  const at = Date.UTC(2027, 0, 1), requests = [{ at: new Date(at).toISOString() }];
  requireInTime([], at);
  requireInTime(requests, at + 7 * 864e5);
  assert.throws(() => requireInTime(requests, at + 7.01 * 864e5), /no verdict/);
});

// The frozen runner behind a stand-in for the API, on two made-up images.
function runner() {
  const dir = tmp(), out = path.join(dir, "gemini");
  fs.mkdirSync(path.join(dir, "images"));
  for (const id of ["a", "b"]) fs.writeFileSync(path.join(dir, "images", `${id}.png`), "x");
  const f = { gemini: path.join(out, "cloud-json", "predictions.jsonl"), requests: path.join(out, "requests.jsonl"), geminiFailures: path.join(out, "failures.jsonl") };
  const good = { status: 200, json: { candidates: [{ content: { parts: [{ text: "{}" }] }, finishReason: "STOP" }] } };
  const start = (post) => runJson({ dir, out, post, key: "made-up", log: () => {}, limits: { gap: 0, sleep: async () => {} } });
  const saved = () => (fs.existsSync(f.gemini) ? fs.readFileSync(f.gemini, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : []);
  return { f, good, start, saved };
}

test("an image Gemini rejects is counted by hand, blank after three starts, and the run goes on", async () => {
  const { f, good, start, saved } = runner();
  let sent = 0;
  const post = async () => (sent++ < 3 ? { status: 400, json: { error: { message: "Unable to process input image" } } } : good);
  assert.throws(() => geminiFailed(f, ["a", "b"]), /not a rejected image/);
  for (const n of [1, 2, 3]) {
    await new Promise((r) => setTimeout(r, 5)); // requests are told apart by their time, to the millisecond
    await assert.rejects(start(post));
    assert.equal(saved().length, 0);
    assert.deepEqual(geminiFailed(f, ["a", "b"]), { id: "a", n });
    if (n < 3) assert.throws(() => geminiFailed(f, ["a", "b"]), /already counted/);
  }
  await start(post);
  assert.deepEqual(saved().map((r) => [r.id, r.unanswered ?? false]), [["a", true], ["b", false]]);
  assert.throws(() => geminiFailed(f, ["a", "b"]), /every receipt has an answer/);
});

test("an image rejected as too large counts like a 400, and a refused key, missing model or quota never does", () => {
  for (const [status, counts] of [[413, true], [415, true], [401, false], [403, false], [404, false], [429, false], [500, false], [200, false], ["no response", false]]) {
    const { f } = runner();
    write(f.requests, [{ at: "2027-01-01T00:00:00Z", status }]);
    if (counts) assert.deepEqual(geminiFailed(f, ["a", "b"]), { id: "a", n: 1 });
    else assert.throws(() => geminiFailed(f, ["a", "b"]), /not a rejected image/, String(status));
  }
});

test("requests are 4.5 seconds apart", async () => {
  const waits = [], post = limited(async () => ({ status: 200 }), path.join(tmp(), "r.jsonl"), { now: () => 1e12, sleep: async (ms) => { waits.push(ms); } });
  await post(); await post();
  assert.deepEqual(waits, [4500]);
});
