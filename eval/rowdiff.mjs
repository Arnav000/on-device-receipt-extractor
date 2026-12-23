// How the input rows differ before scoring: receipts whose transcript changed, and receipts whose
// extracted record changed, between two rows of the same run.
// node eval/rowdiff.mjs <a/predictions.jsonl> <b/predictions.jsonl>
import { recordFromLines } from "../src/record.js";
import { loadRow } from "./score.mjs";

const [a, b] = process.argv.slice(2).map(loadRow);
let transcript = 0, record = 0, n = 0;
for (const id of Object.keys(a)) {
  n++;
  const ta = a[id].transcripts[0], tb = b[id].transcripts[0];
  if (ta !== tb) transcript++;
  if (JSON.stringify(recordFromLines(ta)) !== JSON.stringify(recordFromLines(tb))) record++;
}
console.log(`${n} receipts: transcript differs on ${transcript}, extracted record differs on ${record}`);
