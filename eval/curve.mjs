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
  const noReview = curve[0];
  console.log(`documents: ${docs.length}`);
  console.log(`field accuracy with no review: ${noReview.fieldAccuracy?.toFixed(3)}`);
  console.log(`expected calibration error: ${cal.ece.toFixed(3)}`);
  console.log(`wrote ${join(outDir, "curve.csv")} and ${join(outDir, "calibration.json")}`);
}

export { fieldRows };
