# On-device receipt extractor

A web page that reads a receipt with a model running in your own browser and returns five amounts, each with a confidence. Nothing is uploaded. The project's output is one curve: field-level accuracy against the share of receipts sent to a person for review. The build plan is in `On-device document extractor build plan.md`.

## Status

| Piece | State |
| --- | --- |
| Schema: subtotal, tax, total, cash, change (`schema/receipt.schema.json`) | done |
| Confidence (`src/record.js`) | WebGPU path: two signals, and a field gets the lower (`combineRenderings`). (1) A field left null drops to 0.5 when the transcript holds an amount no field claimed (`unclaimedAmounts`), the sign of a label the parser didn't know. (2) The total drops to 0.5 when nothing else on the receipt supports it, and to 0.25, with cash and change, when cash - change contradicts it or no total was read (`totalEvidence`). Item sums and rendering agreement are reported but don't count towards it. Chrome path: agreement across samples, halved by failed cross-field checks (`combineSamples`). With the first signal alone, on the CORD holdout, sending the 20% of receipts it trusts least to review left 97.6% on the rest, from 93.2% with no review; calibration error 0.036. That was with the parser as it was then. The parser has changed since. With today's parser and both signals, on 304 sealed CORD receipts, reviewing 20% left 98.1% on the rest, from 95.7%, and caught 41.8 of 65 wrong fields. On 300 CORD training receipts held out from the previous parser, the two signals together caught 54.6 of 89 wrong fields at 20% review, against 43.5 for the first alone. The second signal was added on SROIE development receipts: `results/NOTES.md` |
| Chrome Prompt API path, page and batch runner (`index.html`, `eval/run.html`, `src/chrome.js`) | written; loads with no errors; never run against its real model, so it is unmeasured and no result here covers it. It still asks for JSON with a schema constraint. Asking Qwen3-VL for JSON gave 0 for every line a receipt doesn't print (`results/NOTES.md`), so the Chrome model may need the transcribe-then-parse route too. The page itself was checked with GLM-OCR: one validation receipt, all five fields right, sum check shown. `REVIEW_BELOW` (0.67) is still a placeholder. On the WebGPU path confidence is 0, 0.25, 0.5 or 1, so it sends every flagged field and unreadable receipt to review; errors at confidence 1 pass at any threshold |
| WebGPU path: GLM-OCR fp16 through transformers.js (`src/webgpu.js`) | runs. It transcribes the receipt and `recordFromLines` (`src/record.js`) reads the fields from labelled lines, or from sums that hold on the receipt when it does not know the label. It only accepts printed amounts and never computes one. **The parser it uses now, frozen at `27ecc70`, got 95.7% of fields right (95% interval 94.4 to 96.9) on 304 CORD receipts kept sealed until it was frozen, against a 31.4% all-blank floor.** They were scored once, on 2026-12-29. The figures below are for older parsers, on other receipts, and can't be compared with it. **On 94 CORD receipts held out for one run: 93.2% of fields right (95% interval 90.6 to 95.5), against a 33.8% all-blank floor.** The 98.8% measured on development receipts did not carry over. Most of the loss was the parser: in 20 to 22 of the 32 wrong fields the right amount was in the transcript, uncredited. The parser has since been changed using those errors; that holdout is spent. **The previous parser read 94.1% of fields (92.6 to 95.4) on 300 other held-out receipts, from CORD's training split**: it was frozen before they were split off and read. The parser changed twice on 2026-12-29, the second time from errors on those 300, so they are development receipts now (`results/PARSER_FIX_PLAN.md`). Two caveats on the 95.7% and the 94.1%: the fixes came from errors on other CORD receipts, so the parser is fitted to CORD though it never saw the receipts it was scored on; and models may have been trained on training-split receipts. On 2026-12-29 the parser was also fixed to read an amount printed with one decimal, which it had read ten times too high. About 14 s a receipt on an RTX 4060 laptop. Qwen3-VL-2B, the first choice, was dropped: its ONNX build loops on list-shaped output on WebGPU |
| Measurement (`eval/score.mjs`, `eval/curve.mjs`) | done, unit-tested: accuracy with bootstrap intervals, review curves, calibration, error categories |
| Data: CORD v2 (`data/cord/`, `LABELLING.md`) | 100 development receipts (50 test, 50 validation), with CORD's labels hand-checked against the images, and a 100-receipt holdout labelled from the images by an AI model. The holdout was scored once, on 2026-12-25, and is spent |
| Data: SROIE (`data/sroie/`, `results/SROIE_PLAN.md`) | held-out part scored once. It labels only the total among our five fields. On 250 held-out receipts from 146 shops the parser hadn't seen, the previous parser read the total right on 76.4% (69.7 to 82.7). This is the known weak spot: receipts from outside CORD. Today's parser has no held-out score on them. Its first look at the last development batch had given 84.4%. Public copies say CC-BY-4.0, not confirmed at the source; its images and transcripts are not committed, so these scores can't be recomputed from this repository alone |
| CI | runs the unit tests (`.github/workflows/test.yml`). Next: fail CI when a rescored committed run (`node eval/rescore.mjs`) drops below its recorded accuracy, so a parser change can't quietly lose fields |
| Cloud baseline (`eval/cloud.mjs`) | done, three times. **Today's parser, on the 304 sealed CORD receipts: it trails Gemini 3.5 Flash Lite by 1.6 points (0.4 to 3.0), 95.7% against 97.4%. Whether that is within the 2.0-point limit is unsettled**, and stays so with the labels checked, at 1.7 (0.5 to 3.1). **Previous parser, before the one-decimal fix, on the 300 held-out CORD training receipts: it trails Gemini 3.5 Flash Lite by 1.6 points (0.2 to 3.0), 94.1% against 95.7%. Whether that is within the 2.0-point limit is unsettled**, and stays so once wrong labels are corrected, at 2.1 (0.7 to 3.5) or 1.9 (0.4 to 3.3) depending on two judgement calls. On the first 94 receipts, Gemini 3.5 Flash Lite, a free budget-tier model given the image and the schema, got 98.1% of fields right: on-device, with the parser as it was then, trails it by 4.9 points (1.3 to 8.1). That is unsettled too, and probably over the limit. No frontier model was run through an API. Full report: `results/README.md` |

## Run it

The page must be served over http (modules don't load from `file://`). Use a recent desktop Chrome or Edge with WebGPU.

```
python -m http.server 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080/. The line under the heading says which reader you get:

| Reader | When | Tested? |
| --- | --- | --- |
| GLM-OCR on WebGPU | whenever the browser can run it: WebGPU, on a graphics chip with 16-bit shaders | **Yes. The 95.7% belongs to this reader** |
| Chrome's built-in model | only when GLM-OCR can't run and the browser offers one (Chrome 148 or later, on some devices) | **No. It has never been run here, and none of the results in this repository apply to it.** The page says so too |

GLM-OCR needs a one-time download of about 2.2 GB. It starts only when you click **Download the model**. A receipt you drop first is kept and read once the model is there. After that the browser keeps the model, and the page doesn't ask again.

The page reads each receipt three times and shows the first reading. One receipt took about half a minute on a laptop's built-in AMD graphics.

## Measure it

1. Get the data (CC-BY-4.0, credit CORD):
   ```
   python -m venv .venv
   .venv/Scripts/python -m pip install datasets pillow
   .venv/Scripts/python data/prepare_cord.py --split test --limit 50
   ```
2. Serve the folder as above, open http://127.0.0.1:8080/eval/run.html in Chrome, click **Start**, and save `predictions.jsonl` into this folder. Add `?n=12` to the URL to run only the first 12 receipts. This page still prefers Chrome's built-in model where there is one: check that its log says `engine: GLM-OCR on WebGPU`, the reader the results here are for.
3. Draw the curve:
   ```
   node eval/curve.mjs predictions.jsonl data/cord/test/gold.jsonl results
   ```
   This writes `results/curve.csv` (threshold, review share, field accuracy) and `results/calibration.json` (buckets and expected calibration error).

Tests: `npm test`.

## Data credit

CORD: Park et al., "CORD: A Consolidated Receipt Dataset for Post-OCR Parsing", 2019. Dataset at https://huggingface.co/datasets/naver-clova-ix/cord-v2, CC-BY-4.0.
