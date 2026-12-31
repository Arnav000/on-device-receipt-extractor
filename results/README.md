# Can a receipt be read on your own machine about as well as in the cloud?

## The question and the answer

This project set out to test one claim: that a model running inside your own browser reads receipts close enough to a
cloud model that keeping the receipt private is worth what it costs in accuracy.

**The claim is unsettled.** "Close enough" was set at 2.0 points before any held-out run. Three paired runs against the same cloud model, each on receipts held out from
the parser being tested, all have intervals that contain it:

| Parser | Receipts | On-device | Cloud | Gap, points | Verdict |
| --- | --- | --- | --- | --- | --- |
| **the frozen one, in the page today (`27ecc70`)** | 304 from CORD's training split | **95.7% (94.4 to 96.9)** | 97.4% (96.4 to 98.3) | **1.6 (0.4 to 3.0)** | unsettled |
| the previous one (`fce9c61`) | 300 from CORD's training split | 94.1% (92.6 to 95.4) | 95.7% (94.3 to 96.9) | **1.6 (0.2 to 3.0)** | unsettled |
| the earlier one, since replaced | 94 from CORD's test and validation splits | 93.2% (90.6 to 95.5) | 98.1% (95.3 to 99.8) | **4.9 (1.3 to 8.1)** | unsettled |

- **The page trails the cloud model.** All three intervals exclude zero.
- **Whether today's page trails by more than 2.0 points isn't known.** The measured gap is under the limit, but the interval runs up to 3.0. This test was run once, on receipts nobody had read, and can't be repeated: see "The one-time test on 304 sealed receipts".
- **A label check moves that gap to 1.7 points (0.5 to 3.1)**, still unsettled. Nine of the labels behind it couldn't be judged. Settled one way or the other, they put the gap anywhere from 1.3 to 2.5.
- **The known weak spot is receipts from elsewhere.** On Malaysian receipts (SROIE) the previous parser got only 76.4% of totals right (69.7 to 82.7). The frozen parser has no held-out score there.
- **The other two rows belong to parsers since replaced.** The two gaps of 1.6 are from different parsers and different receipts, and are neither averaged nor pooled.
- **On the 300, a label check moves the previous parser's gap to 2.1 points (0.7 to 3.5) or 1.9 (0.4 to 3.3), one just over the 2.0 limit and one just under.** The 2.1 corrects the labels by the first readings of the images. The 1.9 does so after a second look, which moved two labels from "wrong" to "cannot tell".
  Both are unsettled. Both were worked out after the fact and don't replace the 1.6. See "The gap on the 300 receipts".
- **1.6 against 4.9 isn't the parser's gain.** The receipts and labels differ too. The gain can be read only from two parsers on the same transcripts: on the 304, the frozen parser gets 1.6 points more than the earlier one (0.7 to 2.5).
  On the 300, the previous parser got 2.4 more than the earlier one (1.5 to 3.5).
- **The rule behind "unsettled" was written after the 94-receipt run and before the 300-receipt one.** The first [plan](HOLDOUT_PLAN.md) went by the measured gap alone. By that
  rule 4.9 failed and both gaps of 1.6 would pass. The [later plan](CORD_FINAL_PLAN.md) goes by the whole interval, and all three runs are judged that way.
- **The two saw different images.** The cloud model got the original photos. The page shrinks them to about 0.5 megapixels to run
  on a laptop. **This was tested on-device, and shrinking made no measurable difference.** On the 100 development receipts, a sharper
  resize (exact bicubic, same size) moved accuracy by +0.2 points (−0.4 to 0.8), and images up to 2 megapixels by 0.0 (−1.2 to 1.0).
  That test has limits: the parser was tuned on those receipts, the page was level with the cloud model on them, and the largest photos were still
  shrunk. See "The resize" in [NOTES.md](NOTES.md).
- **The cloud model was a free budget one**, Gemini 3.5 Flash Lite. A stronger model would probably lead by more, but no
  such model was run as a fair comparison.
- **What privacy is worth was not measured.** That is a judgement for whoever owns the receipts. This gives only its price in accuracy.

## Words used here

- **Field:** one of five amounts: subtotal, tax, total, cash, change. A field is right when it equals the label. If the
  receipt doesn't print it, the right answer is blank.
- **Model and parser:** the model (GLM-OCR) turns the photo into lines of text, the transcript. The parser, ordinary code in
  `src/record.js`, picks the five amounts out of those lines.
- **Development receipts:** ones available while building. If the system was tuned on their errors, scores on them flatter it. Each figure below says whether it was.
- **Held out:** kept unread until the system was finished, then scored once.
- **Interval:** the range the figure could plausibly fall in given how few receipts there are. All are 95%.

## What each number shows, and what it doesn't

| Number | Measured on | Which parser | What it can't support |
| --- | --- | --- | --- |
| **95.7%** of fields (94.4 to 96.9) | CORD, 304 sealed training receipts, five fields | **frozen, `27ecc70`: today's** | accuracy beyond CORD: see the two caveats below |
| **97.4%** of fields (96.4 to 98.3) | the same 304 receipts, Gemini 3.5 Flash Lite | none: the model answers directly | how good the best cloud models are |
| **93.2%** of fields (90.6 to 95.5) | CORD, Indonesian receipts, 94 held out, five fields | the old one, **since replaced** | how accurate the page is today |
| **98.1%** of fields (95.3 to 99.8) | the same 94 receipts, Gemini 3.5 Flash Lite | none: the model answers directly | how good the best cloud models are |
| **94.1%** of fields (92.6 to 95.4) | CORD, 300 held-out training receipts, five fields | previous | accuracy beyond CORD: see the two caveats below |
| **95.7%** of fields (94.3 to 96.9) | the same 300 receipts, Gemini 3.5 Flash Lite | none: the model answers directly | how good the best cloud models are |
| **76.4%** of totals (69.7 to 82.7) | SROIE, Malaysian receipts, 250 held out, 146 shops | previous | subtotal, tax, cash or change: SROIE labels **only the total** |
| **97.6%** of fields left after review (94.7 to 99.0) | the 93.2% run, on the 75 of 94 receipts not sent to a person | replaced, with its confidence rule | today's page, or matching the cloud |

**The 94.1% is a held-out score for the previous parser.** The parser was frozen (`bdf9704`) about five hours before these 300 receipts were split off (`7163007`),
and they were scored before anyone looked at them. **The 95.7% is the frozen parser's**, on receipts kept unread until it was frozen. Two caveats go with both:
- **The parser is fitted to CORD**, though it never saw the receipts it was scored on. Its fixes came from the errors of other CORD receipts, often from the same shops.
- **They are training-split receipts**, so GLM-OCR may have been trained on them, and so may Gemini. That could move the gap either way.

Don't compare rows from different receipts. 95.7% is not an improvement on 94.1%, nor 94.1% on 93.2%, and 76.4% is not a drop from any of them.

## Most of the errors were the parser, not the model

The on-device page got 32 of 470 fields wrong on the 94 CORD receipts.

| Cause | Wrong fields | Whose error |
| --- | --- | --- |
| The right amount was in the transcript, on a line the parser didn't credit to that field, mostly because it didn't know the label | 20 | parser |
| The right amount was in the transcript, but it may have been an item's price | 2 | can't tell |
| The amount had a space in it, such as `107 000`, and the parser split it | 6 | parser |
| Everything else, such as misread digits, a missing line or an unusable transcript | 4 | mostly the model |

**So in 26 to 28 of the 32, the right amount was in the transcript and the parser failed to use it.** Two cautions:
- The scoring script's categories give 20 to 22. It files the six split amounts under "wrong value". They were counted by hand, from
  the errors, after the scores were committed.
- The model shares the blame for a few. At least one missed label was one it had misread: `KEMRALI` for `KEMBALI`.

Two things support this:
- A second cloud model got 99.4% (98.5 to 100.0) of the same fields answering directly, and 96.0% (93.6 to 97.9) when our parser read its transcripts. 15 to 17
  of those 19 errors were amounts in the transcript that the parser missed. This row can't be reproduced (see below).
- On SROIE, the right total was in the transcript in 39 of the 59 misses. Some of those are disagreements over rounding or
  which total to label, so this supports the point less strongly.

**What it doesn't show:** that a better parser would close the gap. The later run on 300 receipts speaks to that: the changed parser narrowed the gap there and did not
close it. The frozen parser's gap, on other receipts, is about the same size.

## 93.2% measures a parser that no longer exists

After that run, its errors were read and the parser was changed because of them. More changes came from SROIE development receipts: rules for
choosing between several totals, tax labels and decimals, a longer transcript limit and a new confidence rule. The 94 receipts are used up, so they can't fairly score the result.

**So the parser that replaced it had to be judged on other receipts. How it does on all five fields outside CORD is unknown.** This is what is known:

- **The changes helped on held-out receipts of the same kind.** On the same 300 CORD training receipts, the old parser got 91.7% (90.0 to 93.3) and the previous one, which replaced it,
  94.1% (92.6 to 95.4), a gain of 2.4 points (1.5 to 3.5). It fixed 39 fields and broke 3, all
  three through rules written for SROIE.
- **That gain is partly built in.** At least 18 of the 39 fixes are three labels (`TL`, `CG`, `Bayar`) learned from the held-out
  receipts' errors, and these receipts often come from the same kinds of till.
- **It can't be added to 93.2%.** The old parser scored lower on these 300 than on the held-out 94, so they are different tests. Their labels are
  CORD's own. One was found to be wrong earlier, and a later check found 3 more among the 278 it covered; see "The gap on the 300 receipts".
- **On these 300 it trails the cloud model by 1.6 points (0.2 to 3.0).** See "The gap on the 300 receipts".
- **On SROIE the previous parser has been scored on held-out receipts, for totals only:** 76.4% to the exact amount, or 82.8% (76.3 to 88.8) in
  whole units, as the page displays them. In whole units the old parser gets 56.8% on the same transcripts.

## The one-time test on 304 sealed receipts

**This is the only held-out score of the parser the page uses now.** The 304 CORD training receipts were set aside unread on 2026-12-26. The parser was frozen at `27ecc70`, the [plan](CORD_FINAL_PLAN.md) and its scripts were committed, and then the receipts were opened and
scored once, on 2026-12-29 (`90a46ec`). Gemini 3.5 Flash Lite read the same receipts, with the prompt, model and version of the earlier runs. 1,520 fields:

| System | Fields right, % | Wrong | Gap to the cloud, points |
| --- | --- | --- | --- |
| On-device page, frozen parser | **95.7 (94.4 to 96.9)** | 65 | **1.6 (0.4 to 3.0)** |
| Gemini, answering directly | 97.4 (96.4 to 98.3) | 40 | |
| On-device, earlier parser on the same transcripts | 94.1 (92.6 to 95.6) | 89 | 3.2 (1.7 to 4.9) |
| Leaving every field blank | 31.4 (29.1 to 33.9) | 1,042 | |

- **The verdict is unsettled**, by the rule committed before the run: the interval contains 2.0.
- **There is no sign that the last fixes suited only the 300 receipts they came from.** The frozen parser gets 95.3% on those, which is a development figure, and 95.7% here. These are different receipts, so this could miss a small effect.
- **The frozen parser beats the earlier one by 1.6 points (0.7 to 2.5)** on the same transcripts: 31 fields fixed and 7 broken.
- **Most of the gap is on the total.** The page gets 94.1% of totals and Gemini 98.0%. Of the 67 fields that only one system got wrong, 46 are the page's, 15 of them totals, and 21 are Gemini's, 3 of them totals.
- **The labels behind the gap were checked against the images**, by [rules](LABEL_CHECK_PLAN.md) committed first, with both systems' answers hidden throughout and the labels hidden on the first reading. Of the 67, none was found wrong (0 to 5.4%) and 9 couldn't be told.
  One more label was wrong, where the two systems gave different wrong answers. Corrected for it, the gap is **1.7 (0.5 to 3.1)**. With the nine settled for the page it is 1.3 (0.1 to 2.6), and for Gemini 2.5 (1.3 to 3.8). All are unsettled. They were worked out
  after the fact and don't replace the 1.6. The judge was an AI assistant that also built this parser, not a person.
- **The 17 fields on which both systems gave the same answer against the label weren't checked.** They don't affect the gap.
- **These labels were prepared after the decimal fix and the 300's before it**, so the two sets aren't on quite the same footing. On the 300 it makes at most 0.13 points of difference.

**How the run went.** Both systems answered all 304, and no receipt was left out or scored blank for a failure. Gemini took 333 requests, 29 of which failed and were sent again. The laptop went into standby during the run, for about 37 minutes in all. Both runs carried on
afterwards and no saved answer was lost or redone. One thing differed from the plan: the browser was put on the NVIDIA chip by a launch option and not by Windows' graphics settings. The page reported that chip before the run and at its start. The model weights and Gemini's version were the same before and after.

These 304 are now used up. The only CORD training receipts left unread are ones set aside as duplicates, and the parser won't be changed and scored on these again.

## The gap on the 300 receipts

**This is the previous parser's result (`fce9c61`), not today's.**

Gemini 3.5 Flash Lite read the same 300 receipts on 2026-12-28, with the prompt, model and version of the 94-receipt run. [CORD_FINAL_PLAN.md](CORD_FINAL_PLAN.md), step 1, fixed the comparison
before the first request. 1,500 fields:

| System | Fields right, % | Wrong | Gap to the cloud, points |
| --- | --- | --- | --- |
| On-device page, previous parser | 94.1 (92.6 to 95.4) | 89 | **1.6 (0.2 to 3.0)** |
| Gemini, answering directly | 95.7 (94.3 to 96.9) | 65 | |
| On-device, earlier parser | 91.7 (90.0 to 93.3) | 125 | 4.0 (2.3 to 5.7) |
| Leaving every field blank | 34.0 (31.7 to 36.3) | 990 | |

- **The gap rests on 76 fields**: 50 that only the page got wrong and 26 that only Gemini did. The largest difference is on the total, 17 against 6.
- **On 37 fields both gave the same answer and the label disagrees.** At least one is a wrong label, found earlier. The rest weren't part of the check below and may be wrong labels or mistakes both made. They
  lower both scores and don't affect the gap.
- **The labels behind the gap were checked against the images**, by rules committed first, with both systems' answers hidden throughout and the labels hidden on the first reading ([LABEL_CHECK_PLAN.md](LABEL_CHECK_PLAN.md)). In a random 200 where both systems matched the label, none was wrong (0 to 1.8%) and 5 couldn't be told.
  For the 76, and so for the corrected gap, the answer depends on which readings are used:

  | Labels corrected by | Wrong among the 76 | Cannot tell | Corrected gap, points | Against the 2.0 limit |
  | --- | --- | --- | --- | --- |
  | First readings | 4 (5.3%, 1.5 to 12.9) | 3 | **2.1 (0.7 to 3.5)** | just over; unsettled |
  | After the second look | 2 (2.6%, 0.3 to 9.2) | 5 | **1.9 (0.4 to 3.3)** | just under; unsettled |

  The second look moved two labels from "wrong" to "cannot tell", so they stand as CORD wrote them. Both moves favour the page: Gemini's answer matched the first reading each time. The second look was committed before either system's answers were revealed, but it did show the judge
  the label's value. Both gaps also count one wrong label where the two systems gave different wrong answers. The judge was an AI assistant that also worked on this parser, not a person.
- **The check found a fault in the page: an amount printed with one decimal is read ten times too high**, such as 98,178 for `9,817.8`. The script that prepared the labels had the same fault, so the page was scored right on both cases found.
  Those are the only two of the 1,500 labels it affects, and both gaps above already count them. It is now fixed; see "The decimal fix".
- **The on-device readings are the ones saved on 2026-12-26**, from one laptop's RTX 4060, not a fresh run.
- **Gemini answered all 300.** 24 requests failed with a server error and were sent again.

The plan's step 2 tested the frozen parser on 304 more receipts: see "The one-time test on 304 sealed receipts".

### The decimal fix

On 2026-12-29 the parser and the label script were changed to drop one printed decimal as they already dropped two, so `9,817.8` reads as 9,817. Nothing else in the parser was changed.

- **The old fault was silent.** The page gave both wrong amounts its full confidence of 1, so its review step would not have flagged them.
- **Side effects were checked on receipts already read, which is not a score.** The previous and fixed parsers read the same saved transcripts of 930 receipts, including the 300. Four fields changed, all from an amount printed or transcribed with one decimal: the two taxes, a SROIE total
  of `81.8` (818 before, 81 now), and a misread subtotal that is wrong either way. No confidence changed. The two spent holdouts were not reread.
- **The committed labels were left alone**, so the published scores can be reproduced, from commit `43e1e31`. The fixed label script would change only those two of the 2,000 CORD labels on the 400 receipts prepared with it. Until they are updated, scoring marks the fixed parser wrong on both, although it reads them correctly.

### Five more fixes

Later on 2026-12-29 the parser was changed again, this time from its errors on the 300. **That makes the 300 development receipts: no later score on them is held out.** Five recurring causes were fixed, mostly by reading a line from what its amount must be when its label is unknown or misread.

- **On the 300, 70 fields now differ from the label, down from 91**, with none broken. This only says the known errors were fixed. It isn't an accuracy, and can't be compared with the 94.1% or with Gemini.
- **About a third of the 70 may be the label's fault, not the page's**: 23 fields.
- **The parser is now frozen, at commit `27ecc70`.** Its held-out score is the one on the 304 sealed receipts, 95.7%.

The breakdown by cause, the rules, the side effects and what was left alone are in [PARSER_FIX_PLAN.md](PARSER_FIX_PLAN.md).

## Does the page know when it is wrong?

Each field gets a confidence, so that a person can check the least certain receipts first.

| Run | Rule | Reviewing the least trusted 20% catches | Picking at random |
| --- | --- | --- | --- |
| CORD, 94 held out | old | 23.0 of 32 wrong fields | 6.5 |
| CORD, 300 held-out training receipts | current rule, previous parser | 54.6 of 89 wrong fields | 17.8 |
| CORD, 304 sealed training receipts | current rule, frozen parser | 41.8 of 65 wrong fields | 13.0 |
| SROIE, 250 held out | current rule, previous parser | 28.7 of 59 wrong totals (19.8 to 37.9) | 11.8 |

- **Where 97.6% comes from.** It is the first row: the one CORD held-out run of 2026-12-25 (commit `2ff0847`), with the old
  parser and old rule. A person would check 19 of the 94 receipts, and 97.6% of fields on the other 75 were right.
- **It isn't comparable with the cloud's 98.1%.** It leaves out the 19 receipts the page trusted least. The cloud figure covers all 94.
- **On the 300 and on SROIE the current rule caught more than the old one:** 11.1 more wrong fields (1.1 to 20.9) on the 300 and
  13.6 more wrong totals (5.8 to 22.0) on SROIE. It also flags more: 74 of 300 receipts against 31.
- **On the 304, 98.1% (97.2 to 98.9) of fields were right on the receipts left after that review**, from 95.7% with none.
- **Confident errors remain.** On the 304, 34 of the 65 wrong fields had full confidence. 10 of SROIE's 59 wrong totals had full confidence.

## The held-out CORD run in full

94 receipts, 470 fields. Every system saw the same receipts. "Gap" is the system minus on-device.

| System | Fields right, % | Wrong | Gap, points |
| --- | --- | --- | --- |
| On-device page | 93.2 (90.6 to 95.5) | 32 | |
| **Gemini 3.5 Flash Lite, answering directly** (the planned comparison) | 98.1 (95.3 to 99.8) | 9 | **+4.9 (1.3 to 8.1)** |
| Gemini transcript, read by our parser | 91.1 (86.2 to 95.3) | 42 | −2.1 (−6.8 to 1.9) |
| Second cloud model, answering directly (secondary) | 99.4 (98.5 to 100.0) | 3 | +6.2 (3.8 to 8.7) |
| Second model transcript, read by our parser (secondary) | 96.0 (93.6 to 97.9) | 19 | +2.8 (1.1 to 4.7) |
| Leaving every field blank | 33.8 (29.1 to 38.7) | 311 | |

| Field | On-device, % | Gemini directly, % |
| --- | --- | --- |
| subtotal | 95.7 (91.5 to 98.9) | 97.9 (94.7 to 100.0) |
| tax | 93.6 (88.3 to 97.9) | 97.9 (94.7 to 100.0) |
| total | 93.6 (88.3 to 97.9) | 97.9 (94.7 to 100.0) |
| cash | 89.4 (83.0 to 94.7) | 97.9 (94.7 to 100.0) |
| change | 93.6 (88.3 to 97.9) | 98.9 (96.8 to 100.0) |

- **Gemini's transcript row mixes two problems.** 14 of its 42 errors are receipts whose transcript couldn't be used at all.
- **The second model's rows can't be reproduced.** It ran inside its maker's command-line tool, with a system prompt we couldn't see and no control of temperature.
- **The labels were written by an AI**, an earlier session of an assistant from the second model's maker, reading the images. The second model may share its judgement calls, which is one
  reason it is not the main comparison.
- **Two amounts from held-out receipts once appeared in the plan's text** as formatting examples. They were replaced before the run, and no code,
  label or prompt was changed because of them.
- **The receipts are public**, so any of the models may have seen them in training. That can't be checked.
- **The on-device run paused once** for about two and a half minutes. No answer was lost or repeated.
- 6 more held-out receipts, from CORD's training split, were scored apart as planned. They are too few to say anything.

## The held-out SROIE run

SROIE tests a different country's receipts, but labels only the total. **191 of 250 totals were right to the sen, 76.4% (69.7 to 82.7).**
Taking the largest amount in the transcript gets 32.0% (24.6 to 39.7).

It says nothing about the other four fields, which were 26 of the 32 errors on CORD. No cloud model was run on SROIE, so it gives no gap either.
SROIE is public too, so GLM-OCR may have been trained on it. The page still shows whole units: 9 for 9.05.

## Tuning on development receipts cost 5.6 points, on one dataset

On CORD, the parser scored 98.8% (97.8 to 99.6) on the 100 development receipts whose errors it was written from, and 93.2% on the 94
held out. The difference is 5.6 points (about 3.1 to 8.3, treating the two sets as independent). On those development receipts the page had
looked level with Gemini. That is why the held-out run mattered.

SROIE does not establish a second instance. The first score on its last development batch (84.4% of totals, 77 receipts) was 8.0 points above its held-out one,
but that interval, about −3.7 to 19.1, includes zero, and nobody had read those receipts before they were scored.

## One machine

**Every on-device figure comes from one laptop's RTX 4060.** The model's output depends on the graphics chip. One receipt was also read
on that laptop's AMD graphics, and its transcript came out different. One receipt can't say whether other hardware
does better or worse. Chrome's built-in model, the page's other route, has never been run.

## Where the rest is

| File | What it holds |
| --- | --- |
| [HOLDOUT_PLAN.md](HOLDOUT_PLAN.md), [SROIE_PLAN.md](SROIE_PLAN.md), [CORD_TRAIN_PLAN.md](CORD_TRAIN_PLAN.md), [CORD_FINAL_PLAN.md](CORD_FINAL_PLAN.md) | what was fixed before each run; the last covers both the 300 and the 304 |
| [PARSER_FIX_PLAN.md](PARSER_FIX_PLAN.md) | the parser's remaining errors on the 300 by cause, and the five fixes made from them |
| [LABEL_CHECK_PLAN.md](LABEL_CHECK_PLAN.md) | the rules and results of the label checks on the 300 and the 304 |
| [NOTES.md](NOTES.md) | the working notes that used to be this file: every development run, the parser changes, the causes of the SROIE misses. They and CORD_TRAIN_PLAN.md still call the 300 training receipts a development set |
| `holdout-ondevice/`, `holdout-gemini/`, `holdout-second-model/` | saved answers and scores for the CORD held-out run (`2ff0847`) |
| `sroie-holdout/` | the SROIE held-out run (`58e640c`, parser `bdf9704`) |
| `cord-train-dev/` | the 300 CORD training receipts (`a501368`), and Gemini's answers and the gap on them (`80eabc4`, in `gemini/`), and the label check (`label-check/`) |
| `cord-sealed/` | the one-time test on the 304 (`90a46ec`, parser `27ecc70`): both systems' answers, the score and the label check |

Section names that the plans and code comments cite in `results/README.md` are now in NOTES.md.

Data: CORD (Park et al., 2019), CC-BY-4.0. SROIE (Huang et al., 2019); public copies say CC-BY-4.0, not confirmed at the source.

**SROIE's receipt text is not in this repository.** Its transcripts were taken out of the saved answers on 2026-12-30, before anything was published, because of that licence and because they hold shops' and cashiers' details. The amounts read, the labels of the totals
and the scores are still here, but rescoring SROIE needs the receipts read again. Shop names and numbers quoted from SROIE in the notes, tests and code comments were swapped for made-up ones. This was done in every commit, so commits from the first SROIE score on have new IDs. Their order,
dates and scores are as they were, and the IDs quoted in these files are the new ones.

**The second cloud model isn't named.** Its name, and the name and version of the tool that ran it, were taken out of every version on 2026-12-31, including the saved answers' own records. Its answers and scores are unchanged. Commits from the first mention on have new IDs again, and the IDs quoted here were updated.
