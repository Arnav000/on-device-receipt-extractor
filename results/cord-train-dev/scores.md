### 300 receipts, 1500 fields

Confidence for transcript rows: committed.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: current parser. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| earlier parser | 91.7 [90.0, 93.3] | 92.0 [88.7, 95.0] | 93.0 [90.0, 95.7] | 84.7 [80.3, 88.7] | 94.3 [91.7, 96.7] | 94.3 [91.7, 96.7] | 2.5 [1.3, 3.9] | 8.6 [6.6, 10.7] | 0 |
| current parser | 94.1 [92.6, 95.4] | 92.3 [89.0, 95.0] | 95.3 [92.7, 97.7] | 89.3 [85.7, 92.7] | 96.3 [94.0, 98.3] | 97.0 [95.0, 98.7] | 2.5 [1.3, 3.9] | 5.7 [4.1, 7.3] | 3 |
| all blank (floor) | 34.0 [31.7, 36.3] | 33.7 [28.3, 39.0] | 56.7 [51.0, 62.3] | 2.7 [1.0, 4.7] | 37.7 [32.0, 43.3] | 39.3 [33.7, 45.0] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | earlier parser | current parser | all blank (floor) |
| --- | --- | --- | --- |
| unusable answer | 0 | 3 | 0 |
| invented value: zero | 1 | 1 | 0 |
| invented value: misattributed | 12 | 12 | 0 |
| invented value: not found in any transcript | 0 | 0 | 0 |
| missed label | 0 | 35 | 0 |
| missed label or item line (ambiguous) | 0 | 13 | 0 |
| never transcribed | 0 | 5 | 0 |
| blank, no transcript | 85 | 0 | 990 |
| copied value | 5 | 5 | 0 |
| wrong value | 22 | 15 | 0 |
| **all wrong fields** | 125 | 89 | 990 |

Where each wrong amount (not a blank) could have come from:

| Trace | earlier parser | current parser | all blank (floor) |
| --- | --- | --- | --- |
| zero | 1 | 1 | 0 |
| another field's amount | 12 | 12 | 0 |
| on a line of a transcript | 26 | 20 | 0 |
| in no transcript | 1 | 0 | 0 |

Review curve, current parser: 74 of 300 receipts flagged; 45 of 89 wrong fields and 119 of 1411 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 94.1 [92.6, 95.4] | 0.0 | 0.0 |  |
| 5% | 15 | 94.9 [93.5, 96.3] | 16.7 | 4.5 |  |
| 10% | 30 | 95.9 [94.5, 97.1] | 33.9 | 8.9 |  |
| 20% | 60 | 97.1 [95.9, 98.2] | 54.6 | 17.8 |  |
| 50% | 150 | 97.8 [96.8, 98.7] | 72.4 | 44.5 | random selection, not measurement |

ECE 0.070 [0.054, 0.087]. Reliability: [0.0, 0.1): 15 fields, mean confidence 0.00, accuracy 0.800; [0.2, 0.3): 66 fields, mean confidence 0.25, accuracy 0.697; [0.5, 0.6): 83 fields, mean confidence 0.50, accuracy 0.735; [0.9, 1.0): 1336 fields, mean confidence 1.00, accuracy 0.967.

Gap, current parser minus earlier parser, at no review: 2.4 points [1.5, 3.5], paired bootstrap.


Fields that changed between right and wrong:

| | subtotal | tax | total | cash | change | all |
| --- | --- | --- | --- | --- | --- | --- |
| wrong before, right now | 1 | 8 | 16 | 6 | 8 | 39 |
| right before, wrong now | 0 | 1 | 2 | 0 | 0 | 3 |

Confidence rules on the current parser's fields, 89 wrong. At 20% review, random review would catch 17.8.

| Rule | Wrong fields caught at 20% review | Receipts flagged | Wrong fields flagged | Right fields flagged | Accuracy on the rest, % |
| --- | --- | --- | --- | --- | --- |
| now | 54.6 [42.2, 67.2] | 74 | 45 | 119 | 97.1 [95.9, 98.2] |
| at the CORD holdout run | 43.5 [30.2, 58.0] | 31 | 25 | 49 | 96.2 [95.0, 97.3] |

Caught, now minus before: 11.1 [1.1, 20.9], paired bootstrap.
