# On-device receipt extractor

A web page that reads a receipt with a model running in your own browser and returns five amounts, each with a confidence. Nothing is uploaded. The project's output is one curve: field-level accuracy against the share of receipts sent to a person for review. The build plan is in `../On-device document extractor build plan.md`.

## Status

| Piece | State |
| --- | --- |
| Schema: subtotal, tax, total, cash, change (`schema/receipt.schema.json`) | done |
| Confidence: agreement across samples, halved by failed sum checks (`src/record.js`) | done, unit-tested |
| Chrome Prompt API path, page and batch runner (`index.html`, `eval/run.html`, `src/chrome.js`) | written; loads with no errors; not yet run against the real model |
| WebGPU fallback (transformers.js) | not started |
| Coverage curve and calibration error (`eval/curve.mjs`) | done, unit-tested |
| Data: CORD v2 test split, gold labels from CORD's annotations (`data/prepare_cord.py`, `LABELLING.md`) | script written; labels not yet hand-checked |
| Cloud baseline, CI threshold check | not started |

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
