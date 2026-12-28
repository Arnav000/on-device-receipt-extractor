// Pure logic shared by the browser page and the evaluation harness.

export const FIELDS = ["subtotal", "tax", "total", "cash", "change"];

// Amounts are compared as integers. "1,591,600", "1.591.600" and 1591600 are the same amount.
// A separator and one or two final digits is a printed decimal part and is dropped, so
// "316,017.00" is 316017 and "9,817.8" is 9817 (LABELLING.md rule 1).
export function normalizeAmount(value) {
  if (value === null || value === undefined || value === "") return null;
  // A number gets the same treatment as text: decimals dropped, not rounded, and no sign, so a
  // JSON answer of 1234.56 or -1500 scores as the printed "1234.56" or "-1500" would.
  if (typeof value === "number") return Number.isFinite(value) ? Math.trunc(Math.abs(value)) : null;
  const digits = String(value).trim().replace(/[.,]\d{1,2}$/, "").replace(/[^0-9]/g, "");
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
// l and 1. PPN is the one label no receipt here prints; it was in the first version. "h" is a
// receipt of the spent CORD holdout, whose errors were read afterwards (results/README.md).
//
// This is a list, so it only knows shops already seen. fillFromArithmetic below reads the cash
// block and the tax without knowing the label; add a label here only where it can't.
const FIELD_LABELS = {
  // SUBTTL t05, SUB-TOTAL t32, SUB. TOTAL t29, SUB_TOTAL t04 (transcribed SUB TOTAL).
  // NET SALES t19, NETL / NETI / NET1 AMT v05 [NET1 AMT].
  // ITEMS:13 561,800 t38, also t36, v47: the item count, then the sum of the items. With no
  // grouped amount after the count (v04) it is not a label.
  // HARGA JUAL (selling price) d0098, d0191, d0472, d0598: the sum of the items ("d" is cord-train).
  // A total that says it excludes tax: "Total Sales (Excluding GST)", SROIE dev-1.
  subtotal: /\bSUB[\s._-]*(TOTAL|TTL)\b|\bNET[LI1]?\s+(SALES|AMT)\b|^HARGA\s+JUAL\b|^ITEMS\s*:\s*\d+(?=\s+\d{1,3}[.,]\d{3})|\bTOTAL\b[^\d:]*\bEXCL?(UDING|USIVE)?\b(\.?\s*(OF\s+)?(GST|TAX|VAT)\b)?/,
  // PB-1 t05, PBI t07 and t14 [PB1], P.Rest t42 and v48 (restaurant tax). VAT t28, not
  // followed by another word, since "VAT REG NO" is a registration number. GST the same, SROIE
  // dev-1. After "incl." the word describes a total, not a tax line: "Total Incl. GST 27.27".
  tax: /(?<!\bINCL(UDING|USIVE)?\.?\s*(OF\s+)?)\b(TAX|GST(?!\s*(?!RM|MYR)[A-Z])|PB\s*-?\s*[1I]|P\.\s*REST|VAT(?!\s*(?!RP|IDR)[A-Z])|PPN|PAJAK)\b/,
  // Net Total v21: the bill when it is the only total, the subtotal when a larger TOTAL follows.
  // AMOUNT DUE t19. DUE t49, only at the start of a line and not followed by another word:
  // CHANGE DUE (t10) is change and DUE DATE is no amount. TL h-t56, h-t91, h-v66 (cash register).
  // Not totals: TOTAL DISC t00, TOTAL ITEM and TOTAL QTY t39, Total quantity t47, and
  // TOTAL TENDERED, which is what the customer handed over.
  total: /\b(GRAND\s*|NET\s+)?TOTAL\b(?!\s*(QTY|QUANTITY|ITEM|DISC|TENDER))|^TL\b|\bAMOUNT\s+DUE\b|^DUE\b(?!\s*(?!RP|IDR)[A-Z])/,
  // Tuna1 t34 [Tunai], Tunal v29 [Tunai]. CHARGES (t27) is left out: the receipt doesn't say
  // whether it was cash or card, and other receipts print service charges.
  // Tendered h-t79, h-t83, h-v95. Bayar h-v53, h-v61, h-v82 ("Total Bayar" is a total).
  cash: /\b(CASH|TUNA[IL1]|TENDER(ED)?|BAYAR)\b/,
  // CG h-t56, h-t91 (cash register). CHANGES h-v94. CHANGED t32, CHANGE DUE t10, Kemball v48 [Kembali].
  change: /\b(CHANGE[DS]?|KEMBAL[IL](AN)?)\b|^CG\b/,
};

// Every label in one pattern, one named group per field. Matches run left to right without
// overlapping, so "SUB TOTAL" is a subtotal and leaves no TOTAL behind.
const ANY_LABEL = new RegExp(FIELDS.map((f) => `(?<${f}>${FIELD_LABELS[f].source})`).join("|"), "gi");

// A card payment is not cash (LABELLING.md), whatever word stands beside it.
const CARD = /\b(CARD|DEBIT|CREDIT|KARTU|VISA|MASTER(CARD)?)\b/i;

// "T O T A L" is TOTAL: four or more single letters, spaced out.
const joinSpacedLetters = (line) => line.replace(/\b[A-Z](?: [A-Z]){3,}\b/g, (m) => m.replace(/ /g, ""));

// "107 000" is 107,000: groups of exactly three digits set apart by single spaces, in a number
// that has no other separator. A quantity printed before such an amount ("2 107 000") can't be
// told apart from it.
const joinSpacedDigits = (line) => line.replace(/(?<![\d.,])\d{1,3}(?: \d{3})+(?![\d.,])/g, (m) => m.replace(/ /g, ""));

// "RM36.96" is 36.96 in any currency: up to three letters stuck to a number that has a separator.
// "PB1" and "x2" have none and stay whole. Before a single decimal ("RM81.8") it takes two or three
// letters, so "x2.5" stays whole.
const ungluePrefix = (line) => line.replace(/(?<![A-Za-z\d])([A-Z]{1,3}(?=\d[\d.,]*[.,]\d{2,3}(?!\d))|[A-Z]{2,3}(?=\d[\d.,]*[.,]\d(?!\d)))/gi, " ");

// A Malaysian company's registration number is never an amount: at least four digits with no
// separator, then a check letter after a hyphen, "EXAMPLE MARKETING SDN BHD (1234567-M)" (SROIE
// dev-1 test-0047), or straight after the digits inside brackets, "(1234K)" (dev-3 train-0166).
// It stands beside the company's name, so no word on its line is a label either: "Sample Cash & Carry
// Sdn. Bhd.(123456-W)" (dev-3 test-0115), "EXAMPLE CASH & CARRY (FC) S/3 (234567-W)" (dev-1 test-0053).
const dropRegistrationNumber = (line) => line.replace(/(?<![\d.,])\d{4,}-[A-Z]\b|\(\d{4,}[A-Z]\)/g, " ");

// The last amount in a piece of text, ignoring percentages like "(10%)" and a currency prefix like "Rp38.000".
const lineAmount = (line) => normalizeAmount(lineToken(line));

// The same amount as printed, decimals included ("9.05"), or null.
function lineToken(line) {
  const numbers = ungluePrefix(joinSpacedDigits(dropRegistrationNumber(line))).replace(/\d+([.,]\d+)?\s*%/g, "").replace(/\bRp\.?\s*/gi, " ").match(/(?<![A-Za-z\d])\d[\d.,]*/g);
  if (!numbers) return null;
  return numbers.at(-1).replace(/[.,]+$/, "");
}

// When several labels share one amount, the first of these fields it names takes the amount and
// the other labels only describe it: "Cash CHANGE -4,500" (v13) and "Total Kembalian 0" (t12)
// are change, "Total Tax Included: Rp15000.00" (t43) is tax.
const MOST_SPECIFIC = ["subtotal", "change", "tax", "total", "cash"];

// The amount as printed, in hundredths, for sums: 50.00 - 48.60 is 1.40, not 50 - 48.
function cents(token) {
  const decimals = token.match(/[.,](\d{1,2})$/)?.[1] ?? "";
  return normalizeAmount(token) * 100 + Number(decimals.padEnd(2, "0"));
}

// A lone label takes its amount from the next line, but a column header ("Qty U/Price Total(MYR)")
// is not a lone label: beside the label there may be only a currency code. Nor does a date or
// a document number hold its amount ("CASH" may be the title of a cash bill): a next line with
// words on it must have an amount with a separator.
const isLoneLabel = (line) => joinSpacedLetters(line).replace(ANY_LABEL, "").replace(/[^A-Z]/gi, "").length <= 3;
const holdsLoneAmount = (line) => !/\d[/:-]\d/.test(line) && (line.replace(/[^A-Z]/gi, "").length <= 3 || /[.,]\d{2,3}$/.test(lineToken(line) ?? ""));

// Digits grouped in threes, with one or two decimals if any: "28.182", "9,817.8".
const GROUPED = /^\d{1,3}([.,]\d{3})+([.,]\d{1,2})?$/;

// An amount written as a price. A date like "12.10.18" is not, nor is a quantity like "1.0".
const isPrice = (token) => GROUPED.test(token) || /^\d{1,3}([.,]\d{2})?$/.test(token);

// The fields a line gives an amount to. A label takes the amount printed after it, so
// "Pay Cash 50,000 Change:8,000" fills both (v47, t36). A line with labels but no amount after
// any of them gives one field with a null amount, unless it is one lone label with an amount
// before it: "45,000 TOTAL". That amount needs a separator, or "1 TOTAL" would read a count.
function readLabels(printed) {
  if (dropRegistrationNumber(printed) !== printed) return [];
  const line = joinSpacedLetters(printed);
  const hits = [...line.matchAll(ANY_LABEL)];
  const claims = [];
  let sharing = [];
  hits.forEach((hit, k) => {
    sharing.push(hit);
    let token = lineToken(line.slice(hit.index + hit[0].length, hits[k + 1]?.index));
    if (token === null && hits.length === 1 && isLoneLabel(line)) {
      const before = lineToken(line.slice(0, hit.index));
      if (/[.,]/.test(before) && isPrice(before)) token = before;
    }
    const amount = normalizeAmount(token);
    if (amount === null && (k < hits.length - 1 || claims.length > 0)) return;
    const field = MOST_SPECIFIC.find((f) => sharing.some((h) => h.groups[f] !== undefined));
    if (field === "cash" && CARD.test(line)) return;
    const label = sharing.find((h) => h.groups[field] !== undefined)[0];
    // Only totals are ranked: GRAND TOTAL over TOTAL (t13) over NET TOTAL (v21).
    claims.push({ field, amount, token, label, rank: /^GRAND/i.test(label) ? 2 : /^NET/i.test(label) ? 0 : 1 });
    sharing = [];
  });
  return claims;
}

// Turn a model's transcript of a receipt's printed lines into a record. A field is null when
// no transcribed line carries its label with an amount, so null comes from what the model
// transcribed, not from the model choosing to write null or 0. A label claims its field only
// with an amount after it on its line or, when alone, on the next line; so a preamble like
// "from the first subtotal line down:" claims nothing. The first claim wins (LABELLING.md
// rule 3), except that GRAND TOTAL outranks TOTAL (t13), and TOTAL outranks a NET TOTAL that is
// not larger (v21). The outranked total is the amount before tax or charges, so it becomes the
// subtotal unless the receipt printed one. A printed SUBTOTAL also replaces the sum of an
// ITEMS:n or HARGA JUAL line, which is taken before any discount. A total printed above the subtotal is of the items
// or a count of them ("ITEMS TOTAL 127,000", "Total Menu 13"; cord-train-0284, 0297), so a later
// one replaces it when the subtotal and the lines between come to it, within 1% for rounding.
//
// Card payments get no rule. On every development and test receipt that prints both, the card
// amount equals the total, so repeating it says nothing against a total. t39 is a known miss:
// its total is cut off in the photo and labelled absent, and the model reads the half-cut line.
// Fields the labels left blank are then looked for by arithmetic (fillFromArithmetic).
// Returns null when no label has an amount: a looping or unlabelled transcript is not a usable
// answer and must lower confidence, not count as a confident all-null record.
export function recordFromLines(text) {
  return readLines(text).record;
}

// recordFromLines, plus which lines it read: the index of every line whose amount filled a
// field (the labelled line, or the next line when the label stood alone). record is null when
// no label has an amount. printed holds each amount's text as printed, decimals included.
export function readLines(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const record = Object.fromEntries(FIELDS.map((f) => [f, null]));
  const printed = { ...record };
  const used = new Set();
  let usable = false;
  let totalRank = 0;
  let subtotalIsItems = false;
  let billAt = -1; // the line of a subtotal that has a total above it
  lines.forEach((line, i) => {
    let claims = readLabels(line);
    const next = lines[i + 1];
    const alone = claims.length === 1 && claims[0].amount === null;
    if (alone) claims = next && isLoneLabel(line) && holdsLoneAmount(next) && readLabels(next).length === 0 ? [{ ...claims[0], amount: lineAmount(next), token: lineToken(next) }] : [];
    for (const { field, rank, amount, token, label } of claims) {
      if (amount === null) continue;
      usable = true;
      if (field === "total") {
        if (record.total !== null && rank > totalRank && (rank === 2 || amount >= record.total)) {
          printed.subtotal ??= printed.total;
          record.subtotal ??= record.total;
          record.total = null;
        }
        if (billAt !== -1) {
          const bill = lines.slice(billAt + 1, i).reduce((sum, l) => sum + signedCents(l), cents(printed.subtotal));
          if (Math.abs(bill - cents(token)) <= 0.01 * cents(token)) record.total = null;
        }
        if (record.total === null) totalRank = rank;
      }
      if (field === "subtotal") {
        if (subtotalIsItems && /^SUB/i.test(label)) record.subtotal = null;
        if (record.subtotal === null) {
          subtotalIsItems = /^(ITEMS|HARGA)/i.test(label);
          billAt = record.total === null ? -1 : i;
        }
      }
      if (record[field] !== null) continue;
      record[field] = amount;
      printed[field] = token;
      used.add(i);
      if (alone) used.add(i + 1);
    }
  });
  const firstLabelled = lines.findIndex((l) => readLabels(l).length > 0);
  if (usable) settleTotal(lines, firstLabelled, record, used, printed);
  if (usable) fillFromArithmetic(lines, firstLabelled, record, used, printed);
  return { lines, record: usable ? record : null, printed, used, firstLabelled };
}

// A receipt can print several totals: before tax, before rounding, as paid. The labels differ by
// shop but the sums don't, so the total read so far gives way to a printed amount that is
//   cash - change, when that is larger or within 1% below (rounding). Far below, the rest was
//   paid another way: "TOTAL 57,500, GIFT50 50,000, CASH 7,500" (v33). Or
//   itself plus or minus the amount on a rounding line printed after it.
function settleTotal(lines, firstLabelled, record, used, printed) {
  if (record.total === null) return;
  const tokens = lines.map((line, i) => (i < firstLabelled ? null : lineToken(line)));
  const take = (from, amount) => {
    const i = tokens.findIndex((t, k) => k >= from && t !== null && cents(t) === amount);
    if (i === -1) return false;
    record.total = normalizeAmount(tokens[i]);
    printed.total = tokens[i];
    used.add(i);
    return true;
  };
  const total = cents(printed.total);
  if (record.cash !== null && record.change !== null) {
    const paid = cents(printed.cash) - cents(printed.change);
    if (paid === total || (paid >= 0.99 * total && take(0, paid))) return;
  }
  const at = tokens.findIndex((t) => t !== null && cents(t) === total);
  const rounding = lines.findIndex((line, i) => i > at && tokens[i] !== null && /ROUND|BULAT/i.test(line));
  if (rounding === -1) return;
  const by = cents(tokens[rounding]);
  if (by > 0 && by < total) take(rounding + 1, total + by) || take(rounding + 1, total - by);
}

// What a line adds to a bill, in hundredths: less than zero for "-10,000", "10,000-" and "(10,000)".
function signedCents(line) {
  const token = lineToken(line);
  if (token === null) return 0;
  const [before, after] = [line.slice(0, line.lastIndexOf(token)), line.slice(line.lastIndexOf(token) + token.length)];
  const off = /-\s*(Rp\.?\s*)?$/i.test(before) || /^\s*-/.test(after) || (/\(\s*(Rp\.?\s*)?$/i.test(before) && /^\s*\)/.test(after));
  return off ? -cents(token) : cents(token);
}

// "1 x 2.10 2.10": a quantity, a unit price and an amount.
const isItemLine = (line) => /\b(\d+|[A-Z]+)\s*[X@]\s*[\d.,]+\s+\d/i.test(line);

// Lines that add to a bill and are not tax, or that pay it.
const NOT_TAX = /SERV|SVC|\bSRVC?\b|\bS\.?C\b|LAYAN|BIAYA|CHARGE|CHG|DIS[CK]|ROUND|BULAT|\bTIPS?\b|DONA|VOUCHER|CARD|DEBIT|CREDIT|VISA|MASTER|QTY|ITEM/i;

// Reads a field whose label the parser doesn't know, from what its amount must be:
//   cash - change = total, so any two of them give the third;
//   total = the subtotal and every line from there to the tax or below it, up to the total:
//   "SUBTOTAL 940,000, SERVICE CHARGE 56,400, Tax 99,640, DU 1,096,040" (cord-train-0103);
//   subtotal = what is left of the total without the lines between them, when one of those is the tax:
//   "NETTO 29,000, PB1 2,900, TOTAL BAYAR 31,900" (cord-train-0473);
//   tax = the percentage printed on its line, of the subtotal or of everything before the tax
//   (within 2%, since tills round to the nearest hundred: 10% of 27,272 printed as 2,700, h-v95).
// Nothing is computed into the record: the amount must be printed on a line below the first
// label that filled no field and carries no label of a field still blank. (On h-t73 the labels
// slipped down a line: "Cash 25.000", "Tendered: 3.000", "Change:".) It works for a label in any
// language and for one the model misread ("KEMRALI 53,200"). Cash needs a change above zero,
// because without one the matching line may be a card payment. An amount with no percentage is tax
// only when it is 10% of the rest of the bill, Indonesia's restaurant tax and VAT, to the unit
// printed and with decimals only if the total has them: "PJR 4,909" under 49,091 (cord-train-0331). Any other amount that closes the gap between
// subtotal and total is left unread: it may as well be a service charge.
function fillFromArithmetic(lines, firstLabelled, record, used, printed) {
  const fill = (field, matches) => {
    if (record[field] !== null) return;
    const i = lines.findIndex((line, k) => {
      if (k <= firstLabelled || used.has(k)) return false;
      const token = lineToken(line);
      const amount = token === null ? 0 : cents(token);
      return amount > 0 && readLabels(line).every((c) => c.field === field || record[c.field] !== null) && matches(amount, line, k);
    });
    if (i === -1) return;
    record[field] = lineAmount(lines[i]);
    printed[field] = lineToken(lines[i]);
    used.add(i);
  };
  const hasDecimals = (token) => /[.,]\d{1,2}$/.test(token);
  const known = (...fields) => fields.every((f) => record[f] !== null);
  const c = (field) => cents(printed[field]);
  // The line a field was read from, and what the lines between two others add to the bill.
  const at = (field) => lines.findIndex((line, k) => used.has(k) && lineToken(line) === printed[field]);
  const between = (from, to) => lines.slice(from + 1, to).reduce((sum, line) => sum + signedCents(line), 0);
  fill("total", (a) => known("cash", "change") && a === c("cash") - c("change"));
  fill("total", (a, line, k) => known("subtotal", "tax") && at("subtotal") < at("tax") && at("tax") < k && a === c("subtotal") + between(at("subtotal"), k));
  fill("cash", (a, line) => known("total", "change") && c("change") > 0 && a === c("total") + c("change") && !CARD.test(line));
  fill("change", (a) => known("cash", "total") && a === c("cash") - c("total"));
  fill("tax", (a, line, k) => {
    if (NOT_TAX.test(line)) return false;
    const rate = Number(line.match(/(\d+(?:[.,]\d+)?)\s*%/)?.[1].replace(",", ".") ?? 0) / 100;
    if (rate === 0) {
      if (!known("total") || !/[A-Z]{2}/i.test(line) || isItemLine(line) || signedCents(line) < 0 || hasDecimals(lineToken(line)) !== hasDecimals(printed.total)) return false;
      // Below the total stand the payments, then the tax the prices include. Between a subtotal and the
      // total, a tax can't end below the subtotal.
      if (k > at("total") && !(known("change") && k > at("change"))) return false;
      if (known("subtotal") && c("subtotal") > c("total")) return false;
      return Math.abs(a - 0.1 * (c("total") - a)) <= (hasDecimals(printed.total) ? 1 : 100);
    }
    const bases = [known("subtotal") ? c("subtotal") : 0, known("total") ? c("total") - a : 0];
    return bases.some((b) => Math.abs(a - rate * b) <= Math.max(1, 0.02 * a));
  });
  // The subtotal stands above the first label, among the items, so a line needs a word on it and a
  // price above it: a bill's only item also adds up to the total with the tax.
  if (record.subtotal === null && known("tax", "total")) {
    const i = lines.findIndex((line, k) => k < at("tax") && at("tax") < at("total") && /[A-Z]{3}/i.test(line) && !isItemLine(line) && !used.has(k) && readLabels(line).length === 0
      && lineToken(line) !== null && cents(lineToken(line)) + between(k, at("total")) === c("total") && lines.slice(0, k).some((l) => itemAmount(l) !== null));
    if (i !== -1) {
      record.subtotal = lineAmount(lines[i]);
      printed.subtotal = lineToken(lines[i]);
      used.add(i);
    }
  }
}

// An item price: the last number on a line, negative when printed with a leading minus
// (a discount). Only numbers that look like money count, so a receipt number, a date or an
// item count is not read as a price: digits grouped in threes ("28.182", "1,250,000"), or a
// plain number of at least 100 that is a whole multiple of 100 ("60000"). A unit price
// ("1X @11000") and a line led by a barcode, which repeats the price of the line above it,
// are not item prices.
function itemAmount(line) {
  if (/@\s*(Rp\.?\s*)?[\d.,]+\s*$/i.test(line) || /^\d{8,}\b/.test(line)) return null;
  const cleaned = dropRegistrationNumber(line).replace(/\d+([.,]\d+)?\s*%/g, "").replace(/\bRp\.?\s*/gi, " ");
  const tokens = [...cleaned.matchAll(/(-?)\s*(?<![A-Za-z\d])(\d[\d.,]*)/g)];
  if (tokens.length === 0) return null;
  const [, minus, token] = tokens.at(-1);
  const digits = token.replace(/[.,]+$/, "");
  const grouped = GROUPED.test(digits);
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
  const cleaned = dropRegistrationNumber(line).replace(/\d+([.,]\d+)?\s*%/g, "").replace(/\bRp\.?\s*/gi, " ");
  return (cleaned.match(/(?<![A-Za-z\d])\d[\d.,]*/g) ?? []).flatMap((token) => {
    const digits = token.replace(/[.,]+$/, "");
    const grouped = GROUPED.test(digits);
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

// One confidence per field: the lower of the unclaimed-amount check, described here, and what
// the receipt says about the total (totalEvidence below).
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

// What the rest of the receipt says about the total, compared to the sen with 5 sen for rounding:
//   "contradicted": cash - change comes to another amount, or no total was read at all.
//   "supported": cash - change, subtotal + tax, or the subtotal (tax included) comes to it, or the
//     same amount is printed on a second line, such as the card payment.
//   "unsupported": neither. Nothing on the receipt repeats it, so a misread digit would not show.
// It lowers the total's confidence, and on a contradiction also cash's and change's, since any of
// the three may be the misread one. The levels are only an order: contradicted, then unsupported
// beside a suspect blank, then the rest. They were not tuned.
export const TOTAL_UNSUPPORTED = 0.5;
export const TOTAL_CONTRADICTED = 0.25;
function totalEvidence(text) {
  const { lines, record, printed } = readLines(text);
  if (record === null) return null;
  if (record.total === null) return "contradicted";
  const total = cents(printed.total);
  const is = (amount) => Math.abs(amount - total) <= 5;
  const c = (field) => cents(printed[field]);
  if (record.cash !== null && record.change !== null) return is(c("cash") - c("change")) ? "supported" : "contradicted";
  if (record.subtotal !== null && (is(c("subtotal")) || is(c("subtotal") + (record.tax === null ? 0 : c("tax"))))) return "supported";
  const printsTotal = (line) => (line.match(/\d[\d.,]*\d/g) ?? []).some((t) => cents(t) === total);
  return lines.filter(printsTotal).length > 1 ? "supported" : "unsupported";
}

export function combineRenderings(transcripts) {
  const records = transcripts.map(recordFromLines);
  const [base] = records;
  const arithmetic = arithmeticCheck(transcripts[0], base);
  const unclaimed = unclaimedAmounts(transcripts[0]);
  const evidence = totalEvidence(transcripts[0]);
  const fields = {};
  for (const f of FIELDS) {
    const value = base?.[f] ?? null;
    const agreement = base === null ? 0 : records.filter((r) => r !== null && r[f] === value).length / records.length;
    const blankSuspect = value === null && unclaimed.length > 0;
    const doubt = evidence === "contradicted" && (f === "total" || (value !== null && (f === "cash" || f === "change"))) ? TOTAL_CONTRADICTED
      : evidence === "unsupported" && f === "total" ? TOTAL_UNSUPPORTED : 1;
    const confidence = base === null ? 0 : Math.min(blankSuspect ? BLANK_WITH_UNCLAIMED : 1, doubt);
    fields[f] = { value, confidence, agreement, blankSuspect };
  }
  return {
    fields,
    arithmetic,
    totalEvidence: evidence,
    unclaimed: unclaimed.map((u) => u.amount),
    checks: base ? crossChecks(base) : [],
    samples: transcripts.length,
    parsed: records.filter(Boolean).length,
  };
}
