import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeAmount, parseRecord, combineSamples, recordFromLines, combineRenderings, itemsSum, ARITHMETIC_FACTOR } from "../src/record.js";
import { coverageCurve, calibration, fieldRows, accuracyAtReviewShares } from "../eval/curve.mjs";

test("amounts with different separators are the same amount", () => {
  assert.equal(normalizeAmount("1,591,600"), 1591600);
  assert.equal(normalizeAmount("1.591.600"), 1591600);
  assert.equal(normalizeAmount(1591600), 1591600);
  assert.equal(normalizeAmount("316,017.00"), 316017);
  assert.equal(normalizeAmount("Rp 5.455,00"), 5455);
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

test("a field is null when no printed line carries its label, and a printed 0 stays 0", () => {
  // cord-test-0001 prints no subtotal, tax or change line.
  assert.deepEqual(recordFromLines("J.BAS 17500\nY.BAS 17500\nTOTAL 91000\nCASH 91000"),
    { subtotal: null, tax: null, total: 91000, cash: 91000, change: null });
  // cord-test-0011 prints CHANGE 0: a real zero.
  assert.deepEqual(recordFromLines("1 BANABERRY FRESH CREAM CAK 230,000\nCASH 230,000\nCHANGE 0"),
    { subtotal: null, tax: null, total: null, cash: 230000, change: 0 });
});

test("printed labels map to fields: sub total before total, Indonesian labels, percentages and decimals", () => {
  const text = [
    "SUB TOTAL 60,000",
    "PB1 (10%) 5,455.00",
    "GRAND TOTAL",
    "65.455",
    "TOTAL QTY 3",
    "TUNAI Rp 100.000",
    "KEMBALIAN 34,545",
    "TOTAL 1",
  ].join("\n");
  assert.deepEqual(recordFromLines(text), { subtotal: 60000, tax: 5455, total: 65455, cash: 100000, change: 34545 });
});

test("a discount line is not the total", () => {
  // cord-test-0000, as GLM-OCR transcribed it.
  const text = "TOTAL DISC $ -50.000\nTAX 5.455\nSubtotal 60.000\nTOTAL (Qty 2.00 60.000)";
  assert.deepEqual(recordFromLines(text), { subtotal: 60000, tax: 5455, total: 60000, cash: null, change: null });
});

test("a label with no amount on its line or the next claims nothing", () => {
  assert.deepEqual(recordFromLines("TAX\nTOTAL 20000"), { subtotal: null, tax: null, total: 20000, cash: null, change: null });
  // cord-test-0008: the model echoed the prompt before the real Subtotal line.
  const echoed = "Here are the lines from the bottom of the receipt, starting from the first subtotal or total line down:\n\n- Subtotal 45,455";
  assert.equal(recordFromLines(echoed).subtotal, 45455);
});

test("a transcript with no labelled amount is not a usable answer and lowers confidence", () => {
  assert.equal(recordFromLines("11,000"), null);
  assert.equal(recordFromLines("- 0.00 60.000 2 5.000 60.000 2 0.00"), null);
  const out = combineSamples([recordFromLines("TOTAL 20000"), recordFromLines("- - - - -")]);
  assert.equal(out.parsed, 1);
  assert.equal(out.fields.total.confidence, 0.5);
  assert.equal(out.fields.tax.confidence, 0.5);
  const junk = combineSamples([recordFromLines("11,000"), recordFromLines("11.000")]);
  assert.equal(junk.fields.total.confidence, 0);
});

test("label spellings and a currency prefix seen in GLM-OCR transcripts", () => {
  // cord-test-0005, 0019, 0021, 0032, 0043.
  assert.deepEqual(recordFromLines("SUBTTL 28.182\nPB-1 10% 2.818\nTOTAL 31.000"),
    { subtotal: 28182, tax: 2818, total: 31000, cash: null, change: null });
  assert.deepEqual(recordFromLines("NET SALES 160000\nTAX 16000\nAMOUNT DUE 176000"),
    { subtotal: 160000, tax: 16000, total: 176000, cash: null, change: null });
  assert.deepEqual(recordFromLines("***TOTAL Rp38.000\nCASH Rp50.000\nCHANGE Rp12.000"),
    { subtotal: null, tax: null, total: 38000, cash: 50000, change: 12000 });
  assert.deepEqual(recordFromLines("SUB-TOTAL 24.000\nGRANDTOTAL 24.000\nCASH 50.000\nCHANGED 26.000"),
    { subtotal: 24000, tax: null, total: 24000, cash: 50000, change: 26000 });
  assert.deepEqual(recordFromLines("Subtotal: Rp165000.00\nTotal Tax Included: Rp15000.00\nTotal: Rp165000.00\nCustomer Paid Cash: Rp200000.00\nCustomer Change: Rp35000.00"),
    { subtotal: 165000, tax: 15000, total: 165000, cash: 200000, change: 35000 });
});

test("a field that changes between renderings loses confidence", () => {
  const page = "COFFEE 20.000\nTOTAL 20.000\nCASH 50.000\nCHANGE 30.000";
  const misread = "COFFEE 20.000\nTOTAL 20.000\nCASH 50.000\nCHANGE 38.000";
  const out = combineRenderings([page, page, misread]);
  assert.equal(out.arithmetic.status, "pass");
  assert.equal(out.fields.total.confidence, 1);
  assert.equal(out.fields.change.value, 30000);
  assert.ok(Math.abs(out.fields.change.confidence - 2 / 3) < 1e-9);
  assert.ok(Math.abs(combineRenderings([page, "- - -", page]).fields.total.confidence - 2 / 3) < 1e-9);
});

test("items and tax that miss the total lower every field, and an unchecked receipt is not a pass", () => {
  const wrongTotal = "NASI 30.000\nTEH 5.000\nTAX 3.500\nTOTAL 83.500";
  const out = combineRenderings([wrongTotal, wrongTotal]);
  assert.equal(out.arithmetic.status, "fail");
  for (const f of ["tax", "total", "cash"]) assert.equal(out.fields[f].confidence, ARITHMETIC_FACTOR.fail);
  assert.equal(combineRenderings(["NASI 30.000\nTEH 5.000\nTAX 3.500\nTOTAL 38.500"]).arithmetic.status, "pass");
  // Tax already in the prices.
  assert.equal(combineRenderings(["NASI 33.000\nPB1 3.000\nTOTAL 33.000"]).arithmetic.status, "pass");
  // No item lines: unchecked, between pass and fail.
  const bare = combineRenderings(["TOTAL 20.000\nCASH 20.000"]);
  assert.equal(bare.arithmetic.status, "unchecked");
  assert.equal(bare.fields.total.confidence, ARITHMETIC_FACTOR.unchecked);
});

test("item lines skip receipt numbers, unit prices and barcodes, and subtract discounts", () => {
  assert.equal(itemsSum("No 901016\n1X @11000\nDONAT 11,000\nTOTAL 11,000"), 11000);
  assert.equal(itemsSum("COPIA 45,000.00\n2100252000358 45,000.00\nTotal 45,000.00"), 45000);
  assert.equal(itemsSum("SALMON 85,500\nSALMON 85,500\nDisc -85,500\nSUBTTL 85,500"), 85500);
  assert.equal(itemsSum("TOTAL 20.000"), null);
});

test("accuracy at a review share splits a tie at the cut by its expected value", () => {
  const doc = (c, ok) => ({ docConfidence: c, fields: [{ confidence: c, correct: ok }] });
  const docs = [doc(0.2, false), doc(0.5, false), doc(0.5, true), doc(1, true)];
  const [none, one, two] = accuracyAtReviewShares(docs, [0, 0.25, 0.5]);
  assert.equal(none.fieldAccuracy, 0.5);
  assert.equal(one.fieldAccuracy, 2 / 3);
  // One of the two tied 0.5 documents goes to review: half the time the wrong one stays.
  assert.equal(two.fieldAccuracy, 0.75);
});
