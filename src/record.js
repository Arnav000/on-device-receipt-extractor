// Pure logic shared by the browser page and the evaluation harness.

export const FIELDS = ["subtotal", "tax", "total", "cash", "change"];

// Amounts are compared as integers. "1,591,600", "1.591.600" and 1591600 are the same amount.
// A separator and exactly two final digits is a printed decimal part and is dropped, so
// "316,017.00" is 316017 (LABELLING.md rule 1).
export function normalizeAmount(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value) : null;
  const digits = String(value).trim().replace(/[.,]\d{2}$/, "").replace(/[^0-9]/g, "");
  return digits === "" ? null : Number(digits);
}

// Parse one raw model answer. Returns null when it is not a usable record.
export function parseRecord(raw) {
  let obj;
  try {
    obj = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (!obj || typeof obj !== "object") return null;
  const record = {};
  for (const f of FIELDS) record[f] = normalizeAmount(obj[f]);
  return record;
}

// Labels CORD's Indonesian receipts print for each field, checked in this order so that
// "SUB TOTAL" is not read as a total and "Total Tax Included" is read as tax.
const LINE_LABELS = [
  ["subtotal", /\bSUB\s*-?\s*(TOTAL|TTL)\b|\bNET\s+SALES\b/i],
  ["tax", /\b(TAX|PB\s*-?\s*1|PPN|PAJAK)\b/i],
  ["total", /\b(GRAND\s*)?TOTAL\b(?!\s*(QTY|ITEM|DISC))|\bAMOUNT\s+DUE\b/i],
  ["cash", /\b(CASH|TUNAI)\b/i],
  ["change", /\b(CHANGED?|KEMBALI(AN)?)\b/i],
];

// The last amount on a line, ignoring percentages like "(10%)" and a currency prefix like "Rp38.000".
function lineAmount(line) {
  const numbers = line.replace(/\d+([.,]\d+)?\s*%/g, "").replace(/\bRp\.?\s*/gi, " ").match(/(?<![A-Za-z\d])\d[\d.,]*/g);
  if (!numbers) return null;
  return normalizeAmount(numbers.at(-1).replace(/[.,]+$/, ""));
}

// Turn a model's transcript of a receipt's printed lines into a record. A field is null when
// no transcribed line carries its label with an amount, so null comes from what the model
// transcribed, not from the model choosing to write null or 0. A label claims its field only
// with an amount on its line or, when alone, on the next line; so a preamble like "from the
// first subtotal line down:" claims nothing. The first claim wins (LABELLING.md rule 3).
// Returns null when no field is claimed: a looping or unlabelled transcript is not a usable
// answer and must lower confidence, not count as a confident all-null record.
export function recordFromLines(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const labelOf = (line) => LINE_LABELS.find(([, re]) => re.test(line))?.[0];
  const record = Object.fromEntries(FIELDS.map((f) => [f, null]));
  let claimed = false;
  lines.forEach((line, i) => {
    const field = labelOf(line);
    if (!field || record[field] !== null) return;
    const next = lines[i + 1];
    const amount = lineAmount(line) ?? (next && !labelOf(next) ? lineAmount(next) : null);
    if (amount === null) return;
    record[field] = amount;
    claimed = true;
  });
  return claimed ? record : null;
}

// Arithmetic the receipt must satisfy. A check is skipped when a field it needs is missing.
export function crossChecks(r) {
  const checks = [];
  if (r.subtotal !== null && r.total !== null) {
    // Service charges and rounding sit between subtotal+tax and total on some receipts, so total >= subtotal is the safe check.
    checks.push({ name: "total >= subtotal", fields: ["subtotal", "total"], ok: r.total >= r.subtotal });
  }
  if (r.subtotal !== null && r.tax !== null && r.total !== null) {
    checks.push({ name: "subtotal + tax <= total", fields: ["subtotal", "tax", "total"], ok: r.subtotal + r.tax <= r.total });
  }
  if (r.cash !== null && r.change !== null && r.total !== null) {
    checks.push({ name: "cash - change == total", fields: ["cash", "change", "total"], ok: r.cash - r.change === r.total });
  }
  return checks;
}

// Combine several sampled records into one record with a confidence per field.
// Confidence = share of parsed samples that agree with the majority value,
// halved for any field involved in a failed cross-field check.
export function combineSamples(rawSamples) {
  const parsed = rawSamples.map(parseRecord).filter(Boolean);
  const fields = {};
  for (const f of FIELDS) {
    if (parsed.length === 0) {
      fields[f] = { value: null, confidence: 0 };
      continue;
    }
    const counts = new Map();
    for (const r of parsed) {
      const key = JSON.stringify(r[f]);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const [bestKey, bestCount] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    fields[f] = { value: JSON.parse(bestKey), confidence: bestCount / rawSamples.length };
  }
  const majority = Object.fromEntries(FIELDS.map((f) => [f, fields[f].value]));
  const checks = crossChecks(majority);
  for (const c of checks) {
    if (!c.ok) for (const f of c.fields) fields[f].confidence /= 2;
  }
  return { fields, checks, samples: rawSamples.length, parsed: parsed.length };
}
