// Coverage-accuracy curve and calibration from predictions and gold labels.
//
// node eval/curve.mjs <predictions.jsonl> <gold.jsonl> [outDir]
//
// predictions.jsonl: {"id": "...", "fields": {"total": {"value": 123, "confidence": 0.8}, ...}}
// gold.jsonl:        {"id": "...", "fields": {"total": 123, "tax": null, ...}}
//
// A document goes to review when its lowest field confidence is below the threshold.
// Accuracy is field-level, over documents the system kept.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { FIELDS, normalizeAmount } from "../src/record.js";

export function readJsonl(path) {
  return readFileSync(path, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
}

function fieldRows(predictions, gold) {
  const goldById = new Map(gold.map((g) => [g.id, g]));
  const docs = [];
  for (const p of predictions) {
    const g = goldById.get(p.id);
    if (!g) throw new Error(`no gold label for ${p.id}`);
    const fields = FIELDS.map((f) => {
      const pred = p.fields?.[f] ?? { value: null, confidence: 0 };
      return {
        field: f,
        confidence: pred.confidence,
        correct: normalizeAmount(pred.value) === normalizeAmount(g.fields[f]),
      };
    });
    docs.push({ id: p.id, docConfidence: Math.min(...fields.map((x) => x.confidence)), fields });
  }
  if (docs.length !== gold.length) throw new Error(`${gold.length - docs.length} gold documents have no prediction`);
  return docs;
}

export function coverageCurve(docs) {
  const thresholds = [...new Set([0, ...docs.map((d) => d.docConfidence), Infinity])].sort((a, b) => a - b);
  return thresholds.map((t) => {
    const kept = docs.filter((d) => d.docConfidence >= t);
    const keptFields = kept.flatMap((d) => d.fields);
    return {
      threshold: t,
      reviewShare: 1 - kept.length / docs.length,
      keptDocs: kept.length,
      fieldAccuracy: keptFields.length ? keptFields.filter((f) => f.correct).length / keptFields.length : null,
    };
  });
}

// Field accuracy on the documents kept when a fixed share goes to review, lowest confidence first.
// round(share x documents) go to review. Documents tied at the cut are chosen at random, and the
// result is the exact expected accuracy over that choice, so ties don't depend on file order.
export function accuracyAtReviewShares(docs, shares) {
  const sorted = [...docs].sort((a, b) => a.docConfidence - b.docConfidence);
  const correct = (d) => d.fields.filter((f) => f.correct).length;
  return shares.map((share) => {
    const k = Math.round(share * docs.length);
    const keptFields = docs.reduce((n, d) => n + d.fields.length, 0) - sorted.slice(0, k).reduce((n, d) => n + d.fields.length, 0);
    if (k === 0) return { share, reviewed: 0, fieldAccuracy: docs.reduce((n, d) => n + correct(d), 0) / keptFields };
    if (k === docs.length) return { share, reviewed: k, fieldAccuracy: null };
    const cut = sorted[k - 1].docConfidence;
    const below = sorted.filter((d) => d.docConfidence < cut).length;
    const tied = sorted.filter((d) => d.docConfidence === cut);
    const above = sorted.filter((d) => d.docConfidence > cut);
    const keptFromTied = tied.length - (k - below);
    const expectedCorrect = above.reduce((n, d) => n + correct(d), 0) + (keptFromTied / tied.length) * tied.reduce((n, d) => n + correct(d), 0);
    return { share, reviewed: k, fieldAccuracy: expectedCorrect / keptFields };
  });
}

export function calibration(docs, buckets = 10) {
  const all = docs.flatMap((d) => d.fields);
  const bins = Array.from({ length: buckets }, (_, i) => ({ lo: i / buckets, hi: (i + 1) / buckets, n: 0, conf: 0, correct: 0 }));
  for (const f of all) {
    const b = bins[Math.min(buckets - 1, Math.floor(f.confidence * buckets))];
    b.n += 1;
    b.conf += f.confidence;
    b.correct += f.correct ? 1 : 0;
  }
  let ece = 0;
  const table = bins.map((b) => {
    const meanConfidence = b.n ? b.conf / b.n : null;
    const accuracy = b.n ? b.correct / b.n : null;
    if (b.n) ece += (b.n / all.length) * Math.abs(accuracy - meanConfidence);
    return { lo: b.lo, hi: b.hi, n: b.n, meanConfidence, accuracy };
  });
  return { ece, buckets: table };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [predPath, goldPath, outDir = "results"] = process.argv.slice(2);
  if (!predPath || !goldPath) {
    console.error("usage: node eval/curve.mjs <predictions.jsonl> <gold.jsonl> [outDir]");
    process.exit(2);
  }
  const docs = fieldRows(readJsonl(predPath), readJsonl(goldPath));
  const curve = coverageCurve(docs);
  const cal = calibration(docs);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, "curve.csv"),
    "threshold,review_share,kept_docs,field_accuracy\n" +
      curve.map((r) => [r.threshold, r.reviewShare.toFixed(4), r.keptDocs, r.fieldAccuracy?.toFixed(4) ?? ""].join(",")).join("\n") +
      "\n",
  );
  writeFileSync(join(outDir, "calibration.json"), JSON.stringify(cal, null, 2) + "\n");
  const atShares = accuracyAtReviewShares(docs, [0, 0.05, 0.1, 0.2]);
  writeFileSync(
    join(outDir, "review_shares.csv"),
    "review_share,receipts_reviewed,field_accuracy\n" +
      atShares.map((r) => [r.share, r.reviewed, r.fieldAccuracy?.toFixed(4) ?? ""].join(",")).join("\n") +
      "\n",
  );
  const noReview = curve[0];
  console.log(`documents: ${docs.length}`);
  console.log(`field accuracy with no review: ${noReview.fieldAccuracy?.toFixed(3)}`);
  console.log(`expected calibration error: ${cal.ece.toFixed(3)}`);
  for (const r of atShares) console.log(`review ${Math.round(r.share * 100)}% (${r.reviewed} receipts): field accuracy ${r.fieldAccuracy?.toFixed(3)}`);
  console.log(`wrote curve.csv, calibration.json and review_shares.csv in ${outDir}`);
}

export { fieldRows };
