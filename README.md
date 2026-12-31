# On-device receipt extractor

**[Try it in your browser](https://arnav000.github.io/on-device-receipt-extractor/)**: three sample receipts, no download needed.

Drop a photo of a receipt on a web page and get back five amounts: subtotal, tax, total, cash and change. The model runs inside your browser, so the receipt never leaves your computer. Amounts the page has reason to doubt are marked for a person to check.

The question behind it: how much accuracy do you give up by keeping the receipt private, compared with sending it to a cloud model?

## Result

On 304 receipts kept unread until the code was frozen, then scored once:

| | Fields right | 95% interval |
| --- | --- | --- |
| **This page, on your device** | **95.7%** | 94.4 to 96.9 |
| Gemini 3.5 Flash-Lite, in the cloud | 97.4% | 96.4 to 98.3 |
| Leaving every field blank | 31.4% | 29.1 to 33.9 |

**The page trails the cloud model by 1.6 points (0.4 to 3.0).** I set "close enough" at 2.0 points before any held-out test. The interval runs past that, so whether the page is close enough is **unsettled**.

**Checking the doubtful receipts helps.** If a person reviews the 20% of receipts the page trusts least, 98.1% of fields on the rest are right (97.2 to 98.9).

| Share reviewed | Fields right on the rest | Wrong fields caught, of 65 |
| --- | --- | --- |
| 0% | 95.7% | 0 |
| 5% | 96.5% | 14.5 |
| 10% | 97.2% | 27.0 |
| 20% | 98.1% | 41.8 |

Counts are averages, because receipts can tie on confidence. Every figure here comes from [`results/cord-sealed/scores.json`](results/cord-sealed/scores.json).

### What the result doesn't show

- **It covers one kind of receipt.** The 304 are Indonesian receipts from the CORD dataset, and the code was tuned on other CORD receipts. On Malaysian receipts from a different dataset, an earlier version got only 76.4% of totals right (69.7 to 82.7). Today's version has no held-out score there.
- **The models may have seen these receipts.** The 304 come from CORD's public training split, so either model may have been trained on them.
- **The cloud model is a budget one.** A stronger model would probably lead by more.
- **One laptop.** Every on-device figure comes from an RTX 4060. Other graphics chips can read a receipt slightly differently.

The full report, with earlier tests and a check of the labels themselves, is in [`results/README.md`](results/README.md).

## Try it

Open the [live page](https://arnav000.github.io/on-device-receipt-extractor/), or run it yourself:

```
python -m http.server 8080 --bind 127.0.0.1
```

and open http://127.0.0.1:8080/. Either way:

- **Without a download:** three sample receipts open at once, in any modern browser. One is read correctly, one has a mistake the page flags, and one has a mistake it misses. The model's text was saved earlier; the code that picks out the amounts runs live.
- **With your own receipt:** use a recent desktop Chrome or Edge, on a graphics chip that supports WebGPU with 16-bit shaders. The model is a one-time download of about 2.2 GB and starts only when you click the button. A receipt took about half a minute on a laptop's built-in AMD graphics.

If the browser can't run that model but offers Chrome's built-in one, the page uses that and says so. **That reader has never been tested here, and none of these results apply to it.**

## How it works

1. **Read.** [GLM-OCR](https://huggingface.co/zai-org/GLM-OCR), a 0.9B-parameter model, turns the photo into lines of text on your graphics chip, through transformers.js ([`src/webgpu.js`](src/webgpu.js)).
2. **Pick.** Ordinary code finds the five amounts by their labels, or by sums that hold on the receipt ([`src/record.js`](src/record.js)). It only returns amounts printed on the receipt. A missing field comes back blank, never as zero.
3. **Doubt.** Confidence drops when a printed amount goes unexplained, when nothing on the receipt supports the total, or when cash minus change contradicts it.

Two things I learned building it:

- **A development score flatters.** The first version got 98.8% on the receipts it was built with and 93.2% on 94 it hadn't seen.
- **The model wasn't the main problem.** In 20 to 22 of that version's 32 wrong fields, the right amount was already in the text and my code failed to pick it.

## Check the numbers

| What | Where |
| --- | --- |
| Unit tests | `npm test` (Node 24, nothing to install) |
| Both systems' saved answers for the 304 | [`results/cord-sealed/`](results/cord-sealed/) |
| What was fixed before the test was run | [`results/CORD_FINAL_PLAN.md`](results/CORD_FINAL_PLAN.md) |
| The parser that was tested | `src/record.js` at commit `27ecc70`, unchanged since |
| The labelling rule | [`LABELLING.md`](LABELLING.md) |

The correct answers for the 304 aren't committed. `data/split_cord_train.py` rebuilds them from the public dataset.

To read the 50 development receipts yourself (commands are for Windows):

```
python -m venv .venv
.venv/Scripts/python -m pip install datasets pillow
.venv/Scripts/python data/prepare_cord.py --split test --limit 50
```

Then serve the folder, open http://127.0.0.1:8080/eval/run.html, click **Start** and save `predictions.jsonl` here. Unlike the main page, this one still picks Chrome's built-in model first where there is one. Check that its log says `engine: GLM-OCR on WebGPU`, the reader these results are for. Then:

```
node eval/curve.mjs predictions.jsonl data/cord/test/gold.jsonl results
```

## Credits

- **Receipts:** CORD, by Park et al., "CORD: A Consolidated Receipt Dataset for Post-OCR Parsing", 2019, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). What was changed is in [`NOTICE.md`](NOTICE.md).
- **Model:** GLM-OCR by Z.ai, MIT licence, in the [ONNX build](https://huggingface.co/onnx-community/GLM-OCR-ONNX) by onnx-community. The weights are downloaded from Hugging Face and aren't in this repository.
- **Second dataset:** SROIE, by Huang et al., 2019. Its images and text aren't included, only the totals and scores.

## Licence

The code is under the [MIT licence](LICENSE). Material from CORD stays under CC BY 4.0, and other third-party material keeps its own terms: see [`NOTICE.md`](NOTICE.md).
