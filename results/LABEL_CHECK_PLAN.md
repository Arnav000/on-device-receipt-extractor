# Label check on the 300 receipts: how each field is judged

Written on 2026-12-28 and committed before any image was opened for this check.

The 1.6-point gap (0.2 to 3.0) rests on 76 fields where one system matched CORD's label and the other didn't. CORD's labels were never checked on these receipts.
This check asks how many of those labels are wrong, and what the gap would be with them corrected. **The corrected gap is reported beside the 1.6 and never replaces it.** The
verdict stays the one reached before any label was looked at.

## Which fields

| Group | Fields | Checked |
| --- | --- | --- |
| Only on-device differs from the label | 50 | all |
| Only Gemini differs from the label | 26 | all |
| Both differ, with different answers | 2 | both, reported apart from the 76 |
| Both match the label | 1,385 | a random 200, for the baseline rate |
| Both differ, with the same answer | 37 | none |

The 200 are the first by SHA-256 of a fixed seed and the field's name, so nobody chose them. If none of their labels were wrong, the 95% upper limit on the rate would be about 1.8%.
That is enough to compare with the 76, but not to measure a small rate precisely.

**What the sample can and can't correct.** Where both systems give the same answer, a wrong label counts for or against both alike, so correcting it can't move the gap. That covers
the 1,385 and the 37. The gap depends only on the 78 fields where the answers differ, and all 78 are checked. So checking only the disputed fields doesn't tilt the gap, but it would tilt each system's own
accuracy, which leaves out label errors both systems share. The sample shows whether the disputed labels are worse than ordinary ones,
and whether the judge disagrees with labels too readily.

## Keeping it blind

- **First pass: no candidates.** Receipts get code numbers in a random order. For each one, all five amounts are read from the image and written down. The label, both systems' answers,
  which of the five fields is being checked and its group are all hidden. Readings of fields that weren't drawn are not used.
- **Second look, only where the reading differs from the label.** Both groups get it. The two values are shown in random order, with no source and no group, and the image is read again. It catches slips in the first reading. The
  judge may recognise their own first reading, so this look is blind to the systems but not fully to the label.
- `eval/label-check.mjs` does the drawing, the hiding and the scoring. The group of each field is in `items.json`, which isn't opened until the judgements are committed.

**Limits.** There is one judge, an AI assistant and not a person, and it built this parser. It read on-device errors on these receipts on 2026-12-26, and so could have
remembered some. A person checking the same fields would be stronger evidence.

## How an amount is judged

The rules are the ones in the frozen cloud prompt, with the cases it leaves open settled here:

- **General.** The amount printed on that line, decimals dropped, sign ignored. A field with no such line is absent. An amount printed as 0 is 0, not absent. Nothing is computed. Arithmetic may confirm
  a digit that can partly be seen, but never supplies one that can't.
- **Subtotal.** A line labelled as a subtotal or as the sum of the items before tax and service. Not an item count, and not the final total.
- **Tax.** A tax line, including a line that says how much tax the prices include. Not a service charge, and not the amount the tax is worked out on.
- **Total.** The amount to pay, on the line labelled as the total. If several lines are labelled total, the final amount to pay.
- **Cash.** The amount handed over in cash. A card, debit, e-wallet or voucher payment is not cash. A payment line that doesn't name a method counts as cash if the receipt prints change
  or nothing else suggests another method.
- **Change.** The change given back.

**"Cannot tell"** is recorded, never a guess, in two cases: the image doesn't show the amount clearly (blurred, cut off, covered), or the receipt can fairly be read two ways under these rules. The reason is
noted. The label then stands in the corrected gap. The gap is also given with every such field settled for one system, and then for the other.

**A label is wrong** when the final judgement is clear and differs from it.

## What is reported

1. Labels judged wrong, right and cannot tell among the 76, split by which system differed, beside the same counts in the sample. Each rate has a 95% interval.
2. The corrected gap with its interval from the same 10,000 resamples of receipts, beside the 1.6.
3. What the decision rule would say of the corrected gap, marked as after the fact.

No sealed receipt is opened, no reading model is run, and the parser isn't changed.
