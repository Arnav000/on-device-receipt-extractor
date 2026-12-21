# Measurement plan: the one holdout run

## Before anything runs

1. Finish developing first. The holdout is spent once, so everything you still intend to
   build — the three blind spots, any parser work, any change to the confidence rule —
   happens before this run and is measured against the 50 development receipts, which
   are free to use now. You are ready for this run when you have decided you are done
   building, and not before.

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
- The same curve with review chosen at random, as the floor.
- Calibration: a reliability diagram and the expected calibration error.
- Counts: wrong fields flagged, right fields falsely flagged.
- Accuracy for each of the five fields separately, so the weakest one is visible.
- An error taxonomy over every wrong field: missed label, wrong value, value copied from
  another field, unusable transcript.
- The same table for the 6 train-split receipts, kept apart.

## The cloud baseline, in the same pass

- One frontier model given the same images and the same schema, its output parsed by the
  same parser and scored by the same script. Nothing in the scoring may differ.
- Keep the all-blank floor in the table so a reader sees what both models are beating.
- These are public CORD receipts, so a free API tier is fine for this. It would not be
  fine for a real person's documents, and the write-up should say that is exactly why
  the on-device path exists.

## Decide what the result means before you see it

- If the on-device model lands within about 2 points of the cloud model, the claim is
  that on-device extraction is competitive and the review curve is what makes it usable.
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

## One open question for the write-up

- The Chrome built-in path has still never been run. Either measure it on the same
  receipts or drop it from the claim, because a path you have not run is not a path you
  can report.
