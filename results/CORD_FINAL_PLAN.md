# Measurement plan: the parser against the cloud on CORD, in two steps

Written on 2026-12-28.

**Step 2 was amended on 2026-12-29, before any of the 304 was opened, for the parser frozen at `27ecc70`.** "What changed on 2026-12-29" lists every change and why. Step 1 is left as it was written and run: there, "the current parser" is the previous one (`fce9c61`).

**The 300 receipts of step 1 are development data from 2026-12-29 on.** The parser was changed because of their errors ([PARSER_FIX_PLAN.md](PARSER_FIX_PLAN.md)), so no later score on them is a held-out one.

| Step | Receipts | State |
| --- | --- | --- |
| **1. The gap on the 300 held-out receipts already read** | the 300 training receipts scored on-device at `25ba1ee` | **run on 2026-12-28: 1.6 points (0.2 to 3.0), unsettled.** Its plan was committed (`c7613c4`) before any cloud request |
| **2. The sealed test** | 304 more training receipts, unread | **run once on 2026-12-29: 1.6 points (0.4 to 3.0), unsettled.** The result is at the end. The rest of step 2 is as it was written before the run |

None of the 304 had been read by a model, scored or looked at before the test. An earlier script loaded them to compare image hashes and printed prices, to remove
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

# Step 2: the sealed test

## What changed on 2026-12-29

| Change | Why |
| --- | --- |
| The parser is `src/record.js` blob `241cb2c`, frozen at `27ecc70`. It was `fce9c61`, at `bdf9704` | six fixes were made to it that day ([PARSER_FIX_PLAN.md](PARSER_FIX_PLAN.md)), and Arnav froze it. No parser change follows, whatever this test finds |
| Gemini reads each receipt once, answering as JSON. Its secondary transcript row is dropped, with the rule for that row being late | it didn't affect the verdict, and it took the requests to 608, over a day's free limit |
| This test now gives the parser its first held-out score, and a check on overfitting | the 300 were held out for the previous parser. This one was changed because of their errors |
| Step 1's three conditions for spending the 304 no longer decide it | they asked whether more receipts would settle the previous parser's gap. The two sets can't be pooled for a new parser |
| The labels of the 304 will drop one printed decimal, as `9,817.8` to 9,817, and `data/prepare_cord.py` (`3625e77`) joins the frozen files | the decimal fix was made to the label script too. The 300's labels were written before it, and two of them have the old fault |
| Tooling: the Gemini runner needs pointing at the 304 | missing from the first list |
| The tooling is built, at `33fe7c8`, `945c620` and `fc0f6ad`, and joins the frozen files | the plan asked for it before any receipt is opened |

**Not changed:** the decision rule and its 2.0 limit, what counts as an unanswered receipt, the seven days and what a stalled run means, the cloud model and prompt, the reading model (GLM-OCR), the image size, the scoring, and which receipts.

**The two sets don't have the same labels.** The 300 were labelled before the decimal fix and scored on those labels, and the 304 will be labelled after it. Written again today, the 300 differ in two tax labels of 1,500 fields.
That is at most 0.13 points, but the two results are still not on the same footing, and the write-up says so wherever they stand side by side.

**What decides using the 304 now:** Arnav's yes, given to get a first held-out score for this parser. It isn't given because a clear verdict is likely. "Unsettled" is still the likeliest one.

## Read this first: what the sealed test can buy

**Updated on 2026-12-29:** the best guess comes from step 1, a gap of 1.6 for the previous parser with an interval reaching about 1.4 either side. The new fixes should narrow it, by an unknown amount: they repaired 21 of 1,500 fields on the receipts they were written from,
at most 1.4 points, and new receipts usually give less. **"Unsettled" is still the likeliest verdict.** "Close enough" needs a measured gap below about 0.6, and "failed" one above about 3.4. The rest of this section was written before step 1, for the previous parser, and uses a gap of 4.0.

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

This test uses up the 304 receipts whatever it finds.

## The question

The 4.9-point and 1.6-point gaps to the cloud model were measured with parsers that have since been replaced. **How far behind the same cloud model is
the frozen parser, on CORD receipts nobody has read?**

## What is frozen

**The commit scored is `27ecc70`**, which covers the parser, the page, the runners and the split. The tooling came later, at `33fe7c8`, `945c620` and `fc0f6ad`. From this plan's commit
until the score is committed, these files don't change. The run starts only if `git hash-object <file>` on the working copy and
`git rev-parse HEAD:<file>` both begin with these values:

| File | Blob | What it fixes |
| --- | --- | --- |
| `src/record.js` | `241cb2c` | the parser and the confidence rule |
| `src/webgpu.js` | `d9999ad` | the model, image size, 768-token limit, transformers.js 4.3.2 |
| `eval/ondevice.html`, `eval/bicubic.js` | `c4bd76b`, `67271af` | the on-device runner and the size it shrinks to |
| `eval/serve.mjs`, `eval/guard.mjs` | `4e3f6d2`, `80f0ad5` | the local server and the folder guard |
| `eval/cloud-config.json` | `86d9817` | the cloud model and both prompts |
| `eval/cloud.mjs` | `e7a24f8` | the cloud runner |
| `schema/receipt.schema.json` | `0ddf2f0` | the schema in the cloud prompt |
| `eval/score.mjs`, `eval/metrics.mjs` | `724716b`, `6f25608` | the scoring |
| `data/prepare_cord.py` | `3625e77` | how CORD's text becomes a label |
| `data/cord/train_split.json` | `0c517a2` | which 304 receipts: those marked `holdout` |
| `eval/sealed-test.mjs`, `eval/gemini-train-dev.mjs` | `9132b98`, `8334902` | the test's checks and score, and the pace, cap and three-failure rule. Added at `33fe7c8`, and the first changed after each review, at `945c620` and `fc0f6ad` |
| `eval/cut512.html` | `f911938` | the earlier parser's token limit. Added at `33fe7c8`, changed at `fc0f6ad` |
| `data/split_cord_train.py` | `0951160` | writing the 304 to disk. Changed at `33fe7c8` |

The model weights load from the default branch of `onnx-community/GLM-OCR-ONNX`. It was last seen at `aea46198`. If it has moved before the
run, stop. It is checked again after the last receipt. If it moved during the run, there is no verdict, and that is published.

## What the number can and can't show

- **It can show** how far the frozen parser is behind the cloud model on unread receipts from CORD.
- **It can't show that anything generalises beyond CORD.** These are training-split receipts from the same collection, and often the same shops, as
  those the parser was built from.
- **It gives the frozen parser its first held-out score.** The previous parser's was on the 300: 94.1% (92.6 to 95.4). The commits show the order on 2026-12-26: the
  parser was last changed at 15:44 (`bdf9704`), the 300 were split off at 20:33 (`7163007`), and their score was committed at 21:00 (`25ba1ee`), before any was looked
  at. The parser, page and runner are the same files in all three. [CORD_TRAIN_PLAN.md](CORD_TRAIN_PLAN.md) called the 300 a development part and said the score "isn't a held-out result".
  That was too cautious for that parser, and right for the frozen one, which was changed because of their errors. Two caveats go with the 94.1% wherever it is quoted:
  - the parser is fitted to CORD, though it never saw these receipts: its fixes came from the errors of CORD's held-out receipts;
  - these are training-split receipts, so GLM-OCR may have been trained on them, and so may the cloud models.
- **It can show whether the fixes overfit the 300.** The 300 and the 304 are two random parts of one pool. The frozen parser gets 95.3% of the 300 right, a development number, so a clearly lower score here would mean the fixes
  were partly fitted to those receipts.
- **The parser was also fitted to** the 100 development receipts, the errors of the 94 held-out ones and SROIE's development receipts. This run tests that only as far as the 304 differ from those.
- **Either model may have been trained on these receipts.** The first plan kept training receipts out of its headline for this reason. It can't be
  checked, and could move the gap either way.

## The systems

| Row | Role | How it runs |
| --- | --- | --- |
| On-device, frozen parser | primary | `canvas1` in `eval/ondevice.html`: one reading per receipt, on the RTX 4060. The page's fields come from its first reading, which this reproduces |
| Gemini, image and schema, answering as JSON | primary | `eval/cloud.mjs`, original images, frozen prompt, temperature 0 |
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

Nothing is paid for. The one cloud row needs 304 requests, plus retries: step 1 took 324 for 300 receipts. The free limit was 500 a day and 15 a minute on 2026-12-25, so it fits in one day. It is read again before the run.

## What is measured

**Primary: the paired gap.** Gemini JSON accuracy minus on-device accuracy, in points, over 304 receipts and 1,520 fields. The 95% interval
comes from 10,000 resamples of whole receipts, the same receipts drawn for both systems.

Secondary, and none of it changes the verdict:
- each system's accuracy with its interval, and each field apart;
- the error categories;
- the frozen parser against the earlier one, with fields fixed and broken;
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

**Built on 2026-12-29, at `33fe7c8`, and corrected after two reviews, at `945c620` and `fc0f6ad`**, without opening any of the 304. What was asked for:

1. **Writing the 304 to disk.** `data/split_cord_train.py` writes only the first 300. The new option must reproduce `train_split.json` byte for byte
   or stop, and print counts only. The folder is `data/cord/spare-holdout/`, because `eval/guard.mjs` already refuses that name without `--holdout`. It would not
   protect a new name such as `train-holdout`. The images are gitignored.
2. **Scoring.** `eval/score.mjs` gives training receipts no gap, and `eval/score-cord-train.mjs` compares only parsers and refuses guarded folders. A small script calls the
   existing `report` with the rows above. It must refuse to score unless every row has exactly these 304 ids once,
   counting the failures listed under "The run".
3. **The earlier parser's limit.** Its transcripts are cut to 512 tokens, with a check that none is longer. This was forgotten in the first score of the 300.
4. **The Gemini run.** `eval/gemini-train-dev.mjs` has the pace (one request every 4.5 seconds), the cap (450 in any 24 hours) and the three-failure rule, but is written for the 300. It needs pointing at the 304, with nothing else changed.

**How it was tried**, with no model run and no cloud request:

| Piece | Tried on | Not tried |
| --- | --- | --- |
| `data/split_cord_train.py --write-holdout` | made-up receipts (`test/test_split_cord_train.py`), and its writing step on the 300: the same images, and the same labels but for the two taxes above | working the split out again from CORD itself, because that loads the 304. If it doesn't match, nothing is written |
| `eval/sealed-test.mjs score` | the 300 (the same 95.3%, 95.7% and 0.3 as before), and made-up answers under the 304's names in a separate copy of the repository | |
| `eval/cut512.html` | the 300: identical to the cut saved before. 200 made-up transcripts in Thai, Tamil, Hindi and mixed scripts: none over the limit | |
| `eval/sealed-test.mjs gemini` | its runner on the 300 with a stand-in for the API, one failed request included | real requests to the API, last made on 2026-12-28 |
| `eval/sealed-test.mjs record` | only that the weights are still at `aea46198` | the command itself, which reads the API's model list |

**The commands, in order**, from the repository's folder, in Git Bash, in the same `.venv` that made the split. PowerShell refuses `npm` on this machine. Nothing is upgraded, cloned again or checked out again before the run: a different pillow could change the split, and different line endings change the prompt.

Before anything is opened:

1. `npm test` and `.venv/Scripts/python -X utf8 test/test_split_cord_train.py` pass. The free daily limit is read in AI Studio. The laptop is on mains power and set not to sleep, and Windows' graphics settings give the browser the NVIDIA chip.
2. `node eval/serve.mjs --holdout`, with its output kept in a file. In the browser that will do the run, open `/eval/ondevice.html?dir=data/cord/train-dev&out=adapter-check&rows=canvas1&n=1`. Its first line must name the NVIDIA adapter. It once ran on the AMD graphics by mistake.
3. `node eval/sealed-test.mjs record sealed before --holdout`, then commit the two files it saved. It stops if the weights have moved or the model is missing.
4. `node eval/sealed-test.mjs ready sealed --holdout`. It must say Ready.

The 304 are opened by the next command:

5. `.venv/Scripts/python data/split_cord_train.py --write-holdout`, then `node eval/sealed-test.mjs check sealed --holdout`
6. Open `/eval/ondevice.html?dir=data/cord/spare-holdout&out=cord-sealed&rows=canvas1`. If the page has to be opened again, step 2's check comes first. After an engine failure, once for each failure the page shows: `node eval/sealed-test.mjs page-failed sealed <id> --holdout`
7. `node eval/sealed-test.mjs gemini sealed --holdout`, at the same time as the page or later the same day
8. Open `/eval/cut512.html?from=cord-sealed&out=cord-sealed`
9. `node eval/sealed-test.mjs record sealed after --holdout`, then `node eval/sealed-test.mjs score sealed --holdout`. Commit the score before anything is read. Files are added by name, never with `git add -A`

**If something goes wrong**, decided before the run:

- **"request failed" from Gemini** is one failure for that receipt. Wait ten minutes before the next start, so that a short outage can't use up all three. A start that can't reach the API at all counts nothing.
- **Gemini rejects an image with HTTP 400, 413 or another 4xx.** The runner stops and counts nothing, because a bad key gives a 400 too. A 401, 403, 404 or 429 is never about an image, and the command refuses it. If the message is about the image, `node eval/sealed-test.mjs gemini-failed sealed --holdout` counts one failure, and `gemini` is started again. The third makes it five blanks, as for any other failure.
- **"line N is incomplete"** means a save was cut off. If it is the file's last line, that line is deleted. A receipt without an answer is then asked again. A complete answer is never deleted.
- **"complete but has no line break after it"** means only the line break is missing: add one and delete nothing. If two complete answers ended up on one line, they are split into two lines.
  These files are edited in an editor that keeps UTF-8 without a BOM, never with PowerShell, which can change the characters.
- **"already running as process N"** when nothing is running: a start was killed and Windows gave its number to another program. If process N isn't `node`, `results/cord-sealed/gemini/running.lock` is deleted.
- **Seven days pass with answers missing.** `gemini` refuses to go on. No script writes this up: "no verdict" is written in `results/README.md` by hand.
- **The split doesn't match.** Nothing is written. Stop and report.

**Reviewed on 2026-12-29** by an AI assistant that hadn't written the scripts. The scoring, the gap's direction and the decision rule matched this plan. It found that a rejected image would have blocked the run for good, that restarts while offline could blank a receipt, that two Gemini starts
could save answers twice, and that several checks came after the opening. These were fixed at `945c620`, and the order above was changed.

**Reviewed a second time the same day** by another AI assistant that had written neither the scripts nor the first review. The first fixes work, and the commands, their order and the frozen files match. It found two ways the run could still get stuck after the opening: an image rejected
with a 4xx other than 400, and a transcript whose cut lands inside a character and then counts as more than 512 tokens. It also found that the half-line message could tell someone to delete a complete answer. All three were fixed at `fc0f6ad`.
The tests cover each check by itself, but mostly not that the commands call them. That was tried by running the commands on made-up receipts. These last fixes were tested and not reviewed again.

## The run

1. Every receipt gets one answer per row. A run that stops resumes with the receipts that have none. No saved answer is replaced.
2. An answer that can't be read counts as five blanks. Only a failed request or an engine failure is sent again.
   After three failures on separate starts of the runner, the receipt counts as five blanks for that system. It is listed in the report and never left out.
3. Nothing is scored until all rows are complete. There is no interim look.
4. The cloud run has seven days from its first request. If it isn't complete by then,
   there is no verdict, and that is published.
5. The score is committed before any receipt, transcript or error is read.
6. If any other check fails, stop and report. Don't fix and rerun.
7. Afterwards the 304 are spent. The parser isn't changed and scored on them again.

`data/cord/holdout/` is not used, and no earlier held-out run is rescored.

**How the run splits if something stops it.** Both runners save each answer as it arrives, and a restart skips the receipts already saved, so any stop costs at most the receipt in progress.

| | Requests or readings | Time, if nothing stops | If it stops |
| --- | --- | --- | --- |
| The page | 304 readings | about 25 minutes, from the 300 | after a sleep or a crash, the page is opened again and goes on. The laptop has to be awake and plugged in, with the browser on the NVIDIA chip |
| Gemini | 304 requests plus retries | about 25 minutes at one every 4.5 seconds | at the daily limit or the 450 cap it stops, and goes on when the limit allows. It doesn't need the graphics chip, so the two can be run apart |

## Result, added after the run

Arnav said yes to opening the 304 on 2026-12-29, and the test was run once that day. The score was committed as `90a46ec` before any receipt or answer was read.

**On-device 95.7% (94.4 to 96.9), Gemini 97.4% (96.4 to 98.3). Gap 1.6 points (0.4 to 3.0): unsettled.** The scores are in [`cord-sealed/scores.md`](cord-sealed/scores.md) and the write-up in [README.md](README.md).

- **Complete.** Both systems answered all 304. No receipt was counted as a failure. Gemini took 333 requests: 304 answers, 26 server errors and 3 with no response.
- **The split, the weights and the model's version were as planned**, and the last two were the same after the run.
- **Standby.** The laptop went into standby for about 37 minutes in all. Only idle sleep was being held off, and Windows' own sleep settings were left as they were. Both runs carried on by themselves.
- **One departure from the plan:** step 1 of the commands has Windows' graphics settings give the browser the NVIDIA chip. A browser launch option did it instead. The page named that chip before the run and at its start.
- **The label check** left the verdict as it is: the corrected gap is 1.7 (0.5 to 3.1). See [LABEL_CHECK_PLAN.md](LABEL_CHECK_PLAN.md).
