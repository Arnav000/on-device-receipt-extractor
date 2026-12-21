# Runs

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
