# Label check on the 300 receipts: how each field is judged

Written on 2026-12-28 and committed (`afd4dee`) before any image was opened for this check. The result is at the end, added afterwards.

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

## Result, added after the check

**The corrected gap is 1.9 points (0.4 to 3.3), beside the measured 1.6 (0.2 to 3.0). Both are unsettled.** The first readings were committed as `cb967d6` and the second look as
`02e7fa8`, both before unblinding. Every judgement is in [`label-check/result.json`](cord-train-dev/label-check/result.json).

| Group | Fields | Label right | Label wrong | Cannot tell |
| --- | --- | --- | --- | --- |
| Only on-device differs from the label | 50 | 47 | 0 | 3 |
| Only Gemini differs from the label | 26 | 22 | 2 | 2 |
| **The 76 together** | 76 | 69 | **2: 2.6% (0.3 to 9.2)** | 5 |
| Both match, random sample | 200 | 195 | **0: 0.0% (0.0 to 1.8)** | 5 |
| Both differ, different answers | 2 | 1 | 1 | 0 |

The rates have exact binomial intervals, which treat fields as independent. They overlap, so this doesn't show that the disputed labels are worse than ordinary ones.

- **Both wrong labels among the 76 had counted for the page.** They are taxes printed with one decimal, `9,817.8` and `4,954.1`, labelled 98,178 and 49,541. The script that turned CORD's
  text into our labels only drops two-digit decimals, and so does the page's parser. The page made the same mistake as the label and was scored right. CORD's own text was probably right, but it wasn't opened to confirm that.
- **The page therefore reads an amount with one decimal ten times too high.** The parser was left as it is.
- **Gemini gains one of the two.** It answered 4,954 for one and left the other blank.
- **The third wrong label** is `10.000%`, a tax rate labelled as the amount 10,000. The tax is 546. Gemini gave that and the page left it blank. The 76 alone, without this field, give 1.8 (0.4 to 3.2).
- **The five that can't be told, of the 76:** three where only the page differs (a total labelled `HOLD`/`BFWD`, a total labelled `PAID`, and cash on an unpaid bill showing `Payment 0`), and two where only Gemini does (a
  category total that may be a subtotal, and a payment line under a blurred one). Settled for the page wherever possible, the gap is 1.5 (0.1 to 2.8). Settled for Gemini, 2.1 (0.7 to 3.5). Both are unsettled too.
- **The second look lowered the count.** The first pass disagreed with 4 of the 76 labels (5.3%, 1.5 to 12.9), not 2. The second look moved two of them, both matching Gemini's answer, to "cannot tell": cash on `cord-train-0476` and the subtotal on
  `cord-train-0757`. On the first readings alone the gap is 2.1 (0.7 to 3.5): still unsettled, but the measured gap is then just over the 2.0 limit.
- **One of those five is a close call.** The total on receipt `cord-train-0465` was committed as "cannot tell", because it is labelled only `HOLD` and `BFWD`. The judge's working notes also have it as 56,760, which is the label.
  The committed judgement stands. Reading it as 56,760 would make it four that can't be told and leave the corrected gap at 1.9.
- **The five in the sample** are lines blurred in the image, which may hide a tax or a subtotal. Both systems and the label leave them blank.

With the three labels corrected, the page gets 93.9% and Gemini 95.8%. Those two figures leave out any label error the systems share, and the 37 fields on which both gave the same answer against the label weren't part of this check.

**More limits.** The opening says CORD's labels were never checked on these receipts. That was too strong: [NOTES.md](NOTES.md) records an earlier check of some fields, which found one wrong label, a total on `cord-train-0153` that is among the 37. The first pass was also quick,
about three minutes for 190 receipts, mostly from reduced images, three to a sheet. Only the 5 disagreements and a few unclear lines were looked at again enlarged. A label that is wrong in a way the judge misread identically would be missed.

# The same check on the 304 sealed receipts

Written on 2026-12-29, after the score was committed (`90a46ec`) and before any of the 304 images was opened. [CORD_FINAL_PLAN.md](CORD_FINAL_PLAN.md) set its scope before the run: only the fields where the two systems
differ, with the system names hidden. **The corrected gap is reported beside the measured 1.6 points (0.4 to 3.0) and never replaces it. The verdict stays unsettled whatever this finds.**

| Group | Fields | Checked |
| --- | --- | --- |
| Only on-device differs from the label | 46 | all |
| Only Gemini differs from the label | 21 | all |
| Both differ, with different answers | 2 | both |
| Both match the label | 1,434 | none: they can't move the gap |
| Both differ, with the same answer | 17 | none: they can't move the gap |

The rules for judging an amount, the two passes, what "cannot tell" means and the handling of those fields are the ones above, unchanged. `eval/label-check.mjs ... sealed --holdout` draws, hides and scores. Three things differ:

- **No random sample.** So this can't say whether the disputed labels are worse than ordinary ones.
- **The judge knows that each of the 47 receipts has at least one disputed field**, but not which, nor what either system or the label says.
- **Two receipts to a sheet, not three**, so the print is larger.

The corrected gap is given both ways, by the first readings alone and after the second look, because on the 300 the two differed. The judge is again an AI assistant that built this parser. It has seen none of these receipts, transcripts or answers, only the scores.

## Result on the 304, added after the check

**The corrected gap is 1.7 points (0.5 to 3.1), beside the measured 1.6 (0.4 to 3.0). Both are unsettled.** The first readings were committed as `fe6a297` and the second look as `7e30ae9`, both before unblinding.
Every judgement is in [`label-check/result.json`](cord-sealed/label-check/result.json).

| Group | Fields | Label right | Label wrong | Cannot tell |
| --- | --- | --- | --- | --- |
| Only on-device differs from the label | 46 | 43 | 0 | 3 |
| Only Gemini differs from the label | 21 | 15 | 0 | 6 |
| **The 67 together** | 67 | 58 | **0: 0.0% (0.0 to 5.4)** | 9 |
| Both differ, different answers | 2 | 1 | 1 | 0 |

- **The one wrong label** is the tax on `cord-train-0592`, printed `PB 1  4.955` and labelled as absent. Gemini read 4,955. The page read 4,855, one digit off, so only Gemini gains.
- **The first readings and the second look agree here**, so there is one corrected gap and not two. Only that one field needed a second look.
- **The nine that can't be told** are mostly cases the judging rules leave open: three subtotals printed twice, before and after a discount; a subtotal labelled `TA1`; a total labelled `PAID`; two payments whose method may be named on a blurred line; and a payment and its
  change, both labelled only `JOOX`. CORD's label stands for all nine. Settled for the page wherever possible, the gap is 1.3 (0.1 to 2.6). Settled for Gemini, 2.5 (1.3 to 3.8). Both are unsettled too. The 2.5 is slightly too high: on one of
  the subtotals Gemini's answer, 1,545, is neither printed amount.
- **So the gap's side of the 2.0 limit depends on how those nine are read**, and the interval contains 2.0 in every case.

With the one label corrected the page stays at 95.7% and Gemini at 97.4%. The 17 fields on which both gave the same answer against the label weren't checked. The limits above apply here too: one judge, an AI assistant that built this parser, and not a person.
