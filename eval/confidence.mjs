// Which confidence signal earns a place: the committed unclaimed-amount rule, rendering agreement,
// and the two multiplied, on the same answers. Development receipts only.
//
// node eval/confidence.mjs --gold <receipt dir> --row <predictions.jsonl with three renderings>
//                          [--out <folder>] [--B 10000]
//
// The answers are fixed; only the confidence differs between signals, so accuracy with no review
// is the same for all of them and only review order, flag counts and calibration move.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scoreRows, bootstrapDraws, SIGNALS, interval, reviewPoint } from "./metrics.mjs";
import { readJsonl, loadRow, refuseHoldout, curveSection, SHARES } from "./score.mjs";

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const get = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  const goldDir = get("--gold"), rowFile = get("--row"), out = get("--out"), B = Number(get("--B", 10000));
  refuseHoldout(goldDir, false);
  refuseHoldout(rowFile, false);
  const gold = readJsonl(path.join(goldDir, "gold.jsonl"));
  const row = loadRow(rowFile);
  const renderings = new Set(Object.values(row).map((a) => a.transcripts.length));
  if (renderings.size !== 1 || !renderings.has(3)) throw new Error(`every receipt needs three renderings; found ${[...renderings]}`);
  const draws = bootstrapDraws(gold.length, B);
  const md = [`# Confidence signals on ${goldDir}`, "", `Answers: ${rowFile}. ${gold.length} receipts, ${B} bootstrap resamples of receipts.`, ""];
  const json = {};
  const all = {};
  for (const signal of Object.keys(SIGNALS)) {
    const scored = scoreRows({ [signal]: row }, gold, { signal });
    all[signal] = scored[signal];
    const c = curveSection(scored, draws, signal);
    md.push(`## ${signal}`, "", c.md);
    json[signal] = c.json;
  }
  // Paired: the same resampled receipts for both signals, so the difference has its own interval.
  // Expected wrong fields taken out by review, signal minus committed rule, per review share.
  md.push("## Paired difference from the committed rule", "", "Wrong fields taken out by review (expected), signal minus committed, with a paired 95% interval:", "");
  md.push(`| Signal | ${SHARES.filter((s) => s > 0).map((s) => `${Math.round(s * 100)}%`).join(" | ")} |`, `| --- | ${SHARES.filter((s) => s > 0).map(() => "---").join(" | ")} |`);
  json.paired = {};
  for (const signal of Object.keys(SIGNALS).filter((s) => s !== "committed")) {
    const cells = SHARES.filter((s) => s > 0).map((share) => interval(all, draws, (x) => reviewPoint(x[signal], share).wrongReviewed - reviewPoint(x.committed, share).wrongReviewed));
    json.paired[signal] = cells;
    md.push(`| ${signal} | ${cells.map((c) => `${c.point.toFixed(1)} [${c.lo.toFixed(1)}, ${c.hi.toFixed(1)}]`).join(" | ")} |`);
  }
  md.push("");
  const text = md.join("\n");
  console.log(text);
  if (out) {
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, "confidence.md"), text + "\n");
    fs.writeFileSync(path.join(out, "confidence.json"), JSON.stringify(json, null, 2) + "\n");
  }
}
