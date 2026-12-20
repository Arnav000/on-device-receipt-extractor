// Pure logic shared by the browser page and the evaluation harness.

export const FIELDS = ["subtotal", "tax", "total", "cash", "change"];

// Amounts are compared as integers. "1,591,600", "1.591.600" and 1591600 are the same amount.
export function normalizeAmount(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value) : null;
  const digits = String(value).replace(/[^0-9]/g, "");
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
