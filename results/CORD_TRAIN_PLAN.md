# Measurement plan: unused CORD training receipts

Written on 2026-12-26, before any of these receipts was read by the model, scored or looked at.

## The question

The parser changed after the CORD holdout run: general rules, more labels, a higher token cap, the
registration-number fix and a new confidence rule. The CORD holdout is spent and SROIE labels only totals, so
nothing shows what those changes did to subtotal, tax, cash and change. This measures it.

**It can show whether the work helped, not whether it generalises.** These receipts come from the same
collection, and often the same shops, as the ones the parser was written from. It isn't a held-out result.

## Which receipts were already used

CORD's training split has 800. `data/split_cord_train.py` leaves out 196 of them; `data/cord/train_split.json`
gives the reason for each.

| Left out | Receipts | How it was identified |
| --- | --- | --- |
| 0-29 | 30 | 0-5 are in the CORD holdout (`data/prepare_holdout.py`). 0-29 were loaded by an earlier session's duplicate check, found in that session's log. The committed files name only 0-5 |
| match a test or validation receipt | 63 | either test of `data/find_duplicates.py`: image hash distance 50 or less, or the same printed prices in CORD's annotation |
| match a receipt left out above | 13 | the same tests, among training receipts |
| repeats of a kept receipt | 90 | the same tests; one of each group is kept |

- **The split was not as unused as assumed.** The earlier log already showed `cord-train-0006` one bit from a holdout
  image and `cord-train-0015` identical to a development image.
- The match against test and validation covers all 200, holdout included. It ran on the downloaded dataset inside the
  script, which prints counts only. `data/cord/holdout/` was not opened.
- Evidence for "unused" is the repository's history, the image folders and this machine's session logs. Use
  outside those would not show. A second photo of a receipt whose annotation also differs would be missed.
- GLM-OCR may have been trained on CORD. That would lift both parsers alike.

## The split

The 604 left are ordered by a hash of their id. The first 300 are the development part (`train-dev`), the other
304 are held out. The held-out part is not written to disk, read, or scored here.

**Why 300.** One reading takes about 4 seconds on CORD, so 300 take about 25 minutes of the two hours available. Using
all 604 would also fit, but would leave nothing to test a later change on.

## What is measured

- **One reading per receipt** (`canvas1`) on the RTX 4060. Fields and confidence come from the page's first
  reading, which `canvas1` reproduces.
- **Two parsers on the same transcripts:** the current one (`src/record.js` as in `bdf9704`) and the one at the CORD
  holdout run (`2ff0847`). Its cap was 512 tokens, so any transcript longer than that is cut back for it.
- **Primary: accuracy over all five fields, and the paired gap**, from 10,000 resamples of receipts, by
  `eval/score.mjs`'s `report`. `eval/score-cord-train.mjs` calls it, because `score.mjs` gives training receipts no gap.
- Each field apart. Fields right before and wrong now are counted, as well as the net.
- **Confidence:** wrong fields caught when the least trusted 20% of receipts are reviewed, new rule against the rule at the
  holdout run, both on the current parser's fields. **The new rule earns its place on CORD only if the paired 95%
  interval of that difference is above zero.** False flags are reported beside it.
- **Labels are CORD's own annotations, unchecked.** On the 100 development receipts, a check against the images found 3
  annotation errors in 500 fields. Every label error counts against both parsers.
- After the score is committed, the fields where the two parsers differ are looked at on the image. That is reported as
  after the fact and doesn't change the score.
- Nothing in the parser, the confidence rule or the prompts is changed.
