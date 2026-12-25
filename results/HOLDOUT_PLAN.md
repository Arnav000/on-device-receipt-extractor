# Measurement plan: the one holdout run

## Before anything runs

1. Finish developing first. The holdout is spent once, so everything you still intend to
   build — the three blind spots, any parser work, any change to the confidence rule —
   happens before this run and is measured against the 50 development receipts, which
   are free to use now. You are ready for this run when you have decided you are done
   building, and not before.

   The parser work and the measurement script are done in sessions that have never opened
   `data/cord/holdout/`: not `gold.jsonl`, not the images, not `LABELLING.md` or
   `label_check.md`. The session that labelled the holdout does neither. Repository-wide
   searches leave that folder out, because `gold.jsonl` would turn up in the results. The
   script is tested on the development receipts and first reads the holdout in the run.

2. Commit this plan to the repository before the run. A measurement plan written down
   before the numbers exist is what makes the numbers worth anything.

3. Split the holdout. The 94 receipts from CORD's test and validation halves are the
   headline set. The 6 from the train split are reported separately and never counted in
   a headline number, because the model may have been trained on them.

## What the run measures, in one pass

- Field accuracy at 0% review on the 94, with a 95% interval from a bootstrap that
  resamples receipts rather than fields, since fields on one receipt are not independent.
- The review curve: accuracy on what remains at 0%, 5%, 10%, 20% and 50% review, with
  the same interval at each point.
- How many receipts and fields were flagged, printed with the curve. Confidence is only 0,
  0.5 or 1, so once the flagged receipts are used up, review is choosing at random among
  receipts it can't tell apart. Every share past that point is marked "random selection, not
  measurement". `accuracyAtReviewShares` already reports the average over such ties, so
  those points are an expected value and not the luck of one ordering. On validation 4 of 50
  receipts were flagged. At that rate about 8 of 94 would be, and the 10%, 20% and 50%
  points would all be marked.
- The same curve with review chosen at random, as the floor.
- Calibration: a reliability diagram and the expected calibration error.
- Counts: wrong fields flagged, right fields falsely flagged.
- Accuracy for each of the five fields separately, so the weakest one is visible.
- An error taxonomy over every wrong field, for all three systems. The script assigns each
  one, taking the first line that fits:

  | Category | Test |
  | --- | --- |
  | unusable answer | no field could be read from the transcript, or the JSON didn't parse |
  | invented value | the receipt prints no such field and the system gave an amount. Split into the three kinds below |
  | missed label | left blank, and the right amount is in the transcript on a line that filled no field |
  | never transcribed | left blank, and the right amount is on no such line |
  | blank, no transcript | left blank by the JSON row, which has no transcript to check |
  | copied value | the amount given belongs to another field on the receipt |
  | wrong value | any other amount |

- Invented values are split by whether a reviewer could trace them to a printed line:
  - **zero**: the system gave 0. Counted apart, because a 0 can be matched almost anywhere.
  - **misattributed**: the amount is on a line of at least one transcript of that receipt, from
    the on-device model or from row 2, but it isn't this field's.
  - **not found in any transcript**: no transcript has it. It may be fabricated, or it may be a
    misread digit. The JSON row has no transcript of its own and the labels cover five fields,
    so the script can't tell which, and the write-up doesn't call these fabricated.
- Invented values as a rate, over the fields the receipts don't print, beside the rate of
  blanks over the fields they do print. A system that leaves everything blank invents
  nothing, so the first rate means little without the second.

  **Expected, written before the run:** the JSON row invents more than the line-reading
  parser. Qwen3-VL-2B filled 79 of 80 absent fields across four JSON prompts, on every one of
  the 12 receipts, and 0 of 20 when it transcribed. That is one small model, and a frontier
  model may not do it. The parser can also invent: it needs a labelled line, but it can take
  the wrong one. On test 0039 it read a card line, `TOTAL MAR : 3,113,800`, as the total. That
  is 1 of 165 absent fields on the development receipts.
- The same table for the 6 train-split receipts, kept apart.

## The cloud baseline, in the same pass

- One frontier model, not from the maker of the AI assistant that wrote the holdout labels, run two ways on the same images and scored by the same script.
  Nothing in the scoring may differ.

  | Row | What the cloud model does | What reads the fields | Question it answers |
  | --- | --- | --- | --- |
  | 1, the headline | gets the image and the schema, answers as JSON | the model itself | What would someone get by using a cloud model instead of this system? |
  | 2 | transcribes the receipt | our `recordFromLines` | How much of the gap is reading the image, with the parser held fixed? |

- **Row 1 decides the claim.** The 2-point rule below compares the on-device model with row 1
  only, whichever row turns out kinder.
- **Row 1's prompt states the conventions a reader would recognise as conventions**: card
  payments are not cash, service charge is not tax, decimals are dropped, a field the receipt
  doesn't print is null, nothing is computed. It leaves out the judgement calls that decide
  what counts as right, such as which unusual label belongs to which field, and the write-up
  says it does. The schema alone says little of this. Our parser has the rule built in, so without it the
  cloud model would lose points for not knowing our conventions. On the development sets, 16
  of 50 test and 12 of 50 validation receipts touch at least one of them.
- **Both prompts are written and frozen on the development receipts**, and committed with the
  model's name and settings before the run. They are not changed after it. The holdout's own
  notes are not used to write them.
- **Row 1 has no confidence score, so it has no review curve.** It is compared at 0% review.
  Row 2 goes through the same unclaimed-amount check, so it gets a curve.
- **Row 2 holds the parser's label coverage fixed**, so it compares transcripts. It isn't
  transcript quality alone, because the cloud model also gets larger images (below).
- **Row 2 understates the gap**, and the write-up says so. Both sides share the parser, so a
  label it doesn't know is lost for both, however well the cloud model reads. The parser's
  labels were also chosen by reading misses on GLM-OCR transcripts, but that is the smaller
  effect: those labels are the receipts' own wording. They also helped on validation, which
  they were not chosen from (0.928 to 0.960).
- **A scoring bug is fixed before the run.** `normalizeAmount`, which every row shares, treats a JSON number
  differently from printed text: 1234.56 becomes 1235 as a number and 1234 as text, and
  -1500 keeps its minus as a number and loses it as text. Only row 1
  answers in numbers, so only its score would move. The fix is tested on development data.
- **Bad answers are not retried.** An answer that can't be parsed counts as all blank, as an
  unusable on-device transcript does. Only a failed request (timeout, rate limit, server
  error) is sent again.
- **The cloud model gets the original images.** The on-device path shrinks anything over
  about 0.5 megapixels, which is 72 of the 100 development receipts. That loss is recorded as
  a cost of running on-device. If the provider shrinks images itself, its limit is recorded.
- Keep the all-blank floor in the table so a reader sees what both models are beating.
- These are public CORD receipts, so a free API tier is fine for this. It would not be
  fine for a real person's documents, and the write-up should say that is exactly why
  the on-device path exists.
- CORD's test and validation halves are public too, so the cloud model may have seen them.
  That can't be checked, and the write-up says so.

## Decide what the result means before you see it

- The gap is row 1's field accuracy minus the on-device model's, at 0% review on the 94. Its
  95% interval comes from a paired bootstrap: each resample draws the same receipts for both.
- If the gap is 2.0 points or less, the claim is that on-device extraction is competitive
  and the review curve is what makes it usable.
- If the interval includes 2.0, the write-up adds that 94 receipts can't settle which side of
  the line it falls on. This is likely. With errors like validation's, a true 2-point gap
  has an interval of about 0.9 to 3.3 points even if the cloud model adds no errors of its own.
- If it is further behind, the claim is that on-device costs that many points and the
  curve shows how much human review buys back. That number goes in the first line of the
  write-up either way.
- If the review curve is flat on the holdout, that is the result and it is published as
  it stands.

## Rules for the run

- Run once. If a bug turns up during it, stop, fix it, and record in the README that the
  holdout was read twice and why. Never re-run quietly.
- Do not look at individual holdout errors until every number above is committed.
- Change nothing after the run.

## Not in the claim

- The Chrome built-in path has never been run against its model. It is left out of the claim,
  and the write-up says it is unmeasured.

## Amendments before the run (harness build, written on development receipts only)

The scorer is `eval/score.mjs` (shared logic in `eval/metrics.mjs`). These changes to the plan
above were made while building it, before any holdout number exists. Each was decided on the
development receipts.

- **Taxonomy, three refinements.** Each wrong field still gets exactly one category, and the
  script throws if one is left over.
  - *Missed label* also counts the right amount on a line that filled a *wrong* field: "SUB.
    TOTAL 132,636" read as the total (test 0029) left the subtotal blank, and under the wording
    above that would be "never transcribed" although the line was transcribed.
  - Above the first line the parser recognises, a line carrying the right amount is a missed
    label only when that amount totals the lines above it (an unknown subtotal label such as
    `ITEMS:1 40,000`). Otherwise it is counted as **missed label or item line (ambiguous)**: on a
    one-item receipt the item's own price equals the subtotal (validation 0004), and the
    transcript can't say which it is. On 30 development errors checked by hand, 28 categories
    were right and 2 fell in this bucket, one of each kind.
  - Every wrong *amount* (not a blank) also gets a trace: zero, another field's amount, on a line
    of some transcript, or in no transcript. This extends "misattributed" and "not found in any
    transcript" beyond invented values.
  - Known looseness: a gold 0 matches any printed 0, so a blank change of 0 is a missed label if
    any line prints 0.
- **Which transcripts count as "any transcript"** is every transcript of the receipt from every
  row scored in the same call. Score the on-device row, both cloud rows and nothing else
  together, as the plan intends; the report names the rows it searched.
- **JSON answers, frozen before any cloud run:** one surrounding code fence is removed; a bare
  number grouped with dots (`"total": 50.000`) is read as the text `50.000`, as printed; a field
  whose value is an array or object counts as blank. Nothing else is repaired.
- **Cloud prompts** are frozen in `eval/cloud-config.json`. Its model is deliberately unset: no
  provider key existed when the harness was built, so the model is chosen, written there and
  committed before the first cloud request, and `eval/cloud.mjs` refuses to run until then.
  Each saved answer records the model, settings and a hash of the prompt. A 200 response whose
  body can't be read counts as a failed request and is retried.
- **Gap verdict** follows "Decide what the result means" above: the point estimate decides,
  and an interval containing 2.0 adds that 94 receipts can't settle it.
- **Train split by id.** Holdout ids are `cord-<split>-NNNN` (`data/prepare_holdout.py`); the
  scorer keeps `cord-train-*` apart and, with `--holdout`, stops unless the split is 94 + 6.
- **Guards.** `eval/serve.mjs`, `eval/score.mjs` and `eval/confidence.mjs` refuse
  `data/cord/holdout/` (any case, trailing dots, relative detours) unless started with
  `--holdout`.
- **Confidence, two curves.** The primary review curve, calibration and flag counts use the
  shipped rule (`--signal committed`, the default). A second curve uses
  `--signal "committed, agreement breaks ties"`: the shipped order, with rendering agreement
  only breaking its ties. It was chosen after measuring four signals on the development receipts
  (`results/README.md`, "Confidence: which signal earns a place"), and is reported as a
  development-chosen secondary, never as the headline. If `src/record.js` adopts it before the
  run, it becomes the primary, and this line is changed in the same commit.

## Amendment before the cloud runs (2026-12-25, before any development cloud score)

Written after asking the Gemini API which models it offers, reading the key's rate limits in
AI Studio, sending one development receipt (validation 0000) through `eval/cloud.mjs` to check
that both rows parse, and two text-only probes of the command-line tool to resolve its model name and
check that the session has no tools. No other cloud answer existed when this was written.

- **The headline cloud model is `gemini-3.5-flash-lite`** (served version `3.5-flash-lite-07-2026`),
  Gemini API v1beta, on a free-tier project with no billing account. Its free limits, read in
  AI Studio on 2026-12-25: 15 requests a minute, 250K input tokens a minute, 500 requests a day.
  A run takes 200 requests (100 receipts, two rows).
- **It was chosen because nothing may be paid for, not because it scored best.** It is the
  newest Gemini model whose free daily limit carries 200 requests; the free Flash and Pro models
  allow 20 or 0 a day. It was picked before it had any development score. Gemma 4 31B also fits
  the free limits and was not tried, because picking between them on development scores is the
  selection this plan forbids.
- **This is a budget tier, not the "one frontier model" the plan first named.** Its settings are
  the ones frozen before the model was chosen: temperature 0 (Google advises 1.0 for its newer
  models; the frozen value stays), `MEDIA_RESOLUTION_HIGH` per image (measured with countTokens
  as 1,080 image tokens for an 864×1296 receipt, the same as the default; 260 at low, 2,166 at
  ultra-high), thinking at the model's default with thought parts dropped.
- **How to read the 2.0-point threshold now.** The rule itself is unchanged and is applied to
  row 1 with this model. Its meaning is lopsided:
  - Within 2.0 points of Flash-Lite means on-device is competitive with a free budget-tier cloud
    model. The write-up says exactly that, and never calls it a frontier comparison.
  - More than 2.0 points behind means on-device costs at least that much, because a stronger
    model would most likely lead by more. The number is a lower bound on the cost against the
    best cloud models.
  - Ahead of Flash-Lite says nothing about the best cloud models.
- **Secondary row, a second cloud model through its maker's command-line tool in headless mode**
  (`eval/second-model-cli.mjs`; the exact command, the served model and the version are saved
  with every answer). Same receipts, same two frozen prompts, same original image bytes, same
  scorer. It is a mid-tier model behind an agent harness, not a frontier comparison and not an
  API call: the command-line tool adds its own system prompt (about 4.2K tokens with tools, MCP servers,
  settings files, skills and slash commands off), there is no temperature control and no JSON
  mode (Gemini's row 1 gets `responseMimeType: application/json`; this one gets only the prompt),
  thinking is at the command-line tool's default, and the API downscales any image over 2,576 px on its
  long edge or 4,784 visual tokens. It is also from the maker of the AI assistant that wrote the holdout
  labels, which is why the plan wanted a different maker's headline. So it is labelled secondary and
  non-reproducible, it is never the headline, and no 2.0-point verdict is drawn from it.
- **It runs on the subscription** (Pro, extra usage off, so nothing can be charged). Five
  receipts run first; if 200 runs would take a large share of the plan's limits, it stops there.

## Amendment: procedure for the run (2026-12-25, before any holdout answer exists)

Known about the holdout when this was written: file names, sizes and the 47 + 47 + 6 split. No
image, label or note had been opened by this session.

- **Rows.** On-device as shipped (`eval/ondevice.html`, row `shipped`, transformers.js pinned to
  4.3.2); `gemini-3.5-flash-lite` JSON (row 1, the headline) and transcript (row 2); the two
  second-model rows, secondary and non-reproducible; the all-blank floor.
- **Scoring**, three calls of `eval/score.mjs --holdout`, 10,000 resamples, fixed here:
  1. on-device with both Gemini rows, `--gap on-device,gemini-json --gap on-device,gemini-transcript`;
  2. on-device with both second-model rows, the same two gaps;
  3. on-device alone with `--signal "committed, agreement breaks ties"`, the secondary curve.
- **The script no longer prints a verdict.** It gives each gap and its interval. The 2.0-point
  rule is applied to call 1's JSON gap in the write-up, as the previous amendment reads it.
- **Equivalence bound.** The write-up gives, for each gap, the larger absolute end of its paired
  95% interval: the smallest margin within which these receipts show the two systems to be
  equivalent. No system is called better when the interval contains zero.
- **What counts as one run.** Every receipt gets one answer per row. A run interrupted by a
  limit, the network or an engine failure continues with the receipts that have no answer; no
  saved answer is replaced. If a check fails (a missing or doubled receipt, a wrong model, prompt
  or library version, or the 94 + 6 split), the work stops there and is reported; nothing is
  fixed and re-run. This replaces "stop, fix it, and record" under "Rules for the run".
- **Known limit of the second model's row.** One holdout image is over the 10 MB limit of its API. A
  development image padded past that limit was accepted, so the command-line tool shrinks or recompresses
  such images itself before sending them, by a rule this project doesn't control.
