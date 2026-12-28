# Can a receipt be read on your own machine about as well as in the cloud?

## The question and the answer

This project set out to test one claim: that a model running inside your own browser reads receipts close enough to a
cloud model that keeping the receipt private is worth what it costs in accuracy.

**The claim is unsettled, and the evidence leans against it.** On 94 receipts kept aside and scored once, the
on-device page got 93.2% of fields right (95% interval 90.6 to 95.5). A cloud model given the same receipts got 98.1% (95.3 to 99.8).
The gap is 4.9 points (1.3 to 8.1).

- **There is a real gap.** Its interval excludes zero.
- **It is probably over the limit, but 94 receipts can't settle that.** The limit is 2.0 points, set before the run. The interval contains it.
- **The rule behind "unsettled" was written after this run and applied back to it.** The run's own [plan](HOLDOUT_PLAN.md) went by the measured gap, and
  4.9 failed that. The [next plan](CORD_FINAL_PLAN.md) goes by the whole interval, and both runs are now judged that way.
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
| **93.2%** of fields (90.6 to 95.5) | CORD, Indonesian receipts, 94 held out, five fields | the old one, **since replaced** | how accurate the page is today |
| **98.1%** of fields (95.3 to 99.8) | the same 94 receipts, Gemini 3.5 Flash Lite | none: the model answers directly | how good the best cloud models are |
| **94.1%** of fields (92.6 to 95.4) | CORD, 300 held-out training receipts, five fields | current | accuracy beyond CORD, or a gap to the cloud: see the two caveats below |
| **76.4%** of totals (69.7 to 82.7) | SROIE, Malaysian receipts, 250 held out, 146 shops | current | subtotal, tax, cash or change: SROIE labels **only the total** |
| **97.6%** of fields left after review (94.7 to 99.0) | the 93.2% run, on the 75 of 94 receipts not sent to a person | replaced, with its confidence rule | today's page, or matching the cloud |

**The 94.1% is a held-out score for the current parser.** The parser was frozen (`bdf9704`) about five hours before these 300 receipts were split off (`7163007`),
and they were scored before anyone looked at them. Two caveats go with it:
- **The parser is fitted to CORD**, though it never saw these receipts. Its fixes came from the errors of CORD's held-out receipts, and these often come from the same shops.
- **They are training-split receipts**, so GLM-OCR may have been trained on them, and so may the cloud models.

Don't compare rows from different receipts. 94.1% is not an improvement on 93.2%, and 76.4% is not a drop from it.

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

**What it doesn't show:** that a better parser would close the gap. That would need another held-out run, against the
cloud model, on receipts nobody has read.

## 93.2% measures a parser that no longer exists

After that run, its errors were read and the parser was changed because of them. More changes came from SROIE development receipts: rules for
choosing between several totals, tax labels and decimals, a longer transcript limit and a new confidence rule. The 94 receipts are used up, so they can't fairly score the result.

**So nobody knows how the current page compares with the cloud model, or how it does on all five fields outside CORD.** This is what is known:

- **The changes helped on held-out receipts of the same kind.** On the same 300 CORD training receipts, the old parser got 91.7% (90.0 to 93.3) and the current one
  94.1% (92.6 to 95.4), a gain of 2.4 points (1.5 to 3.5). It fixed 39 fields and broke 3, all
  three through rules written for SROIE.
- **That gain is partly built in.** At least 18 of the 39 fixes are three labels (`TL`, `CG`, `Bayar`) learned from the held-out
  receipts' errors, and these receipts often come from the same kinds of till.
- **It can't be added to 93.2%.** The old parser scored lower on these 300 than on the held-out 94, so they are different tests. Their labels are
  CORD's own and mostly unchecked; one was found to be wrong.
- **No cloud model has read these 300**, so they give no gap.
- **On SROIE the current parser has been scored on held-out receipts, for totals only:** 76.4% to the exact amount, or 82.8% (76.3 to 88.8) in
  whole units, as the page displays them. In whole units the old parser gets 56.8% on the same transcripts.

Measuring the current page's gap needs the cloud model run on the same receipts. 304 more CORD training receipts are still unread. They could
give that gap on similar receipts, but not on a new kind. [CORD_FINAL_PLAN.md](CORD_FINAL_PLAN.md) fixes how that test would be run, and why it
would probably come out failed or unsettled. It has not been run.

## Does the page know when it is wrong?

Each field gets a confidence, so that a person can check the least certain receipts first.

| Run | Rule | Reviewing the least trusted 20% catches | Picking at random |
| --- | --- | --- | --- |
| CORD, 94 held out | old | 23.0 of 32 wrong fields | 6.5 |
| CORD, 300 held-out training receipts | current | 54.6 of 89 wrong fields | 17.8 |
| SROIE, 250 held out | current | 28.7 of 59 wrong totals (19.8 to 37.9) | 11.8 |

- **Where 97.6% comes from.** It is the first row: the one CORD held-out run of 2026-12-25 (commit `2ff0847`), with the old
  parser and old rule. A person would check 19 of the 94 receipts, and 97.6% of fields on the other 75 were right.
- **It isn't comparable with the cloud's 98.1%.** It leaves out the 19 receipts the page trusted least. The cloud figure covers all 94.
- **On the last two rows' receipts the current rule caught more than the old one:** 11.1 more wrong fields (1.1 to 20.9) on the 300 and
  13.6 more wrong totals (5.8 to 22.0) on SROIE. It also flags more: 74 of 300 receipts against 31.
- **Confident errors remain.** 10 of SROIE's 59 wrong totals had full confidence.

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
| [HOLDOUT_PLAN.md](HOLDOUT_PLAN.md), [SROIE_PLAN.md](SROIE_PLAN.md), [CORD_TRAIN_PLAN.md](CORD_TRAIN_PLAN.md), [CORD_FINAL_PLAN.md](CORD_FINAL_PLAN.md) | what was fixed before each run; the last has not been run |
| [NOTES.md](NOTES.md) | the working notes that used to be this file: every development run, the parser changes, the causes of the SROIE misses. They and CORD_TRAIN_PLAN.md still call the 300 training receipts a development set |
| `holdout-ondevice/`, `holdout-gemini/`, `holdout-second-model/` | saved answers and scores for the CORD held-out run (`2ff0847`) |
| `sroie-holdout/` | the SROIE held-out run (`58e640c`, parser `bdf9704`) |
| `cord-train-dev/` | the 300 CORD training receipts (`a501368`) |

Section names that the plans and code comments cite in `results/README.md` are now in NOTES.md.

Data: CORD (Park et al., 2019), CC-BY-4.0. SROIE (Huang et al., 2019); public copies say CC-BY-4.0, not confirmed at the source.
