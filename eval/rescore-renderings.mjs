// Re-derive a rendering run's fields and confidence from its saved transcripts (`raw`) with the
// current combineRenderings, so a confidence change can be measured without running the model.
// Usage: node eval/rescore-renderings.mjs <in predictions.jsonl> <out predictions.jsonl>
import fs from "node:fs";
import { combineRenderings } from "../src/record.js";
import { readJsonl } from "./curve.mjs";

const [input, output] = process.argv.slice(2);
const lines = readJsonl(input).map(({ id, raw }) => JSON.stringify({ id, fields: combineRenderings(raw).fields, raw }));
fs.writeFileSync(output, lines.join("\n") + "\n");
console.log(`rescored ${lines.length} documents into ${output}`);
