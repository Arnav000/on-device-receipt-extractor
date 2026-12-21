// Aggregate view of a rendering run: how each confidence signal, alone and combined, sorts
// receipts for review, and how many right and wrong fields each one marks down.
// Prints counts only, never which receipt or field: a held-out set stays unread.
// Usage: node eval/signals.mjs <run folder>
import { combineRenderings, FIELDS, normalizeAmount } from "../src/record.js";
import { readJsonl, accuracyAtReviewShares } from "./curve.mjs";

const dir = process.argv[2];
const gold = new Map(readJsonl(`${dir}/gold.jsonl`).map((g) => [g.id, g.fields]));
const runs = readJsonl(`${dir}/predictions.jsonl`).map((p) => ({ g: gold.get(p.id), out: combineRenderings(p.raw) }));
const SHARES = [0, 0.05, 0.1, 0.2];
const signals = {
  combined: (o, f) => o.fields[f].confidence,
  "rendering agreement only": (o, f) => o.fields[f].agreement,
  "arithmetic only": (o) => ({ pass: 1, unchecked: 0.5, fail: 0.25 })[o.arithmetic.status],
};
for (const [name, conf] of Object.entries(signals)) {
  const docs = runs.map(({ g, out }) => {
    const fields = FIELDS.map((f) => ({ confidence: conf(out, f), correct: normalizeAmount(out.fields[f].value) === normalizeAmount(g[f]) }));
    return { docConfidence: Math.min(...fields.map((x) => x.confidence)), fields };
  });
  const at = accuracyAtReviewShares(docs, SHARES).map((r) => `${Math.round(r.share * 100)}%: ${r.fieldAccuracy.toFixed(3)}`).join("  ");
  const marked = (ok) => docs.flatMap((d) => d.fields).filter((x) => x.correct === ok);
  const low = (xs) => xs.filter((x) => x.confidence < 1).length;
  console.log(`${name}\n  accuracy at review share  ${at}`);
  console.log(`  wrong fields marked below 1: ${low(marked(false))} of ${marked(false).length}; right fields marked below 1: ${low(marked(true))} of ${marked(true).length}`);
}
const tally = {};
for (const { g, out } of runs) {
  const wrong = FIELDS.some((f) => normalizeAmount(out.fields[f].value) !== normalizeAmount(g[f]));
  const key = `${out.arithmetic.status} (${out.arithmetic.reason}), ${wrong ? "some field wrong" : "all fields right"}`;
  tally[key] = (tally[key] ?? 0) + 1;
}
console.log("receipts by arithmetic outcome:");
for (const [k, n] of Object.entries(tally).sort()) console.log(`  ${n}  ${k}`);
const changed = runs.filter(({ out }) => FIELDS.some((f) => out.fields[f].agreement < 1)).length;
console.log(`receipts where any field changes between renderings: ${changed} of ${runs.length}`);
