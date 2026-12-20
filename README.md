# On-device receipt extractor

A web page that reads a receipt with a model running in your own browser and returns five amounts, each with a confidence. Nothing is uploaded. The project's output is one curve: field-level accuracy against the share of receipts sent to a person for review. The build plan is in `../On-device document extractor build plan.md`.

## Status

| Piece | State |
| --- | --- |
| Schema: subtotal, tax, total, cash, change (`schema/receipt.schema.json`) | done |
| Confidence: agreement across samples, halved by failed sum checks (`src/record.js`) | done, unit-tested |
| Chrome Prompt API path, page and batch runner (`index.html`, `eval/run.html`, `src/chrome.js`) | written; loads with no errors; not yet run against the real model |
| WebGPU path: Qwen3-VL-2B q4f16 through transformers.js (`src/webgpu.js`) | runs, but unstable. It loaded and read a CORD receipt to valid JSON in the app's browser pane on an RTX 4060 laptop, at 13.4 s per sample. In a 12-receipt batch the GPU device was lost on the 4th sample ("Device was lost before MapAsync completed"), and every later call failed. Cause not yet found; GPU memory growth across generate calls and Windows GPU timeouts are the first suspects. Engine errors now stop a batch instead of scoring as null |
| Coverage curve and calibration error (`eval/curve.mjs`) | done, unit-tested |
| Data: CORD v2 test split, gold labels from CORD's annotations (`data/prepare_cord.py`, `LABELLING.md`) | 50 receipts labelled in `data/cord/test/gold.jsonl`; not yet hand-checked. Fields are often absent (present in 50: subtotal 31, tax 20, total 47, cash 35, change 31), so answering null everywhere already scores 0.344 field accuracy. That is the floor |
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
2. Serve the folder as above, open http://127.0.0.1:8080/eval/run.html in Chrome, click **Start**, and save `predictions.jsonl` into this folder.
3. Draw the curve:
   ```
   node eval/curve.mjs predictions.jsonl data/cord/test/gold.jsonl results
   ```
   This writes `results/curve.csv` (threshold, review share, field accuracy) and `results/calibration.json` (buckets and expected calibration error).

Tests: `npm test`.

## Data credit

CORD: Park et al., "CORD: A Consolidated Receipt Dataset for Post-OCR Parsing", 2019. Dataset at https://huggingface.co/datasets/naver-clova-ix/cord-v2, CC-BY-4.0.
