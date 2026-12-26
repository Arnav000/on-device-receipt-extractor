# Final report: the holdout run

**On 94 receipts it had never seen, the on-device extractor read 93.2% of fields correctly and
trailed a free budget-tier cloud model, Gemini 3.5 Flash Lite, by 4.9 points (95% interval 1.3
to 8.1).** The two are not equivalent here, and the 98.8% measured on the development receipts
did not carry over.

The run was made once, on 2026-12-25, as registered in [HOLDOUT_PLAN.md](HOLDOUT_PLAN.md). The
numbers were committed before any individual error was looked at. Nothing was tuned, fixed or
re-run afterwards.

## What was measured

Five amounts per receipt (subtotal, tax, total, cash, change) on 100 CORD receipts: 94 from
CORD's test and validation halves, which every headline figure uses, and 6 from its train half,
reported apart. A field is right when it equals the label, including a blank where the receipt
prints nothing.

| Row | What it is |
| --- | --- |
| on-device | the page as shipped: GLM-OCR fp16 in the browser on WebGPU, image capped at about 0.5 MP, fields read by `recordFromLines`. transformers.js pinned to 4.3.2, RTX 4060 laptop GPU |
| Gemini JSON, **the registered headline** | `gemini-3.5-flash-lite` given the original image and the schema |
| Gemini transcript | the same model transcribes, and our parser reads the fields |
| Second model JSON and transcript, **secondary and non-reproducible** | a second cloud model through its maker's command-line tool headless: an agent with its own system prompt, not an API call |
| all blank | the floor: a system that answers nothing |

Both cloud models got the same two prompts, frozen before any cloud run. Gemini was chosen
because nothing could be paid for, not because it scored best.

## The numbers

Percent of 470 fields, with 95% intervals from 10,000 resamples of whole receipts. Gaps are
paired: each resample draws the same receipts for both systems.

| Row | Fields right | Wrong fields | Receipts with an error | Minus on-device |
| --- | --- | --- | --- | --- |
| on-device | 93.2 [90.6, 95.5] | 32 | 25 | |
| **Gemini JSON (headline)** | 98.1 [95.3, 99.8] | 9 | 4 | **+4.9 [1.3, 8.1]** |
| Gemini transcript, our parser | 91.1 [86.2, 95.3] | 42 | 18 | −2.1 [−6.8, 1.9] |
| Second model JSON (secondary) | 99.4 [98.5, 100.0] | 3 | 3 | +6.2 [3.8, 8.7] |
| Second model transcript, our parser (secondary) | 96.0 [93.6, 97.9] | 19 | 14 | +2.8 [1.1, 4.7] |
| all blank (floor) | 33.8 [29.1, 38.7] | 311 | | |

| Field | on-device | Gemini JSON | Second model JSON |
| --- | --- | --- | --- |
| subtotal | 95.7 [91.5, 98.9] | 97.9 [94.7, 100.0] | 98.9 [96.8, 100.0] |
| tax | 93.6 [88.3, 97.9] | 97.9 [94.7, 100.0] | 98.9 [96.8, 100.0] |
| total | 93.6 [88.3, 97.9] | 97.9 [94.7, 100.0] | 98.9 [96.8, 100.0] |
| cash | 89.4 [83.0, 94.7] | 97.9 [94.7, 100.0] | 100.0 [100.0, 100.0] |
| change | 93.6 [88.3, 97.9] | 98.9 [96.8, 100.0] | 100.0 [100.0, 100.0] |

An interval of [100.0, 100.0] only means no error was seen; resampling can't show one that
didn't happen.

**The 6 train-split receipts, 30 fields, not in any figure above:** on-device 28 right, every
cloud JSON row 30, Gemini transcript 30. Far too few to say anything.

### The 2.0-point rule and the equivalence bound

- **The rule.** The gap to the headline row is 4.9 points, beyond 2.0, so the registered claim is
  that on-device costs that many points. Its interval contains 2.0, so 94 receipts can't settle
  whether the true cost is above or below that line. It doesn't contain zero.
- **What the comparison is worth.** Flash Lite is a budget tier. The plan reads a loss to it as a
  floor on the cost against the best cloud models. That is a judgement; no such model was run.
- **Equivalence bounds** (the larger end of each paired interval, the smallest margin within which
  these receipts show two systems to be equivalent): 8.1 points against Gemini JSON, 6.8 against
  Gemini's transcript, 8.7 against the second model's JSON, 4.7 against the second model's transcript. None is close to
  2.0. Only the Gemini transcript row can't be told apart from on-device.
- **An expectation that failed.** After development (5 to 7 wrong fields in 500 for on-device and
  both JSON rows) the three were expected to be indistinguishable. On the holdout they are not.
  Gemini and the second model were not compared with each other, and no order between them is claimed.

### Review and confidence

| Receipts sent to review | Accuracy on the rest, on-device | |
| --- | --- | --- |
| 0% | 93.2 [90.6, 95.5] | |
| 5% | 94.1 [91.5, 96.6] | |
| 10% | 95.0 [92.3, 97.5] | |
| 20% | 97.6 [94.7, 99.0] | |
| 50% | 97.6 [95.7, 99.2] | random selection past the flagged receipts, not measurement |

The shipped rule flagged 19 of 94 receipts. Reviewing those would catch 20 of the 32 wrong fields
by its own flags, and it also flagged 25 right ones. Sending the least confident 20% of receipts
takes out 23 wrong fields, against 6.5 for a random 20%. So the signal works, and better than
development suggested (1 of 6 there). Its calibration error is 0.036 [0.017, 0.066]. Fields it
called certain were right 97.2% of the time; fields it marked 0.5 were right 52.5%.

The secondary curve, chosen on development data (rendering agreement breaking ties), is the same
up to 20% review. At 50% it leaves 98.9 [97.3, 100.0], but it flags 54 of 94 receipts and 128
right fields to get there.

### Where the errors come from

| Category | on-device | Gemini JSON | Gemini transcript | Second model JSON | Second model transcript |
| --- | --- | --- | --- | --- | --- |
| missed label | 20 | 0 | 19 | 0 | 15 |
| missed label or item line (ambiguous) | 2 | 0 | 1 | 0 | 2 |
| never transcribed | 1 | 0 | 2 | 0 | 0 |
| unusable answer | 1 | 0 | 14 | 0 | 0 |
| blank, no transcript | 0 | 2 | 0 | 1 | 0 |
| copied value | 1 | 0 | 1 | 0 | 1 |
| wrong value | 7 | 7 | 5 | 1 | 1 |
| invented value | 0 | 0 | 0 | 1 | 0 |
| **all** | **32** | **9** | **42** | **3** | **19** |

- **Most of the on-device loss is the parser, not the reading.** In 20 to 22 of the 32 errors the
  right amount is in the transcript on a line the parser didn't credit to that field, mostly
  because it doesn't know the label: `Tendered`, `Bayar`, `TL`, `CG`, a misread `KEMRALI`. Six more are amounts printed with a space (`107 000`), which it
  splits. The same parser drags both cloud models' transcripts well below their JSON rows.
- **That is also why development looked better.** The parser's labels were written from the
  development receipts' own misses. The development figure measured that fit; this one doesn't.
- **Seven of Gemini's nine errors are one habit on two receipts:** printed decimals kept as digits
  (58,000.00 answered as 5,800,000), against the prompt's rule. That is why its interval is wide.
- **Invented values:** none from on-device or either Gemini row, one from the second model's JSON. The plan
  expected the JSON row to invent more than the parser. It didn't.

## What this supports

- On-device extraction works well above the floor, with nothing leaving the machine, and on
  receipts like these costs several points of field accuracy against a free cloud model.
- Its confidence signal finds errors: reviewing the 20% it trusts least leaves 97.6% on the rest.
- The parser's label coverage is the largest single source of its errors.

## What it does not support

- **Not "competitive with the cloud".** The development figures suggested that; this run doesn't.
- **Not a precise cost.** Anything from about 1 to 8 points fits these receipts.
- **Not that 80% automatic plus 20% review equals the cloud.** 97.6 is accuracy on an easier
  subset; the cloud figure covers every receipt.
- **Not a frontier comparison**, and nothing about other receipts. These share a dataset, and some
  shops and layouts, with the development set.
- **Not a fair fight on memory.** CORD is public. Either cloud model, or GLM-OCR itself, may have
  seen these receipts in training. That can't be checked, and could flatter any of them.
- **Not a verdict on fixing the parser.** Adding the labels above would raise this score, but this
  holdout is now spent. Any such gain needs new receipts to measure.
- **Not the Chrome built-in path**, which has never been run against its model.

## Cautions about the run itself

- **Labels.** An earlier AI assistant session labelled the holdout. That is one reason the second model, from the same
  maker, is never the headline: it may share the labeller's judgement calls. Two holdout amounts
  once leaked into the plan's text (see "Disclosure" below); no code or prompt changed because of
  them.
- **The second model's row can't be reproduced.** Its system prompt wasn't seen, temperature can't be set,
  and the command-line tool shrinks or recompresses oversized images by its own rule. One holdout image was
  over the API's 10 MB limit.
- **Gemini ran at temperature 0**, frozen before the model was chosen; Google advises 1.0 for its
  newer models. It was run once, so its repeatability is unknown.
- **The on-device run paused once**, for about two and a half minutes after 43 receipts, because
  its browser window was minimised. It resumed with no answer lost, replaced or repeated.
- **Speed.** On-device took a median 14 s a receipt for three renderings (10 to 11 s in
  development), with the cloud runs going at the same time. It is not a benchmark.
- **Cost.** Nothing was paid. Gemini took 212 requests on the free tier (12 failed and were sent
  again). The second model's 200 calls, about $2.67 at list price, ran on an existing subscription.

## Two changes made just before the run

- `eval/score.mjs` no longer prints a verdict beside a gap, only the gap and its interval. All five
  development score sets were re-run and no number moved.
- transformers.js is pinned to 4.3.2 instead of the floating `@4` tag. `@4` was serving the same
  bundle, byte for byte, and 8 development receipts re-read with the pin gave identical
  transcripts.

## Files

`holdout-ondevice/`, `holdout-gemini/` and `holdout-second-model/` hold every saved answer, with
`scores.md` and `scores.json` beside them (`holdout-ondevice/secondary-signal/` for the second
curve). The scoring commands are in HOLDOUT_PLAN.md.

---

# SROIE holdout: the result

**On 250 held-out SROIE receipts from 146 shops it had not seen, the on-device page read the total right to the
sen on 76.4% (95% interval 69.7 to 82.7): 191 of 250.** Scored once, on parser commit `bdf9704`, and committed
(`58e640c`) before any of the receipts was read ([SROIE_PLAN.md](SROIE_PLAN.md), `sroie-holdout/`).

| Receipts | Status | Totals right to the sen | Wrong totals caught at 20% review | At random |
| --- | --- | --- | --- | --- |
| **Holdout: 250, 146 shops** | **the result** | **76.4 [69.7, 82.7]** | **28.7 of 59 [19.8, 37.9]** | 11.8 |
| dev-3: 77, 41 shops | development, first look, code `269a7ac` | 84.4 [74.6, 93.2] | 7.0 of 12 | 2.4 |
| Spare development: 252, 15 shops | development, first reading, shops seen before | 72.6 [48.3, 99.1] | 28.3 of 69 [1.0, 55.6] | 13.8 |

- **Subtotal, tax, cash and change were not measured.** SROIE labels only the total.
- **The holdout came out 8 points below dev-3's first look.** The intervals overlap. The holdout is the figure
  to quote.
- **The spare figure is dragged down by one restaurant**, with 48 of its 69 errors. The other 14 shops read right on
  167 of 188. Scored parts take at most 5 receipts a shop, spares have no limit.
- In whole units, as the page shows amounts, 82.8 [76.3, 88.8]. The parser before this work (`f4a4a5d`) gets
  56.8 on the same transcripts: a gain of 26.0 points [18.5, 33.9].
- Taking the largest amount in the transcript gets 32.0 [24.6, 39.7].
- **The confidence rule held up**: 28.7 caught against 15.1 with the rule in `e6de865`, paired difference 13.6
  [5.8, 22.0]. The cost is more flags: 110 of 250 receipts, 49 of them wrong. 10 wrong totals had full confidence.
- The registration-number fix changed no holdout score: `e6de865` and `bdf9704` both get 207 in whole units.
- **The run was not interrupted.** It read all 250 in one page load, 2.8 hours on the RTX 4060. The script watching it
  lost its connection at 157 receipts; the page went on by itself and nothing was read twice.

## Why the 59 were wrong (after the fact)

**Written after the score was committed, by reading the misses.** Sorted by hand, one cause each. Nothing was
fixed or rescored, and this set can't test a fix for them.

| Main cause | Totals |
| --- | --- |
| The right amount isn't in the transcript: misread digits, garbled text, one loop (`sroie-test-0327`) and one that stopped before its total (`sroie-train-0106`) | 20 |
| Another total line was taken: `Total 0% supplies` before `Total Payable` (4, one shop), `Total Points`, `Total SV`, `Type: 2 Total`, a parking machine's `Accepted total` | 16 |
| No total read though the amount is there: `Net Amt` (6, two of them misread by the model), only a subtotal printed (4), a "total including GST" line taken for tax (2), other (3) | 15 |
| Before or after rounding, a few sen apart | 8 |

- In about 6, the label isn't the amount paid: 4 give the total before rounding and 2 the amount before tax. They count
  as errors, as the plan says.
- `Net Amt`, subtotal-only receipts and rounding were known from development and left alone on purpose before the run.

---

# Did the parser work help all five fields? CORD training receipts (development)

**On 300 CORD training receipts not used before, the current parser reads 94.1% of fields right [92.6, 95.4], against
91.7% [90.0, 93.3] for the parser at the CORD holdout run: a paired gain of 2.4 points [1.5, 3.5].** It fixed 39 fields
and broke 3. Plan, split and exclusions: [CORD_TRAIN_PLAN.md](CORD_TRAIN_PLAN.md). Scores: `cord-train-dev/`.

**This shows the work helped, not that it generalises.** The receipts come from the collection, and often the shops
and tills, that the parser was written from. At least 18 of the 39 fixes are the labels `TL`, `CG` and `Bayar`,
which were added after reading the CORD holdout's errors.

| Field | Earlier parser | Current parser | Fixed | Broken |
| --- | --- | --- | --- | --- |
| subtotal | 92.0 [88.7, 95.0] | 92.3 [89.0, 95.0] | 1 | 0 |
| tax | 93.0 [90.0, 95.7] | 95.3 [92.7, 97.7] | 8 | 1 |
| total | 84.7 [80.3, 88.7] | 89.3 [85.7, 92.7] | 16 | 2 |
| cash | 94.3 [91.7, 96.7] | 96.3 [94.0, 98.3] | 6 | 0 |
| change | 94.3 [91.7, 96.7] | 97.0 [95.0, 98.7] | 8 | 0 |

- **The 3 broken fields come from rules written on SROIE.** Two totals (`cord-train-0041`, `0135`) moved to the rounded amount,
  where CORD labels the one before rounding. One tax (`0030`) stands on the line after its label, with no separator.
- **The confidence rule earns its place here, by the test set in advance.** Reviewing the least trusted 20% catches 54.6 of the 89
  wrong fields, against 43.5 with the rule at the holdout run and 17.8 at random. Paired difference 11.1 [1.1, 20.9],
  so the low end is close to nothing. The cost: it flags 74 of 300 receipts against 31, and 119 right fields against 49.
- **One slip against the plan.** The first score (`25ba1ee`) didn't cut the one transcript over 512 tokens back to the earlier
  parser's cap. Scored as planned, the gap went from 2.3 to 2.4 points. Everything here uses the planned version.
- **Labels are CORD's own, unchecked.** After the score was committed, every changed field was looked at on its image. The 39 fixes and 3
  breaks stand. One label is wrong: `cord-train-0153` prints a total of 57,000 and CORD says 570,000, so the current parser's
  right answer counts as an error. The other errors weren't checked.
- 304 further receipts are held out, not written to disk or read.

# How far development ran above held-out

| | Development figure | Held-out figure | Development minus held-out | Was that development figure tuned on its own receipts? |
| --- | --- | --- | --- | --- |
| CORD, five fields | 98.8 [97.8, 99.6], 100 receipts | 93.2 [90.6, 95.5], 94 receipts | 5.6 [3.1, 8.3] | **Yes.** Labels and rules were written from the misses on those 100 |
| CORD, five fields | 96.0, 50 validation receipts, first score | the same | 2.8 | No, but labels came from the 50 test receipts |
| SROIE, totals only | 84.4 [74.6, 93.2], dev-3 first look, 77 receipts | 76.4 [69.7, 82.7], 250 receipts | 8.0 [-3.7, 19.1] | No. Rules came from dev-1, the confidence rule and cap from dev-1 and dev-2 |
| SROIE, totals only | 87.4, dev-1 to dev-3 with the final parser, 277 receipts | the same | 11.0 | **Yes**, for dev-1 and the two dev-3 receipts behind the last fix |

- Intervals for a gap combine the two published intervals, treating the sets as independent. That is an approximation.
- **On CORD the excess is real, and the development figure had been tuned on its own receipts.** The 300 receipts above agree: the
  parser that scored 98.8 in development gets 91.7 there.
- **On SROIE the 8 points could be chance**: the interval includes zero. dev-3 hadn't been read, so tuning on it can't be the cause.
- The two rows of one dataset can be compared. CORD and SROIE can't: five fields against totals only.

# After the CORD holdout: parser work and SROIE (development)

These are development figures. The held-out result is above.

The CORD holdout above is spent. Its error list was read to find out what broke. It was not rescored, and
no accuracy for the new parser on it exists.

## What changed in the parser

| Fix | Kind | Where it came from |
| --- | --- | --- |
| cash, change or total found from cash − change = total, when the label is unknown or misread | general | CORD holdout errors |
| tax found from the percentage printed on its line (needs a short list of words that are not tax, such as service and discount) | mostly general | CORD holdout errors |
| amounts and labels printed with spaces: `107 000`, `T O T A L` | general | CORD holdout errors |
| of several totals, take the one that cash − change or the rounding line supports (needs the words ROUND, BULAT) | mostly general | SROIE dev-1 |
| sums use the decimals; a currency code stuck to an amount (`RM36.96`) | general | SROIE dev-1 |
| a column header is not a label, and a date or document number is not its amount | general | SROIE dev-1 |
| `Tendered`, `Bayar`, `TL`, `CG`, `CHANGES`; card words are never cash | **list** | CORD holdout errors |
| `GST`; "total excluding tax" is a subtotal; "including tax" is a total | **list** | SROIE dev-1 |

The arithmetic rules only accept an amount that is printed on the receipt. They never compute one.

**Why not only more labels.** Each label was added after a receipt showed it, so the list fitted the
receipts being scored and missed the next shop's wording. A sum holds in any shop. As a check, one
field's labels were deleted entirely and the 100 CORD development receipts re-read: arithmetic alone
recovered 40 of 63 change amounts, 39 of 68 cash, 23 of 95 totals and 19 of 45 taxes, with none wrong
and none invented. It covers for a missing label; it doesn't replace the list.

## SROIE development

Total only, compared to the sen. Intervals resample whole shops.

| Batch | When | Right to the sen | Whole units: now | Whole units: parser before this work |
| --- | --- | --- | --- | --- |
| dev-1, 50 shops | first look, parser written from CORD only | 63.0 [49.0, 76.1] | 71.0 | 71.0 |
| dev-1 | after its errors were read: a fit, not a result | 88.0 [79.8, 95.1] | 91.0 | 71.0 |
| **dev-2, 58 shops** | **first look, rules from dev-1** | **82.0 [73.1, 90.1]** | 84.0 [76.0, 91.1] | 52.0 [39.6, 65.3] |

- On dev-2 the parser gained 32.0 points in whole units [20.0, 43.1] over the one before this work.
- **The CORD-driven fixes gained nothing on SROIE**: 71 before and after on dev-1, 52 on dev-2. The
  whole gain came from reading SROIE's own errors on dev-1 and then held on other SROIE shops. That
  shows it carries to new Malaysian shops, not to a third country.
- Taking the largest amount in the transcript gets 46.0 on dev-2.
- Of the 18 errors on dev-2, at least 8 can't be fixed by any parser: the right amount is nowhere in the
  transcript, because the model misread it or stopped at its 512-token limit first.
- SROIE's labels disagree with themselves: some give the total before rounding, some after. No
  parser can match both, so 100% isn't reachable.

### Token cap and confidence, after dev-1 and dev-2 were read

Fits, not results: both batches had been read before either change.

**The cap.** 23 of these 200 transcripts were cut off at 512 tokens, among them 9 of the 30 wrong
totals. Re-read with a 2,048 cap (`cap2048`, same browser and GPU), all 29 receipts tried continued their
saved text exactly. 22 of the 23 then ended on their own, the longest at 716 tokens. One
(`sroie-test-0310`) looped to 2,048 and took two minutes. The cap is now 768. Five totals became right
(dev-1 88 to 89, dev-2 82 to 86) and none became wrong. No CORD development transcript passes 266 tokens.
The GPU matters: on the laptop's AMD chip the same receipt gave a different transcript.

**Confidence.** Expected wrong totals caught when the least trusted 20% of receipts are reviewed, on
the longer transcripts:

| Batch | Wrong | Random | Rule before | Rule now | Difference, resampling shops |
| --- | --- | --- | --- | --- | --- |
| dev-1 | 11 | 2.2 | 4.5 | 6.4 | 1.9 [-0.3, 4.9] |
| dev-2 | 14 | 2.8 | 3.5 | 8.8 | 5.3 [1.2, 9.7] |

- Of the versions tried, this isn't the top scorer here. Dropping the earlier rule scored slightly higher,
  but SROIE labels only totals and can't show what that rule catches in the other four fields.
- Letting the earlier rule see amounts like 12.50 made it worse, so that was not kept.
- **On CORD development it is not a clear gain.** Of 5 or 6 wrong fields it catches 3.0 against 1.7 on the
  shipped readings, 2.1 against 1.7 on `bicubic` and 1.1 against 1.9 on `full`. It now flags 18 of 100
  receipts there, against 3.

### dev-3: the first look at code `269a7ac`

77 receipts from 41 shops, scored once and committed before any of them was read
(`sroie-dev-3/first-look`).

- **Totals right to the sen: 84.4 [74.6, 93.2]**, 65 of 77. In whole units 87.0 [78.5, 94.8].
- **The cap gained one receipt**: 64 right with the same transcripts cut back to 512 tokens. 6 ran past 512.
- **The confidence rule carried over.** Reviewing the least trusted 20% catches 7.0 of the 12 wrong totals,
  against 2.0 with the rule before and 2.4 at random. Paired difference 5.0 [1.2, 8.8]. It flagged 22 of 77.

What the 12 errors were, read after that commit and not fixed:

- In 9 the right amount is in the transcript. Two are one shop, `Sample Cash & Carry Sdn. Bhd.(123456-W)`: the
  company number is read as cash, and cash minus a zero change then replaces the right total. Others
  print `Amt Due`, `Net Amt` or only a subtotal, or give the total before rounding.
- Two are misread digits, and one transcript (`sroie-train-0542`) looped to the cap.
- **5 of the 12 still have full confidence**, both `Cash & Carry` receipts among them: the wrong cash
  amount supports the wrong total it produced, so the check can't see it.

### After dev-3: a registration number is not an amount

Fits, not results. The parser took the company number in `Sample Cash & Carry Sdn. Bhd.(123456-W)` for cash. Now a
registration number is never an amount and no word on its line is a label. The rule names no shop.

- **2,451 saved development readings compared, old parser against new.** Three receipts changed, all for the better:
  the two dev-3 totals, and dev-1 `sroie-test-0053` (`EXAMPLE CASH & CARRY`), whose cash was wrong and
  whose right total was doubted because of it. No field that matched its label stopped matching.
- Right to the sen: dev-1 89, dev-2 86, both unchanged; dev-3 65 to 67. No CORD field changed.
- **The 253 spare development receipts** (252 with a usable label, 15 shops already in the development batches)
  were read for the first time, once each. The old and new parser give the same value and confidence on every one.
  Totals right to the sen: 183 of 252, 72.6 [48.3, 99.1]. Spares are not capped per shop: one restaurant has
  64 of them and 48 of the 69 errors. In most of those the right amount is nowhere in the transcript.
- Left alone on purpose: `Amt Due`, `Net Amt`, subtotal-only receipts, and the looping transcript.

### One machine

**Every on-device score in this file comes from one laptop's RTX 4060.** The model's transcript depends on the GPU: the one
receipt also read on that laptop's AMD graphics came out differently. Nothing here says how accurate the
page is on other hardware.

## How much of the 4.9-point gap this would have closed: an estimate

**This is not a measurement, and it is an upper bound.** Of the 32 listed errors, 23 now read right, 16
of them by the general rules alone. If nothing else changed, that is 23 / 470 = 4.9 points, or 3.4 for
the general rules: on paper, all or two thirds of the gap.

Don't believe the 4.9. The fixes were written while looking at those errors, which is how the
development score came to be five points too high. Whether any field that was right is now wrong
was not checked, because that would be scoring the holdout again. The best outside evidence points
down: the same fixes gained nothing on SROIE's totals. Only new receipts with all five fields labelled
can say what they are worth.

## What this doesn't show

- **Nothing about subtotal, tax, cash or change on another collection.** SROIE doesn't label them, and they
  were 26 of the 32 CORD errors. The CORD training receipts above measure them, on receipts like those tuned on.
- **The page still shows whole units**, so it displays 9 for 9.05. The score to the sen uses the
  printed text the parser chose, which the page doesn't show yet.
- **The CORD holdout's confidence figures belong to the earlier parser and the earlier rule.** The rule has
  changed since ([SROIE_PLAN.md](SROIE_PLAN.md), Amendment 3), and it was measured again only on the CORD training receipts above.
- **CORD development moved by one field**, 494 to 495 of 500, with nothing broken.
- **Licence.** Public copies of SROIE say CC-BY-4.0 and cite the organisers' page behind a login. It
  wasn't confirmed there.
- SROIE is public, so GLM-OCR may have been trained on it. Source: Huang et al., "ICDAR2019
  Competition on Scanned Receipt OCR and Information Extraction", 2019 (arXiv 2103.10213).

The development batches were read once per receipt (`canvas1` in `eval/ondevice.html`), not three times
as the page does; fields come from the first reading either way. On 6 dev-1
receipts run the shipped way, the first reading was identical on all 6.

---

# Development notes

Everything from here down was written before the holdout run, on receipts the parser was tuned on.
Where it differs from the report above, the report stands.

## Runs

**Validation is a development set from here on.** See "Which numbers are held out" near the end before quoting any figure below.

All runs: Qwen3-VL-2B q4f16 on WebGPU (`src/webgpu.js`), RTX 4060 laptop GPU (8 GB), images capped at about 0.5 MP, CORD test receipts `cord-test-0000` to `0011`, 2 samples per receipt at temperature 0.7. Each folder holds `predictions.jsonl`, the matching `gold.jsonl`, and the output of `node eval/curve.mjs`.

Answering null for every field scores 0.333 on these 12 receipts (20 of 60 gold fields are null). That is the floor.

| Folder | What the model was asked | Correct | 0 for null | Other value for null | Null for a value | Wrong amount | Accuracy, no review | ECE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `webgpu-qwen3vl-12x2` | the original `PROMPT`, then "Answer with only a JSON object matching this schema" and the schema | 12 | 10 | 10 | 0 | 28 | 0.200 | 0.498 |
| `webgpu-qwen3vl-12x2-null-rule` | as above, with "Never write 0 for a missing line: 0 only when the receipt prints 0. Never copy one field's value into another" in the prompt, and a null rule plus a one-line example after the schema | 12 | 10 | 9 | 0 | 29 | 0.200 | 0.494 |
| `webgpu-qwen3vl-12x2-null-template` | as above, with an all-null JSON object to copy, "replace a null only with an amount printed on the receipt", in place of the schema | 13 | 8 | 12 | 0 | 27 | 0.217 | 0.488 |
| `webgpu-qwen3vl-12x2-printed-lines-only` | "Give a key only for each of these lines that the receipt prints … Leave out every line the receipt does not print", with the example `{"total": 25000}` | 14 | 10 | 10 | 0 | 26 | 0.233 | 0.479 |
| `webgpu-qwen3vl-12x2-transcribe` | "Copy the lines at the bottom of this receipt, from the first subtotal or total line down, exactly as printed, one line each." Fields read from the transcript by `recordFromLines` in `src/record.js` | 24 | 0 | 0 | 32 | 4 | 0.400 | 0.217 |

The three JSON-prompt variants did not change the model's behaviour: in all of them it filled all five fields on almost every sample, writing 0 or another field's amount where the receipt prints nothing. The differences between them (12 to 14 correct) are within sampling noise. Their prompt text is not in the code any more; it is recorded here.

`webgpu-qwen3vl-12x2-transcribe` is the committed code. Its fields were re-derived from the saved transcripts (`raw`) with the committed `recordFromLines`, after the run exposed two parser bugs: a transcript with no labelled amount counted as a confident all-null answer, and the model's echo of the prompt ("from the first subtotal …") claimed the subtotal. The model was not re-run.

What the transcribe run shows:
- No 0-for-null and no copied values: every gold-null field is null.
- It is at the floor, not clearly above it: 24 correct is the 20 nulls plus 4 real amounts (0001 total and cash, 0009 subtotal, 0010 total). The JSON prompts found 12 to 14 real amounts.
- At temperature 0.7, 7 of the 12 receipts gave transcripts that loop or carry no labels (for example `- 28.182` repeated). Those now get confidence 0, so confidence carries information: ECE fell from 0.498 to 0.217, and sending the 6 lowest-confidence receipts (50%) to review leaves 0.500 accuracy on the rest, against 0.286 at 42% review for the original run.

## All 50 receipts

`webgpu-qwen3vl-50x3-transcribe`: the committed code (transcribe prompt, `recordFromLines`) on `cord-test-0000` to `0049`, 3 samples per receipt at temperature 0.7, 1775 s in all. Answering null everywhere scores 0.340 here (85 of 250 gold fields are null).

| Correct null | Correct amount | Null for an amount | Amount for a null | Wrong amount | Accuracy, no review | ECE |
| --- | --- | --- | --- | --- | --- | --- |
| 84 | 26 | 106 | 1 | 33 | 0.440 | 0.216 |

Curve (`curve.csv`): 0.440 with no review, 0.478 at 28% review, 0.485 at 34%, 0.686 at 86%. Counts come from `node eval/breakdown.mjs <run folder>`.

## Why so few amounts: the decoder, not the prompt

Probes on `cord-test-0000`, a 432 × 648 receipt whose TOTAL, TAX and Subtotal lines are legible at full size, with greedy decoding (`do_sample: false`):

| Weights | Prompt | Output |
| --- | --- | --- |
| q4f16 (the committed setting) | the transcribe prompt | `60.000` repeated until the token limit |
| q4f16 | "Read all the text in this image." | `60.000` repeated |
| q4f16, `repetition_penalty: 1.15` | both of the above | numbers only, no labels, then a loop |
| q4f16 | "Describe this image in one sentence." | a fluent sentence that mentions a total and tax |
| q4f16 | "Which amounts does this receipt print next to TOTAL, TAX, Subtotal, CASH and CHANGE? …" | `TOTAL 60.000`, `TAX 5.000`, `Subtotal 60.000`, `CASH 0.000`, `CHANGE 0.000` |
| q4f16 decoder, fp16 vision encoder | transcribe and read-all | the same loops |
| q4f16, text only | "List the first eight planets …, one per line" | `1111…` |
| q4 for every part, text only | the same | `1111…` |

The text-only prompt is tokenised correctly (`<|im_start|>user\n…<|im_end|>\n<|im_start|>assistant\n`), so a 2B instruct model should answer it. Short answers come out fluent; anything list-shaped collapses. The likeliest cause is the ONNX export or onnxruntime-web's WebGPU kernels for this model, not the prompt or the image size. Others report the same pattern for Qwen ONNX builds on WebGPU (q4f16 producing repeated or NaN tokens). The next test is fp16 for every part (about 4.7 GB) on the same receipt. If that reads the lines, the fix is a dtype change; if not, the model choice for the WebGPU path needs another look.

## GLM-OCR

`src/webgpu.js` now runs `onnx-community/GLM-OCR-ONNX` in fp16 (about 2.2 GB; its q4f16 files don't load because the repo's config doesn't declare their external data). Prompt: `Text Recognition:`, 3 samples at temperature 0.7, up to 512 new tokens. Fields come from the transcript through `recordFromLines`, as before. About 30 s per receipt for 3 samples.

On `cord-test-0000`, where Qwen3-VL looped on `60.000`, GLM-OCR transcribed every line correctly in 11.7 s.

| Folder | Receipts | Parser | Correct null | Correct amount | Null for an amount | Amount for a null | Wrong amount | Accuracy, no review | All-null floor | ECE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `webgpu-glmocr-12x3` | test 0000–0011 | before the label fixes | 20 | 36 | 3 | 0 | 1 | 0.933 | 0.333 | 0.096 |
| `webgpu-glmocr-50x3` | test 0000–0049 | before the label fixes | 84 | 126 | 26 | 1 | 13 | 0.840 | 0.340 | 0.171 |
| `webgpu-glmocr-50x3-rescored` | the same transcripts | after the label fixes | 84 | 146 | 13 | 1 | 6 | 0.920 | 0.340 | 0.097 |
| `webgpu-glmocr-validation-50x3` | validation 0000–0049, a fresh run | after the label fixes | 80 | 160 | 8 | 0 | 2 | **0.960** | 0.320 | 0.057 |

The label fixes (SUBTTL, PB-1, NET SALES, AMOUNT DUE, GRANDTOTAL, CHANGED, an `Rp` prefix, "Total Tax Included" read as tax) came from reading the test run's misses, so the rescored test figure, 0.920, is tuned on its own data. The validation figure, 0.960, is the honest one: the parser was frozen before that run, and the validation labels were hand-checked against the images (`data/cord/validation/label_check.md`, 250 of 250 agree). Two caveats: validation 0027 and 0044 are the same image, and 0016 and 0038 are two photos of one receipt, so they count twice.

What the curve shows now: review buys little. Most remaining errors come with confidence 1.0, because GLM-OCR transcribes the same way on all three samples and the parser misses the same label every time (`webgpu-glmocr-validation-50x3/curve.csv`: 0.960 at no review, 0.970 at 8% review). Sampling agreement measured the old model's instability; with a stable OCR model, the errors it needs to catch are parser misses, which agreement cannot see. The cross-field checks (total ≥ subtotal and the others) are the signal that can still catch them.

## Confidence that can disagree with the model

Sampling GLM-OCR three times made it agree with its own mistakes: on `webgpu-glmocr-validation-50x3` the wrong fields came back with confidence 1.0 and review bought almost nothing. Commit `1df6a8e` replaces resampling with two signals (rule in `combineRenderings`, `src/record.js`):

- **Rendering agreement.** Each receipt is read three times with greedy decoding: at its own scale (capped at about 0.5 MP), rescaled to 75%, and binarised at Otsu's threshold. A field's agreement is the share of the three transcripts that give the first one's value; an unusable transcript agrees with nothing.
- **Arithmetic.** The item lines (priced lines above the first labelled line; unit-price, barcode-led and non-money numbers skipped; discounts subtracted) plus tax must come to the total within 1%, or the items alone must (tax already in the prices). A failed cross-field check also fails it. No tax line means tax 0. No item lines or no total means *unchecked*, which is not a pass. Factor for every field on the receipt: pass 1, unchecked 0.5, fail 0.25.
- **Combined:** confidence = agreement x arithmetic factor. The reported value is the first rendering's.

The item-line reader and the "tax included" form of the cross-field check were developed on the test split's GLM-OCR transcripts only. The field parser (`recordFromLines`) did not change. The 50 validation receipts were then run once, and only aggregate counts were read from the result (`node eval/signals.mjs`); no validation miss was looked at.

`webgpu-glmocr-validation-renderings`: 50 validation receipts x 3 renderings, 2095 s. Field accuracy with no review 0.960 (8 null for an amount, 2 wrong amounts, the same counts as before). Review takes the lowest-confidence receipts first, round(share x 50) of them; receipts tied at the cut count by their expected value (`accuracyAtReviewShares` in `eval/curve.mjs`). Accuracy is over the receipts kept.

| Confidence | 0% | 5% (3 receipts) | 10% (5) | 20% (10) |
| --- | --- | --- | --- | --- |
| self-consistency, 3 samples at T 0.7 (`webgpu-glmocr-validation-50x3`) | 0.960 | 0.964 | 0.970 | 0.970 |
| **combined: rendering agreement x arithmetic** | 0.960 | 0.962 | 0.960 | 0.970 |
| rendering agreement alone | 0.960 | 0.962 | 0.963 | 0.960 |
| arithmetic alone | 0.960 | 0.964 | 0.967 | 0.975 |

**The curve does not rise.** At 20% review the combined confidence keeps 0.970: 10 receipts reviewed take out 4 of the 10 wrong fields, where 10 receipts chosen at random would take out 2 on average. That is no better than the self-consistency it replaces. Calibration got worse (ECE 0.257, from 0.057), because correct fields now carry lower confidence.

Which signal failed, and how it shows:

- **Rendering agreement failed outright.** It marked 0 of the 10 wrong fields below 1, and 62 of the 240 right ones. On 22 of the 50 receipts some field changed between renderings, and every one of those changes landed on a field the first rendering had right. 8 of the 10 errors are fields left null, and they stay null in all three renderings. A label the parser doesn't know is missed the same way however the page is drawn, so perturbing the input cannot make those errors disagree.
- **Arithmetic is a weak signal, not no signal.** It failed 3 of the 6 receipts that have a wrong field, and 9 of the 44 receipts that are entirely right (7 where items and tax don't meet the total, 2 where a cross-field check fails). It passed the other 3 receipts with wrong fields: a field left null drops out of the sum, so items + tax can still meet the total. Alone it gives the best tail (0.975 at 20%), but 9 false alarms among 44 receipts crowd the review budget.
- **Combining made it worse than arithmetic alone**, because rendering noise on correct fields pushes clean receipts into review ahead of the arithmetic failures.

Nothing was adjusted after this run.

## Blanks next to unclaimed amounts

8 of the 10 validation errors above are fields left null because the parser didn't know the line's label. A miss like that reads the same on every rendering, so rendering agreement can't see it. Commit `a19c798` changes the confidence rule (`combineRenderings`, `src/record.js`) and leaves the field parser alone: `recordFromLines` gives the same record on all 486 saved transcripts.

- **Rendering agreement no longer counts.** It is still computed and reported as `agreement`.
- **Arithmetic check: unchanged.** Factor for every field on the receipt: pass 1, unchecked 0.5, fail 0.25.
- **Unconsumed content (`unclaimedAmounts`).** An amount is a money-shaped number: digits grouped in threes, or a plain number of at least 100 that is a multiple of 100, after percentages and an `Rp` prefix are removed. Only lines from the first labelled line down count; the item lines above belong to the item-sum check. An amount is claimed when it sits on a line that filled a field, when it equals an extracted field's value (a card payment repeating the total), or, when subtotal, tax and total were all read, when it is the service charge or discount that closes subtotal ± amount + tax = total within 1%. Anything else is unclaimed.
- **Blank factor.** A null field gets 0.5 when the transcript holds an unclaimed amount, and 1 otherwise. A receipt read in full raises no flag, so the many receipts that genuinely print no subtotal, tax, cash or change keep full confidence. The 0.5 is even odds by reasoning, not a fitted value: with an unread amount on the receipt, the transcript is equally consistent with the field being absent and with it having been missed. On the test split, 6 of the 13 flagged blanks were right (0.46).
- **Combined:** confidence = arithmetic factor x blank factor. With no usable transcript every field is 0, as before.

Developed on the test split's transcripts only. The target, missed labels, came from validation's aggregate count of 8 nulls for an amount; no individual validation miss was read, before or after. Then the code was committed (`a19c798`, plus `8dcf781` for a reporting line) and the 50 validation receipts were scored once.

`webgpu-glmocr-validation-unclaimed`: the transcripts saved in `webgpu-glmocr-validation-renderings`, re-scored with `eval/rescore-renderings.mjs`. The model was not run again. The fields and the 0.960 accuracy with no review are unchanged by construction; only the review order and calibration can move. These 50 receipts have now scored two confidence rules. Full output: `signals.txt`.

| Confidence | 0% | 5% (3 receipts) | 10% (5) | 20% (10) | Wrong fields taken out at 5 / 10 / 20% | ECE | Wrong fields flagged (of 10) | Right fields flagged (of 240) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **combined: arithmetic x blank-with-unclaimed** | 0.960 | **0.968** | **0.970** | **0.976** | 2.4 / 3.2 / 5.2 | 0.186 | 8 | 66 |
| arithmetic alone | 0.960 | 0.964 | 0.967 | 0.975 | 1.5 / 2.5 / 5.0 | 0.192 | 6 | 64 |
| blank-with-unclaimed alone | 0.960 | 0.973 | 0.978 | 0.978 | 3.8 / 5.1 / 5.7 | 0.024 | 4 | 4 |
| previous: rendering agreement x arithmetic | 0.960 | 0.962 | 0.960 | 0.970 | 1.0 / 1.0 / 4.0 | 0.257 | 6 | 103 |
| random review (expected) | 0.960 | 0.960 | 0.960 | 0.960 | 0.6 / 1.0 / 2.0 | | | |

**The curve rises, a little.** At every share the combined rule takes out more wrong fields than random review (2.4 against 0.6 at 5%, 5.2 against 2.0 at 20%) and more than the rule it replaces (1.0 and 4.0). Calibration error fell from 0.257 to 0.186. Against arithmetic alone, the best rule so far, the gain is slight: 0.976 against 0.975 at 20%, 0.968 against 0.964 at 5%. With 10 wrong fields among 250, one field is 0.004, so these differences are a field or two.

Which signal carried it, and which held it back:

- **Blank-with-unclaimed works as aimed.** It flagged 4 of the 8 missed blanks and 4 of the 80 genuinely absent blanks. It flagged 4 receipts: 3 with a wrong field and 1 entirely right, so among the 44 all-right receipts, one raised a flag. Alone it gives the best curve (0.973 at 5%, 0.978 at 10%) and an ECE of 0.024.
- **Arithmetic holds the combined rule back.** It fails 8 receipts whose fields are all right. At factor 0.25, those rank ahead of a flagged blank on a receipt that passes arithmetic (0.5 x 1). So the combined rule spends review on false alarms before it reaches 2 of the 3 receipts the blank flag caught. The same factor puts 0.5 or 0.25 on every correct field of an unchecked or failed receipt, which is why combined ECE (0.186) stays far above the blank flag's (0.024). The factor values were kept as they were, as asked.
- **Blind spots, seen on test, not fixed:**
  - A missed cash amount equal to the total is read as a repeat of the total and raises no flag (test 0027).
  - A printed 0 is not an amount, so a missed `CHANGE 0` raises no flag (test 0012).
  - A missed line above the first labelled line is read as an item.

  On test, the flag caught 7 of 13 missed blanks; on validation, 4 of 8.

Nothing was adjusted after this run.

## The unclaimed-amount check alone

Commit `8b562ed` makes the unclaimed-amount check the whole confidence score: a null field gets 0.5 when the transcript holds an amount no field claimed, every other field gets 1, and every field gets 0 when there is no usable transcript. Arithmetic is still computed and reported as `arithmetic`, as rendering agreement is as `agreement`, but neither counts.

It was not measured again. The "blank-with-unclaimed alone" row above is this rule: the committed code gives the same value and confidence on all 250 fields of that run.

| Review | 0% | 5% (3 receipts) | 10% (5) | 20% (10) |
| --- | --- | --- | --- | --- |
| Accuracy on the receipts kept | 0.960 | 0.973 | 0.978 | 0.978 |
| Wrong fields taken out (of 10) | 0 | 3.8 | 5.1 | 5.7 |

ECE 0.024. It flags 4 of the 10 wrong fields and 4 of the 240 right ones. Only 4 receipts carry a flag, so past 4 receipts of review the rest are picked at random, and 6 of the 10 wrong fields keep confidence 1.

The rule was picked because it scored best on these receipts, so these are development figures and probably flatter it.

## Which numbers are held out

None of the confidence figures are. The 50 validation receipts scored two confidence rules, supplied the count of missed blanks that shaped the current one, and then decided which signal to keep. They are a development set from here on, like the 50 test receipts whose misses the parser's labels were tuned on.

- **0.960 field accuracy, no review:** measured on validation with the parser already frozen. It was held out when it was measured. The parser has since been changed by reading validation's misses ("Parser changes from the development misses" below), so any later validation figure is not held out.
- **0.973 / 0.978 / 0.978 and ECE 0.024:** development figures. Whether the check holds up on new receipts is not known.

`data/cord/holdout/` is a fresh set of 100 receipts, labelled and checked but not scored. It is to be spent once, on the cloud-baseline comparison. One field there is 0.002 of accuracy, against 0.004 on 50 receipts. It comes from the same dataset, with some of the same shops and layouts, so it tests new receipts, not a new kind of receipt. Its labelling rule and duplicate check are in `data/cord/holdout/LABELLING.md`.

### Disclosure: two holdout amounts reached the plan

Commit `cfd99fa` of `results/HOLDOUT_PLAN.md` used two amounts from holdout receipts as examples of number formatting. They named no receipt or field. The next commit, `ed396cc`, replaced them with made-up ones, but they remain in the git history. The same AI session that labelled the holdout wrote them. No model had been run on the holdout, nothing had been scored on it, and no code, parser label or prompt was changed because of them. Sessions doing the parser work and the measurement script are to leave that file's history unread.

## Parser changes from the development misses

These are development numbers, not a result. The labels and rules were written by reading the misses on the same 100 receipts that score them, so the figures say the known misses are fixed and little about new receipts.

The model was not run again. Both rows re-read saved GLM-OCR transcripts with the current `recordFromLines` (`eval/rescore-renderings.mjs` on `webgpu-glmocr-validation-unclaimed`, `eval/rescore.mjs` on `webgpu-glmocr-50x3`).

| Receipts | Before | After | Same rules, without the labels only this split shows |
| --- | --- | --- | --- |
| validation, 250 fields | 240 (0.960) | 249 (0.996) | 245 (0.980) |
| test, 250 fields | 230 (0.920) | 245 (0.980) | 236 (0.944) |

The last column is the nearest thing here to a transfer estimate: some of the gain carries from one split to the other, and the rest comes from having read that split's own misses. It is still optimistic, because both splits were read before the rules were written.

What changed, in `src/record.js`:

- **Labels.** Each one cites the receipt that prints it. Net Total, NET1 AMT, VAT and DUE rest on one receipt each.
- **Attribution.** A label takes the amount printed after it, so two fields can share a line. GRAND TOTAL outranks TOTAL, which outranks a Net Total that is not larger; the outranked one becomes the subtotal if none is printed.
- **Zero for an absent field.** None of the saved GLM-OCR or Qwen 50-receipt transcripts gave one, before or after. A test covers it.

Six wrong fields are left:

- Validation 0004 subtotal is missing from the transcript. Test 0004 change, 0014 subtotal and 0020 total are misread digits. The parser can't mend these.
- Test 0027 cash is printed as CHARGES. The receipt doesn't say whether that was cash or card, and most charge lines on these receipts are service charges, so it is left blank.
- Test 0039 total is labelled absent because the photo cuts through the amount. The model reads the half-cut line. A rule that dropped a total repeating the card payment above it fixed this field and was removed: on all 16 receipts that print a card payment and a labelled total, the two are equal, so the rule would blank correct totals.

The confidence rule is unchanged, but it has less to act on. Receipts with an unclaimed amount fell from 4 to 1 on validation and from 8 to 2 on test. None of the six wrong fields carries a flag; 2 right fields on validation and 1 on test do. The review figures above describe the old parser.

## Limitations

The unclaimed-amount check has three known blind spots. All three leave a missed field at confidence 1. None is fixed.

- **A missed cash amount equal to the total reads as a repeat.** An amount that matches an extracted value counts as claimed, so a card line repeating the total raises no flag. A missed cash line for the exact total looks the same (test 0027).
- **A missed `CHANGE 0` is not flagged.** Zero is not an amount to the check, so there is nothing unclaimed to find (test 0012).
- **A missed line above the first labelled line is read as an item.** The check only looks from the first labelled line down.

## The measurement harness, and what it says on the development receipts

**Development numbers, not a result.** Every figure in this section comes from the 100
development receipts (50 test, 50 validation), whose misses the parser was tuned on. None of it
predicts the holdout.

### What runs

- `eval/serve.mjs` + `eval/ondevice.html`: on-device batch runs for any receipt directory
  (`?dir=`), one or more rows per receipt, each saved as it finishes so a stopped run resumes. An
  engine failure saves nothing and stops the run. Both refuse `data/cord/holdout/` unless the
  server is started with `--holdout`.
- `eval/score.mjs` (logic in `eval/metrics.mjs`): one pass over any number of rows. Per-field
  accuracy, invented and blank rates, the all-blank floor, the error taxonomy (assigned by the
  script, which throws if a wrong field is left over), review curves with flagged counts and the
  "random selection, not measurement" mark, ECE, and paired gaps with the plan's 2.0-point
  verdict. Every interval is a 95% percentile bootstrap over receipts (10,000 resamples, fixed
  seed), and one set of draws serves every row, so gaps are paired. `cord-train-*` receipts are
  reported apart.
- `eval/confidence.mjs`: the same answers under each confidence signal, with paired differences.
- `eval/cloud.mjs` + `eval/cloud-config.json`: the two cloud rows, original images, frozen prompts.
  **Not run**: no provider key is set up on this machine. Its model is unset, and it refuses to
  run until one is written into the config and committed.
- `eval/rowdiff.mjs`: how many transcripts and records two rows disagree on.

Run on: the app's own Chromium was pinned to the integrated AMD GPU, so the runs used
Playwright's Chromium 160 with `--force_high_performance_gpu` (RTX 4060 laptop, WebGPU) and
`--no-sandbox`, because Chromium's sandbox couldn't start its child processes inside the tool
environment. transformers.js 4.3.2 from the CDN, GLM-OCR fp16, greedy.

**The saved transcripts don't reproduce.** The shipped path in this browser matched the
earlier `webgpu-glmocr-validation-renderings` transcripts on only 5 of 9 in a 3-receipt check:
another browser build, and possibly another transformers.js 4.x behind the `@4` CDN tag. So
every row below comes from one fresh pass. The holdout run should record the browser and library
versions it ran on.

### The resize: how much of the gap it could explain

The shipped path shrinks each receipt to about 0.5 MP through `RawImage.resize`. In the browser
that draws to a canvas and ignores the filter. The GLM processor then resizes again, to multiples
of 28, also through a canvas. Three rows, one pass, both splits:

- **canvas-0.5MP**: `extract` from `src/webgpu.js`, unchanged.
- **bicubic-0.5MP**: the original resized once, with Pillow's bicubic ported to JavaScript
  (`eval/bicubic.js`, byte-identical to Pillow 13 on 11 real receipts up to 10 MP), straight to
  the size the shipped path hands the model, so no canvas touches it.
- **full-2MP**: the same bicubic, to the processor's own size, capped at 2.0 MP. Uncapped, a 9.4 MP
  receipt becomes about 24,000 vision patches and onnxruntime-web overflows a 32-bit size
  (`SafeIntOnOverflow`, validation 0003). With the cap, 39 of 50 validation receipts reach the
  model at their own size. The largest go in at 2 MP, against 0.5 MP shipped.

A control row (`dev-smoke-canvas-check`) read the shipped canvas resize through the harness's own
model call and gave the shipped transcript exactly, so the rows differ only in their input image.

| 100 receipts, 500 fields | Accuracy | Wrong fields |
| --- | --- | --- |
| canvas-0.5MP (shipped) | 98.8 [97.8, 99.6] | 6 |
| bicubic-0.5MP | 99.0 [98.0, 99.8] | 5 |
| full-2MP | 98.8 [97.6, 99.8] | 6 |
| all blank (floor) | 33.0 [29.0, 37.0] | 335 |

Paired gaps: bicubic minus canvas **+0.2 points [−0.4, +0.8]**; 2 MP minus canvas **0.0 [−1.2,
+1.0]**.

The resize changes what the model reads, but not how much of it is right. Against the shipped
row, bicubic changed 26 of 100 transcripts and 2 MP changed 54. The records moved on 3 and 5 test
receipts and on no validation receipt. Each change fixed one field and broke another:
- Bicubic fixed a misread total (test 0020) and a missed change (0034), but read the half-cut card
  line on 0039 as an invented total.
- 2 MP fixed 0014, 0020 and 0034, but misread 0013's tax and lost 0036's change.

**So on these receipts the resize explains none of any gap to the cloud, to within about a point
either way.** If the cloud row beats the on-device row on the holdout, this says to look
elsewhere: the model, or label coverage. The intervals are wide, though, because these are 100
receipts with 5 or 6 errors each, and the parser's labels were tuned on them. The shipped resize
was left as it is.

### Confidence: which signal earns a place

The answers are fixed and only the review order changes. The shipped row has three renderings
per receipt. Four signals:
- **committed**: the unclaimed-amount rule.
- **agreement**: across the three renderings.
- **committed x agreement**: the two multiplied.
- **committed, agreement breaks ties**: added after the first three were measured, so a
  post-hoc candidate.

Two error populations from the same fresh transcripts:
- **Today's parser**: 6 wrong fields in 500, all transcript failures.
- **The parser before the label work** (commit 53d6fe7): 29 wrong fields, mostly missed labels.
  That is the kind of error the holdout is likely to bring back, since labels drawn from one
  split covered only 236 to 245 of the other's 250 fields.

| Signal | Receipts flagged | Wrong flagged | Right flagged | ECE | Wrong taken out at 5 / 10 / 20% review |
| --- | --- | --- | --- | --- | --- |
| **Today's parser, 6 wrong** | | | | | |
| committed | 4 | 1 of 6 | 8 of 494 | 0.022 [0.006, 0.047] | 2.0* / 2.3* / 2.7* |
| agreement | 47 | 5 of 6 | 171 | 0.128 [0.095, 0.163] | 1.5 / 3.3 / 4.5 |
| committed x agreement | 47 | 5 of 6 | 173 | 0.131 | 1.5 / 3.3 / 4.4 |
| committed, agreement breaks ties | 47 | 5 of 6 | 173 | 0.022 | 2.2 / 3.3 / 4.4 |
| random review | | | | | 0.3 / 0.6 / 1.2 |
| **Old parser, 29 wrong** | | | | | |
| committed | 12 | 11 of 29 | 15 of 471 | 0.047 [0.024, 0.079] | 5.5 / 12.3 / 16.3* |
| agreement | 52 | 11 of 29 | 167 | 0.152 | 3.1 / 6.9 / 11.1 |
| committed x agreement | 56 | 18 of 29 | 174 | 0.143 | 3.4 / 7.7 / 17.8 |
| committed, agreement breaks ties | 56 | 18 of 29 | 174 | 0.047 | 6.4 / 12.7 / 18.6 |
| random review | | | | | 1.5 / 2.9 / 5.8 |

\* past the committed rule's flagged receipts: random selection, not measurement.

Paired differences from the committed rule, wrong fields taken out at 5 / 10 / 20%
(`results/dev-resize-pooled/confidence.md` and `old-parser-53d6fe7/confidence.md`):

| | Today's parser | Old parser |
| --- | --- | --- |
| agreement | −0.6 [−2.0, 1.5] / 1.0 [−1.3, 3.2] / 1.8 [0.0, 4.2] | −2.4 [−4.9, −0.3] / −5.3 [−9.4, −0.5] / −5.2 [−12.8, 1.5] |
| committed x agreement | −0.6 / 1.0 / 1.7 [0.0, 4.2] | −2.0 [−4.3, −0.1] / −4.6 [−8.1, 0.4] / 1.6 [−6.5, 4.7] |
| committed, agreement breaks ties | 0.2 [−0.1, 1.4] / 1.1 [−0.2, 3.0] / 1.7 [0.0, 4.2] | 0.9 [−0.5, 2.4] / 0.4 [−0.2, 2.4] / 2.3 [−0.3, 4.8] |

What this says:

- **The brief's premise was right in part.** Today's errors are transcript failures, and rendering
  agreement does see them: it flags 5 of the 6, and the committed rule flags 1. On validation
  0004, the 75% rendering transcribed the `ITEMS:1 41,000` line that the main rendering dropped.
- **The committed rule alone barely works on today's errors.** It flags 4 of 100 receipts, so
  from 5% review on it is choosing at random. Its ECE of 0.022 looks good only because it
  almost never claims doubt.
- **Agreement alone, and the product, should not ship.** On missed labels, agreement does
  significantly worse than the committed rule at 5% and 10% review. The product inherits that:
  agreement's many 1/3 flags push the committed rule's 0.5 flags back in the queue. Both also
  give up calibration: fields at agreement 1/3 are right about 89% of the time, not 33%. (The
  product's shortfall is significant at 5% review; at 10% its interval just reaches zero.)
- **The tie-break combination is never worse than the committed rule on either population,** and
  better where the committed rule runs out (+1.7 [0.0, 4.2] at 20% today). It keeps the committed
  rule's calibration. Agreement only reorders receipts the committed rule leaves tied, and moves
  a confidence by at most 0.001.
- **What it costs:** three renderings per receipt instead of one (about 10 s against 3.5 s on the
  RTX 4060), and agreement still flags half of all receipts as "not certain", so review past the
  committed flags is spent on a weak signal. That is better than random, not a precise one.

**Recommendation:** keep the committed rule as the confidence that decides what a reader sees, and
add agreement as its tie-break. That rule was chosen after seeing these numbers, on the receipts
that also tuned the parser, so it is not adopted in `src/record.js` here. Until someone adopts it,
the holdout run reports both: the committed rule as the primary curve, and
`--signal "committed, agreement breaks ties"` as a secondary curve, labelled as chosen on
development data (`results/HOLDOUT_PLAN.md`).

### Taxonomy on development errors

On today's parser, the 6 wrong fields are:
- 2 wrong values: misread digits (test 0004, 0020).
- 1 copied value: a misread subtotal equal to the total (test 0014).
- 2 missed labels: `CHARGES`, left out on purpose (test 0027), and `Kembali` transcribed as
  `Kembal1` (test 0034, the one error the committed rule flags).
- 1 ambiguous: validation 0004, whose subtotal amount survives only as the one item's price.

In the 30 errors the old parser makes on the saved transcripts, I checked every category against
its transcript by hand. 28 were right and 2 landed in the ambiguous bucket. One of those 2 is
truly a missed label and the other truly never transcribed, so the bucket is reported apart
rather than guessed.

On test 0039, every printed amount in gold is absent. The shipped row's transcript there is
unusable, and it still scores 5 of 5. That follows the plan ("an unusable answer counts as all
blank"), and it is worth knowing when reading the unusable count.

### Still weak or unchecked

- **The cloud rows are untested against a real API.** The request format follows Google's current
  docs, but per-part `mediaResolution` on v1beta is unverified. Run one development receipt first.
- **The 2 MP cap is not "no downscale"** for the 11 largest validation receipts.
- **transformers.js is now pinned to 4.3.2** (`src/webgpu.js`), the version the floating `@4` tag
  served for these runs. The two CDN bundles are byte-identical, and 8 test receipts re-read with
  the pin gave all 24 transcripts back exactly (2026-12-25). The model weights still load from the
  repository's default branch, unchanged since March 2026 (`aea46198`).
- **Each confidence comparison rests on 6 or 29 errors.** The paired intervals touch zero at most
  shares.

## Cloud baselines on the development receipts (2026-12-25)

Development numbers, not results. The 100 development receipts are public CORD receipts the
cloud models may have seen in training, and the plan's judgement calls were made on them.
Both baselines were named in `HOLDOUT_PLAN.md` (amendment of 2026-12-25) and committed before
either ran. Both use the frozen prompts in `eval/cloud-config.json`, the original image files,
and `eval/score.mjs` with 10,000 receipt-level bootstrap resamples; each is scored together with
the on-device row (`results/dev-resize-pooled/shipped`, the canvas row above) and nothing else.

### Headline: Gemini 3.5 Flash Lite (`results/dev-cloud-gemini/`)

`gemini-3.5-flash-lite`, Gemini API v1beta, free tier on a project with no billing (limits read
in AI Studio: 15 requests a minute, 250K tokens a minute, 500 requests a day). Chosen because
nothing may be paid for, not because it scored best. Temperature 0, `MEDIA_RESOLUTION_HIGH`
(1,080 image tokens on an 864×1296 receipt, checked with countTokens), 0 thinking tokens used.
200 answers took 217 requests: 17 requests failed (timeout, HTTP 429 or 5xx; the runner keeps
no record of which) and were sent again. No answer was retried.

| Row | All fields | Wrong fields | Unusable receipts |
| --- | --- | --- | --- |
| on-device (canvas, shipped) | 98.8 [97.8, 99.6] | 6 | 1 |
| Gemini, image and schema, JSON (row 1, headline) | 98.6 [97.6, 99.6] | 7 | 0 |
| Gemini transcript, read by `recordFromLines` (row 2) | 96.0 [92.6, 98.8] | 20 | 1 |
| all blank (floor) | 33.0 [29.0, 37.0] | 335 | 0 |

- **Gap, row 1 minus on-device: −0.2 points [−1.4, 1.0]**, paired. Read as the amendment
  says: on these receipts on-device is level with a free budget-tier cloud model. That is not a
  frontier comparison and says nothing about the best cloud models.
- Row 1's seven wrong fields: four blanks where gold has a value (subtotal on validation 0004,
  0047 and test 0036; cash on test 0027), one invented subtotal (validation 0016), cash 30,000
  for 50,000 (test 0049), and total 6,300,000 for 63,000 (test 0047, the printed decimals kept
  as digits against the prompt's rule; not repaired, as the plan says).
- Row 2 minus on-device: −2.8 points [−6.0, 0.0]. Most of row 2's errors are labels the parser
  does not know (8 missed labels), as the plan expected, and one transcript (validation 0020)
  has every label but no amounts.

### Secondary, non-reproducible: a second cloud model through its maker's command-line tool (`results/dev-cloud-second-model/`)

Not the headline and not a frontier comparison: a mid-tier model behind an agent
harness with its own system prompt, no temperature control and no JSON mode; and its maker's
AI assistant wrote the holdout labels. Exactly what ran, once per receipt and row, from an empty temporary folder,
with the user message (the frozen prompt, then the original image as base64) on stdin:

    model-cli -p --model second-cloud-model --tools "" --strict-mcp-config --setting-sources "" --disable-slash-commands --no-session-persistence --input-format stream-json --output-format stream-json --verbose

The tool's version was the same throughout; every answer was served by the model asked for, in one turn, with no
tools or MCP servers (the runner refuses otherwise). The session's own prompt is about 4.2K
tokens; asked, the model said it holds no user-level instructions, which was not otherwise
checked. For images under
the API's visual-token cap the input tokens match full size; for larger ones they can't show
who shrank them, and the command-line tool was later found to accept an image over the API's size limit,
so it must shrink or recompress some itself (corrected 2026-12-25). 200 calls cost about $2.9 at list price,
covered by the Pro subscription (extra usage off): the 5-hour window went from 11% to 17%
(this session's own work included) and the weekly window stayed at 24%.

| Row | All fields | Wrong fields |
| --- | --- | --- |
| on-device (canvas, shipped) | 98.8 [97.8, 99.6] | 6 |
| Second model, image and schema, JSON | 99.0 [98.0, 99.8] | 5 |
| Second model transcript, read by `recordFromLines` | 99.0 [97.8, 99.8] | 5 |

Paired differences from on-device are +0.2 [−0.8, 1.2] for both rows; no 2.0-point verdict is
drawn from them. Its JSON row shares three of Gemini's misses (validation 0004 and 0016, test
0027) and adds two invented values: a subtotal on validation 0038, and a total on test 0039,
which prints none (that is the receipt whose on-device transcript was unusable).

### What this does and doesn't show

- Neither cloud model's JSON row is ahead of the on-device row by more than a fraction of a
  point on these receipts, and each of those paired intervals spans zero. 6 or 7 wrong fields in 500 is far too few to rank
  them.
- The misses the cloud models share with each other are mostly the plan's judgement calls
  (which line is a subtotal, what counts as cash), not reading errors.
- Not checked: whether either model saw these public receipts in training; how Gemini behaves at
  its advised temperature of 1.0 (the frozen 0 was kept); a second Gemini run's agreement with
  this one; the second model's row's exact system prompt.
