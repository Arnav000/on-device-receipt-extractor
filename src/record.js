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

// An item price: the last number on a line, negative when printed with a leading minus
// (a discount). Only numbers that look like money count, so a receipt number, a date or an
// item count is not read as a price: digits grouped in threes ("28.182", "1,250,000"), or a
// plain number of at least 100 that is a whole multiple of 100 ("60000"). A unit price
// ("1X @11000") and a line led by a barcode, which repeats the price of the line above it,
// are not item prices.
function itemAmount(line) {
  if (/@\s*(Rp\.?\s*)?[\d.,]+\s*$/i.test(line) || /^\d{8,}\b/.test(line)) return null;
  const cleaned = line.replace(/\d+([.,]\d+)?\s*%/g, "").replace(/\bRp\.?\s*/gi, " ");
  const tokens = [...cleaned.matchAll(/(-?)\s*(?<![A-Za-z\d])(\d[\d.,]*)/g)];
  if (tokens.length === 0) return null;
  const [, minus, token] = tokens.at(-1);
  const digits = token.replace(/[.,]+$/, "");
  const grouped = /^\d{1,3}([.,]\d{3})+([.,]\d{2})?$/.test(digits);
  const amount = normalizeAmount(digits);
  if (amount === null) return null;
  if (!grouped && !(amount >= 100 && amount % 100 === 0)) return null;
  return minus ? -amount : amount;
}

// The item lines are the priced lines above the first line that carries a field label.
// Returns the sum of their prices, or null when there is no priced line there.
export function itemsSum(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const labelOf = (line) => LINE_LABELS.find(([, re]) => re.test(line))?.[0];
  const firstLabelled = lines.findIndex(labelOf);
  const above = firstLabelled === -1 ? [] : lines.slice(0, firstLabelled);
  const prices = above.map(itemAmount).filter((a) => a !== null);
  return prices.length === 0 ? null : prices.reduce((a, b) => a + b, 0);
}

// Does the sum of the item lines plus tax come to the extracted total?
//   pass:      |items + tax - total| or |items - total| is within 1% of the total. The second
//              form covers receipts whose prices already include the tax they print.
//   fail:      neither is, or a cross-field check (below) fails.
//   unchecked: no item lines were found, or there is no total to check against. This is not a
//              pass: such a receipt gets less confidence than one whose sums agree.
// A receipt with no tax line is checked with tax = 0: it either has no tax or includes it in
// its prices, and either way items must then come to the total.
export function arithmeticCheck(text, record) {
  if (record === null) return { status: "unchecked", reason: "no usable transcript" };
  if (crossChecks(record).some((c) => !c.ok)) return { status: "fail", reason: "a cross-field check fails" };
  const items = itemsSum(text);
  if (items === null) return { status: "unchecked", reason: "no item lines" };
  if (record.total === null) return { status: "unchecked", reason: "no total", items };
  const tolerance = Math.max(0.01 * Math.abs(record.total), 1);
  const tax = record.tax ?? 0;
  const ok = Math.abs(items + tax - record.total) <= tolerance || Math.abs(items - record.total) <= tolerance;
  return { status: ok ? "pass" : "fail", reason: ok ? "items and tax come to the total" : "items and tax don't come to the total", items };
}

// Arithmetic the receipt must satisfy. A check is skipped when a field it needs is missing.
export function crossChecks(r) {
  const checks = [];
  if (r.subtotal !== null && r.total !== null) {
    // Service charges and rounding sit between subtotal+tax and total on some receipts, so total >= subtotal is the safe check.
    checks.push({ name: "total >= subtotal", fields: ["subtotal", "total"], ok: r.total >= r.subtotal });
  }
  if (r.subtotal !== null && r.tax !== null && r.total !== null) {
    // A receipt whose prices include tax prints the tax but has total == subtotal.
    checks.push({ name: "subtotal + tax <= total, or tax included", fields: ["subtotal", "tax", "total"], ok: r.subtotal + r.tax <= r.total || r.subtotal === r.total });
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

// One confidence per field from two signals that can disagree with the model, where resampling
// a near-deterministic OCR model only agrees with its own mistakes:
//   rendering agreement: the share of renderings (the page at its own scale, rescaled,
//     binarised) whose transcript gives the same value for the field as the first one does.
//     An unusable transcript agrees with nothing.
//   arithmetic factor, for every field on the receipt: 1 when the item lines and tax come to the
//     total, 0.5 when that can't be checked (no item lines, no total), 0.25 when it fails.
// confidence = rendering agreement x arithmetic factor. The reported value is the first
// rendering's. With no usable first transcript every field is null with confidence 0.
export const ARITHMETIC_FACTOR = { pass: 1, unchecked: 0.5, fail: 0.25 };

export function combineRenderings(transcripts) {
  const records = transcripts.map(recordFromLines);
  const [base] = records;
  const arithmetic = arithmeticCheck(transcripts[0], base);
  const factor = ARITHMETIC_FACTOR[arithmetic.status];
  const fields = {};
  for (const f of FIELDS) {
    const value = base?.[f] ?? null;
    const agree = base === null ? 0 : records.filter((r) => r !== null && r[f] === value).length / records.length;
    fields[f] = { value, confidence: agree * factor, agreement: agree };
  }
  return {
    fields,
    arithmetic,
    checks: base ? crossChecks(base) : [],
    samples: transcripts.length,
    parsed: records.filter(Boolean).length,
  };
}
