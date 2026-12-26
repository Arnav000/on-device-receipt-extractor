// The current parser against an earlier one on the same CORD transcripts, all five fields
// (results/CORD_TRAIN_PLAN.md). eval/score.mjs keeps training receipts apart and gives them no gap.
//
// node eval/score-cord-train.mjs --gold <dir> --pred <predictions.jsonl> --parser <old record.js>
//                                [--old-pred <predictions cut to the old cap>] [--out <folder>] [--changes]
//
// --changes lists every field the two parsers read differently.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FIELDS, recordFromLines, combineRenderings, BLANK_WITH_UNCLAIMED } from "../src/record.js";
import { report, loadRow, readJsonl, refuseHoldout } from "./score.mjs";
import { bootstrapDraws, interval, reviewPoint } from "./metrics.mjs";

const REVIEW = 0.2;
const B = 10000;
const blank = Object.fromEntries(FIELDS.map((f) => [f, null]));

async function main() {
  const args = process.argv.slice(2);
  const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  refuseHoldout(opt("--gold"), false);
  const old = await import(pathToFileURL(path.resolve(opt("--parser"))));
  const gold = readJsonl(path.join(opt("--gold"), "gold.jsonl"));
  const now = loadRow(opt("--pred"));
  const before = loadRow(opt("--old-pred") ?? opt("--pred"));
  const missing = gold.filter((g) => !now[g.id] || !before[g.id]);
  if (missing.length) throw new Error(`${missing.length} receipts have no answer`);

  // The earlier parser's record goes in as a finished answer, so report() doesn't parse it again.
  const oldRecord = Object.fromEntries(gold.map((g) => [g.id, old.recordFromLines(before[g.id].transcripts[0]) ?? blank]));
  const rows = {
    "earlier parser": Object.fromEntries(gold.map((g) => [g.id, { answer: JSON.stringify(oldRecord[g.id]) }])),
    "current parser": Object.fromEntries(gold.map((g) => [g.id, { transcripts: [now[g.id].transcripts[0]] }])),
  };
  const r = report(rows, gold, { gaps: [["earlier parser", "current parser"]], B });

  const changes = [];
  // Receipts scored under each confidence rule, on the current parser's fields.
  const docs = { now: [], before: [] };
  const flips = Object.fromEntries(FIELDS.map((f) => [f, { fixed: 0, broken: 0 }]));
  for (const g of gold) {
    const text = now[g.id].transcripts[0];
    const record = recordFromLines(text);
    const { fields } = combineRenderings([text]);
    const rule = {
      now: (f) => fields[f].confidence,
      before: (f) => (record === null ? 0 : fields[f].blankSuspect ? BLANK_WITH_UNCLAIMED : 1),
    };
    for (const k of ["now", "before"]) {
      const scored = FIELDS.map((f) => ({ correct: fields[f].value === g.fields[f], confidence: rule[k](f) }));
      docs[k].push({ fields: scored, docConfidence: Math.min(...scored.map((x) => x.confidence)) });
    }
    for (const f of FIELDS) {
      const a = oldRecord[g.id][f], b = fields[f].value, want = g.fields[f];
      if (a === want && b !== want) flips[f].broken++;
      if (a !== want && b === want) flips[f].fixed++;
      if (a !== b) changes.push({ id: g.id, field: f, label: want, earlier: a, current: b, kind: a === want ? "BROKEN" : b === want ? "fixed" : "wrong both times" });
    }
  }
  const draws = bootstrapDraws(gold.length, B);
  const caught = (k) => (s) => reviewPoint(s[k], REVIEW).wrongReviewed;
  const show = (i, scale = 1) => `${(scale * i.point).toFixed(1)} [${(scale * i.lo).toFixed(1)}, ${(scale * i.hi).toFixed(1)}]`;
  const all = (k) => docs[k].flatMap((d) => d.fields);
  const wrong = all("now").filter((x) => !x.correct).length;
  const flagLine = (name, k) => `| ${name} | ${show(interval(docs, draws, caught(k)))} | ${docs[k].filter((d) => d.docConfidence < 1).length} | ${all(k).filter((x) => !x.correct && x.confidence < 1).length} | ${all(k).filter((x) => x.correct && x.confidence < 1).length} | ${show(interval(docs, draws, (s) => reviewPoint(s[k], REVIEW).accuracy), 100)} |`;
  const sum = (key) => FIELDS.reduce((n, f) => n + flips[f][key], 0);
  const md = [
    r.md, "",
    "Fields that changed between right and wrong:", "",
    `| | ${FIELDS.join(" | ")} | all |`, `| --- | ${FIELDS.map(() => "---").join(" | ")} | --- |`,
    `| wrong before, right now | ${FIELDS.map((f) => flips[f].fixed).join(" | ")} | ${sum("fixed")} |`,
    `| right before, wrong now | ${FIELDS.map((f) => flips[f].broken).join(" | ")} | ${sum("broken")} |`, "",
    `Confidence rules on the current parser's fields, ${wrong} wrong. At ${100 * REVIEW}% review, random review would catch ${(REVIEW * wrong).toFixed(1)}.`, "",
    `| Rule | Wrong fields caught at ${100 * REVIEW}% review | Receipts flagged | Wrong fields flagged | Right fields flagged | Accuracy on the rest, % |`, "| --- | --- | --- | --- | --- | --- |",
    flagLine("now", "now"), flagLine("at the CORD holdout run", "before"), "",
    `Caught, now minus before: ${show(interval(docs, draws, (s) => caught("now")(s) - caught("before")(s)))}, paired bootstrap.`, "",
  ].join("\n");
  console.log(md);
  if (opt("--out")) {
    fs.mkdirSync(opt("--out"), { recursive: true });
    fs.writeFileSync(path.join(opt("--out"), "scores.md"), md);
  }
  if (args.includes("--changes")) for (const c of changes) console.log(`${c.kind}: ${c.id} ${c.field} label ${c.label} earlier ${c.earlier} current ${c.current}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
