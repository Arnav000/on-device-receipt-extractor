# Measurement plan: the current parser against the cloud, on 304 unread CORD receipts

Written on 2026-12-28. **Nothing here has been run.** None of the 304 receipts has been read by a model, scored or looked at. An earlier
script loaded them to compare image hashes and printed prices, to remove duplicates, and printed only counts
([CORD_TRAIN_PLAN.md](CORD_TRAIN_PLAN.md)).

## The question

The 4.9-point gap to the cloud model was measured with a parser that has since been replaced. **How far behind the same cloud model is
the current parser, on CORD receipts nobody has read?**

## What is frozen

**The commit scored is `bdf9704`**, which covers the parser, the page and the runners. The split is newer, from `7163007`. From this plan's commit
until the score is committed, these files don't change. The run starts only if `git hash-object <file>` on the working copy and
`git rev-parse HEAD:<file>` both begin with these values:

| File | Blob | What it fixes |
| --- | --- | --- |
| `src/record.js` | `fce9c61` | the parser and the confidence rule |
| `src/webgpu.js` | `d9999ad` | the model, image size, 768-token limit, transformers.js 4.3.2 |
| `eval/ondevice.html`, `eval/bicubic.js` | `c4bd76b`, `67271af` | the on-device runner and the size it shrinks to |
| `eval/serve.mjs`, `eval/guard.mjs` | `4e3f6d2`, `80f0ad5` | the local server and the folder guard |
| `eval/cloud-config.json` | `86d9817` | the cloud model and both prompts |
| `eval/cloud.mjs` | `e7a24f8` | the cloud runner |
| `schema/receipt.schema.json` | `0ddf2f0` | the schema in the cloud prompt |
| `eval/score.mjs`, `eval/metrics.mjs` | `724716b`, `6f25608` | the scoring |
| `data/cord/train_split.json` | `0c517a2` | which 304 receipts: those marked `holdout` |

The model weights load from the default branch of `onnx-community/GLM-OCR-ONNX`. It was last seen at `aea46198`. If it has moved before the
run, stop. It is checked again after the last receipt. If it moved during the run, there is no verdict, and that is published.

## What the number can and can't show

- **It can show** whether the gap to the cloud model holds for the current parser on unread receipts from CORD.
- **It can't show that anything generalises beyond CORD.** These are training-split receipts from the same collection, and often the same shops, as
  those the parser was built from.
- **It can't show whether the fixes overfit the 300 receipts already scored.** They were never fitted to them. The parser was last changed at
  15:44 on 2026-12-26, and the 300 were split off at 20:33 that day and scored after that. The 300 and the 304 are two random parts of one
  pool, so on-device should land near 94.1% again. A similar score means the first one wasn't luck, and nothing more.
- **What the fixes could have overfit** is the 100 development receipts, the errors of the 94 held-out ones and SROIE's development receipts. This run
  tests that only as far as the 304 differ from those.
- **Either model may have been trained on these receipts.** The first plan kept training receipts out of its headline for this reason. It can't be
  checked, and could move the gap either way.

## The systems

| Row | Role | How it runs |
| --- | --- | --- |
| On-device, current parser | primary | `canvas1` in `eval/ondevice.html`: one reading per receipt, on the RTX 4060. The page's fields come from its first reading, which this reproduces |
| Gemini, image and schema, answering as JSON | primary | `eval/cloud.mjs`, original images, frozen prompt, temperature 0 |
| Gemini transcript, read by our parser | secondary | the same run, after every JSON answer is in |
| The parser at the first held-out run (`2ff0847`) | secondary | on the same on-device transcripts, cut to its 512-token limit |
| All blank | floor | |

**The cloud model does run on the same 304.** Without it there is no gap.

**The model's name is checked against the API, not taken from this file or anyone's message.** Before any receipt is opened:

1. Call the Gemini API's `models` list, all pages, and commit the returned names, versions and supported methods.
2. `models/gemini-3.5-flash-lite` must be in it and support `generateContent`. That is the model of the first run, so the two gaps share an opponent.
   Its listed version was `3.5-flash-lite-07-2026`. A different version is still run, and reported as a changed model.
   The list is read again after the last answer, because the runner saves only the name it asked for. If the version changed during the run, the
   verdict stands and the change is reported beside it.
3. If it is missing, or its free limit is under 304 requests a day, the replacement is the newest Gemini Flash-Lite model in the list whose free limit is at least
   304. Only the `model` line of `eval/cloud-config.json` changes, committed with its new blob before any receipt is opened, and the new gap is not compared with
   the 4.9. If there is no such model, stop.

Nothing is paid for. The free limit was 500 requests a day on 2026-12-25 and the two cloud rows need 608, so they take two days. It is read again before the run.

## What is measured

**Primary: the paired gap.** Gemini JSON accuracy minus on-device accuracy, in points, over 304 receipts and 1,520 fields. The 95% interval
comes from 10,000 resamples of whole receipts, the same receipts drawn for both systems.

Secondary, and none of it changes the verdict:
- each system's accuracy with its interval, and each field apart;
- the error categories;
- the current parser against the earlier one, with fields fixed and broken;
- the Gemini transcript row;
- wrong fields caught by reviewing the least trusted 20% of receipts, against random.

**Labels are CORD's own, unchecked.** A check of 500 development fields found 3 wrong. A field on which the two systems give the same answer adds nothing to the
gap, whatever its label says. So after the score is committed, only the fields where they differ are checked against the image, with the system names hidden. The
gap with corrected labels is reported beside the primary one, as after the fact. It never replaces it.

## The decision rule

Applied once, to the primary gap's interval, before rounding:

| Interval | Verdict |
| --- | --- |
| upper bound under 2.0 | **close enough** |
| lower bound over 2.0 | **failed** |
| anything else, including a bound of exactly 2.0 | **unsettled** |

**An unsettled result is published**, in the same place and as prominently as the other two would be.

- **This is stricter than the first run's rule**, which went by the measured gap alone. By this rule the first run, 4.9 (1.3 to 8.1), would be
  unsettled. Its verdict stays as its own plan gave it, and the write-up says the two rules differ.
- **"Close enough" means close to a free budget model**, not to the best cloud models.

**"Close enough" is nearly out of reach. "Failed" and "unsettled" are both likely.** The interval should reach roughly 1.4 to 1.9 points either side of the gap. The low figure is the
on-device spread on the 300 receipts alone; the high one is the first run's interval scaled from 94 receipts to 304. Both are approximate. So:
- "close enough" needs a measured gap below about 0.1 to 0.6. With on-device near 94.1%, Gemini would have to score below about 95%;
- "failed" needs a measured gap above about 3.4 to 3.9. If Gemini repeated its 98.1% and on-device its 94.1%, the gap would be 4.0, right at that edge.

## What stays in the write-up

**93.2% and the 4.9-point gap (1.3 to 8.1) stay in `results/README.md`, whatever this run gives.** They are the result for the earlier parser. The new figures go beside
them, each naming its parser and receipts. The two are never averaged or pooled, and the difference between them is not called an improvement: the receipts,
the parser and the labelling all differ. The gain from the parser is read only from the two parsers on the same transcripts.

## Before any receipt is opened

This tooling doesn't exist yet. It is built and tested on the 300 receipts already read, then committed, and its commit is added here:

1. **Writing the 304 to disk.** `data/split_cord_train.py` writes only the first 300. The new option must reproduce `train_split.json` byte for byte
   or stop, and print counts only. The folder is `data/cord/spare-holdout/`, because `eval/guard.mjs` already refuses that name without `--holdout`. It would not
   protect a new name such as `train-holdout`. The images are gitignored.
2. **Scoring.** `eval/score.mjs` gives training receipts no gap, and `eval/score-cord-train.mjs` compares only parsers and refuses guarded folders. A small script calls the
   existing `report` with the rows above. It must refuse to score unless every row has exactly these 304 ids once,
   counting the failures listed under "The run".
3. **The earlier parser's limit.** Its transcripts are cut to 512 tokens, with a check that none is longer. This was forgotten in the first score of the 300.

Then, still before opening: the full test suite passes, the frozen files match, the tooling's own blobs are added to the table above, the weights haven't moved, the model list is committed, and the browser reports the
NVIDIA adapter on a receipt from the 300. It once ran on the AMD graphics by mistake.

## The run

1. Every receipt gets one answer per row. A run that stops resumes with the receipts that have none. No saved answer is replaced.
2. An answer that can't be read counts as five blanks. Only a failed request or an engine failure is sent again.
   After three failures on separate starts of the runner, the receipt counts as five blanks for that system. It is listed in the report and never left out.
3. Nothing is scored until all rows are complete. There is no interim look.
4. The cloud runs have seven days from their first request. If the Gemini transcript row isn't complete by then, it is dropped and reported as dropped. If the JSON row isn't,
   there is no verdict, and that is published.
5. The score is committed before any receipt, transcript or error is read.
6. If any other check fails, stop and report. Don't fix and rerun.
7. Afterwards the 304 are spent. The parser isn't changed and scored on them again.

`data/cord/holdout/` is not used, and no earlier held-out run is rescored.
