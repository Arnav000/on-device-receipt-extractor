# Scores for data/cord/test

Rows: canvas-0.5MP (results/dev-resize-test/shipped/predictions.jsonl), bicubic-0.5MP (results/dev-resize-test/bicubic/predictions.jsonl), full-2MP (results/dev-resize-test/full/predictions.jsonl).

### Headline set: 50 receipts, 250 fields

Confidence for transcript rows: committed.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: canvas-0.5MP, bicubic-0.5MP, full-2MP. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| canvas-0.5MP | 98.0 [96.4, 99.6] | 98.0 [94.0, 100.0] | 100.0 [100.0, 100.0] | 98.0 [94.0, 100.0] | 98.0 [94.0, 100.0] | 96.0 [90.0, 100.0] | 0.0 [0.0, 0.0] | 1.2 [0.0, 3.1] | 1 |
| bicubic-0.5MP | 98.4 [96.8, 99.6] | 98.0 [94.0, 100.0] | 100.0 [100.0, 100.0] | 98.0 [94.0, 100.0] | 98.0 [94.0, 100.0] | 98.0 [94.0, 100.0] | 1.2 [0.0, 3.6] | 0.6 [0.0, 1.9] | 0 |
| full-2MP | 98.0 [95.6, 99.6] | 100.0 [100.0, 100.0] | 98.0 [94.0, 100.0] | 100.0 [100.0, 100.0] | 96.0 [90.0, 100.0] | 96.0 [90.0, 100.0] | 0.0 [0.0, 0.0] | 1.2 [0.0, 3.0] | 1 |
| all blank (floor) | 34.0 [28.0, 40.0] | 36.0 [22.0, 50.0] | 60.0 [46.0, 74.0] | 6.0 [0.0, 14.0] | 30.0 [18.0, 42.0] | 38.0 [24.0, 52.0] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | canvas-0.5MP | bicubic-0.5MP | full-2MP | all blank (floor) |
| --- | --- | --- | --- | --- |
| unusable answer | 0 | 0 | 0 | 0 |
| invented value: zero | 0 | 0 | 0 | 0 |
| invented value: misattributed | 0 | 1 | 0 | 0 |
| invented value: not found in any transcript | 0 | 0 | 0 | 0 |
| missed label | 2 | 1 | 2 | 0 |
| missed label or item line (ambiguous) | 0 | 0 | 0 | 0 |
| never transcribed | 0 | 0 | 0 | 0 |
| blank, no transcript | 0 | 0 | 0 | 165 |
| copied value | 1 | 1 | 1 | 0 |
| wrong value | 2 | 1 | 2 | 0 |
| **all wrong fields** | 5 | 4 | 5 | 165 |

Where each wrong amount (not a blank) could have come from:

| Trace | canvas-0.5MP | bicubic-0.5MP | full-2MP | all blank (floor) |
| --- | --- | --- | --- | --- |
| zero | 0 | 0 | 0 | 0 |
| another field's amount | 1 | 1 | 1 | 0 |
| on a line of a transcript | 2 | 2 | 2 | 0 |
| in no transcript | 0 | 0 | 0 | 0 |

Review curve, canvas-0.5MP: 3 of 50 receipts flagged; 1 of 5 wrong fields and 6 of 245 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.0 [96.4, 99.6] | 0.0 | 0.0 |  |
| 5% | 3 | 98.7 [96.6, 100.0] | 2.0 | 0.3 |  |
| 10% | 5 | 98.7 [97.1, 100.0] | 2.1 | 0.5 | random selection, not measurement |
| 20% | 10 | 98.7 [97.1, 100.0] | 2.4 | 1.0 | random selection, not measurement |
| 50% | 25 | 98.7 [97.1, 100.0] | 3.4 | 2.5 | random selection, not measurement |

ECE 0.036 [0.008, 0.086]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 0.500; [0.9, 1.0): 243 fields, mean confidence 1.00, accuracy 0.984.

Review curve, bicubic-0.5MP: 1 of 50 receipts flagged; 0 of 4 wrong fields and 1 of 246 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.4 [96.8, 99.6] | 0.0 | 0.0 |  |
| 5% | 3 | 98.8 [97.2, 100.0] | 1.1 | 0.2 | random selection, not measurement |
| 10% | 5 | 98.8 [97.2, 100.0] | 1.2 | 0.4 | random selection, not measurement |
| 20% | 10 | 98.8 [97.2, 100.0] | 1.6 | 0.8 | random selection, not measurement |
| 50% | 25 | 98.8 [97.2, 100.0] | 2.5 | 2.0 | random selection, not measurement |

ECE 0.018 [0.004, 0.036]. Reliability: [0.5, 0.6): 1 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 249 fields, mean confidence 1.00, accuracy 0.984.

Review curve, full-2MP: 2 of 50 receipts flagged; 0 of 5 wrong fields and 6 of 245 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.0 [95.6, 99.6] | 0.0 | 0.0 |  |
| 5% | 3 | 98.3 [95.9, 100.0] | 1.1 | 0.3 | random selection, not measurement |
| 10% | 5 | 98.3 [96.1, 100.0] | 1.3 | 0.5 | random selection, not measurement |
| 20% | 10 | 98.3 [96.2, 100.0] | 1.7 | 1.0 | random selection, not measurement |
| 50% | 25 | 98.3 [96.2, 100.0] | 2.9 | 2.5 | random selection, not measurement |

ECE 0.042 [0.008, 0.092]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 1 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 244 fields, mean confidence 1.00, accuracy 0.980.

Gap, bicubic-0.5MP minus canvas-0.5MP, at no review: 0.4 points [-0.8, 2.0], paired bootstrap; point estimate within 2 points: competitive; the interval contains 2, so these receipts can't settle which side of the line it falls on (too close to call).

Gap, full-2MP minus canvas-0.5MP, at no review: 0.0 points [-2.4, 2.0], paired bootstrap; point estimate within 2 points: competitive; the interval contains 2, so these receipts can't settle which side of the line it falls on (too close to call).


