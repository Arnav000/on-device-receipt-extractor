import { readJsonl } from "./curve.mjs";
const d = process.argv[2];
const p = new Map(readJsonl(`${d}/predictions.jsonl`).map((r) => [r.id, r]));
const c = { nullOk: 0, valueOk: 0, nullForValue: 0, valueForNull: 0, wrongValue: 0 };
let unusable = 0, samples = 0;
for (const g of readJsonl(`${d}/gold.jsonl`)) {
  const r = p.get(g.id);
  for (const [f, gv] of Object.entries(g.fields)) {
    const pv = r.fields[f].value;
    if (gv === null) c[pv === null ? "nullOk" : "valueForNull"]++;
    else if (pv === null) c.nullForValue++;
    else c[pv === gv ? "valueOk" : "wrongValue"]++;
  }
}
console.log(c);

