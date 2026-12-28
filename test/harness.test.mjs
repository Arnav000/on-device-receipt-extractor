import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { normalizeAmount, FIELDS } from "../src/record.js";
import { resizeBicubic, processorSize, cappedSize } from "../eval/bicubic.js";
import { SIGNALS, parseJsonAnswer, scoreRows, categorise, readAnswer, CATEGORIES, reviewPoint, bootstrapDraws, interval, accuracy, ece, allBlankRow } from "../eval/metrics.mjs";
import { accuracyAtReviewShares } from "../eval/curve.mjs";
import { refuseHoldout, report } from "../eval/score.mjs";
import { resolveInside } from "../eval/serve.mjs";
import { ask, answerText, requestBody } from "../eval/cloud.mjs";
import { cliArgs, userMessage, readEvents } from "../eval/second-model-cli.mjs";

const blank = Object.fromEntries(FIELDS.map((f) => [f, null]));

test("a JSON number scores as the same amount printed as text", () => {
  assert.equal(normalizeAmount(1234.56), normalizeAmount("1234.56"));
  assert.equal(normalizeAmount(-1500), normalizeAmount("-1500"));
  assert.equal(normalizeAmount(1234.56), 1234);
  assert.equal(normalizeAmount(0), 0);
  assert.equal(normalizeAmount(NaN), null);
});

test("the bicubic port gives Pillow's bytes exactly", () => {
  const fx = JSON.parse(fs.readFileSync(new URL("./fixtures/bicubic-pillow.json", import.meta.url)));
  const input = Buffer.from(fx.input, "base64");
  for (const o of fx.outputs) {
    const out = resizeBicubic(input, fx.width, fx.height, 3, o.width, o.height);
    assert.deepEqual(Buffer.from(out), Buffer.from(o.data, "base64"), `${o.width}x${o.height}`);
  }
});

test("sizes: the shipped cap, then the processor's multiples of 28", () => {
  assert.deepEqual(cappedSize(864, 1296), [576, 864]);
  assert.deepEqual(cappedSize(400, 300), [400, 300]);
  // validation 0000 in the browser: 864x1296 capped to 576x864, which the processor makes 588x868.
  assert.deepEqual(processorSize(576, 864), [588, 868]);
  assert.deepEqual(processorSize(2304, 4096), [1624, 2912]);
  for (const [pw, ph] of [processorSize(576, 864), processorSize(2304, 4096), processorSize(300, 40)]) {
    assert.equal(pw % 28, 0);
    assert.equal(ph % 28, 0);
    assert.ok(2 * pw * ph <= 9633792);
  }
});

test("a cloud JSON answer parses with or without a code fence, and nothing else is repaired", () => {
  assert.deepEqual(parseJsonAnswer('{"total": 45000, "cash": "50.000"}'), { ...blank, total: 45000, cash: 50000 });
  assert.deepEqual(parseJsonAnswer('```json\n{"total": 1}\n```'), { ...blank, total: 1 });
  assert.equal(parseJsonAnswer("The total is 45000"), null);
  assert.equal(parseJsonAnswer("[1, 2]"), null);
  assert.equal(parseJsonAnswer('Here: {"total": 1}'), null);
  assert.equal(parseJsonAnswer(null), null);
});

const tx = (text) => ({ transcripts: [text] });
const cat = (field, gold, answer, refs = []) => categorise(field, { ...blank, ...gold }, readAnswer(answer), refs);

test("each taxonomy category on a constructed receipt", () => {
  assert.equal(cat("total", { total: 100 }, tx("no amounts here")).category, "unusable answer");
  assert.equal(cat("total", { total: 100 }, { answer: "not json" }).category, "unusable answer");
  assert.equal(cat("tax", {}, { answer: '{"tax": 0}' }).category, "invented value: zero");
  assert.equal(cat("tax", { total: 5000 }, { answer: '{"tax": 700}' }, ["SERVICE 700"]).category, "invented value: misattributed");
  assert.equal(cat("tax", { total: 5000 }, { answer: '{"tax": 700}' }, ["SERVICE 900"]).category, "invented value: not found in any transcript");
  assert.equal(cat("tax", { total: 5500, tax: 500 }, tx("TOTAL 5,500\nPAJEK 500")).category, "missed label");
  assert.equal(cat("change", { total: 5500, change: 0 }, tx("TOTAL 5,500\nSISA 0")).category, "missed label");
  assert.equal(cat("subtotal", { total: 5500, subtotal: 5500 }, tx("1 NASI 5,500\nTOTAL 5,500")).category, "missed label or item line (ambiguous)");
  assert.equal(cat("tax", { total: 5500, tax: 500 }, tx("TOTAL 5,500")).category, "never transcribed");
  assert.equal(cat("tax", { total: 5500, tax: 500 }, { answer: '{"total": 5500}' }).category, "blank, no transcript");
  assert.equal(cat("total", { total: 5500, cash: 6000 }, tx("TOTAL 6,000")).category, "copied value");
  assert.equal(cat("total", { total: 5500 }, tx("TOTAL 5,800")).category, "wrong value");
});

test("a line the parser gave to the wrong field counts as a missed label, a correct repeat does not", () => {
  // SUB. TOTAL read as the total: the subtotal's amount sits on a line that filled the wrong field.
  assert.equal(cat("subtotal", { subtotal: 1000, total: 1100 }, tx("SUBTOT. TOTAL 1,000\nGRAND 1,100")).category, "missed label");
  // Cash equal to a correctly read total, cash line never transcribed.
  assert.equal(cat("cash", { total: 1000, cash: 1000 }, tx("TOTAL 1,000")).category, "never transcribed");
});

test("every wrong field gets exactly one category, on random answers", () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const amounts = [null, 0, 500, 1000, 1500, 2000];
  const pick = () => amounts[Math.floor(rand() * amounts.length)];
  for (let i = 0; i < 2000; i++) {
    const gold = Object.fromEntries(FIELDS.map((f) => [f, pick()]));
    const pred = Object.fromEntries(FIELDS.map((f) => [f, pick()]));
    const lines = FIELDS.filter((f) => pred[f] !== null).map((f) => `${f.toUpperCase()} ${pred[f]}`);
    if (rand() < 0.5) lines.push(`OTHER ${pick() ?? 300}`);
    const answers = [tx(lines.join("\n")), { answer: JSON.stringify(pred) }, { answer: "garbage" }];
    for (const a of answers) for (const f of FIELDS) {
      const r = categorise(f, gold, readAnswer(a), lines);
      const wrong = (readAnswer(a).record?.[f] ?? null) !== gold[f];
      assert.equal(r === null, !wrong);
      if (r) assert.ok(CATEGORIES.includes(r.category));
    }
  }
});

test("a row must answer exactly the gold receipts", () => {
  const gold = [{ id: "a", fields: blank }, { id: "b", fields: blank }];
  assert.throws(() => scoreRows({ r: { a: tx("TOTAL 1,000") } }, gold), /unanswered/);
  assert.throws(() => scoreRows({ r: { a: tx("TOTAL 1,000"), b: tx("TOTAL 1,000"), c: tx("TOTAL 1,000") } }, gold), /without gold/);
});

test("the review point matches the committed curve, ties included", () => {
  let seed = 3;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let t = 0; t < 200; t++) {
    const docs = Array.from({ length: 1 + Math.floor(rand() * 30) }, () => {
      const fields = FIELDS.map(() => ({ correct: rand() < 0.8, confidence: [0, 0.5, 1][Math.floor(rand() * 3)] }));
      return { fields, docConfidence: Math.min(...fields.map((x) => x.confidence)) };
    });
    for (const share of [0, 0.05, 0.1, 0.2, 0.5]) {
      const mine = reviewPoint(docs, share).accuracy;
      const theirs = accuracyAtReviewShares(docs, [share])[0].fieldAccuracy;
      if (theirs === null) assert.equal(mine, null);
      else assert.ok(Math.abs(mine - theirs) < 1e-12);
    }
  }
});

test("the bootstrap is reproducible, resamples receipts, and pairs rows", () => {
  const gold = Array.from({ length: 40 }, (_, i) => ({ id: `r${i}`, fields: { ...blank, total: 1000 } }));
  const row = Object.fromEntries(gold.map((g, i) => [g.id, tx(i % 5 === 0 ? "TOTAL 2,000" : "TOTAL 1,000")]));
  const scored = scoreRows({ a: row, b: row }, gold);
  const draws = bootstrapDraws(40, 500, 1);
  const again = bootstrapDraws(40, 500, 1);
  assert.deepEqual(draws[17], again[17]);
  const acc = interval(scored, draws, (s) => accuracy(s.a));
  assert.ok(acc.lo <= acc.point && acc.point <= acc.hi && acc.lo < acc.hi);
  const gap = interval(scored, draws, (s) => accuracy(s.b) - accuracy(s.a));
  assert.deepEqual([gap.point, gap.lo, gap.hi], [0, 0, 0]);
  assert.ok(ece(scored.a) >= 0);
});

test("the report keeps the floor, marks review past the flagged receipts, and gives a gap with no verdict", () => {
  const gold = Array.from({ length: 20 }, (_, i) => ({ id: `r${i}`, fields: { ...blank, total: 1000, tax: i < 4 ? 100 : null } }));
  const onDevice = Object.fromEntries(gold.map((g, i) => [g.id, tx("TOTAL 1,000\nVISA 1,000" + (i < 2 ? "\nPAJEK 100" : i < 4 ? "\nTAX 100" : ""))]));
  const cloud = Object.fromEntries(gold.map((g, i) => [g.id, { answer: JSON.stringify({ total: 1000, tax: i < 4 ? 100 : null }) }]));
  const r = report({ ondevice: onDevice, cloud }, gold, { gaps: [["ondevice", "cloud"]], B: 300 });
  assert.ok(r.md.includes("all blank (floor)"));
  assert.equal(r.json.rows.ondevice.flaggedReceipts, 2);
  assert.equal(r.json.rows.ondevice.curve.find((c) => c.share === 0.1).randomSelection, false);
  assert.equal(r.json.rows.ondevice.curve.find((c) => c.share === 0.2).randomSelection, true);
  assert.equal(r.json.rows.ondevice.categories["missed label"], 2);
  assert.equal(r.json.rows.cloud.curve, undefined);
  assert.equal(r.json.gaps[0].points, 2);
  assert.deepEqual(Object.keys(r.json.gaps[0]), ["onDevice", "cloud", "points", "lo", "hi"]);
  assert.doesNotMatch(r.md, /competitive|settle|too close|costs/);
});

test("the holdout is refused unless asked for", () => {
  assert.throws(() => refuseHoldout("data/cord/holdout", false), /holdout refused/);
  assert.throws(() => refuseHoldout("data/cord/holdout/gold.jsonl", false), /holdout refused/);
  assert.doesNotThrow(() => refuseHoldout("data/cord/validation", false));
  assert.throws(() => resolveInside("/data/cord/holdout/images/x.png"), /holdout refused/);
  assert.throws(() => resolveInside("/../outside.txt"), /outside the repository/);
  assert.doesNotThrow(() => resolveInside("/data/cord/validation/gold.jsonl"));
});

test("cloud: the original bytes are sent, failed requests retry, answers never do", async () => {
  const bytes = Buffer.from([137, 80, 78, 71, 1, 2, 3]);
  const body = requestBody("cloud-json", bytes, "image/png");
  assert.equal(Buffer.from(body.contents[0].parts[1].inlineData.data, "base64").compare(bytes), 0);
  assert.ok(body.contents[0].parts[0].text.includes('"subtotal"'));
  assert.equal(body.generationConfig.responseMimeType, "application/json");
  assert.equal(requestBody("cloud-transcript", bytes, "image/png").generationConfig.responseMimeType, undefined);
  const ok = { candidates: [{ content: { parts: [{ text: "not json at all" }] } }] };
  const replies = [{ status: 429, json: {} }, { status: 503, json: {} }, { status: 200, json: ok }];
  let calls = 0;
  const post = async () => replies[calls++];
  const r = await ask("cloud-json", bytes, "image/png", { post, key: "k", sleep: async () => {} });
  assert.equal(r.text, "not json at all");
  assert.equal(r.attempts, 3);
  calls = 0;
  await assert.rejects(ask("cloud-json", bytes, "image/png", { post: async () => ({ status: 400, json: { error: "bad" } }), key: "k", sleep: async () => {} }), /HTTP 400/);
  assert.equal(answerText({ candidates: [{ content: { parts: [{ text: "a", thought: true }, { text: "b" }] } }] }), "b");
  assert.equal(answerText({}), null);
});

test("an unknown subtotal label above the first known label is a missed label when it totals the lines above", () => {
  // Without a tax line the parser leaves the subtotal unread; with one it reads it by the sum.
  assert.equal(cat("subtotal", { subtotal: 50000, total: 55000 }, tx("NASI 30,000\nTEH 20,000\nJUMLAH 50,000\nSERVICE 5,000\nTOTAL 55,000")).category, "missed label");
  // One item whose price equals the subtotal stays ambiguous: nothing above it to total.
  assert.equal(cat("subtotal", { subtotal: 41000, total: 41000 }, tx("1 BBQ Chicken 41,000\nTotal 41,000")).category, "missed label or item line (ambiguous)");
});

test("a JSON number grouped with dots scores as the printed amount; arrays and objects are blank", () => {
  assert.deepEqual(parseJsonAnswer('{"total": 50.000, "cash": [5], "change": {"a": 1}}'), { ...blank, total: 50000 });
  assert.equal(parseJsonAnswer('{"tax": 1.5}').tax, 1);
});

test("the holdout guard is not fooled by case, trailing dots or a relative detour", () => {
  for (const p of ["Data/CORD/Holdout/gold.jsonl", "data/cord/holdout./gold.jsonl", "data/cord/test/../holdout"]) assert.throws(() => refuseHoldout(p, false), /holdout refused/, p);
  assert.doesNotThrow(() => refuseHoldout("data/cord/holdouts", false));
});

test("cloud: a 200 with an unreadable body is retried as a failed request", async () => {
  const ok = { candidates: [{ content: { parts: [{ text: "{}" }] } }] };
  const replies = [{ status: 200, json: null }, { status: 200, json: ok }];
  let calls = 0;
  const r = await ask("cloud-json", Buffer.from([1]), "image/png", { post: async () => replies[calls++], key: "k", sleep: async () => {} });
  assert.equal(r.attempts, 2);
});

test("agreement as a tie-break never moves a field across a committed confidence level", () => {
  const tb = SIGNALS["committed, agreement breaks ties"];
  for (const committed of [0, 0.5, 1]) for (const agreement of [0, 1 / 3, 2 / 3, 1]) {
    const v = tb({ fields: { total: { confidence: committed, agreement } } }, "total");
    assert.ok(v <= committed && v > committed - 0.001 - 1e-12 && (committed > 0 || v === 0));
  }
});

test("review round two: an item's own line total is not a label, and only the wrong field's line counts", () => {
  assert.equal(cat("subtotal", { subtotal: 50000, total: 50000 }, tx("1 NASI GORENG\n@50,000\n50,000\nTOTAL 50,000")).category, "missed label or item line (ambiguous)");
  assert.equal(cat("total", { subtotal: 500000, total: 500000, cash: 500000, change: 0 }, tx("TABLE 12\n1 x 500,000\n500,000\nCASH 500,000\nCHANGE 0")).category, "missed label or item line (ambiguous)");
  // A correct CASH line repeating the total does not make the dropped TOTAL line a missed label.
  assert.equal(cat("total", { total: 55000, cash: 55000, change: 0 }, tx("CASH 55,000\nCHANGE 0")).category, "never transcribed");
});

test("review round two: grouped numbers are read only in the five fields, never inside strings", () => {
  assert.deepEqual(parseJsonAnswer('{"total": "50000", "note": "paid, 1.500, thanks"}'), { ...blank, total: 50000 });
});

test("second model: no tools, the original bytes after the frozen prompt, and a session with tools is refused", () => {
  const args = cliArgs("second-cloud-model");
  assert.equal(args[args.indexOf("--tools") + 1], "");
  for (const flag of ["-p", "--strict-mcp-config", "--disable-slash-commands", "--no-session-persistence"]) assert.ok(args.includes(flag), flag);
  assert.equal(args[args.indexOf("--setting-sources") + 1], "");
  const bytes = Buffer.from([1, 2, 3, 250]);
  const msg = JSON.parse(userMessage("cloud-json", bytes, "image/png"));
  assert.equal(msg.message.content[0].text, requestBody("cloud-json", bytes, "image/png").contents[0].parts[0].text);
  assert.deepEqual(Buffer.from(msg.message.content[1].source.data, "base64"), bytes);
  const ev = (tools) => [{ type: "system", subtype: "init", tools, mcp_servers: [] }, { type: "assistant", message: { model: "m" } }, { type: "result", num_turns: 1 }].map((e) => JSON.stringify(e)).join("\n");
  assert.deepEqual(readEvents(ev([])).served, ["m"]);
  assert.throws(() => readEvents(ev(["Read"])), /tools/);
  assert.equal(readEvents('{"type":"system","subtype":"init","tools":[],"mcp_servers":[]}'), null);
});

test("SROIE totals are compared to the sen, and its holdout is refused too", async () => {
  const { toSen, largestAmount } = await import("../eval/score-sroie.mjs");
  assert.deepEqual(["9.05", "RM 1,234.50", "$8.2", "9", "1.234,50", "", null].map(toSen), [905, 123450, 820, 900, 123450, null, null]);
  assert.equal(largestAmount("TOTAL 9.05\nCASH 10.00\nTel 0312345678"), 1000);
  assert.throws(() => refuseHoldout("data/sroie/holdout/gold.jsonl", false), /holdout refused/);
  assert.throws(() => refuseHoldout("data/sroie/spare-holdout/gold.jsonl", false), /holdout refused/);
  assert.doesNotThrow(() => refuseHoldout("data/sroie/spare-dev-1/gold.jsonl", false));
});
