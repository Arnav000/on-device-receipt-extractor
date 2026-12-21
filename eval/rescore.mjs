// Re-derive a run's fields from its saved transcripts (`raw`) with the current recordFromLines,
// so a parser change can be measured without running the model again.
// Usage: node eval/rescore.mjs <in predictions.jsonl> <out predictions.jsonl>
import fs from "node:fs";
import { combineSamples, recordFromLines } from "../src/record.js";
import { readJsonl } from "./curve.mjs";

const [input, output] = process.argv.slice(2);
const lines = readJsonl(input).map(({ id, raw }) => {
  const { fields } = combineSamples(raw.map(recordFromLines));
  return JSON.stringify({ id, fields, raw });
});
fs.writeFileSync(output, lines.join("\n") + "\n");
console.log(`rescored ${lines.length} documents into ${output}`);
