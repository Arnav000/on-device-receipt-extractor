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
