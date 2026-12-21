# On-device receipt extractor

A web page that reads a receipt with a model running in your own browser and returns five amounts, each with a confidence. Nothing is uploaded. The project's output is one curve: field-level accuracy against the share of receipts sent to a person for review. The build plan is in `../On-device document extractor build plan.md`.

## Status

| Piece | State |
| --- | --- |
| Schema: subtotal, tax, total, cash, change (`schema/receipt.schema.json`) | done |
| Confidence (`src/record.js`) | WebGPU path: one signal (`combineRenderings`). A field left null drops to 0.5 when the transcript holds an amount no field claimed (`unclaimedAmounts`), the sign of a label the parser didn't know. Arithmetic and rendering agreement are computed and reported but don't count. Chrome path: agreement across samples, halved by failed cross-field checks (`combineSamples`). Unit-tested. On the 50 validation receipts: 0.960 / 0.973 / 0.978 / 0.978 at 0 / 5 / 10 / 20% review, ECE 0.024. The rule was chosen on those receipts, so these are development figures, not held-out ones. It flags 4 of the 10 wrong fields and has three known blind spots (`results/README.md`) |
| Chrome Prompt API path, page and batch runner (`index.html`, `eval/run.html`, `src/chrome.js`) | written; loads with no errors; not yet run against the real model (Chrome isn't installed on the test machine). It still asks for JSON with a schema constraint. Asking Qwen3-VL for JSON gave 0 for every line a receipt doesn't print (`results/README.md`), so the Chrome model may need the transcribe-then-parse route too. The page itself was checked with GLM-OCR: one validation receipt, all five fields right, sum check shown. `REVIEW_BELOW` (0.67) is still a placeholder. On the WebGPU path confidence is 0, 0.5 or 1, so it sends flagged blanks and unreadable receipts to review; errors at confidence 1 pass at any threshold |
| WebGPU path: GLM-OCR fp16 through transformers.js (`src/webgpu.js`) | runs. It transcribes the receipt and `recordFromLines` (`src/record.js`) reads the fields from labelled lines, so a field the receipt doesn't print is null. 50 CORD validation receipts × 3 samples, held out when this was measured: field accuracy 0.960 against a 0.320 all-null floor, calibration error 0.057, about 30 s a receipt on an RTX 4060 laptop. On the 50 test receipts, whose misses the parser's labels were tuned on: 0.920. Qwen3-VL-2B, the first choice, reached 0.440: its ONNX build loops on list-shaped output on WebGPU at every precision tried. Review buys little yet (see Confidence). All runs: `results/README.md` |
| Coverage curve and calibration error (`eval/curve.mjs`) | done, unit-tested |
| Data: CORD v2, gold labels from CORD's annotations (`data/prepare_cord.py`, `LABELLING.md`) | 50 test receipts (`data/cord/test/`) and 50 validation receipts (`data/cord/validation/`), each hand-checked against the images (`label_check.md` in each folder; test: 3 CORD errors corrected in `overrides.json`; validation: 250 of 250 fields agree). Fields are often absent, so answering null everywhere scores 0.340 on test and 0.320 on validation. That is the floor. Both are development sets now. `data/cord/holdout/` holds 100 more receipts, labelled from the images and not scored: keep them for the cloud-baseline comparison. Validation 0027 and 0044 are the same image, and 0016 and 0038 the same receipt: without the duplicates, 48 receipts score 0.958 |
| CI | runs the unit tests (`.github/workflows/test.yml`). Next: fail CI when a rescored committed run (`node eval/rescore.mjs`) drops below its recorded accuracy, so a parser change can't quietly lose fields |
| Cloud baseline | not started |

## Run it

The page needs Chrome 148 or later on desktop, and it must be served over http (modules don't load from `file://`).

```
python -m http.server 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080/ and drop in a receipt. The first time, click **Download the on-device model**. Chrome only starts that download after a click.

## Measure it

1. Get the data (CC-BY-4.0, credit CORD):
   ```
   python -m venv .venv
   .venv/Scripts/python -m pip install datasets pillow
   .venv/Scripts/python data/prepare_cord.py --split test --limit 50
   ```
2. Serve the folder as above, open http://127.0.0.1:8080/eval/run.html in Chrome, click **Start**, and save `predictions.jsonl` into this folder. Add `?n=12` to the URL to run only the first 12 receipts.
3. Draw the curve:
   ```
   node eval/curve.mjs predictions.jsonl data/cord/test/gold.jsonl results
   ```
   This writes `results/curve.csv` (threshold, review share, field accuracy) and `results/calibration.json` (buckets and expected calibration error).

Tests: `npm test`.

## Data credit

CORD: Park et al., "CORD: A Consolidated Receipt Dataset for Post-OCR Parsing", 2019. Dataset at https://huggingface.co/datasets/naver-clova-ix/cord-v2, CC-BY-4.0.
