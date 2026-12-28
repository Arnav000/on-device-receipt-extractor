import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeAmount, parseRecord, combineSamples, unclaimedAmounts, BLANK_WITH_UNCLAIMED, TOTAL_UNSUPPORTED, TOTAL_CONTRADICTED, recordFromLines, readLines, combineRenderings, itemsSum } from "../src/record.js";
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

test("labels found on development and test receipts the parser used to leave blank", () => {
  const read = (text, fields) => {
    const record = recordFromLines(text);
    for (const [f, v] of Object.entries(fields)) assert.equal(record[f], v, `${f} in ${JSON.stringify(text)}`);
  };
  // cord-validation-0021, 0005 (printed NET1 AMT), cord-test-0029.
  read("Net Total: Rp194,726\nSrv Ch Rp9,736\nTAX Rp20,446\nTOTAL: Rp224,908\nVisa Rp224,908", { subtotal: 194726, tax: 20446, total: 224908, cash: null });
  read("NETL AMT 7,273\nTAX AMT 727\nTOTAL 8,000", { subtotal: 7273, tax: 727, total: 8000 });
  read("SUB. TOTAL 132,636\nRESTAURANT TAX 13,264", { subtotal: 132636, tax: 13264, total: null });
  // cord-test-0038: the item count is not the amount.
  read("ITEMS:13 561,800\nService charge 42,135\nPB1 60,394\nTotal.....664,329", { subtotal: 561800, tax: 60394, total: 664329 });
  // cord-validation-0048, cord-test-0007, 0028.
  read("Sub Total 55,908\nP.Rest 10 % 5,592\nTotal 61,500\nCash 70,000\nKemball 8,500", { tax: 5592, change: 8500 });
  read("Subtotal 100,909\nPBI (10%) 10,091", { tax: 10091 });
  read("Sub Total 369,000\nService 18,450\nVAT 38,745", { tax: 38745 });
  // cord-test-0049, 0034.
  read("SUBTOTAL 23,000\nDUE 23,000\nCASH 50,000", { subtotal: 23000, total: 23000 });
  read("Total 93.500\nTuna1 100.000\nKembali 6.500", { cash: 100000, change: 6500 });
});

test("lines that resemble the added labels claim nothing", () => {
  // cord-validation-0004: the amount of the ITEMS line was dropped, leaving only the count.
  assert.equal(recordFromLines("ITEMS:1\nTotal..... 41,000").subtotal, null);
  // cord-test-0027, cord-validation-0048: item counts.
  assert.equal(recordFromLines("2.00 ITEMS\n3 Items,\nTOTAL 61,600").subtotal, null);
  // cord-test-0038, 0041: a service charge is neither cash nor tax.
  const service = recordFromLines("Service charge 42,135\nService Charge 5% + 48982.68\nTOTAL 365000.00");
  assert.equal(service.cash, null);
  assert.equal(service.tax, null);
  // cord-test-0010: CHANGE DUE is change, not the bill.
  assert.deepEqual(recordFromLines("CASH IDR 20,000\nCHANGE DUE 3,000"), { subtotal: null, tax: null, total: null, cash: 20000, change: 3000 });
  // cord-test-0027 prints CHARGES for the payment without saying cash or card, and a service
  // charge can be printed the same way, so it is left blank.
  assert.equal(recordFromLines("TOTAL 61,600\nCHARGE5 61,600").cash, null);
  // An Rp prefix (cord-test-0026 prints them) is not a word that disqualifies VAT or DUE.
  assert.equal(recordFromLines("VAT Rp 38,745").tax, 38745);
  assert.equal(recordFromLines("DUE Rp23,000").total, 23000);
  // Made-up lines: the same words with a number that is not the field's amount.
  assert.equal(recordFromLines("DUE DATE 12/10/2018\nTOTAL 20,000").total, 20000);
  assert.equal(recordFromLines("VAT REG NO 0123456\nVAT 2,000\nTOTAL 22,000").tax, 2000);
  assert.equal(recordFromLines("ITEMS:3 2\nTOTAL 20,000").subtotal, null);
  // cord-test-0047.
  assert.equal(recordFromLines("Total quantity 3\nCASH 63,000.00").total, null);
});

test("each label on a line takes the amount printed after it", () => {
  // cord-validation-0047, cord-test-0036.
  assert.deepEqual(recordFromLines("ITEMS:1 42,000\nTotal..... 42,000\nPay Cash 50,000 Change:8,000"),
    { subtotal: 42000, tax: null, total: 42000, cash: 50000, change: 8000 });
  // cord-validation-0013: "Cash" only qualifies CHANGE. The CASH line above it is the payment.
  assert.deepEqual(recordFromLines("Total 45,500\nCASH 50,000\nCash CHANGE -4,500"),
    { subtotal: null, tax: null, total: 45500, cash: 50000, change: 4500 });
  assert.equal(recordFromLines("Cash CHANGE -4,500").cash, null);
  // One sample of cord-validation-0048 ran two lines together; the amount is the total's.
  assert.deepEqual(recordFromLines("Total Cash 61,500\nKemball 8,500"),
    { subtotal: null, tax: null, total: 61500, cash: null, change: 8500 });
  // Made-up lines: a second label that only describes the first doesn't take its amount.
  assert.deepEqual(recordFromLines("SUBTOTAL (EXCL. TAX) 20,000\nPB1 TOTAL 2,000\nTOTAL 22,000 (TAX INCL)"),
    { subtotal: 20000, tax: 2000, total: 22000, cash: null, change: null });
  // cord-test-0012: a printed 0, on a line that also says Total.
  assert.deepEqual(recordFromLines("TOTAL (2 item) 120,000\nCC.Visa.BCA 120,000\nTotal Kembalian 0"),
    { subtotal: null, tax: null, total: 120000, cash: null, change: 0 });
});

test("GRAND TOTAL outranks TOTAL, which outranks NET TOTAL; the outranked one is the subtotal", () => {
  // Made up from cord-validation-0021, without its TOTAL line: Net Total is then the bill.
  assert.deepEqual(recordFromLines("SUBTOTAL 100,000\nDISCOUNT 10,000\nNet Total: Rp90,000\nVisa Rp90,000"),
    { subtotal: 100000, tax: null, total: 90000, cash: null, change: null });
  // A later, smaller TOTAL is a count or a part, not the bill.
  assert.equal(recordFromLines("Net Total 90,000\nVisa 90,000\nTOTAL PCS 3").total, 90000);
  // cord-test-0013.
  assert.deepEqual(recordFromLines("TOTAL 46.636\nDFP 46.636\nTAX 10.00 % 4.664\nGRAND TOTAL 51.300\nTUNAI 52.000\nKEMBALI 700"),
    { subtotal: 46636, tax: 4664, total: 51300, cash: 52000, change: 700 });
  // A printed subtotal keeps its own amount, and a second GRAND TOTAL changes nothing.
  assert.deepEqual(recordFromLines("SUB TOTAL 40,000\nTOTAL 44,000\nGRAND TOTAL 45,000\nGRAND TOTAL 1,000"),
    { subtotal: 40000, tax: null, total: 45000, cash: null, change: null });
});

test("a card payment does not disturb the total it repeats", () => {
  // cord-test-0039's shop prints the total below the card line. This is its layout uncropped.
  assert.equal(recordFromLines("TOTAL ITEM : 3\nBAYAR CREDIT CARD : 3,112,800\nTOTAL HRG : 3,112,800").total, 3112800);
  // An item with a payment word in its name, at the same price as the total.
  assert.equal(recordFromLines("KARTU PERDANA 50.000\nTOTAL 50.000\nTUNAI 50.000").total, 50000);
  // cord-validation-0007: a card line that is a discount.
  assert.equal(recordFromLines("CP 360 Club Card -9,545\nSubTotal: 63,636\nTotal: 59,500").total, 59500);
  // cord-test-0029: GRAND TOTAL's amount sits on the card line. cord-test-0012: no cash was paid.
  assert.equal(recordFromLines("GRAND TOTAL\n~BCA EDC [145,900] 145,900").total, 145900);
  assert.equal(recordFromLines("TOTAL (2 item) 120,000\nCC.Visa.BCA 120,000").cash, null);
});

test("a label whose amount is missing gives an absent field, never 0", () => {
  // cord-validation-0002, cord-validation-0023, cord-test-0009, and a lone label at the end.
  for (const line of ["10% Tax Included", "PAJAK 10%", "TAX (0 %)", "TAX", "TAX -", "TAX Rp"])
    assert.equal(recordFromLines(`TOTAL 20,000\n${line}`).tax, null, line);
  // cord-validation-0003 prints PB1 0: a real zero.
  assert.equal(recordFromLines("TOTAL 28,000\nPB1 0").tax, 0);
});

test("rendering disagreement is reported but no longer lowers confidence", () => {
  const page = "COFFEE 20.000\nTOTAL 20.000\nCASH 50.000\nCHANGE 30.000";
  const misread = "COFFEE 20.000\nTOTAL 20.000\nCASH 50.000\nCHANGE 38.000";
  const out = combineRenderings([page, page, misread]);
  assert.equal(out.fields.change.value, 30000);
  assert.ok(Math.abs(out.fields.change.agreement - 2 / 3) < 1e-9);
  assert.equal(out.fields.change.confidence, 1);
  // An unusable first transcript still gives every field confidence 0.
  assert.equal(combineRenderings(["- - -", page]).fields.total.confidence, 0);
});

test("a blank field next to an amount no field read is flagged; a fully read receipt is not", () => {
  // cord-validation-0022 with another amount: PB1 came out as "PPI", which the parser doesn't
  // know, and 27,000 isn't 10% of the bill, so tax is null and the amount is left unread.
  const missed = "1 RedVelvet Nutella 280,000\nSUBTOTAL 280,000\nPPI 27,000\nTOTAL 307,000\nBCA Card 307,000";
  assert.deepEqual(unclaimedAmounts(missed).map((u) => u.amount), [27000]);
  const out = combineRenderings([missed]);
  assert.equal(out.fields.tax.value, null);
  assert.equal(out.fields.tax.blankSuspect, true);
  assert.equal(out.fields.tax.confidence, BLANK_WITH_UNCLAIMED);
  assert.equal(out.fields.change.blankSuspect, true);
  assert.equal(out.fields.total.blankSuspect, false);
  // A receipt that genuinely prints no tax, cash or change, read in full: no flag, full confidence.
  const clean = "KOPI 20.000\nTEH 26.000\nTOTAL 46.000\nCASH 50.000\nCHANGE 4.000\nQueue No: 102";
  assert.deepEqual(unclaimedAmounts(clean), []);
  for (const f of ["subtotal", "tax", "total"]) assert.equal(combineRenderings([clean]).fields[f].confidence, 1);
});

test("a repeat of a read amount, a service charge or discount that closes the sum, and a printed 0 are claimed", () => {
  // cord-test-0008: card payment repeats the total; "Rounding 0" is not an amount.
  assert.deepEqual(unclaimedAmounts("Sub Total 45,455\nPB1 (10%) 4,545\nRounding 0\nTotal 50,000\nCard Payment 50,000"), []);
  // cord-test-0033: subtotal + service + tax = total, so the service charge is accounted for.
  assert.deepEqual(unclaimedAmounts("SUBTTL 117,500\nSVC CHG 6% 11,070\nPB1 10% 19,557\nTOTAL 148,127"), []);
  // A discount: subtotal - discount + tax = total.
  assert.deepEqual(unclaimedAmounts("SUB TOTAL 50,000\nDISKON 5,000\nTAX 4,500\nTOTAL 49,500"), []);
  // With tax null the gap could be the tax itself, so it stays unclaimed (the amounts of
  // cord-test-0028, with its VAT label misread and 1,000 more tax, so that it isn't 10%).
  assert.deepEqual(unclaimedAmounts("Sub Total 369,000\nService 18,450\nVRT 39,745\nTOTAL 427,195").map((u) => u.amount), [18450, 39745]);
  // Item lines above the first label are the item-sum check's, not unclaimed.
  assert.deepEqual(unclaimedAmounts("NASI 30,000\nTEH 5,000\nTOTAL 35,000"), []);
});

test("the arithmetic check is reported, unchecked is not a pass, and neither lowers confidence", () => {
  const wrongTotal = "NASI 30.000\nTEH 5.000\nTAX 3.500\nTOTAL 83.500";
  const out = combineRenderings([wrongTotal, wrongTotal]);
  assert.equal(out.arithmetic.status, "fail");
  for (const f of ["tax", "cash"]) assert.equal(out.fields[f].confidence, 1);
  assert.equal(out.fields.total.confidence, TOTAL_UNSUPPORTED); // nothing else prints 83.500, whatever the items say
  assert.equal(combineRenderings(["NASI 30.000\nTEH 5.000\nTAX 3.500\nTOTAL 38.500"]).arithmetic.status, "pass");
  // Tax already in the prices.
  assert.equal(combineRenderings(["NASI 33.000\nPB1 3.000\nTOTAL 33.000"]).arithmetic.status, "pass");
  // No item lines: unchecked, between pass and fail.
  const bare = combineRenderings(["TOTAL 20.000\nCASH 20.000"]);
  assert.equal(bare.arithmetic.status, "unchecked");
  assert.equal(bare.fields.total.confidence, 1);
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

test("an amount or a label printed with spaces inside is read whole", () => {
  assert.deepEqual(recordFromLines("Subtotal 107 000\nPajak 10% 10 700\n4 Total 117 700"), { subtotal: 107000, tax: 10700, total: 117700, cash: null, change: null });
  assert.equal(recordFromLines("3 T O T A L 174.983").total, 174983);
  // A count beside a separated amount is not part of it.
  assert.equal(recordFromLines("TOTAL 3 107.000").total, 107000);
});

test("cash, change and total are found by cash - change = total when their label is unknown", () => {
  assert.equal(recordFromLines("TOTAL 20.000\nCATEND 50.000\nCHANGE 30.000").cash, 50000);
  assert.equal(recordFromLines("TOTAL 46,800\nCASH 100,000\nKEMRALI 53,200").change, 53200);
  assert.equal(recordFromLines("CASH 50,000\nJUMLAH 45,000\nCHANGE 5,000").total, 45000);
  // The labels slipped down a line: the amount beside a field already read can still be another's.
  assert.equal(recordFromLines("Total. 22.000\nCash 25.000\nTendered: 3.000\nChange:").change, 3000);
});

test("arithmetic reads only printed amounts and never a card payment", () => {
  // The change isn't printed, so it stays blank though it could be computed.
  assert.equal(recordFromLines("TOTAL 20,000\nCASH 50,000").change, null);
  assert.equal(recordFromLines("TOTAL 20,000\nBCA 20,000\nCHANGE 0").cash, null);
  assert.equal(recordFromLines("TOTAL 20,000\nDebit Card 50,000\nCHANGE 30,000").cash, null);
  assert.equal(recordFromLines("TOTAL 20,000\nCard Tendered 20,000").cash, null);
});

test("a tax with an unknown label is read from its printed percentage; a service charge is not", () => {
  assert.equal(recordFromLines("Subtotal 303,650\nProt.10% 30,365\nTotal 334,015").tax, 30365);
  assert.equal(recordFromLines("Subtotal 27,272\nP Resto 10% 2,700\nTotal 30,000").tax, 2700);
  assert.equal(recordFromLines("Subtotal 100,000\nService 10% 10,000\nTotal 110,000").tax, null);
});

test("the listed labels: Tendered, Bayar, TL, CG", () => {
  assert.deepEqual(recordFromLines("TL .8,999\nCASH .10,000\nCG .1,001"), { subtotal: null, tax: null, total: 8999, cash: 10000, change: 1001 });
  const r = recordFromLines("Total Bayar 8,250\nUang Bayar 10,000");
  assert.deepEqual([r.total, r.cash], [8250, 10000]);
  assert.equal(recordFromLines("Total 22.000\nTendered 25.000").cash, 25000);
});

test("of several totals, the one the sums support is read", () => {
  const total = (text) => readLines(text).printed.total;
  assert.equal(total("Total Sales (Excluding GST) : 128.00\nTotal GST : 7.68\nTotal Sales (Inclusive of GST) : 135.68"), "135.68");
  assert.equal(total("Total Incl. GST RM 27.27\nROUNDING ADJUSTMENT -RM 0.02\nTOTAL ROUNDED RM 27.25"), "27.25");
  assert.equal(total("5 Item(s) Total (MYR) : 20.00\nGST @ 6% : 1.20\nNet Total (MYR) : 21.20\nCash : 50.00\nChange : 28.80"), "21.20");
  // Part paid by voucher (cord-validation-0033): cash - change is not the total.
  assert.equal(total("TOTAL 57,500\nGIFT50 50,000\nCASH 7,500\nCHANGE 0"), "57,500");
});

test("a currency code stuck to an amount, a column header and a date don't mislead", () => {
  assert.equal(readLines("GST: RM2.09\nTotal RM36.96").printed.total, "36.96");
  assert.equal(recordFromLines("Code Qty U/Price Total(MYR)\nFW12345678 2 80\nTotal Amount Payable : 1.40").total, 1);
  assert.equal(recordFromLines("CASH\n12/03/2018\nTOTAL 55.10").cash, null);
  // Sums use the decimals: 50.00 - 48.60 = 1.40.
  assert.equal(readLines("CASH 50.00\nJUMLAH 1.40\nCHANGE 48.60").printed.total, "1.40");
});

test("an amount printed before a lone label is that label's, when nothing after it can be", () => {
  // Made-up lines: no development receipt prints this layout.
  const blank = { subtotal: null, tax: null, total: null, cash: null, change: null };
  assert.deepEqual(recordFromLines("45,000 TOTAL"), { ...blank, total: 45000 });
  assert.deepEqual(recordFromLines("45,000 TOTAL\n50,000 CASH\n5,000 CHANGE"), { ...blank, total: 45000, cash: 50000, change: 5000 });
  // The amount after the label wins, and an amount another label claims is not shared.
  assert.equal(recordFromLines("45,000 TOTAL 46,000").total, 46000);
  assert.deepEqual(recordFromLines("SUBTOTAL 40,000 TOTAL"), { ...blank, subtotal: 40000 });
  // A count, a rate or a date before the label is not its amount, nor is an item's price.
  assert.equal(recordFromLines("1 TOTAL\n22,000").total, 22000);
  assert.deepEqual(recordFromLines("TOTAL 22,000\n10% TAX\n12.10.18 CASH"), { ...blank, total: 22000 });
  assert.equal(recordFromLines("KOPI SUSU 18,000 TOTAL\nTOTAL 22,000").total, 22000);
});

test("a printed SUBTOTAL beats the ITEMS:n sum above it", () => {
  // Made-up lines; the ITEMS receipts (cord-test-0036, 0038, cord-validation-0047) print no subtotal.
  assert.equal(recordFromLines("ITEMS:3 45,000\nDISCOUNT 5,000\nSUBTOTAL 40,000").subtotal, 40000);
  assert.equal(recordFromLines("SUBTOTAL 40,000\nITEMS:3 45,000\nSUBTOTAL 39,000").subtotal, 40000);
  assert.equal(recordFromLines("ITEMS:3 45,000\nTotal 45,000").subtotal, 45000);
});

test("a total is trusted when the receipt supports it, and less when it doesn't", () => {
  // Made-up receipts.
  const conf = (text) => combineRenderings([text]).fields;
  assert.equal(conf("SUBTOTAL 10.00\nTAX 0.60\nTOTAL 10.60").total.confidence, 1);
  assert.equal(conf("TOTAL 10.60\nCASH 20.00\nCHANGE 9.40").total.confidence, 1);
  assert.equal(conf("TOTAL 10.60\nVISA 10.60").total.confidence, 1);
  assert.equal(conf("TOTAL 10.60").total.confidence, TOTAL_UNSUPPORTED);
  // Cash - change says 10.60: any of the three may be the misread one. The sum doesn't rescue it.
  const c = conf("SUBTOTAL 70.60\nTOTAL 70.60\nCASH 20.00\nCHANGE 9.40");
  for (const f of ["total", "cash", "change"]) assert.equal(c[f].confidence, TOTAL_CONTRADICTED);
  assert.equal(c.subtotal.confidence, 1);
  // Five sen of rounding is not a contradiction.
  assert.equal(conf("TOTAL 10.62\nCASH 20.00\nCHANGE 9.40").total.confidence, 1);
  // Labelled amounts but no total.
  assert.equal(conf("CASH 20.00").total.confidence, TOTAL_CONTRADICTED);
});

test("a company's registration number is never an amount", () => {
  // SROIE dev-3: the shop's name holds the word CASH, so its registration number was read as cash,
  // and cash - change then replaced the right total.
  const receipt = (name) => `${name}\nPt12345 Sek A1, New Town\nTotal Incl. GST:RM 145.10\nMaster xxxxxxxxxxxxx0000: 145.10\nChange:RM 0.00`;
  for (const name of ["Sample Cash & Carry Sdn. Bhd.(123456-W)", "Sample Cash & Carry Sdn. Bhd. (123456-W)", "CASH STORE SDN BHD (1234K)", "CASH STORE 2345678-K"]) {
    const { record, printed } = readLines(receipt(name));
    assert.equal(record.cash, null, name);
    assert.equal(printed.total, "145.10", name);
  }
  // SROIE dev-1: the other digits on the company's line are not cash either.
  assert.equal(readLines("EXAMPLE CASH & CARRY (FC) S/3 (234567-W)\nTOTAL 5.15\nCASH 5.20\nCHANGE DUE 0.05").printed.cash, "5.20");
  // Left over as money it would also cast doubt on every blank field.
  assert.deepEqual(unclaimedAmounts(receipt("Sample Cash & Carry Sdn. Bhd.(317000-W)")), []);
  // An amount with a letter or a dash after it is still an amount.
  assert.equal(recordFromLines("TOTAL 25.80 Z\nCASH 50,000-\nCHANGE 24200").cash, 50000);
});

test("one printed decimal is dropped like two, and a thousands group never is", () => {
  // cord-train-0744 and cord-train-0778: these were read as 98,178 and 49,541.
  assert.equal(normalizeAmount("9,817.8"), 9817);
  assert.equal(normalizeAmount("4,954.1"), 4954);
  assert.equal(normalizeAmount("Rp 9.817,8"), 9817);
  assert.equal(normalizeAmount("4.2"), 4);
  for (const [text, amount] of [["9.817", 9817], ["9,817", 9817], ["9,817.80", 9817], ["98.178", 98178], ["9817", 9817], ["1.591.600", 1591600]]) assert.equal(normalizeAmount(text), amount, text);
});

test("a receipt printed with one decimal reads the same as with two", () => {
  const bill = (tax, rounding) => ["SUBTOTAL 98,178", "PAJAK PPN 10 % " + tax, "PEMBULATAN " + rounding, "TOTAL 108,000", "TUNAI 110,000", "KEMBALI 2,000"].join("\n");
  const want = { subtotal: 98178, tax: 9817, total: 108000, cash: 110000, change: 2000 };
  assert.deepEqual(recordFromLines(bill("9,817.8", "4.2")), want);
  assert.deepEqual(recordFromLines(bill("9,817.80", "4.20")), want);
});

test("sums count one decimal as tenths", () => {
  // The total before rounding gives way to the one after: 107,995.8 + 4.2 = 108,000.
  assert.equal(recordFromLines("SUBTOTAL 98,178\nTOTAL 107,995.8\nPEMBULATAN 4.2\nBAYARAN 108,000").total, 108000);
});

test("an amount with one decimal before its label needs a thousands group, so a quantity isn't a total", () => {
  assert.equal(recordFromLines("CASH 50,000\n45,000.5 TOTAL").total, 45000);
  assert.equal(recordFromLines("CASH 50,000\n1.0 TOTAL").total, null);
});

test("an unread amount with one decimal still counts as unclaimed", () => {
  assert.deepEqual(unclaimedAmounts("TOTAL 50,000\nLAINNYA 9,817.8").map((u) => u.amount), [9817]);
});

test("a currency code stuck to an amount with one decimal comes off", () => {
  assert.deepEqual(recordFromLines("TOTAL RM81.8\nCASH RM100.0\nCHANGE RM18.2"), { subtotal: null, tax: null, total: 81, cash: 100, change: 18 });
  assert.equal(recordFromLines("TOTAL IDR9,817.8").total, 9817);
});

test("a line with an unread label holds the tax when it is 10% of the rest of the bill", () => {
  const tax = (text) => recordFromLines(text).tax;
  // cord-train-0331 (PB1 transcribed PJR), 0398, 0449, and 0472, where the prices include the tax.
  assert.equal(tax("SUB TOTAL 49,091\nPJR 4,909\nTOTAL 54,000\nCASH 54,000"), 4909);
  assert.equal(tax("Subtotal 40,909\nPBJ (10/) 4,091\nTake Away Total 45,000"), 4091);
  assert.equal(tax("Subtotal 60,000\nFBI (100) 6,000\nTotal 66,000"), 6000);
  assert.equal(tax("SUBTOTAL 56,000\nPB4 10X 5,600\nTOTAL 61,600"), 5600);
  assert.equal(tax("TOTAL 3,100\nTUNAI 5,000\nKEMBALI 1,900\nPEN. OPP= PEN= 282"), 282);
});

test("an amount of 10% that is a service charge, a discount or not exactly 10% is not tax", () => {
  const tax = (line) => recordFromLines(`SUBTOTAL 50,000\n${line}\nTOTAL 55,000`).tax;
  for (const line of ["SERVICE 5,000", "BIAYA TAMBAHAN 5,000", "BIAYA LAYANAN 5,000", "PELAYANAN 5,000", "DISKON 5,000", "DONASI 5,000", "5,000", "LAINNYA 5,100", "LAIN 5% 5,000"]) assert.equal(tax(line), null, line);
  // With sen printed, 10% means to the sen, and a whole number isn't an amount (SROIE dev-3 test-0169:
  // "Missed Point Today: 7?" on a bill of 83.55).
  assert.equal(recordFromLines("SUBTOTAL 50.00\nOTHER 4.60\nTOTAL 55.00").tax, null);
  assert.equal(recordFromLines("TOTAL 83.55\nMissed Point Today: 7?").tax, null);
  // An item is not tax either (SROIE spare-dev-2 test-0340, whose column header is the first label).
  assert.equal(readLines("Qty U.price Total TAX\n1 x 2.10 2.10 ZRL\n1 x 0.20 0.20 ZRL\nTOTAL: 2.30").printed.tax, null);
});

test("a total with an unread label is the printed amount that subtotal, charges and tax add up to", () => {
  // cord-train-0103, whose total is labelled DU.
  assert.equal(recordFromLines("SUBTOTAL 940,000\nSERVICE CHARGE 56,400\nTax 10% 99,640\nDU 1,096,040").total, 1096040);
  // A discount printed with a minus or in brackets is taken off.
  for (const off of ["PROMO -10,000", "PROMO (10,000)", "PROMO 10,000-"]) assert.equal(recordFromLines(`SUBTOTAL 100,000\n${off}\nTax 9,000\nDU 99,000`).total, 99000, off);
  // Not computed: the sum has to be printed. Not without a tax: the line may be anything.
  assert.equal(recordFromLines("SUBTOTAL 940,000\nTax 10% 94,000\nDU 1,096,040").total, null);
  assert.equal(recordFromLines("SUBTOTAL 100,000\nSERVICE 5,000\nLAIN 105,000").total, null);
});

test("a subtotal with an unread label adds up to the total with the charges and tax under it", () => {
  const subtotal = (text) => recordFromLines(text).subtotal;
  // cord-train-0386 (SUBTITI), 0473 (NETTO) and 0743, where a voucher is taken off.
  assert.equal(subtotal("3 OCHA 30,000\n** FOOD 998,000\nSUBTITI 1,028,000\nService Charge 61,680\nPB1 108,968\nTOTAL 1,198,648"), 1028000);
  assert.equal(subtotal("1 x 29000 29,000\nNETTO..... 29,000\nPB1 (10%)..... 2,900\nTOTAL BAYAR..... 31,900"), 29000);
  assert.equal(subtotal("1 Pucai M 638,000\nSUO1TOTAL 638,000\nFAVE 600 ( 600,000)\nService 38,280\nTax 67,628\nTOTAL 143,908"), 638000);
});

test("an item, a service base or a bill without tax gives no subtotal", () => {
  const subtotal = (text) => recordFromLines(text).subtotal;
  // The only item: nothing above it for it to sum.
  assert.equal(subtotal("MIE 36,000\nPB1 3,600\nTOTAL 39,600"), null);
  // The last of several items doesn't add up to the total.
  assert.equal(subtotal("NASI 20,000\nMIE 36,000\nPB1 5,600\nTOTAL 61,600"), null);
  // A line of figures has no label. Nor is anything a subtotal when no tax follows it.
  assert.equal(subtotal("MIE\n1 x 36,000\n36,000\nPB1 3,600\nTOTAL 39,600"), null);
  assert.equal(subtotal("MIE 36,000\nLAIN 36,000\nTOTAL 36,000"), null);
});

test("a total printed above the subtotal gives way to one printed below it", () => {
  // cord-train-0284 and 0297: a total of the items, and a count of them.
  assert.equal(recordFromLines("ITEMS TOTAL 127,000\nSILVER CARD 10% (12,700)\nSUBTOTAL 114,300\nService Charge 9,525\nTax 13,653\nTOTAL 137,478").total, 137478);
  assert.equal(recordFromLines("Total Menu 13\nSUBTOTAL 273,000\nBIAYA TAMBAHAN 27,300\nPAJAK PPN 10 % 0\nTOTAL 300,300").total, 300300);
  // With no total below the subtotal, or only one below the payment (a tax summary), it stays.
  assert.equal(recordFromLines("TOTAL 50,000\nSUBTOTAL 45,455\nTAX 4,545").total, 50000);
  assert.equal(recordFromLines("TOTAL 50,000\nSUBTOTAL 45,455\nCASH 60,000\nTOTAL 45,455").total, 50000);
});

test("HARGA JUAL is a subtotal, but only as a line's label", () => {
  // cord-train-0098.
  assert.deepEqual(recordFromLines("MAGNUM 25,900\nHARGA JUAL 25,900\nTOTAL 25,900\nTUNAI 25,900\nPPN= 2,355"), { subtotal: 25900, tax: 2355, total: 25900, cash: 25900, change: null });
  assert.equal(recordFromLines("Harga/liter Rp. 5.150\nTotal Rp. 200.000").subtotal, null);
});

// Cases from the review of the five rules above, made up unless a receipt is named.
test("a 10% amount is not tax when it is a service charge, taken off, or paid", () => {
  const tax = (text) => recordFromLines(text).tax;
  for (const line of ["SC 5,000", "S.C 5,000", "SRVC 5,000", "SC 10% 5,000"]) assert.equal(tax(`SUBTOTAL 50,000\n${line}\nTOTAL 55,000`), null, line);
  for (const line of ["PROMO -5,000", "VCR (5,000)", "LAIN 5,000"]) assert.equal(tax(`SUBTOTAL 60,000\n${line}\nTOTAL 55,000`), null, line);
  assert.equal(tax("TOTAL 110,000\nGOPAY 10,000\nOVO 100,000"), null);
  assert.equal(tax("TOTAL 55,000\nAnda Hemat 5,000\nTUNAI 60,000\nKEMBALI 5,000"), null);
});

test("a total below the subtotal replaces one above it only when the bill adds up to it", () => {
  const total = (...below) => recordFromLines(["TOTAL 100,000", "SUBTOTAL 90,909", "TAX 9,091", ...below].join("\n")).total;
  for (const line of ["TOTAL PCS 3", "TOTAL SAVINGS 5,000", "TOTAL POIN 100", "TOTAL 90,909"]) assert.equal(total(line), 100000, line);
  // A GST summary under a card payment.
  assert.equal(readLines("TOTAL 10.60\nVISA 10.60\nGST SUMMARY\nSUBTOTAL 10.00\nGST 0.60\nTOTAL 10.00 0.60").printed.total, "10.60");
});

test("a printed SUBTOTAL replaces HARGA JUAL, and an item line is no subtotal", () => {
  assert.equal(recordFromLines("HARGA JUAL 33,500\nDISKON 3,500\nSUBTOTAL 30,000\nTOTAL 30,000").subtotal, 30000);
  assert.equal(recordFromLines("NASI GORENG 36,000\n1 PORSI X 36,000 36,000\nPB1 3,600\nTOTAL 39,600").subtotal, null);
});
