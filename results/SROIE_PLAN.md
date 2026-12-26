# Measurement plan: SROIE

Written on 2026-12-25, before any SROIE receipt, label or transcript was looked at. Known at this
point: the file's columns, the row counts, and the counts `data/split_sroie.py` prints.

## Why, and what it can't do

The CORD holdout is spent, and the parser's labels were listed from CORD receipts. SROIE (ICDAR
2019) is a different country and layout family, so it tests whether the parser reads receipts it
wasn't written from.

**It tests one field in five.** SROIE labels company, date, address and total. Only `total`
is a field we extract. On the CORD holdout, 6 of the 32 errors were totals; the other 26 were
subtotal, tax, cash and change, which SROIE can't score. So SROIE can answer "does reading the
total generalise?", and can't answer "did the parser work close the gap?".

## Source

- `rth/sroie-2019-v2` on Hugging Face, revision `ede4bd3`: 626 + 347 = 973 receipts, a public copy
  with most duplicates removed. sha256 begins `b03df42c` (train) and `695057e8` (test).
- Licence: other mirrors say CC-BY-4.0 and cite the organisers' download page, which needs a login.
  The public pages and the competition paper state none, so this wasn't confirmed at the source.
  Images are not committed; `data/prepare_sroie.py` rewrites them from the download.

## The split

By shop, in `data/split_sroie.py`, committed as `data/sroie/split.json`. SROIE's own train/test
split isn't used: the same shops may be in both, which would hide the failure that sank the CORD
development score, labels learned from the shops being scored.

- Shops are SROIE's company names, joined when at least 85% alike or when they share an image.
  A misspelling beyond that could still put one shop on both sides.
- 15 repeated images are dropped. A shop gives at most 5 receipts to its part; the rest go to that
  part's `spare`, because one shop has dozens and would swamp the score.
- Shops are ordered by a hash and dealt out until each part is full.

| Part | Receipts | Shops | Use |
| --- | --- | --- | --- |
| holdout | 250 | 146 | scored once |
| spare-holdout | 178 | 8 | never opened before the holdout run: same shops as the holdout |
| dev-1 | 100 | 50 | iterate |
| dev-2 | 100 | 58 | iterate, after dev-1 |
| dev-3 | 77 | 41 | iterate, after dev-2 |
| spare-dev-1, -2, -3 | 253 | 15 | free to read, not scored |

**Development comes in batches so that it can tell the truth.** The first score on a batch, before
any of its receipts is read, is an honest estimate on unseen shops. Any later score on that batch
is a fit. Both are reported, and only the first is quoted as performance.

## The mapping

| Ours | SROIE | Scored |
| --- | --- | --- |
| total | total | yes |
| subtotal, tax, cash, change | none | no. No figure is given for them |
| none | company, date, address | no. We don't extract them |

- **Amounts are compared to the sen.** Our record drops decimals, a rule made for whole rupiah. On
  a ringgit receipt "9.05" would become 9, and scoring that as right would hide a real loss.
  Primary: the printed text of the amount the parser chose equals the label to the sen. Beside it:
  whole units, which is what the page shows today.
- **Labels are used as published.** A label that looks wrong is counted against us and listed, not
  corrected. A label with no digit in it is left out and counted.
- A receipt may print several totals (before and after rounding, with and without GST). SROIE's
  label picks one by a rule it doesn't document. Ours is LABELLING.md's: the first total, a grand
  total over a total. A disagreement is counted as an error.

## What isn't comparable with CORD

- One field against five. SROIE's figure may only be set beside CORD's *total* figure, and even
  then receipts, currency and labelling differ. No gap between the two is computed.
- Every SROIE receipt has a total, so blanks are always wrong and nothing measures invention.
- **The confidence rule is close to blind here.** It counts an unread amount only when it is
  grouped in thousands or a round hundred, so "12.50" never raises a flag. It isn't changed; the
  number of flags is reported and no review curve is drawn.
- No cloud model is run, so there is no gap to a cloud model on SROIE.

## The held-out run

- Rows: the page as shipped with the final parser; the parser as it was before this work (commit
  `f4a4a5d`) on the same transcripts; the floor, which takes the largest amount in the transcript.
- 95% intervals from 10,000 resamples of whole shops. The two parsers are compared in whole units,
  paired, since the earlier one kept no decimals. No parser is called better if that interval
  contains zero.
- `eval/score-sroie.mjs`, with `--holdout`.

## The promise

- The held-out part is scored once, when building is finished, and only when asked for. It isn't
  scored in the session that wrote this.
- Until then nobody opens its images, labels or transcripts, or those of `spare-holdout`. The
  scripts refuse both without `--holdout`. The downloaded files hold every part, so they are read
  only through those scripts.
- No individual held-out error is looked at until every number is committed.
- Nothing is changed after the run, and nothing is re-run. If a check fails, stop and report it.
- The final parser is committed before the run, and its commit is named in the report.
- The result is published as it stands, with the number in the first line.

## Expected, before looking

The first score on dev-1 will be poor. The parser strips "Rp" from an amount and knows no other
currency, so "RM9.05" is likely misread. The model's answer is also capped at 512 tokens, which a
long receipt may exceed before its total.

## Amendment (2026-12-25, after dev-1 and dev-2, before anything held out was opened)

- **Which total we read.** The mapping above says "the first total, a grand total over a total".
  The parser now also moves from that total to a printed one that cash - change, or the rounding
  line, supports. This was decided on dev-1, whose labels mostly give the amount as paid.
- **State of the parts.** dev-1 and dev-2 have been read. dev-3, the spares and both holdout parts
  have not been written out or opened.
- **Development batches use one reading per receipt** (`canvas1`). The held-out run uses the page as
  shipped.
- **The parser is not declared final.** Whoever asks for the held-out run names the commit.

## Amendment 2 (2026-12-26, before dev-3 was written out or opened)

Written with two changes made on dev-1 and dev-2, both already read. The numbers are in `results/README.md`.

- **Token cap 512 to 768** (`MAX_NEW_TOKENS`). 512 cut 23 of 200 transcripts short, 9 of them with a wrong
  total. The longest that ended on its own took 716 tokens; higher only lengthens a loop.
- **Confidence** now also asks whether the receipt supports the total (`totalEvidence` in
  `src/record.js`). This replaces the statement above that the confidence rule isn't changed.
- **How dev-3 is judged**, fixed now. One `canvas1` reading per receipt, on the NVIDIA GPU like dev-1 and
  dev-2, scored once before any receipt, label or transcript is read:
  - totals right to the sen, with the shop interval;
  - wrong totals caught at 20% review, this rule against the one in `e6de865`, paired over shops;
  - the cap's gain: the same transcripts cut back to their first 512 tokens. On dev-1 and dev-2, 29 of 29
    longer readings began with exactly the shorter one.
- Nothing is changed between that score and its commit. The holdout and `spare-holdout` stay unopened.

## Amendment 3 (2026-12-26, after dev-3, before anything held out was opened)

**The confidence rule the holdout will be scored with.** A receipt's confidence is its lowest field's.

| | Rule until `e6de865` | Rule now (`combineRenderings`, `totalEvidence`) |
| --- | --- | --- |
| Field left blank while an amount on the receipt is unread | 0.5 | 0.5, unchanged |
| Total that nothing else on the receipt supports | 1 | 0.5 |
| No total read, or cash - change gives another amount | 1 | 0.25 for the total, and for cash and change if read |
| No usable transcript | 0 | 0, unchanged |

- Support is cash - change, the subtotal, subtotal + tax, or the same amount printed on a second line, within 5 sen.
- It was **built and chosen on SROIE dev-1 and dev-2**. On dev-3, unread until it was scored, it caught
  7.0 of 12 wrong totals at 20% review, against 2.0 for the rule before.
- **On CORD development it is not a clear gain.** It flags 18 of 100 receipts instead of 3, and catches
  more wrong fields on two of three sets of readings and fewer on the third.

**One parser change after dev-3.** A company registration number (`123456-W`) is never an amount, and no word
on its line is a label. It came from two dev-3 receipts. dev-3's first look stands as published.
Its other errors were left alone on purpose.

**The held-out run, completing what is written above:**
- The page's three readings per receipt, on the RTX 4060. Fields and confidence come from the first.
- Beside the totals: wrong totals caught at 20% review, against the rule in `e6de865`, paired over
  shops. This replaces "no review curve is drawn".
- The parser commit is the one that adds this amendment.
