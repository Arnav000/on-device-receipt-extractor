# Scores for data/cord/validation

Rows: canvas-0.5MP (results/dev-resize-validation/shipped/predictions.jsonl), bicubic-0.5MP (results/dev-resize-validation/bicubic/predictions.jsonl), full-2MP (results/dev-resize-validation/full/predictions.jsonl).

### Headline set: 50 receipts, 250 fields

Confidence for transcript rows: committed.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: canvas-0.5MP, bicubic-0.5MP, full-2MP. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| canvas-0.5MP | 99.6 [98.8, 100.0] | 98.0 [94.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.6 [0.0, 1.8] | 0 |
| bicubic-0.5MP | 99.6 [98.8, 100.0] | 98.0 [94.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.6 [0.0, 1.8] | 0 |
| full-2MP | 99.6 [98.8, 100.0] | 98.0 [94.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.6 [0.0, 1.8] | 0 |
| all blank (floor) | 32.0 [26.8, 37.2] | 36.0 [22.0, 50.0] | 50.0 [36.0, 64.0] | 4.0 [0.0, 10.0] | 34.0 [22.0, 48.0] | 36.0 [22.0, 50.0] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | canvas-0.5MP | bicubic-0.5MP | full-2MP | all blank (floor) |
| --- | --- | --- | --- | --- |
| unusable answer | 0 | 0 | 0 | 0 |
| invented value: zero | 0 | 0 | 0 | 0 |
| invented value: misattributed | 0 | 0 | 0 | 0 |
| invented value: not found in any transcript | 0 | 0 | 0 | 0 |
| missed label | 0 | 0 | 0 | 0 |
| missed label or item line (ambiguous) | 1 | 1 | 1 | 0 |
| never transcribed | 0 | 0 | 0 | 0 |
| blank, no transcript | 0 | 0 | 0 | 170 |
| copied value | 0 | 0 | 0 | 0 |
| wrong value | 0 | 0 | 0 | 0 |
| **all wrong fields** | 1 | 1 | 1 | 170 |

Where each wrong amount (not a blank) could have come from:

| Trace | canvas-0.5MP | bicubic-0.5MP | full-2MP | all blank (floor) |
| --- | --- | --- | --- | --- |
| zero | 0 | 0 | 0 | 0 |
| another field's amount | 0 | 0 | 0 | 0 |
| on a line of a transcript | 0 | 0 | 0 | 0 |
| in no transcript | 0 | 0 | 0 | 0 |

Review curve, canvas-0.5MP: 1 of 50 receipts flagged; 0 of 1 wrong fields and 2 of 249 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 99.6 [98.8, 100.0] | 0.0 | 0.0 |  |
| 5% | 3 | 99.6 [98.8, 100.0] | 0.0 | 0.1 | random selection, not measurement |
| 10% | 5 | 99.6 [98.8, 100.0] | 0.1 | 0.1 | random selection, not measurement |
| 20% | 10 | 99.6 [98.8, 100.0] | 0.2 | 0.2 | random selection, not measurement |
| 50% | 25 | 99.6 [98.8, 100.0] | 0.5 | 0.5 | random selection, not measurement |

ECE 0.008 [0.000, 0.020]. Reliability: [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 248 fields, mean confidence 1.00, accuracy 0.996.

Review curve, bicubic-0.5MP: 1 of 50 receipts flagged; 0 of 1 wrong fields and 2 of 249 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 99.6 [98.8, 100.0] | 0.0 | 0.0 |  |
| 5% | 3 | 99.6 [98.8, 100.0] | 0.0 | 0.1 | random selection, not measurement |
| 10% | 5 | 99.6 [98.8, 100.0] | 0.1 | 0.1 | random selection, not measurement |
| 20% | 10 | 99.6 [98.8, 100.0] | 0.2 | 0.2 | random selection, not measurement |
| 50% | 25 | 99.6 [98.8, 100.0] | 0.5 | 0.5 | random selection, not measurement |

ECE 0.008 [0.000, 0.020]. Reliability: [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 248 fields, mean confidence 1.00, accuracy 0.996.

Review curve, full-2MP: 1 of 50 receipts flagged; 0 of 1 wrong fields and 2 of 249 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 99.6 [98.8, 100.0] | 0.0 | 0.0 |  |
| 5% | 3 | 99.6 [98.8, 100.0] | 0.0 | 0.1 | random selection, not measurement |
| 10% | 5 | 99.6 [98.8, 100.0] | 0.1 | 0.1 | random selection, not measurement |
| 20% | 10 | 99.6 [98.8, 100.0] | 0.2 | 0.2 | random selection, not measurement |
| 50% | 25 | 99.6 [98.8, 100.0] | 0.5 | 0.5 | random selection, not measurement |

ECE 0.008 [0.000, 0.020]. Reliability: [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 248 fields, mean confidence 1.00, accuracy 0.996.

Gap, bicubic-0.5MP minus canvas-0.5MP, at no review: 0.0 points [0.0, 0.0], paired bootstrap; point estimate within 2 points: competitive; the whole interval is below 2.

Gap, full-2MP minus canvas-0.5MP, at no review: 0.0 points [0.0, 0.0], paired bootstrap; point estimate within 2 points: competitive; the whole interval is below 2.


