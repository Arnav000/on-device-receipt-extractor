// Score totals on one part of SROIE (results/SROIE_PLAN.md). SROIE labels no other field we read.
//
// node eval/score-sroie.mjs --part dev-1 --pred <predictions.jsonl> [--parser <old record.js>]
//                           [--out <folder>] [--errors] [--holdout]
//
// Primary: the printed text of the total the parser chose equals the label to the sen.
// --parser scores a second parser, one without decimals (whole units only), on the same transcripts.
// Its confidence rule is compared with this one: wrong totals caught when 20% of receipts, the least
// confident first, go to review.
// --errors lists the wrong receipts; refused for the holdout.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readLines, combineRenderings, normalizeAmount } from "../src/record.js";
import { readJsonl, refuseHoldout } from "./score.mjs";
import { reviewPoint } from "./metrics.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const B = 10000;
const SEED = 20261225;

// Text to whole sen: "1,234.50" and "RM1234.5" are 123450, "9" is 900. A last group of one or two
// digits after a separator is the decimal part. null when there is no digit.
export function toSen(text) {
  const m = String(text ?? "").replace(/\s/g, "").match(/\d[\d.,]*/);
  if (!m) return null;
  const [, whole, dec] = m[0].replace(/[.,]+$/, "").match(/^(.*?)(?:[.,](\d{1,2}))?$/);
  return Number(whole.replace(/[.,]/g, "") || 0) * 100 + Number((dec ?? "").padEnd(2, "0"));
}

// The floor a reader should compare with: the largest amount with two decimals in the transcript.
export function largestAmount(text) {
  const found = (String(text).match(/\d[\d,]*\.\d{2}(?!\d)/g) ?? []).map(toSen);
  return found.length ? Math.max(...found) : null;
}

// 95% interval from resampling whole shops: receipts from one shop share a layout.
export function shopInterval(rows, stat) {
  const shops = [...Map.groupBy(rows, (r) => r.shop).values()];
  let s = SEED;
  const rand = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const draws = Array.from({ length: B }, () => stat(shops.flatMap(() => shops[Math.floor(rand() * shops.length)]))).sort((a, b) => a - b);
  return { point: stat(rows), lo: draws[Math.floor(0.025 * B)], hi: draws[Math.ceil(0.975 * B) - 1] };
}

const REVIEW = 0.2;
const caught = (key) => (rows) => reviewPoint(rows.map((r) => ({ fields: [{ correct: r.exact }], docConfidence: r[key] })), REVIEW).wrongReviewed;
const lowest = (fields) => Math.min(...Object.values(fields).map((f) => f.confidence));

async function main() {
  const args = process.argv.slice(2);
  const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const allow = args.includes("--holdout");
  const dir = path.join(ROOT, "data", "sroie", opt("--part"));
  refuseHoldout(dir, allow);
  if (allow && args.includes("--errors")) throw new Error("no error list for the holdout before its numbers are committed");
  const old = opt("--parser") ? await import(pathToFileURL(path.resolve(opt("--parser")))) : null;
  const gold = readJsonl(path.join(dir, "gold.jsonl"));
  const pred = Object.fromEntries(readJsonl(opt("--pred")).map((p) => [p.id, p]));
  const missing = gold.filter((g) => !pred[g.id]);
  if (missing.length) throw new Error(`${missing.length} receipts have no answer`);
  const unlabelled = gold.filter((g) => toSen(g.total) === null);
  const rows = gold.filter((g) => toSen(g.total) !== null).map((g) => {
    const text = pred[g.id].raw[0];
    const want = toSen(g.total);
    const read = readLines(text);
    const got = read.record?.total == null ? null : toSen(read.printed.total);
    const { fields, unclaimed } = combineRenderings([text]);
    const units = (n) => n === Math.trunc(want / 100);
    return { id: g.id, shop: g.shop, label: g.total, got, text, exact: got === want, units: units(read.record?.total ?? null), blank: got === null, floor: largestAmount(text) === want, flagged: Object.values(fields).some((f) => f.confidence < 1), unclaimed: unclaimed.length, confidence: lowest(fields), oldConfidence: old ? lowest(old.combineRenderings([text]).fields) : null, old: old ? units(old.recordFromLines(text)?.total ?? null) : null, filled: Object.values(read.record ?? {}).filter((v) => v !== null).length };
  });
  const mean = (key) => (rs) => rs.reduce((a, r) => a + (r[key] ? 1 : 0), 0) / rs.length;
  const show = (i) => `${(100 * i.point).toFixed(1)} [${(100 * i.lo).toFixed(1)}, ${(100 * i.hi).toFixed(1)}]`;
  const line = (name, key) => `| ${name} | ${show(shopInterval(rows, mean(key)))} | ${rows.filter((r) => r[key]).length} |`;
  const reviewLine = (name, stat) => { const i = shopInterval(rows, stat); return `Wrong totals caught at ${100 * REVIEW}% review, ${name}: ${i.point.toFixed(1)} [${i.lo.toFixed(1)}, ${i.hi.toFixed(1)}].`; };
  const md = [
    `SROIE ${opt("--part")}: ${rows.length} receipts from ${new Set(rows.map((r) => r.shop)).size} shops, ${unlabelled.length} left out for a label with no amount.`, "",
    "| Total right, % [95%, resampling shops] | | Receipts |", "| --- | --- | --- |",
    line("**to the sen (primary)**", "exact"), line("whole units, as the page shows it", "units"),
    ...(old ? [line("whole units, earlier parser", "old"), `| whole units, this parser minus earlier | ${show(shopInterval(rows, (rs) => mean("units")(rs) - mean("old")(rs)))} | |`] : []),
    line("floor: largest amount in the transcript, to the sen", "floor"), "",
    `Wrong: ${rows.filter((r) => !r.exact).length}, of which blank ${rows.filter((r) => r.blank).length}. Receipts flagged by the confidence rule: ${rows.filter((r) => r.flagged).length}; wrong ones among them: ${rows.filter((r) => r.flagged && !r.exact).length}.`, "",
    reviewLine("this confidence rule", caught("confidence")),
    ...(old ? [reviewLine("the earlier one", caught("oldConfidence")), reviewLine("this one minus the earlier", (rs) => caught("confidence")(rs) - caught("oldConfidence")(rs))] : []),
    `Reviewing at random would catch ${(REVIEW * rows.filter((r) => !r.exact).length).toFixed(1)}.`, "",
  ].join("\n");
  console.log(md);
  if (opt("--out")) { fs.mkdirSync(opt("--out"), { recursive: true }); fs.writeFileSync(path.join(opt("--out"), "scores.md"), md); }
  if (args.includes("--errors")) for (const r of rows.filter((x) => !x.exact)) {
    const near = r.text.split("\n").filter((l) => /tot|amount|due|cash|change|round|tax|gst/i.test(l) || (toSen(r.label) !== null && l.replace(/[^\d.]/g, " ").split(/\s+/).some((t) => t && toSen(t) === toSen(r.label))));
    console.log(`\n## ${r.id} label ${r.label} got ${r.got === null ? "blank" : r.got / 100} (${r.text.length} chars)\n${near.slice(-14).join("\n")}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
