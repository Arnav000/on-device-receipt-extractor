# Scores for results/dev-resize-pooled/data

Rows: canvas-0.5MP (results/dev-resize-pooled/shipped/predictions.jsonl), bicubic-0.5MP (results/dev-resize-pooled/bicubic/predictions.jsonl), full-2MP (results/dev-resize-pooled/full/predictions.jsonl).

### Headline set: 100 receipts, 500 fields

Confidence for transcript rows: committed.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: canvas-0.5MP, bicubic-0.5MP, full-2MP. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| canvas-0.5MP | 98.8 [97.8, 99.6] | 98.0 [95.0, 100.0] | 100.0 [100.0, 100.0] | 99.0 [97.0, 100.0] | 99.0 [97.0, 100.0] | 98.0 [95.0, 100.0] | 0.0 [0.0, 0.0] | 0.9 [0.0, 2.0] | 1 |
| bicubic-0.5MP | 99.0 [98.0, 99.8] | 98.0 [95.0, 100.0] | 100.0 [100.0, 100.0] | 99.0 [97.0, 100.0] | 99.0 [97.0, 100.0] | 99.0 [97.0, 100.0] | 0.6 [0.0, 1.9] | 0.6 [0.0, 1.5] | 0 |
| full-2MP | 98.8 [97.6, 99.8] | 99.0 [97.0, 100.0] | 99.0 [97.0, 100.0] | 100.0 [100.0, 100.0] | 98.0 [95.0, 100.0] | 98.0 [95.0, 100.0] | 0.0 [0.0, 0.0] | 0.9 [0.0, 2.0] | 1 |
| all blank (floor) | 33.0 [29.0, 37.0] | 36.0 [27.0, 45.0] | 55.0 [45.0, 65.0] | 5.0 [1.0, 10.0] | 32.0 [23.0, 41.0] | 37.0 [28.0, 47.0] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | canvas-0.5MP | bicubic-0.5MP | full-2MP | all blank (floor) |
| --- | --- | --- | --- | --- |
| unusable answer | 0 | 0 | 0 | 0 |
| invented value: zero | 0 | 0 | 0 | 0 |
| invented value: misattributed | 0 | 1 | 0 | 0 |
| invented value: not found in any transcript | 0 | 0 | 0 | 0 |
| missed label | 2 | 1 | 2 | 0 |
| missed label or item line (ambiguous) | 1 | 1 | 1 | 0 |
| never transcribed | 0 | 0 | 0 | 0 |
| blank, no transcript | 0 | 0 | 0 | 335 |
| copied value | 1 | 1 | 1 | 0 |
| wrong value | 2 | 1 | 2 | 0 |
| **all wrong fields** | 6 | 5 | 6 | 335 |

Where each wrong amount (not a blank) could have come from:

| Trace | canvas-0.5MP | bicubic-0.5MP | full-2MP | all blank (floor) |
| --- | --- | --- | --- | --- |
| zero | 0 | 0 | 0 | 0 |
| another field's amount | 1 | 1 | 1 | 0 |
| on a line of a transcript | 2 | 2 | 2 | 0 |
| in no transcript | 0 | 0 | 0 | 0 |

Review curve, canvas-0.5MP: 4 of 100 receipts flagged; 1 of 6 wrong fields and 8 of 494 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.8 [97.8, 99.6] | 0.0 | 0.0 |  |
| 5% | 5 | 99.2 [98.2, 99.8] | 2.0 | 0.3 | random selection, not measurement |
| 10% | 10 | 99.2 [98.3, 99.8] | 2.3 | 0.6 | random selection, not measurement |
| 20% | 20 | 99.2 [98.3, 99.8] | 2.7 | 1.2 | random selection, not measurement |
| 50% | 50 | 99.2 [98.3, 99.8] | 3.9 | 3.0 | random selection, not measurement |

ECE 0.022 [0.006, 0.047]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 4 fields, mean confidence 0.50, accuracy 0.750; [0.9, 1.0): 491 fields, mean confidence 1.00, accuracy 0.990.

Review curve, bicubic-0.5MP: 2 of 100 receipts flagged; 0 of 5 wrong fields and 3 of 495 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 99.0 [98.0, 99.8] | 0.0 | 0.0 |  |
| 5% | 5 | 99.2 [98.4, 99.8] | 1.1 | 0.3 | random selection, not measurement |
| 10% | 10 | 99.2 [98.4, 99.8] | 1.3 | 0.5 | random selection, not measurement |
| 20% | 20 | 99.2 [98.4, 99.8] | 1.7 | 1.0 | random selection, not measurement |
| 50% | 50 | 99.2 [98.4, 99.8] | 3.0 | 2.5 | random selection, not measurement |

ECE 0.013 [0.004, 0.024]. Reliability: [0.5, 0.6): 3 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 497 fields, mean confidence 1.00, accuracy 0.990.

Review curve, full-2MP: 3 of 100 receipts flagged; 0 of 6 wrong fields and 8 of 494 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.8 [97.6, 99.8] | 0.0 | 0.0 |  |
| 5% | 5 | 99.0 [97.8, 99.8] | 1.1 | 0.3 | random selection, not measurement |
| 10% | 10 | 99.0 [97.8, 99.8] | 1.4 | 0.6 | random selection, not measurement |
| 20% | 20 | 99.0 [97.8, 99.8] | 1.9 | 1.2 | random selection, not measurement |
| 50% | 50 | 99.0 [97.8, 99.8] | 3.4 | 3.0 | random selection, not measurement |

ECE 0.025 [0.006, 0.050]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 3 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 492 fields, mean confidence 1.00, accuracy 0.988.

Gap, bicubic-0.5MP minus canvas-0.5MP, at no review: 0.2 points [-0.4, 0.8], paired bootstrap; point estimate within 2 points: competitive; the whole interval is below 2.

Gap, full-2MP minus canvas-0.5MP, at no review: 0.0 points [-1.2, 1.0], paired bootstrap; point estimate within 2 points: competitive; the whole interval is below 2.

Gap, full-2MP minus bicubic-0.5MP, at no review: -0.2 points [-1.4, 0.8], paired bootstrap; point estimate within 2 points: competitive; the whole interval is below 2.


