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

// Labels CORD's Indonesian receipts print for each field.
//
// A label goes in only when a development or test receipt prints it. The comment above each
// field names the receipt behind each label ("t" is cord-test, "v" is cord-validation). Where
// the transcript differs from the print, the printed form is in brackets: GLM-OCR confuses I,
// l and 1. PPN is the one label no receipt here prints; it was in the first version.
const FIELD_LABELS = {
  // SUBTTL t05, SUB-TOTAL t32, SUB. TOTAL t29, SUB_TOTAL t04 (transcribed SUB TOTAL).
  // NET SALES t19, Net Total v21, NETL / NETI / NET1 AMT v05 [NETT AMT].
  // ITEMS:13 561,800 t38, also t36, v47: the item count, then the sum of the items. With no
  // amount after the count (v04) it is not a label, or the count would be read as the amount.
  subtotal: /\bSUB[\s._-]*(TOTAL|TTL)\b|\bNET[TLI1]?\s+(SALES|TOTAL|AMT)\b|^ITEMS\s*:\s*\d+(?=\s+\d)/,
  // PB-1 t05, PBI t07 and t14 [PB1], P.Rest t42 and v48 (restaurant tax), VAT t28.
  tax: /\b(TAX|PB\s*-?\s*[1I]|P\.\s*REST|VAT|PPN|PAJAK)\b/,
  // AMOUNT DUE t19. DUE t49, only at the start of a line: CHANGE DUE (t10) is change.
  // Not totals: TOTAL DISC t00, TOTAL ITEM and TOTAL QTY t39, Total quantity t47.
  total: /\b(GRAND\s*)?TOTAL\b(?!\s*(QTY|QUANTITY|ITEM|DISC))|\bAMOUNT\s+DUE\b|^DUE\b/,
  // Tuna1 t34 [Tunai], Tunal v29 [Tunai]. CHARGE5 t27 [CHARGES], only at the start of a line:
  // "Service charge" (t38) is not a payment. It is the weakest label here, since the receipt
  // doesn't say whether CHARGES was cash or card; CORD tags it cash.
  cash: /\b(CASH|TUNA[IL1])\b|^CHARGE[S5]\b/,
  // CHANGED t32, CHANGE DUE t10, Kemball v48 [Kembali].
  change: /\b(CHANGED?|KEMBAL[IL](AN)?)\b/,
};

// Every label in one pattern, one named group per field. Matches run left to right without
// overlapping, so "SUB TOTAL" is a subtotal and leaves no TOTAL behind.
const ANY_LABEL = new RegExp(FIELDS.map((f) => `(?<${f}>${FIELD_LABELS[f].source})`).join("|"), "gi");

// Lines that show a payment by card or e-wallet, which fills no field. CARD v06, KARTU v11,
// VISA v21, DEBIT t17, DEBET t24, EDC t29, GOPAY v12, GO-PAY v32.
const PAYMENT = /\b(CARD|KARTU|VISA|DEBIT|DEBET|EDC|GO-?PAY)\b/i;

// The last amount in a piece of text, ignoring percentages like "(10%)" and a currency prefix like "Rp38.000".
function lineAmount(line) {
  const numbers = line.replace(/\d+([.,]\d+)?\s*%/g, "").replace(/\bRp\.?\s*/gi, " ").match(/(?<![A-Za-z\d])\d[\d.,]*/g);
  if (!numbers) return null;
  return normalizeAmount(numbers.at(-1).replace(/[.,]+$/, ""));
}

// The labels on a line, each with the amount printed between it and the next label, so
// "Pay Cash 50,000 Change:8,000" gives cash and change their own amounts (v47, t36). A label
// with no amount before the next one only qualifies it: "Cash CHANGE -4,500" (v13) and
// "Total Kembalian 0" (t12) are change, "Total Tax Included: Rp15000.00" (t43) is tax.
function readLabels(line) {
  const hits = [...line.matchAll(ANY_LABEL)];
  return hits.map((hit, k) => ({
    field: FIELDS.find((f) => hit.groups[f] !== undefined),
    grand: /^GRAND/i.test(hit[0]),
    amount: lineAmount(line.slice(hit.index + hit[0].length, hits[k + 1]?.index)),
  }));
}

// The amount a label standing alone takes from the line below it, or null. A payment line keeps
// one amount for the payment itself, so it has one to give only when it shows two: "GRAND TOTAL"
// above "~BCA EDC [145,900] 145,900" (t29).
function amountBelow(line) {
  if (line === undefined || readLabels(line).length > 0) return null;
  if (PAYMENT.test(line) && moneyAmounts(line).length < 2) return null;
  return lineAmount(line);
}

// Turn a model's transcript of a receipt's printed lines into a record. A field is null when
// no transcribed line carries its label with an amount, so null comes from what the model
// transcribed, not from the model choosing to write null or 0. A label claims its field only
// with an amount after it on its line or, when alone, on the next line; so a preamble like
// "from the first subtotal line down:" claims nothing. The first claim wins (LABELLING.md
// rule 3), with two exceptions for the total:
//   - GRAND TOTAL is the bill. A plain TOTAL above it is the amount before tax or charges, so it
//     becomes the subtotal unless the receipt printed one (t13).
//   - A total below a payment line that repeats the payment's amount is not taken. The bill is
//     printed above what paid it; on t39 the total's own amount is cut off in the photo and the
//     transcript copies the card payment into its place. Being below a card line is not enough:
//     v07 prints a "Club Card" discount above its total.
// Returns null when no label has an amount: a looping or unlabelled transcript is not a usable
// answer and must lower confidence, not count as a confident all-null record.
export function recordFromLines(text) {
  return readLines(text).record;
}

// recordFromLines, plus which lines it read: the index of every line whose amount filled a
// field (the labelled line, or the next line when the label stood alone). record is null when
// no label has an amount.
function readLines(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const record = Object.fromEntries(FIELDS.map((f) => [f, null]));
  const used = new Set();
  const payments = new Set();
  let usable = false;
  let totalIsGrand = false;
  lines.forEach((line, i) => {
    const labels = readLabels(line);
    if (labels.length === 0) {
      if (PAYMENT.test(line)) payments.add(lineAmount(line));
      return;
    }
    let claims = labels.filter((l) => l.amount !== null);
    const alone = claims.length === 0;
    if (alone) claims = [{ ...labels.at(-1), amount: amountBelow(lines[i + 1]) }].filter((l) => l.amount !== null);
    for (const { field, grand, amount } of claims) {
      usable = true;
      if (field === "total") {
        if (payments.has(amount)) continue;
        if (grand && !totalIsGrand) {
          record.subtotal ??= record.total;
          record.total = null;
          totalIsGrand = true;
        }
      }
      if (record[field] !== null) continue;
      record[field] = amount;
      used.add(i);
      if (alone) used.add(i + 1);
    }
  });
  return { lines, record: usable ? record : null, used, firstLabelled: lines.findIndex((l) => readLabels(l).length > 0) };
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
  const firstLabelled = lines.findIndex((l) => readLabels(l).length > 0);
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

// Unconsumed content: amounts the transcript holds that no extracted field accounts for.
// 8 of the 10 validation errors under the previous confidence were fields left null because the
// parser didn't know the line's label. Such a miss reads the same on every rendering and can
// pass the item-sum check (a null field drops out of the sum), but it leaves its amount behind
// in the transcript, unread.
//
// An amount: a number on a line, after percentages ("10%") and an "Rp" prefix are removed,
// that looks like money: digits grouped in threes ("10,091", "1.250.000"), or a plain number of
// at least 100 that is a whole multiple of 100 ("50000"). So a queue number, a quantity, a
// date part or a printed 0 is not an amount.
//
// Only lines from the first labelled line down count; the priced lines above it are the items,
// which the item-sum check already reads. An amount there is claimed when:
//   - it sits on a line that filled a field (or is the next line a lone label took its amount
//     from), or
//   - it equals an extracted field's value: a repeat of an amount already read, such as
//     "Card Payment 50,000" under "Total 50,000", or
//   - subtotal, tax and total were all extracted and it is the gap between them, a service
//     charge or discount: |subtotal ± amount + tax - total| within the item-sum tolerance
//     (1% of the total). When tax is null the gap could be the tax itself, so it stays unclaimed.
// A receipt whose transcript was fully read has no unclaimed amount, so it raises no flag.
function moneyAmounts(line) {
  const cleaned = line.replace(/\d+([.,]\d+)?\s*%/g, "").replace(/\bRp\.?\s*/gi, " ");
  return (cleaned.match(/(?<![A-Za-z\d])\d[\d.,]*/g) ?? []).flatMap((token) => {
    const digits = token.replace(/[.,]+$/, "");
    const grouped = /^\d{1,3}([.,]\d{3})+([.,]\d{2})?$/.test(digits);
    const amount = normalizeAmount(digits);
    return amount !== null && (grouped || (amount >= 100 && amount % 100 === 0)) ? [amount] : [];
  });
}

export function unclaimedAmounts(text) {
  const { lines, record, used, firstLabelled } = readLines(text);
  if (record === null) return [];
  const values = new Set(FIELDS.map((f) => record[f]).filter((v) => v !== null));
  const { subtotal, tax, total } = record;
  const gapCheckable = subtotal !== null && tax !== null && total !== null;
  const tolerance = gapCheckable ? Math.max(0.01 * Math.abs(total), 1) : 0;
  const isGap = (a) => gapCheckable && (Math.abs(subtotal + a + tax - total) <= tolerance || Math.abs(subtotal - a + tax - total) <= tolerance);
  const out = [];
  lines.forEach((line, i) => {
    if (i < firstLabelled || used.has(i)) return;
    for (const amount of moneyAmounts(line)) if (!values.has(amount) && !isGap(amount)) out.push({ line: i, amount });
  });
  return out;
}

// One confidence per field, from the unclaimed-amount check alone:
//   0 for every field when the first transcript is unusable (no labelled amount).
//   BLANK_WITH_UNCLAIMED for a field that came back null while the transcript holds an
//     unclaimed amount: an amount no field read, next to a field with no amount, is the
//     signature of a label the parser didn't know.
//   1 otherwise. A null on a receipt with every amount accounted for keeps full confidence:
//     nothing was left over for that field, and many receipts genuinely print no subtotal,
//     tax, cash or change. A field with a value also gets 1, so this rule cannot flag a
//     misread amount, only a missed one.
// The reported value is the first rendering's.
//
// BLANK_WITH_UNCLAIMED = 0.5. With an unclaimed amount on the receipt, the transcript is
// equally consistent with the field being absent (the amount is some other charge) and with it
// having been missed (the amount is the field's), and nothing in it favours one reading, so
// the blank is given even odds.
//
// Two other signals are computed and returned for analysis but do not count:
//   agreement (between renderings) flagged 0 of 10 wrong validation fields and 62 of 240 right
//     ones: a parser miss repeats on every rendering.
//   arithmetic (items + tax = total) flagged 64 of the 240 right fields. Multiplied in, its
//     failures on correct receipts went to review ahead of flagged blanks, and the product did
//     worse than the unclaimed-amount check alone (results/README.md).
// ARITHMETIC_FACTOR is the scale arithmetic had when it counted; eval/signals.mjs uses it to
// report that signal.
export const ARITHMETIC_FACTOR = { pass: 1, unchecked: 0.5, fail: 0.25 };
export const BLANK_WITH_UNCLAIMED = 0.5;

export function combineRenderings(transcripts) {
  const records = transcripts.map(recordFromLines);
  const [base] = records;
  const arithmetic = arithmeticCheck(transcripts[0], base);
  const unclaimed = unclaimedAmounts(transcripts[0]);
  const fields = {};
  for (const f of FIELDS) {
    const value = base?.[f] ?? null;
    const agreement = base === null ? 0 : records.filter((r) => r !== null && r[f] === value).length / records.length;
    const blankSuspect = value === null && unclaimed.length > 0;
    const confidence = base === null ? 0 : blankSuspect ? BLANK_WITH_UNCLAIMED : 1;
    fields[f] = { value, confidence, agreement, blankSuspect };
  }
  return {
    fields,
    arithmetic,
    unclaimed: unclaimed.map((u) => u.amount),
    checks: base ? crossChecks(base) : [],
    samples: transcripts.length,
    parsed: records.filter(Boolean).length,
  };
}
