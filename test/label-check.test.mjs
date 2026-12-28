import test from "node:test";
import assert from "node:assert/strict";
import { pairs, relabel, parseReading, judge } from "../eval/label-check.mjs";
import { accuracy } from "../eval/metrics.mjs";

const doc = (id, list) => ({ id, fields: list.map(([field, gold, pred]) => ({ field, gold, pred, correct: gold === pred })) });
// tax: both match. total: only on-device differs. cash: only gemini differs. change: both differ alike.
const scored = {
  "on-device": [doc("a", [["tax", 1, 1], ["total", 5, 6], ["cash", 7, 7], ["change", 2, null]])],
  gemini: [doc("a", [["tax", 1, 1], ["total", 5, 5], ["cash", 7, 8], ["change", 2, null]])],
};
const gap = (s) => Math.round(100 * (accuracy(s.gemini) - accuracy(s["on-device"])));

test("every field lands in the group of the systems that matched its label", () => {
  assert.deepEqual(pairs(scored).map((x) => x.group), ["both match", "only on-device differs", "only gemini differs", "both differ, same answer"]);
});

test("correcting a label moves the gap only where the answers differ", () => {
  assert.equal(gap(scored), 0);
  assert.equal(gap(relabel(scored, { "a/tax": 3, "a/change": null })), 0);
  assert.equal(gap(relabel(scored, { "a/total": 6 })), -50);
  assert.equal(gap(relabel(scored, { "a/total": 9 })), -25);
  assert.equal(gap(scored), 0);
});

test("a reading is an amount, not printed, or cannot tell, and never a guess", () => {
  assert.equal(judge(parseReading("5000"), 5000), "right");
  assert.equal(judge(parseReading("0"), null), "wrong");
  assert.equal(judge(parseReading("-"), null), "right");
  assert.equal(judge(parseReading("?"), 5000), "cannot tell");
  assert.throws(() => parseReading(""));
});
