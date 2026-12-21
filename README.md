# On-device receipt extractor

A web page that reads a receipt with a model running in your own browser and returns five amounts, each with a confidence. Nothing is uploaded. The project's output is one curve: field-level accuracy against the share of receipts sent to a person for review. The build plan is in `../On-device document extractor build plan.md`.

## Status

| Piece | State |
| --- | --- |
| Schema: subtotal, tax, total, cash, change (`schema/receipt.schema.json`) | done |
| Confidence: agreement across samples, halved by failed sum checks (`src/record.js`) | done, unit-tested |
| Chrome Prompt API path, page and batch runner (`index.html`, `eval/run.html`, `src/chrome.js`) | written; loads with no errors; not yet run against the real model (Chrome isn't installed on the test machine). Still asks for JSON with a schema constraint: the WebGPU finding above is untested here |
| WebGPU path: Qwen3-VL-2B q4f16 through transformers.js (`src/webgpu.js`) | runs. Images are capped at about 0.5 MP: on an RTX 4060 laptop (8 GB), full-resolution images lost the GPU device. Engine errors stop a batch instead of scoring as null. Asked for JSON, the model wrote 0 or another field's amount for lines the receipt doesn't print, and no prompt wording changed that. It now copies the receipt's bottom lines and `recordFromLines` (`src/record.js`) reads the fields from labelled lines, so a field with no labelled line is null. All 50 receipts × 3 samples (30 minutes): field accuracy 0.440 with no review, against a 0.340 all-null floor; 0.478 at 28% review, 0.686 at 86% review; calibration error 0.216. It reads only 26 of the 165 printed amounts. The model, not the prompt, looks like the limit: on a clean, legible receipt greedy decoding still loops on one number, and a text-only prompt returns "1111…" with q4f16, and with q4 for every part. All runs and their counts: `results/README.md` |
| Coverage curve and calibration error (`eval/curve.mjs`) | done, unit-tested |
| Data: CORD v2 test split, gold labels from CORD's annotations (`data/prepare_cord.py`, `LABELLING.md`) | 50 receipts labelled in `data/cord/test/gold.jsonl` and hand-checked against the images (`data/cord/test/label_check.md`). Fields are often absent (present in 50: subtotal 32, tax 20, total 47, cash 35, change 31), so answering null everywhere already scores 0.340 field accuracy on all 50 and 0.333 on the first 12. That is the floor |
| CI | runs the unit tests (`.github/workflows/test.yml`); the accuracy-threshold check waits for a first real result |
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
