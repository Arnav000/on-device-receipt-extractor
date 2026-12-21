// Aggregate view of a run: how the committed confidence and the signals it dropped sort receipts for
// review, and how many right and wrong fields each one flags (confidence below 1).
// Prints counts only, never which receipt or field: a held-out set stays unread.
// Usage: node eval/signals.mjs <run folder>
import { combineRenderings, ARITHMETIC_FACTOR, FIELDS, normalizeAmount } from "../src/record.js";
import { readJsonl, accuracyAtReviewShares, calibration } from "./curve.mjs";

const dir = process.argv[2];
const gold = new Map(readJsonl(`${dir}/gold.jsonl`).map((g) => [g.id, g.fields]));
const runs = readJsonl(`${dir}/predictions.jsonl`).map((p) => ({ g: gold.get(p.id), out: combineRenderings(p.raw) }));
const SHARES = [0, 0.05, 0.1, 0.2];
const arithmetic = (o) => ARITHMETIC_FACTOR[o.arithmetic.status];
const signals = {
  "committed: blank-with-unclaimed only": (o, f) => o.fields[f].confidence,
  "arithmetic only": (o) => arithmetic(o),
  "previous: arithmetic x blank-with-unclaimed": (o, f) => o.fields[f].confidence * arithmetic(o),
  "earlier: rendering agreement x arithmetic": (o, f) => o.fields[f].agreement * arithmetic(o),
};
const correct = (g, out, f) => normalizeAmount(out.fields[f].value) === normalizeAmount(g[f]);
const nWrong = runs.reduce((n, { g, out }) => n + FIELDS.filter((f) => !correct(g, out, f)).length, 0);
const nFields = runs.length * FIELDS.length;
// Expected wrong fields that leave with the k lowest-confidence receipts; receipts tied at the
// cut contribute in proportion, as in accuracyAtReviewShares.
function wrongReviewed(docs, k) {
  if (k === 0) return 0;
  const sorted = [...docs].sort((a, b) => a.docConfidence - b.docConfidence);
  const wrong = (d) => d.fields.filter((f) => !f.correct).length;
  const cut = sorted[k - 1].docConfidence;
  const below = sorted.filter((d) => d.docConfidence < cut);
  const tied = sorted.filter((d) => d.docConfidence === cut);
  return below.reduce((n, d) => n + wrong(d), 0) + ((k - below.length) / tied.length) * tied.reduce((n, d) => n + wrong(d), 0);
}
for (const [name, conf] of Object.entries(signals)) {
  const docs = runs.map(({ g, out }) => {
    const fields = FIELDS.map((f) => ({ confidence: conf(out, f), correct: correct(g, out, f) }));
    return { docConfidence: Math.min(...fields.map((x) => x.confidence)), fields };
  });
  const at = accuracyAtReviewShares(docs, SHARES);
  const all = docs.flatMap((d) => d.fields);
  const flagged = (ok) => all.filter((x) => x.correct === ok && x.confidence < 1).length;
  const flaggedDocs = docs.filter((d) => d.docConfidence < 1).length;
  console.log(name);
  console.log(`  accuracy at review share  ${at.map((r) => `${Math.round(r.share * 100)}% (${r.reviewed}): ${r.fieldAccuracy.toFixed(3)}`).join("  ")}`);
  console.log(`  wrong fields taken out  ${at.map((r) => `${Math.round(r.share * 100)}%: ${wrongReviewed(docs, r.reviewed).toFixed(1)}`).join("  ")}`);
  console.log(`  ECE ${calibration(docs).ece.toFixed(3)}`);
  console.log(`  flags (confidence < 1): ${flagged(false)} of ${nWrong} wrong fields, ${flagged(true)} of ${nFields - nWrong} right fields; ${flaggedDocs} of ${docs.length} receipts`);
}
// Random review: k receipts drawn at random hold k/n of the wrong fields on average, and the
// expected accuracy of the rest equals the accuracy with no review.
const acc0 = 1 - nWrong / nFields;
console.log("random review (expected)");
console.log(`  accuracy ${acc0.toFixed(3)} at every share; wrong fields taken out at ${SHARES.map((s) => `${Math.round(s * 100)}%: ${((Math.round(s * runs.length) / runs.length) * nWrong).toFixed(1)}`).join("  ")}`);
const tally = {};
for (const { g, out } of runs) {
  const wrong = FIELDS.some((f) => !correct(g, out, f));
  const key = `arithmetic ${out.arithmetic.status}, ${out.unclaimed.length ? "unclaimed amount" : "no unclaimed amount"}, ${FIELDS.some((f) => out.fields[f].blankSuspect) ? "blank flagged" : "no blank flagged"}: ${wrong ? "some field wrong" : "all fields right"}`;
  tally[key] = (tally[key] ?? 0) + 1;
}
console.log("receipts by outcome:");
for (const [k, n] of Object.entries(tally).sort()) console.log(`  ${n}  ${k}`);
const missedBlanks = runs.reduce((n, { g, out }) => n + FIELDS.filter((f) => out.fields[f].value === null && g[f] !== null).length, 0);
const caught = runs.reduce((n, { g, out }) => n + FIELDS.filter((f) => out.fields[f].value === null && g[f] !== null && out.fields[f].blankSuspect).length, 0);
const absentFlagged = runs.reduce((n, { g, out }) => n + FIELDS.filter((f) => out.fields[f].value === null && g[f] === null && out.fields[f].blankSuspect).length, 0);
const absent = runs.reduce((n, { g, out }) => n + FIELDS.filter((f) => out.fields[f].value === null && g[f] === null).length, 0);
console.log(`blanks: ${caught} of ${missedBlanks} missed blanks flagged; ${absentFlagged} of ${absent} genuinely absent blanks flagged`);
