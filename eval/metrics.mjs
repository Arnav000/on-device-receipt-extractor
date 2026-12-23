// Scoring shared by every row of a comparison: the on-device model, the cloud JSON row and the
// cloud transcript row are scored by these functions and nothing else (results/HOLDOUT_PLAN.md).
//
// A "row" is one system's answers on a set of receipts. Each receipt's answer is either
//   - transcripts: { transcripts: [text, ...] }. Fields come from the first, through the
//     committed parser and confidence rule (combineRenderings in src/record.js); or
//   - a JSON answer: { answer: text }. Fields come from the model's own JSON. It has no
//     confidence.
// Fields are always derived here from what the system produced, never taken from a saved
// "fields" object, so every row goes through the same parser that is being measured.
import { FIELDS, normalizeAmount, combineRenderings, readLines, parseRecord, recordFromLines } from "../src/record.js";

// ---------------------------------------------------------------------------------------------
// Answers to records

// A cloud model's JSON answer. Frozen before any cloud run: one surrounding Markdown code fence
// is removed, since several APIs add one even when asked for bare JSON; nothing else is repaired.
// An answer that still doesn't parse as a JSON object is unusable, and scores as all blank.
//
// Also frozen before any run: a bare JSON number written with thousands grouped by dots
// ("total": 50.000, valid JSON for 50) is read as the text "50.000", which scores 50000, as the
// printed amount would. The plan asks that a number score the same as text; JSON.parse would
// otherwise lose the grouping before scoring sees it. groupedNumbers counts how often it happened.
// A field whose value is not a number, a string or null (an array, an object) counts as blank.
// Only the five fields' own values are rewritten, never text inside a string.
const GROUPED = /("(?:subtotal|tax|total|cash|change)"\s*:\s*)(-?\d{1,3}(?:\.\d{3})+)(?=\s*[,}])/g;
export function parseJsonAnswer(text) {
  if (typeof text !== "string") return null;
  const fenced = text.trim().match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  const body = (fenced ? fenced[1] : text.trim()).replace(GROUPED, '$1"$2"');
  let obj;
  try {
    obj = JSON.parse(body);
  } catch {
    return null;
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
  const scalar = Object.fromEntries(FIELDS.map((f) => [f, ["number", "string"].includes(typeof obj[f]) ? obj[f] : null]));
  return parseRecord(scalar);
}
export const groupedNumbers = (text) => (typeof text === "string" ? (text.match(GROUPED) ?? []).length : 0);

// One receipt's answer, scored against its gold fields.
//   record:      the extracted record, or null when unusable
//   transcript:  the transcript the fields came from (transcript rows only)
//   confidence:  per field (transcript rows only), from the committed rule
export function readAnswer(answer, signal = "committed") {
  if (Array.isArray(answer.transcripts)) {
    const out = combineRenderings(answer.transcripts);
    const record = recordFromLines(answer.transcripts[0]);
    for (const f of FIELDS) if ((record?.[f] ?? null) !== out.fields[f].value) throw new Error("combineRenderings and recordFromLines disagree");
    const confidence = Object.fromEntries(FIELDS.map((f) => [f, SIGNALS[signal](out, f)]));
    return { kind: "transcript", record, transcript: answer.transcripts[0], transcripts: answer.transcripts, confidence, out };
  }
  if ("answer" in answer) return { kind: "json", record: parseJsonAnswer(answer.answer), transcript: null, transcripts: [], confidence: null };
  throw new Error("an answer needs transcripts or a JSON answer");
}

// Confidence signals over combineRenderings' output. "committed" is the shipped rule.
export const SIGNALS = {
  committed: (out, f) => out.fields[f].confidence,
  agreement: (out, f) => out.fields[f].agreement,
  "committed x agreement": (out, f) => out.fields[f].confidence * out.fields[f].agreement,
  // The committed order, with agreement used only to break its ties: a field's confidence moves by
  // at most 0.001, so no tie-break can lift a field past another committed level, and a 0 stays 0.
  // Added after the three signals above were measured on the development receipts.
  "committed, agreement breaks ties": (out, f) => out.fields[f].confidence * (1 - 0.001 * (1 - out.fields[f].agreement)),
};

// ---------------------------------------------------------------------------------------------
// Error taxonomy (results/HOLDOUT_PLAN.md). Every wrong field gets exactly one category, the first
// that fits, and the script throws rather than leave one unassigned.

// Every amount printed on a transcript line, as the scorer compares amounts. Wider than the
// parser's own reading: any number on the line counts, including 0, so a missed "CHANGE 0" is found.
export function lineAmounts(line) {
  const cleaned = line.replace(/\d+([.,]\d+)?\s*%/g, "").replace(/\bRp\.?\s*/gi, " ");
  return (cleaned.match(/(?<![A-Za-z\d])\d[\d.,]*/g) ?? []).map((t) => normalizeAmount(t.replace(/[.,]+$/, ""))).filter((a) => a !== null);
}

export const CATEGORIES = [
  "unusable answer",
  "invented value: zero",
  "invented value: misattributed",
  "invented value: not found in any transcript",
  "missed label",
  "missed label or item line (ambiguous)",
  "never transcribed",
  "blank, no transcript",
  "copied value",
  "wrong value",
];

// For every wrong answer that gave an amount: where that amount could have come from. It refines
// the category, as the brief asks for misattributed and not-found amounts beyond invented ones.
export const TRACES = ["zero", "another field's amount", "on a line of a transcript", "in no transcript"];

// gold: the receipt's gold fields. answer: readAnswer output for this row. referenceLines: every
// line of every transcript of this receipt from every row in the pass.
export function categorise(field, gold, answer, referenceLines) {
  const g = normalizeAmount(gold[field]);
  const p = answer.record === null ? null : normalizeAmount(answer.record[field]);
  if (p === g) return null;
  let category;
  const onReference = (a) => referenceLines.some((l) => lineAmounts(l).includes(a));
  if (answer.record === null) category = "unusable answer";
  else if (g === null) category = p === 0 ? "invented value: zero" : onReference(p) ? "invented value: misattributed" : "invented value: not found in any transcript";
  else if (p === null) {
    if (answer.kind === "transcript") {
      // The right amount on a line that filled no field. At or below the first labelled line it
      // is a label the parser didn't read. Above it, the line may be an item whose price equals
      // the field (a one-item receipt's subtotal) or a totals line with an unknown label, and the
      // transcript can't say which, so it is counted apart rather than guessed.
      // A line that did fill a field counts too when the field it filled came out wrong and the
      // line carries that wrong amount: the parser gave the line to the wrong field ("SUB. TOTAL"
      // read as the total, t29). A correct field's line repeating the amount (cash equal to the
      // total) does not count.
      const { lines, used, firstLabelled } = readLines(answer.transcript);
      // Which wrong field a used line filled: what the line gives when read on its own (with the
      // next line, for a label standing alone).
      const wrong = FIELDS.filter((f) => answer.record[f] !== null && normalizeAmount(answer.record[f]) !== normalizeAmount(gold[f]));
      const fillsWrongField = (i) => [lines[i], lines[i] + "\n" + (lines[i + 1] ?? "")].some((text) => {
        const r = recordFromLines(text);
        return r !== null && wrong.some((f) => r[f] !== null && normalizeAmount(r[f]) === normalizeAmount(answer.record[f]));
      });
      const misread = (i) => !used.has(i) || fillsWrongField(i);
      // Above the first labelled line, a line whose amount equals the sum of the last amounts of the
      // lines above it totals them: an unknown subtotal label ("ITEMS:1 40,000", "JUMLAH 50,000"),
      // a missed label rather than an item.
      const unread = lines.map((l, i) => i).filter((i) => misread(i) && lineAmounts(lines[i]).includes(g));
      // Only a line with words besides its numbers can be a label, and only price-shaped amounts
      // (grouped in threes, or a multiple of 100) on lines that are not unit prices ("@50,000")
      // are summed, so a bare line total under its item, or a table number, can't pass.
      const priceShaped = (a) => a >= 100 && (a % 100 === 0 || a >= 1000);
      const totalsAbove = (i) => {
        if (!/[A-Za-z]{2,}/.test(lines[i])) return false;
        const above = lines.slice(0, i).filter((l) => !/@/.test(l)).map((l) => lineAmounts(l).at(-1)).filter((a) => a !== undefined && priceShaped(a));
        const sum = above.reduce((a, b) => a + b, 0);
        return g > 0 && above.length > 0 && Math.abs(sum - g) <= Math.max(1, 0.01 * g);
      };
      category = unread.some((i) => i >= firstLabelled || totalsAbove(i)) ? "missed label" : unread.length ? "missed label or item line (ambiguous)" : "never transcribed";
    } else category = "blank, no transcript";
  } else {
    const others = FIELDS.filter((f) => f !== field).map((f) => normalizeAmount(gold[f])).filter((v) => v !== null);
    category = others.includes(p) ? "copied value" : "wrong value";
  }
  if (!CATEGORIES.includes(category)) throw new Error(`no category for ${field}: gold ${g}, answer ${p}`);
  let trace = null;
  if (p !== null) {
    const others = FIELDS.filter((f) => f !== field).map((f) => normalizeAmount(gold[f])).filter((v) => v !== null);
    trace = p === 0 ? "zero" : others.includes(p) ? "another field's amount" : onReference(p) ? "on a line of a transcript" : "in no transcript";
  }
  return { category, trace };
}

// ---------------------------------------------------------------------------------------------
// Scoring a row

// rows: { name: { id: answer } }. gold: [{ id, fields }]. Every row must answer exactly the gold
// receipts; anything else throws, since a partial row is not comparable.
export function scoreRows(rows, gold, { signal = "committed" } = {}) {
  const ids = gold.map((g) => g.id);
  if (new Set(ids).size !== ids.length) throw new Error("duplicate ids in gold");
  const read = {};
  for (const [name, answers] of Object.entries(rows)) {
    const have = Object.keys(answers);
    const missing = ids.filter((id) => !(id in answers));
    const extra = have.filter((id) => !ids.includes(id));
    if (missing.length || extra.length) throw new Error(`row ${name}: ${missing.length} gold receipts unanswered (${missing.slice(0, 3).join(", ")}), ${extra.length} answers without gold (${extra.slice(0, 3).join(", ")})`);
    read[name] = Object.fromEntries(ids.map((id) => [id, readAnswer(answers[id], signal)]));
  }
  const reference = Object.fromEntries(ids.map((id) => [id, Object.values(read).flatMap((r) => r[id].transcripts.flatMap((t) => String(t).split(/\r?\n/).map((l) => l.trim()).filter(Boolean)))]));
  const scored = {};
  for (const [name, r] of Object.entries(read)) {
    scored[name] = gold.map(({ id, fields: g }) => {
      const a = r[id];
      const fields = FIELDS.map((f) => {
        const pred = a.record === null ? null : normalizeAmount(a.record[f]);
        const wrong = categorise(f, g, a, reference[id]);
        return { field: f, pred, gold: normalizeAmount(g[f]), correct: wrong === null, confidence: a.confidence ? a.confidence[f] : null, ...(wrong ?? {}) };
      });
      const conf = fields.map((x) => x.confidence);
      return { id, usable: a.record !== null, fields, docConfidence: a.confidence ? Math.min(...conf) : null };
    });
  }
  return scored;
}

// The all-blank floor: every field null.
export function allBlankRow(gold) {
  return Object.fromEntries(gold.map((g) => [g.id, { answer: JSON.stringify(Object.fromEntries(FIELDS.map((f) => [f, null]))) }]));
}

// ---------------------------------------------------------------------------------------------
// Statistics on one sample of receipts. Each takes docs (scoreRows output for one row) and works
// on any resample of them.

export const accuracy = (docs, field = null) => {
  let n = 0, c = 0;
  for (const d of docs) for (const x of d.fields) if (field === null || x.field === field) { n++; c += x.correct ? 1 : 0; }
  return n ? c / n : null;
};

// Invented values over the fields the receipts don't print; blanks over the fields they do print.
export const inventedRate = (docs) => {
  let n = 0, k = 0;
  for (const d of docs) for (const x of d.fields) if (x.gold === null) { n++; k += x.pred !== null ? 1 : 0; }
  return n ? k / n : null;
};
export const blankRate = (docs) => {
  let n = 0, k = 0;
  for (const d of docs) for (const x of d.fields) if (x.gold !== null) { n++; k += x.pred === null ? 1 : 0; }
  return n ? k / n : null;
};

// Field accuracy on the receipts kept when round(share x receipts) go to review, lowest
// confidence first; receipts tied at the cut are taken at random, and the result is the exact
// expected value over that choice (as accuracyAtReviewShares in eval/curve.mjs). Also the expected
// number of wrong fields reviewed.
export function reviewPoint(docs, share) {
  const n = docs.length;
  const k = Math.round(share * n);
  const correct = (d) => d.fields.reduce((s, x) => s + (x.correct ? 1 : 0), 0);
  const wrong = (d) => d.fields.length - correct(d);
  const totalFields = docs.reduce((s, d) => s + d.fields.length, 0);
  if (k === 0) return { k, accuracy: docs.reduce((s, d) => s + correct(d), 0) / totalFields, wrongReviewed: 0 };
  if (k >= n) return { k, accuracy: null, wrongReviewed: docs.reduce((s, d) => s + wrong(d), 0) };
  const sorted = [...docs].sort((a, b) => a.docConfidence - b.docConfidence);
  const cut = sorted[k - 1].docConfidence;
  const below = sorted.filter((d) => d.docConfidence < cut);
  const tied = sorted.filter((d) => d.docConfidence === cut);
  const above = sorted.filter((d) => d.docConfidence > cut);
  const takeTied = k - below.length;
  const frac = takeTied / tied.length;
  const sum = (ds, f) => ds.reduce((s, d) => s + f(d), 0);
  const fieldsPer = (ds) => ds.reduce((s, d) => s + d.fields.length, 0);
  const keptFields = fieldsPer(above) + (1 - frac) * fieldsPer(tied);
  const keptCorrect = sum(above, correct) + (1 - frac) * sum(tied, correct);
  return { k, accuracy: keptCorrect / keptFields, wrongReviewed: sum(below, wrong) + frac * sum(tied, wrong) };
}

// Receipts with a flag (lowest field confidence below 1). Past this many reviewed receipts, review
// chooses at random among receipts confidence can't tell apart.
export const flaggedReceipts = (docs) => docs.filter((d) => d.docConfidence < 1).length;

// A confidence is binned after rounding to two decimals, so a tie-break's 0.4997 shares 0.5's bin.
const binOf = (c, bins) => Math.min(bins - 1, Math.floor((Math.round(c * 100) / 100) * bins + 1e-9));

// Expected calibration error over fields, 10 equal-width bins (as calibration() in eval/curve.mjs).
export function ece(docs, bins = 10) {
  const b = Array.from({ length: bins }, () => ({ n: 0, conf: 0, correct: 0 }));
  let total = 0;
  for (const d of docs) for (const x of d.fields) {
    const bin = b[binOf(x.confidence, bins)];
    bin.n++; bin.conf += x.confidence; bin.correct += x.correct ? 1 : 0; total++;
  }
  return b.reduce((s, bin) => s + (bin.n ? (bin.n / total) * Math.abs(bin.correct / bin.n - bin.conf / bin.n) : 0), 0);
}

export function reliability(docs, bins = 10) {
  const b = Array.from({ length: bins }, (_, i) => ({ lo: i / bins, hi: (i + 1) / bins, n: 0, conf: 0, correct: 0 }));
  for (const d of docs) for (const x of d.fields) {
    const bin = b[binOf(x.confidence, bins)];
    bin.n++; bin.conf += x.confidence; bin.correct += x.correct ? 1 : 0;
  }
  return b.filter((x) => x.n).map((x) => ({ lo: x.lo, hi: x.hi, n: x.n, meanConfidence: x.conf / x.n, accuracy: x.correct / x.n }));
}

// ---------------------------------------------------------------------------------------------
// Bootstrap over receipts. Fields on one receipt are not independent, so a resample draws
// receipts with replacement and keeps all five fields of each. One set of draws serves every
// statistic and every row, so a difference between rows is a paired bootstrap.

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bootstrapDraws(n, B = 10000, seed = 20261223) {
  const rand = mulberry32(seed);
  return Array.from({ length: B }, () => Int32Array.from({ length: n }, () => Math.floor(rand() * n)));
}

const quantile = (sorted, q) => {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};

// stat(docsByRow) -> number or null, where docsByRow is { row: docs } for one resample. Returns
// the point estimate and a 95% percentile interval; resamples where the statistic is undefined
// (null) are dropped and counted.
export function interval(scored, draws, stat) {
  const point = stat(scored);
  const names = Object.keys(scored);
  const values = [];
  let undefinedDraws = 0;
  for (const idx of draws) {
    const sample = Object.fromEntries(names.map((nm) => [nm, Array.from(idx, (i) => scored[nm][i])]));
    const v = stat(sample);
    if (v === null || Number.isNaN(v)) undefinedDraws++;
    else values.push(v);
  }
  values.sort((a, b) => a - b);
  return { point, lo: values.length ? quantile(values, 0.025) : null, hi: values.length ? quantile(values, 0.975) : null, undefinedDraws };
}
