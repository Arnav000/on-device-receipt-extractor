# Scores for data/cord/holdout

Rows: on-device (results/holdout-ondevice/shipped/predictions.jsonl).

### Headline set: 94 receipts, 470 fields

Confidence for transcript rows: committed, agreement breaks ties.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: on-device. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| on-device | 93.2 [90.6, 95.5] | 95.7 [91.5, 98.9] | 93.6 [88.3, 97.9] | 93.6 [88.3, 97.9] | 89.4 [83.0, 94.7] | 93.6 [88.3, 97.9] | 0.0 [0.0, 0.0] | 7.7 [4.8, 10.9] | 1 |
| all blank (floor) | 33.8 [29.1, 38.7] | 30.9 [21.3, 40.4] | 57.4 [47.9, 67.0] | 3.2 [0.0, 7.4] | 36.2 [26.6, 45.7] | 41.5 [31.9, 51.1] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | on-device | all blank (floor) |
| --- | --- | --- |
| unusable answer | 1 | 0 |
| invented value: zero | 0 | 0 |
| invented value: misattributed | 0 | 0 |
| invented value: not found in any transcript | 0 | 0 |
| missed label | 20 | 0 |
| missed label or item line (ambiguous) | 2 | 0 |
| never transcribed | 1 | 0 |
| blank, no transcript | 0 | 311 |
| copied value | 1 | 0 |
| wrong value | 7 | 0 |
| **all wrong fields** | 32 | 311 |

Where each wrong amount (not a blank) could have come from:

| Trace | on-device | all blank (floor) |
| --- | --- | --- |
| zero | 4 | 0 |
| another field's amount | 1 | 0 |
| on a line of a transcript | 3 | 0 |
| in no transcript | 0 | 0 |

Review curve, on-device: 54 of 94 receipts flagged; 30 of 32 wrong fields and 128 of 438 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 93.2 [90.6, 95.5] | 0.0 | 0.0 |  |
| 5% | 5 | 94.1 [91.5, 96.6] | 5.8 | 1.7 |  |
| 10% | 9 | 95.0 [92.2, 97.5] | 10.7 | 3.1 |  |
| 20% | 19 | 97.6 [94.6, 99.2] | 23.0 | 6.5 |  |
| 50% | 47 | 98.9 [97.3, 100.0] | 29.4 | 16.0 |  |

ECE 0.036 [0.017, 0.066]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 0.800; [0.5, 0.6): 40 fields, mean confidence 0.50, accuracy 0.525; [0.9, 1.0): 425 fields, mean confidence 1.00, accuracy 0.972.


### CORD train-split receipts, kept apart: 6 receipts, 30 fields

Confidence for transcript rows: committed, agreement breaks ties.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: on-device. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| on-device | 93.3 [80.0, 100.0] | 83.3 [50.0, 100.0] | 83.3 [50.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.0 [0.0, 0.0] | 0 |
| all blank (floor) | 30.0 [16.7, 40.0] | 0.0 [0.0, 0.0] | 16.7 [0.0, 50.0] | 0.0 [0.0, 0.0] | 66.7 [33.3, 100.0] | 66.7 [33.3, 100.0] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | on-device | all blank (floor) |
| --- | --- | --- |
| unusable answer | 0 | 0 |
| invented value: zero | 0 | 0 |
| invented value: misattributed | 0 | 0 |
| invented value: not found in any transcript | 0 | 0 |
| missed label | 0 | 0 |
| missed label or item line (ambiguous) | 0 | 0 |
| never transcribed | 0 | 0 |
| blank, no transcript | 0 | 21 |
| copied value | 1 | 0 |
| wrong value | 1 | 0 |
| **all wrong fields** | 2 | 21 |

Where each wrong amount (not a blank) could have come from:

| Trace | on-device | all blank (floor) |
| --- | --- | --- |
| zero | 0 | 0 |
| another field's amount | 1 | 0 |
| on a line of a transcript | 1 | 0 |
| in no transcript | 0 | 0 |

Review curve, on-device: 4 of 6 receipts flagged; 2 of 2 wrong fields and 11 of 28 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 93.3 [80.0, 100.0] | 0.0 | 0.0 |  |
| 5% | 0 | 93.3 [80.0, 100.0] | 0.0 | 0.0 |  |
| 10% | 1 | 96.0 [82.0, 100.0] | 1.0 | 0.3 |  |
| 20% | 1 | 96.0 [82.0, 100.0] | 1.0 | 0.3 |  |
| 50% | 3 | 100.0 [90.0, 100.0] | 2.0 | 1.0 |  |

ECE 0.133 [0.000, 0.333]. Reliability: [0.5, 0.6): 4 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 26 fields, mean confidence 1.00, accuracy 0.923.


