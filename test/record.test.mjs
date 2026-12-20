import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeAmount, parseRecord, combineSamples } from "../src/record.js";
import { coverageCurve, calibration, fieldRows } from "../eval/curve.mjs";

test("amounts with different separators are the same amount", () => {
  assert.equal(normalizeAmount("1,591,600"), 1591600);
  assert.equal(normalizeAmount("1.591.600"), 1591600);
  assert.equal(normalizeAmount(1591600), 1591600);
  assert.equal(normalizeAmount(""), null);
  assert.equal(normalizeAmount(null), null);
});

test("an answer that does not parse yields no record", () => {
  assert.equal(parseRecord("{not json"), null);
  assert.deepEqual(parseRecord('{"total": "45,000"}'), { subtotal: null, tax: null, total: 45000, cash: null, change: null });
});

const good = { subtotal: 40000, tax: 4000, total: 44000, cash: 50000, change: 6000 };

test("unanimous, consistent samples give full confidence", () => {
  const out = combineSamples([good, good, good].map((r) => JSON.stringify(r)));
  assert.equal(out.fields.total.value, 44000);
  assert.equal(out.fields.total.confidence, 1);
  assert.ok(out.checks.every((c) => c.ok));
});

test("disagreement and a failed sum check both lower confidence", () => {
  const off = { ...good, change: 5000 }; // cash - change != total
  const out = combineSamples([off, off, good].map((r) => JSON.stringify(r)));
  assert.equal(out.fields.change.value, 5000);
  // 2 of 3 agree, then halved by the failed cash - change == total check
  assert.equal(out.fields.change.confidence, (2 / 3) / 2);
  assert.equal(out.fields.tax.confidence, 1);
});

test("unparseable samples count against confidence", () => {
  const out = combineSamples([JSON.stringify(good), "garbage"]);
  assert.equal(out.fields.total.confidence, 0.5);
});

test("the curve runs from no review to full review, and review buys accuracy when confidence is informative", () => {
  const gold = [
    { id: "a", fields: good },
    { id: "b", fields: good },
  ];
  const sure = Object.fromEntries(Object.entries(good).map(([k, v]) => [k, { value: v, confidence: 0.9 }]));
  const unsure = { ...sure, total: { value: 1, confidence: 0.2 } };
  const docs = fieldRows([{ id: "a", fields: sure }, { id: "b", fields: unsure }], gold);
  const curve = coverageCurve(docs);
  assert.equal(curve[0].reviewShare, 0);
  assert.equal(curve[0].fieldAccuracy, 9 / 10);
  assert.equal(curve.at(-1).reviewShare, 1);
  const half = curve.find((r) => r.reviewShare === 0.5);
  assert.equal(half.fieldAccuracy, 1);
});

test("calibration error is zero when confidence matches accuracy", () => {
  const docs = [{ fields: [{ confidence: 1, correct: true }, { confidence: 1, correct: true }] }];
  assert.equal(calibration(docs).ece, 0);
  const over = [{ fields: [{ confidence: 0.95, correct: false }] }];
  assert.ok(Math.abs(calibration(over).ece - 0.95) < 1e-9);
});
