# Measurement plan: the current parser against the cloud on CORD, in two steps

Written on 2026-12-28.

**This plan is for the parser as it was then (`fce9c61`), called "the current parser" throughout.** The parser was changed on 2026-12-29 ("The decimal fix" and "Five more fixes" in [README.md](README.md)), so step 2 can't start as written. Testing the present parser needs this plan amended and committed first.

**The 300 receipts of step 1 are development data from 2026-12-29 on.** The parser is being changed because of their errors ([PARSER_FIX_PLAN.md](PARSER_FIX_PLAN.md)), so no later score on them is a held-out one.

| Step | Receipts | State |
| --- | --- | --- |
| **1. The gap on the 300 held-out receipts already read** | the 300 training receipts scored on-device at `25ba1ee` | **run on 2026-12-28: 1.6 points (0.2 to 3.0), unsettled.** Its plan was committed (`c7613c4`) before any cloud request |
| **2. The sealed test** | 304 more training receipts, unread | **on hold.** Arnav decides with step 1's result in front of him |

None of the 304 has been read by a model, scored or looked at. An earlier script loaded them to compare image hashes and printed prices, to remove
duplicates, and printed only counts ([CORD_TRAIN_PLAN.md](CORD_TRAIN_PLAN.md)). Step 1 doesn't touch them. Everything after step 1 describes the sealed test,
except where step 1 says it uses the same rule.

## Step 1: Gemini on the 300 receipts already read

**This is the measurement the project's claim needs: a paired gap to the cloud model, over all five fields, on receipts held out from the current
parser.** It isn't a rehearsal for the sealed test. The parser was frozen before these receipts were split off and read ("What the number can and can't
show" gives the commits), and no cloud model has read them.

**What is compared**

| Row | Role | Source |
| --- | --- | --- |
| On-device, current parser | primary | the 300 readings saved at `25ba1ee` (`results/cord-train-dev/canvas1/predictions.jsonl`, blob `54bcf71`), not a fresh run |
| Gemini, image and schema, answering as JSON | primary | a new run, one answer per receipt, original images |
| The parser at the first held-out run (`2ff0847`) | secondary | the same readings, cut to its 512-token limit (`first512/`) |
| All blank | floor | |

- **The readings carry that run's machine state.** They were made on 2026-12-26 on the RTX 4060 with that day's browser, driver and model weights. Another
  graphics chip can read a receipt differently, and this step doesn't measure that.
- **The on-device score is already known: 94.1%.** Nothing on that side can change now. The cloud side is unknown, and its prompt was frozen on
  2026-12-25.
- **No Gemini transcript row.** It would double the requests past one day's free limit and doesn't affect the verdict.

**The cloud side is the first held-out run's**: the same model, `gemini-3.5-flash-lite`, the same JSON prompt (hash `d7bdba8f`, checked at the start), temperature 0 and image setting.
So this gap and the 4.9 have the same opponent. They still differ in receipts, parser and labels: the 94 were labelled from the images, while these carry
CORD's own labels, mostly unchecked. The difference between the two gaps is therefore not the parser's gain. The earlier parser's gap on these same 300 is reported for that.

**The model's name is checked against the API.** The `models` list is read and committed before the first request, and read again after the last. If `gemini-3.5-flash-lite` is
gone, the replacement rule under "The systems" applies, and **the result says that a fallback model makes the gap not directly comparable with the 4.9**. A changed version is
reported beside the verdict.

**Free tier only.** 300 requests plus retries, against a free limit of 500 a day and 15 a minute when read in AI Studio on 2026-12-25. The API doesn't report that limit or
whether the key's project has billing, so neither can be checked by the script. It sends at most one request every 4.5 seconds and stops at 450 in any 24 hours, failures included.

**Unanswered receipts and stalls**, as in "The run" below:
- Only a failed request is sent again. An answer is never replaced, however bad. An unreadable one counts as five blanks.
- A receipt whose request fails on three separate starts counts as five blanks, and is listed.
- Reaching the daily limit pauses the run and counts against no receipt.
- If any receipt still has neither an answer nor three failures seven days after the first request, there is no verdict, and that is published.
- Nothing is scored until all 300 are in. The score is committed before any answer or error is read.

**The verdict** uses "The decision rule" below, unchanged, on the gap's 95% interval from 10,000 resamples of whole receipts. An unsettled result is published like the others.
The labels aren't rechecked in this step.

**When I would then spend the 304, written before the result.** Only if all three hold:
1. **Step 1 is unsettled.** If it is "close enough" or "failed", the question is answered for this parser.
2. **The gap is far enough from 2.0 for more receipts to settle it.** Both sets together would have an interval about 0.7 times as wide. So the measured gap must be further
   from 2.0 than 0.7 times this run's half-width. The two sets would have to be pooled, by a rule committed before any of the 304 is opened, and pooling after a first look is weaker evidence than one planned test.
3. **No more parser work is planned.** The 304 are the only unread CORD receipts left, so they are worth more to a changed parser than to this one.

**Result, added after the run (score committed as `80eabc4`).** Gemini 95.7% (94.3 to 96.9), on-device 94.1% (92.6 to 95.4). **Gap 1.6 points (0.2 to 3.0): unsettled.** The model and
its version were the first run's, before and after. All 300 were answered, with 324 requests.

**By the three conditions above, the 304 should stay sealed.** The first holds. The second doesn't: the half-width is 1.4, so the gap had to be more than about 1.0
from 2.0, and it is 0.4 away (0.1 with the [label check](LABEL_CHECK_PLAN.md)'s corrections). If the 304 repeated this gap, both sets together would give about 0.6 to 2.6, still unsettled. The third is Arnav's to say.

Tooling: `eval/gemini-train-dev.mjs`, tested in `test/gemini-train-dev.test.mjs`. It calls the frozen `eval/cloud.mjs` and `eval/score.mjs` and changes neither.

# Step 2: the sealed test (on hold)

## Read this first: what the sealed test can buy

**Updated after step 1:** the best guess for this test's gap is now 1.6, not the 4.0 used below, with an interval reaching about 1.4 either side. That points to **unsettled** again.
"Close enough" would need a gap below about 0.6, and "failed" one above about 3.4. The rest of this section is as written before step 1.

**It buys a tighter interval, not a new answer.** The first run's gap was 4.9 points with an interval 6.8 points wide (1.3 to 8.1). This one's should
be about 2.8 to 3.8 points wide. On the last scores, the likely outcome is **failed** or **unsettled**:

| Verdict | Gap the test would have to measure | What that takes |
| --- | --- | --- |
| close enough | below about 0.1 to 0.6 points | with on-device near 94.1%, Gemini scoring below about 95%. It scored 98.1% last time |
| unsettled | anything between | |
| failed | above about 3.4 to 3.9 points | if both repeat their last scores, 98.1% and 94.1%, the gap is 4.0: right at this edge |

These follow from the decision rule below and an interval reaching roughly 1.4 to 1.9 points either side of the gap. The low figure is the on-device spread
on the 300 receipts alone; the high one is the first run's interval scaled from 94 receipts to 304. Both are approximate. The two last scores
come from different receipts, so 4.0 is a guide and not a forecast.

Step 1 gives the first gap for the current parser, so this test would only add precision to it. It uses up the 304 receipts whatever it finds.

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
- **It won't give the current parser its first held-out score. The 300 already did: 94.1% (92.6 to 95.4).** The commits show the order on 2026-12-26: the
  parser was last changed at 15:44 (`bdf9704`), the 300 were split off at 20:33 (`7163007`), and their score was committed at 21:00 (`25ba1ee`), before any was looked
  at. The parser, page and runner are the same files in all three. [CORD_TRAIN_PLAN.md](CORD_TRAIN_PLAN.md) called the 300 a development part and said the score "isn't a held-out result".
  That was too cautious for this parser, and right for any later one, because their errors have now been read. Two caveats go with the 94.1% wherever it is quoted:
  - the parser is fitted to CORD, though it never saw these receipts: its fixes came from the errors of CORD's held-out receipts;
  - these are training-split receipts, so GLM-OCR may have been trained on them, and so may the cloud models.
- **It can't show whether the fixes overfit the 300**, because they were never fitted to them. The 300 and the 304 are two random parts of one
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

**One rule for every run.** It goes by the gap's interval, before rounding. It is applied once to each run's primary gap:

| Interval | Verdict |
| --- | --- |
| upper bound under 2.0 | **close enough** |
| lower bound over 2.0 | **failed** |
| anything else, including a bound of exactly 2.0 | **unsettled** |

**An unsettled result is published**, in the same place and as prominently as the other two would be.

- **Applied to the first run, 4.9 (1.3 to 8.1), the verdict is unsettled**, because that interval contains 2.0. The gap is real, since the interval excludes
  zero, and it is probably over the limit, but 94 receipts can't settle which side it is on.
- **This rule was written after that run and applied back to it.** The first run's own plan went by the measured gap alone, and 4.9 failed that. It also said to add
  that 94 receipts can't settle the side when the interval contains 2.0. The write-up now gives the one verdict, unsettled, and says it was changed.
- **"Close enough" means close to a free budget model**, not to the best cloud models.
- **"Close enough" is nearly out of reach**: see "Read this first".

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
