# Runs

**Validation is a development set from here on.** See "Which numbers are held out" near the end before quoting any figure below.

All runs: Qwen3-VL-2B q4f16 on WebGPU (`src/webgpu.js`), RTX 4060 laptop GPU (8 GB), images capped at about 0.5 MP, CORD test receipts `cord-test-0000` to `0011`, 2 samples per receipt at temperature 0.7. Each folder holds `predictions.jsonl`, the matching `gold.jsonl`, and the output of `node eval/curve.mjs`.

Answering null for every field scores 0.333 on these 12 receipts (20 of 60 gold fields are null). That is the floor.

| Folder | What the model was asked | Correct | 0 for null | Other value for null | Null for a value | Wrong amount | Accuracy, no review | ECE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `webgpu-qwen3vl-12x2` | the original `PROMPT`, then "Answer with only a JSON object matching this schema" and the schema | 12 | 10 | 10 | 0 | 28 | 0.200 | 0.498 |
| `webgpu-qwen3vl-12x2-null-rule` | as above, with "Never write 0 for a missing line: 0 only when the receipt prints 0. Never copy one field's value into another" in the prompt, and a null rule plus a one-line example after the schema | 12 | 10 | 9 | 0 | 29 | 0.200 | 0.494 |
| `webgpu-qwen3vl-12x2-null-template` | as above, with an all-null JSON object to copy, "replace a null only with an amount printed on the receipt", in place of the schema | 13 | 8 | 12 | 0 | 27 | 0.217 | 0.488 |
| `webgpu-qwen3vl-12x2-printed-lines-only` | "Give a key only for each of these lines that the receipt prints … Leave out every line the receipt does not print", with the example `{"total": 25000}` | 14 | 10 | 10 | 0 | 26 | 0.233 | 0.479 |
| `webgpu-qwen3vl-12x2-transcribe` | "Copy the lines at the bottom of this receipt, from the first subtotal or total line down, exactly as printed, one line each." Fields read from the transcript by `recordFromLines` in `src/record.js` | 24 | 0 | 0 | 32 | 4 | 0.400 | 0.217 |

The three JSON-prompt variants did not change the model's behaviour: in all of them it filled all five fields on almost every sample, writing 0 or another field's amount where the receipt prints nothing. The differences between them (12 to 14 correct) are within sampling noise. Their prompt text is not in the code any more; it is recorded here.

`webgpu-qwen3vl-12x2-transcribe` is the committed code. Its fields were re-derived from the saved transcripts (`raw`) with the committed `recordFromLines`, after the run exposed two parser bugs: a transcript with no labelled amount counted as a confident all-null answer, and the model's echo of the prompt ("from the first subtotal …") claimed the subtotal. The model was not re-run.

What the transcribe run shows:
- No 0-for-null and no copied values: every gold-null field is null.
- It is at the floor, not clearly above it: 24 correct is the 20 nulls plus 4 real amounts (0001 total and cash, 0009 subtotal, 0010 total). The JSON prompts found 12 to 14 real amounts.
- At temperature 0.7, 7 of the 12 receipts gave transcripts that loop or carry no labels (for example `- 28.182` repeated). Those now get confidence 0, so confidence carries information: ECE fell from 0.498 to 0.217, and sending the 6 lowest-confidence receipts (50%) to review leaves 0.500 accuracy on the rest, against 0.286 at 42% review for the original run.

## All 50 receipts

`webgpu-qwen3vl-50x3-transcribe`: the committed code (transcribe prompt, `recordFromLines`) on `cord-test-0000` to `0049`, 3 samples per receipt at temperature 0.7, 1775 s in all. Answering null everywhere scores 0.340 here (85 of 250 gold fields are null).

| Correct null | Correct amount | Null for an amount | Amount for a null | Wrong amount | Accuracy, no review | ECE |
| --- | --- | --- | --- | --- | --- | --- |
| 84 | 26 | 106 | 1 | 33 | 0.440 | 0.216 |

Curve (`curve.csv`): 0.440 with no review, 0.478 at 28% review, 0.485 at 34%, 0.686 at 86%. Counts come from `node eval/breakdown.mjs <run folder>`.

## Why so few amounts: the decoder, not the prompt

Probes on `cord-test-0000`, a 432 × 648 receipt whose TOTAL, TAX and Subtotal lines are legible at full size, with greedy decoding (`do_sample: false`):

| Weights | Prompt | Output |
| --- | --- | --- |
| q4f16 (the committed setting) | the transcribe prompt | `60.000` repeated until the token limit |
| q4f16 | "Read all the text in this image." | `60.000` repeated |
| q4f16, `repetition_penalty: 1.15` | both of the above | numbers only, no labels, then a loop |
| q4f16 | "Describe this image in one sentence." | a fluent sentence that mentions a total and tax |
| q4f16 | "Which amounts does this receipt print next to TOTAL, TAX, Subtotal, CASH and CHANGE? …" | `TOTAL 60.000`, `TAX 5.000`, `Subtotal 60.000`, `CASH 0.000`, `CHANGE 0.000` |
| q4f16 decoder, fp16 vision encoder | transcribe and read-all | the same loops |
| q4f16, text only | "List the first eight planets …, one per line" | `1111…` |
| q4 for every part, text only | the same | `1111…` |

The text-only prompt is tokenised correctly (`<|im_start|>user\n…<|im_end|>\n<|im_start|>assistant\n`), so a 2B instruct model should answer it. Short answers come out fluent; anything list-shaped collapses. The likeliest cause is the ONNX export or onnxruntime-web's WebGPU kernels for this model, not the prompt or the image size. Others report the same pattern for Qwen ONNX builds on WebGPU (q4f16 producing repeated or NaN tokens). The next test is fp16 for every part (about 4.7 GB) on the same receipt. If that reads the lines, the fix is a dtype change; if not, the model choice for the WebGPU path needs another look.

## GLM-OCR

`src/webgpu.js` now runs `onnx-community/GLM-OCR-ONNX` in fp16 (about 2.2 GB; its q4f16 files don't load because the repo's config doesn't declare their external data). Prompt: `Text Recognition:`, 3 samples at temperature 0.7, up to 512 new tokens. Fields come from the transcript through `recordFromLines`, as before. About 30 s per receipt for 3 samples.

On `cord-test-0000`, where Qwen3-VL looped on `60.000`, GLM-OCR transcribed every line correctly in 11.7 s.

| Folder | Receipts | Parser | Correct null | Correct amount | Null for an amount | Amount for a null | Wrong amount | Accuracy, no review | All-null floor | ECE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `webgpu-glmocr-12x3` | test 0000–0011 | before the label fixes | 20 | 36 | 3 | 0 | 1 | 0.933 | 0.333 | 0.096 |
| `webgpu-glmocr-50x3` | test 0000–0049 | before the label fixes | 84 | 126 | 26 | 1 | 13 | 0.840 | 0.340 | 0.171 |
| `webgpu-glmocr-50x3-rescored` | the same transcripts | after the label fixes | 84 | 146 | 13 | 1 | 6 | 0.920 | 0.340 | 0.097 |
| `webgpu-glmocr-validation-50x3` | validation 0000–0049, a fresh run | after the label fixes | 80 | 160 | 8 | 0 | 2 | **0.960** | 0.320 | 0.057 |

The label fixes (SUBTTL, PB-1, NET SALES, AMOUNT DUE, GRANDTOTAL, CHANGED, an `Rp` prefix, "Total Tax Included" read as tax) came from reading the test run's misses, so the rescored test figure, 0.920, is tuned on its own data. The validation figure, 0.960, is the honest one: the parser was frozen before that run, and the validation labels were hand-checked against the images (`data/cord/validation/label_check.md`, 250 of 250 agree). Two caveats: validation 0027 and 0044 are the same image, and 0016 and 0038 are two photos of one receipt, so they count twice.

What the curve shows now: review buys little. Most remaining errors come with confidence 1.0, because GLM-OCR transcribes the same way on all three samples and the parser misses the same label every time (`webgpu-glmocr-validation-50x3/curve.csv`: 0.960 at no review, 0.970 at 8% review). Sampling agreement measured the old model's instability; with a stable OCR model, the errors it needs to catch are parser misses, which agreement cannot see. The cross-field checks (total ≥ subtotal and the others) are the signal that can still catch them.

## Confidence that can disagree with the model

Sampling GLM-OCR three times made it agree with its own mistakes: on `webgpu-glmocr-validation-50x3` the wrong fields came back with confidence 1.0 and review bought almost nothing. Commit `1df6a8e` replaces resampling with two signals (rule in `combineRenderings`, `src/record.js`):

- **Rendering agreement.** Each receipt is read three times with greedy decoding: at its own scale (capped at about 0.5 MP), rescaled to 75%, and binarised at Otsu's threshold. A field's agreement is the share of the three transcripts that give the first one's value; an unusable transcript agrees with nothing.
- **Arithmetic.** The item lines (priced lines above the first labelled line; unit-price, barcode-led and non-money numbers skipped; discounts subtracted) plus tax must come to the total within 1%, or the items alone must (tax already in the prices). A failed cross-field check also fails it. No tax line means tax 0. No item lines or no total means *unchecked*, which is not a pass. Factor for every field on the receipt: pass 1, unchecked 0.5, fail 0.25.
- **Combined:** confidence = agreement x arithmetic factor. The reported value is the first rendering's.

The item-line reader and the "tax included" form of the cross-field check were developed on the test split's GLM-OCR transcripts only. The field parser (`recordFromLines`) did not change. The 50 validation receipts were then run once, and only aggregate counts were read from the result (`node eval/signals.mjs`); no validation miss was looked at.

`webgpu-glmocr-validation-renderings`: 50 validation receipts x 3 renderings, 2095 s. Field accuracy with no review 0.960 (8 null for an amount, 2 wrong amounts, the same counts as before). Review takes the lowest-confidence receipts first, round(share x 50) of them; receipts tied at the cut count by their expected value (`accuracyAtReviewShares` in `eval/curve.mjs`). Accuracy is over the receipts kept.

| Confidence | 0% | 5% (3 receipts) | 10% (5) | 20% (10) |
| --- | --- | --- | --- | --- |
| self-consistency, 3 samples at T 0.7 (`webgpu-glmocr-validation-50x3`) | 0.960 | 0.964 | 0.970 | 0.970 |
| **combined: rendering agreement x arithmetic** | 0.960 | 0.962 | 0.960 | 0.970 |
| rendering agreement alone | 0.960 | 0.962 | 0.963 | 0.960 |
| arithmetic alone | 0.960 | 0.964 | 0.967 | 0.975 |

**The curve does not rise.** At 20% review the combined confidence keeps 0.970: 10 receipts reviewed take out 4 of the 10 wrong fields, where 10 receipts chosen at random would take out 2 on average. That is no better than the self-consistency it replaces. Calibration got worse (ECE 0.257, from 0.057), because correct fields now carry lower confidence.

Which signal failed, and how it shows:

- **Rendering agreement failed outright.** It marked 0 of the 10 wrong fields below 1, and 62 of the 240 right ones. On 22 of the 50 receipts some field changed between renderings, and every one of those changes landed on a field the first rendering had right. 8 of the 10 errors are fields left null, and they stay null in all three renderings. A label the parser doesn't know is missed the same way however the page is drawn, so perturbing the input cannot make those errors disagree.
- **Arithmetic is a weak signal, not no signal.** It failed 3 of the 6 receipts that have a wrong field, and 9 of the 44 receipts that are entirely right (7 where items and tax don't meet the total, 2 where a cross-field check fails). It passed the other 3 receipts with wrong fields: a field left null drops out of the sum, so items + tax can still meet the total. Alone it gives the best tail (0.975 at 20%), but 9 false alarms among 44 receipts crowd the review budget.
- **Combining made it worse than arithmetic alone**, because rendering noise on correct fields pushes clean receipts into review ahead of the arithmetic failures.

Nothing was adjusted after this run.

## Blanks next to unclaimed amounts

8 of the 10 validation errors above are fields left null because the parser didn't know the line's label. A miss like that reads the same on every rendering, so rendering agreement can't see it. Commit `a19c798` changes the confidence rule (`combineRenderings`, `src/record.js`) and leaves the field parser alone: `recordFromLines` gives the same record on all 486 saved transcripts.

- **Rendering agreement no longer counts.** It is still computed and reported as `agreement`.
- **Arithmetic check: unchanged.** Factor for every field on the receipt: pass 1, unchecked 0.5, fail 0.25.
- **Unconsumed content (`unclaimedAmounts`).** An amount is a money-shaped number: digits grouped in threes, or a plain number of at least 100 that is a multiple of 100, after percentages and an `Rp` prefix are removed. Only lines from the first labelled line down count; the item lines above belong to the item-sum check. An amount is claimed when it sits on a line that filled a field, when it equals an extracted field's value (a card payment repeating the total), or, when subtotal, tax and total were all read, when it is the service charge or discount that closes subtotal ± amount + tax = total within 1%. Anything else is unclaimed.
- **Blank factor.** A null field gets 0.5 when the transcript holds an unclaimed amount, and 1 otherwise. A receipt read in full raises no flag, so the many receipts that genuinely print no subtotal, tax, cash or change keep full confidence. The 0.5 is even odds by reasoning, not a fitted value: with an unread amount on the receipt, the transcript is equally consistent with the field being absent and with it having been missed. On the test split, 6 of the 13 flagged blanks were right (0.46).
- **Combined:** confidence = arithmetic factor x blank factor. With no usable transcript every field is 0, as before.

Developed on the test split's transcripts only. The target, missed labels, came from validation's aggregate count of 8 nulls for an amount; no individual validation miss was read, before or after. Then the code was committed (`a19c798`, plus `8dcf781` for a reporting line) and the 50 validation receipts were scored once.

`webgpu-glmocr-validation-unclaimed`: the transcripts saved in `webgpu-glmocr-validation-renderings`, re-scored with `eval/rescore-renderings.mjs`. The model was not run again. The fields and the 0.960 accuracy with no review are unchanged by construction; only the review order and calibration can move. These 50 receipts have now scored two confidence rules. Full output: `signals.txt`.

| Confidence | 0% | 5% (3 receipts) | 10% (5) | 20% (10) | Wrong fields taken out at 5 / 10 / 20% | ECE | Wrong fields flagged (of 10) | Right fields flagged (of 240) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **combined: arithmetic x blank-with-unclaimed** | 0.960 | **0.968** | **0.970** | **0.976** | 2.4 / 3.2 / 5.2 | 0.186 | 8 | 66 |
| arithmetic alone | 0.960 | 0.964 | 0.967 | 0.975 | 1.5 / 2.5 / 5.0 | 0.192 | 6 | 64 |
| blank-with-unclaimed alone | 0.960 | 0.973 | 0.978 | 0.978 | 3.8 / 5.1 / 5.7 | 0.024 | 4 | 4 |
| previous: rendering agreement x arithmetic | 0.960 | 0.962 | 0.960 | 0.970 | 1.0 / 1.0 / 4.0 | 0.257 | 6 | 103 |
| random review (expected) | 0.960 | 0.960 | 0.960 | 0.960 | 0.6 / 1.0 / 2.0 | | | |

**The curve rises, a little.** At every share the combined rule takes out more wrong fields than random review (2.4 against 0.6 at 5%, 5.2 against 2.0 at 20%) and more than the rule it replaces (1.0 and 4.0). Calibration error fell from 0.257 to 0.186. Against arithmetic alone, the best rule so far, the gain is slight: 0.976 against 0.975 at 20%, 0.968 against 0.964 at 5%. With 10 wrong fields among 250, one field is 0.004, so these differences are a field or two.

Which signal carried it, and which held it back:

- **Blank-with-unclaimed works as aimed.** It flagged 4 of the 8 missed blanks and 4 of the 80 genuinely absent blanks. It flagged 4 receipts: 3 with a wrong field and 1 entirely right, so among the 44 all-right receipts, one raised a flag. Alone it gives the best curve (0.973 at 5%, 0.978 at 10%) and an ECE of 0.024.
- **Arithmetic holds the combined rule back.** It fails 8 receipts whose fields are all right. At factor 0.25, those rank ahead of a flagged blank on a receipt that passes arithmetic (0.5 x 1). So the combined rule spends review on false alarms before it reaches 2 of the 3 receipts the blank flag caught. The same factor puts 0.5 or 0.25 on every correct field of an unchecked or failed receipt, which is why combined ECE (0.186) stays far above the blank flag's (0.024). The factor values were kept as they were, as asked.
- **Blind spots, seen on test, not fixed:**
  - A missed cash amount equal to the total is read as a repeat of the total and raises no flag (test 0027).
  - A printed 0 is not an amount, so a missed `CHANGE 0` raises no flag (test 0012).
  - A missed line above the first labelled line is read as an item.

  On test, the flag caught 7 of 13 missed blanks; on validation, 4 of 8.

Nothing was adjusted after this run.

## The unclaimed-amount check alone

Commit `8b562ed` makes the unclaimed-amount check the whole confidence score: a null field gets 0.5 when the transcript holds an amount no field claimed, every other field gets 1, and every field gets 0 when there is no usable transcript. Arithmetic is still computed and reported as `arithmetic`, as rendering agreement is as `agreement`, but neither counts.

It was not measured again. The "blank-with-unclaimed alone" row above is this rule: the committed code gives the same value and confidence on all 250 fields of that run.

| Review | 0% | 5% (3 receipts) | 10% (5) | 20% (10) |
| --- | --- | --- | --- | --- |
| Accuracy on the receipts kept | 0.960 | 0.973 | 0.978 | 0.978 |
| Wrong fields taken out (of 10) | 0 | 3.8 | 5.1 | 5.7 |

ECE 0.024. It flags 4 of the 10 wrong fields and 4 of the 240 right ones. Only 4 receipts carry a flag, so past 4 receipts of review the rest are picked at random, and 6 of the 10 wrong fields keep confidence 1.

The rule was picked because it scored best on these receipts, so these are development figures and probably flatter it.

## Which numbers are held out

None of the confidence figures are. The 50 validation receipts scored two confidence rules, supplied the count of missed blanks that shaped the current one, and then decided which signal to keep. They are a development set from here on, like the 50 test receipts whose misses the parser's labels were tuned on.

- **0.960 field accuracy, no review:** measured on validation with the parser already frozen. It was held out when it was measured. The parser has since been changed by reading validation's misses ("Parser changes from the development misses" below), so any later validation figure is not held out.
- **0.973 / 0.978 / 0.978 and ECE 0.024:** development figures. Whether the check holds up on new receipts is not known.

`data/cord/holdout/` is a fresh set of 100 receipts, labelled and checked but not scored. It is to be spent once, on the cloud-baseline comparison. One field there is 0.002 of accuracy, against 0.004 on 50 receipts. It comes from the same dataset, with some of the same shops and layouts, so it tests new receipts, not a new kind of receipt. Its labelling rule and duplicate check are in `data/cord/holdout/LABELLING.md`.

### Disclosure: two holdout amounts reached the plan

Commit `cfd99fa` of `results/HOLDOUT_PLAN.md` used two amounts from holdout receipts as examples of number formatting. They named no receipt or field. The next commit, `ed396cc`, replaced them with made-up ones, but they remain in the git history. The same AI session that labelled the holdout wrote them. No model had been run on the holdout, nothing had been scored on it, and no code, parser label or prompt was changed because of them. Sessions doing the parser work and the measurement script are to leave that file's history unread.

## Parser changes from the development misses

These are development numbers, not a result. The labels and rules were written by reading the misses on the same 100 receipts that score them, so the figures say the known misses are fixed and little about new receipts.

The model was not run again. Both rows re-read saved GLM-OCR transcripts with the current `recordFromLines` (`eval/rescore-renderings.mjs` on `webgpu-glmocr-validation-unclaimed`, `eval/rescore.mjs` on `webgpu-glmocr-50x3`).

| Receipts | Before | After | Same rules, without the labels only this split shows |
| --- | --- | --- | --- |
| validation, 250 fields | 240 (0.960) | 249 (0.996) | 245 (0.980) |
| test, 250 fields | 230 (0.920) | 245 (0.980) | 236 (0.944) |

The last column is the nearest thing here to a transfer estimate: some of the gain carries from one split to the other, and the rest comes from having read that split's own misses. It is still optimistic, because both splits were read before the rules were written.

What changed, in `src/record.js`:

- **Labels.** Each one cites the receipt that prints it. Net Total, NET1 AMT, VAT and DUE rest on one receipt each.
- **Attribution.** A label takes the amount printed after it, so two fields can share a line. GRAND TOTAL outranks TOTAL, which outranks a Net Total that is not larger; the outranked one becomes the subtotal if none is printed.
- **Zero for an absent field.** None of the saved GLM-OCR or Qwen 50-receipt transcripts gave one, before or after. A test covers it.

Six wrong fields are left:

- Validation 0004 subtotal is missing from the transcript. Test 0004 change, 0014 subtotal and 0020 total are misread digits. The parser can't mend these.
- Test 0027 cash is printed as CHARGES. The receipt doesn't say whether that was cash or card, and most charge lines on these receipts are service charges, so it is left blank.
- Test 0039 total is labelled absent because the photo cuts through the amount. The model reads the half-cut line. A rule that dropped a total repeating the card payment above it fixed this field and was removed: on all 16 receipts that print a card payment and a labelled total, the two are equal, so the rule would blank correct totals.

The confidence rule is unchanged, but it has less to act on. Receipts with an unclaimed amount fell from 4 to 1 on validation and from 8 to 2 on test. None of the six wrong fields carries a flag; 2 right fields on validation and 1 on test do. The review figures above describe the old parser.

## Limitations

The unclaimed-amount check has three known blind spots. All three leave a missed field at confidence 1. None is fixed.

- **A missed cash amount equal to the total reads as a repeat.** An amount that matches an extracted value counts as claimed, so a card line repeating the total raises no flag. A missed cash line for the exact total looks the same (test 0027).
- **A missed `CHANGE 0` is not flagged.** Zero is not an amount to the check, so there is nothing unclaimed to find (test 0012).
- **A missed line above the first labelled line is read as an item.** The check only looks from the first labelled line down.
