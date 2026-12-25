# Scores for data/cord/holdout

Rows: on-device (results/holdout-ondevice/shipped/predictions.jsonl), gemini-json (results/holdout-gemini/cloud-json/predictions.jsonl), gemini-transcript (results/holdout-gemini/cloud-transcript/predictions.jsonl).

### Headline set: 94 receipts, 470 fields

Confidence for transcript rows: committed.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: on-device, gemini-transcript. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| on-device | 93.2 [90.6, 95.5] | 95.7 [91.5, 98.9] | 93.6 [88.3, 97.9] | 93.6 [88.3, 97.9] | 89.4 [83.0, 94.7] | 93.6 [88.3, 97.9] | 0.0 [0.0, 0.0] | 7.7 [4.8, 10.9] | 1 |
| gemini-json | 98.1 [95.3, 99.8] | 97.9 [94.7, 100.0] | 97.9 [94.7, 100.0] | 97.9 [94.7, 100.0] | 97.9 [94.7, 100.0] | 98.9 [96.8, 100.0] | 0.0 [0.0, 0.0] | 0.6 [0.0, 1.6] | 0 |
| gemini-transcript | 91.1 [86.2, 95.3] | 93.6 [88.3, 97.9] | 95.7 [91.5, 98.9] | 89.4 [83.0, 94.7] | 87.2 [79.8, 93.6] | 89.4 [83.0, 94.7] | 0.0 [0.0, 0.0] | 11.6 [5.9, 18.0] | 3 |
| all blank (floor) | 33.8 [29.1, 38.7] | 30.9 [21.3, 40.4] | 57.4 [47.9, 67.0] | 3.2 [0.0, 7.4] | 36.2 [26.6, 45.7] | 41.5 [31.9, 51.1] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | on-device | gemini-json | gemini-transcript | all blank (floor) |
| --- | --- | --- | --- | --- |
| unusable answer | 1 | 0 | 14 | 0 |
| invented value: zero | 0 | 0 | 0 | 0 |
| invented value: misattributed | 0 | 0 | 0 | 0 |
| invented value: not found in any transcript | 0 | 0 | 0 | 0 |
| missed label | 20 | 0 | 19 | 0 |
| missed label or item line (ambiguous) | 2 | 0 | 1 | 0 |
| never transcribed | 1 | 0 | 2 | 0 |
| blank, no transcript | 0 | 2 | 0 | 311 |
| copied value | 1 | 0 | 1 | 0 |
| wrong value | 7 | 7 | 5 | 0 |
| **all wrong fields** | 32 | 9 | 42 | 311 |

Where each wrong amount (not a blank) could have come from:

| Trace | on-device | gemini-json | gemini-transcript | all blank (floor) |
| --- | --- | --- | --- | --- |
| zero | 4 | 0 | 1 | 0 |
| another field's amount | 1 | 0 | 1 | 0 |
| on a line of a transcript | 3 | 0 | 4 | 0 |
| in no transcript | 0 | 7 | 0 | 0 |

Review curve, on-device: 19 of 94 receipts flagged; 20 of 32 wrong fields and 25 of 438 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 93.2 [90.6, 95.5] | 0.0 | 0.0 |  |
| 5% | 5 | 94.1 [91.5, 96.6] | 5.9 | 1.7 |  |
| 10% | 9 | 95.0 [92.3, 97.5] | 10.8 | 3.1 |  |
| 20% | 19 | 97.6 [94.7, 99.0] | 23.0 | 6.5 |  |
| 50% | 47 | 97.6 [95.7, 99.2] | 26.4 | 16.0 | random selection, not measurement |

ECE 0.036 [0.017, 0.066]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 0.800; [0.5, 0.6): 40 fields, mean confidence 0.50, accuracy 0.525; [0.9, 1.0): 425 fields, mean confidence 1.00, accuracy 0.972.

Review curve, gemini-transcript: 18 of 94 receipts flagged; 33 of 42 wrong fields and 18 of 428 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 91.1 [86.2, 95.3] | 0.0 | 0.0 |  |
| 5% | 5 | 94.4 [90.3, 97.6] | 17.1 | 2.2 |  |
| 10% | 9 | 95.6 [92.0, 98.6] | 23.2 | 4.0 |  |
| 20% | 19 | 98.7 [95.5, 100.0] | 37.1 | 8.5 | random selection, not measurement |
| 50% | 47 | 98.7 [96.7, 100.0] | 38.9 | 21.0 | random selection, not measurement |

ECE 0.023 [0.011, 0.049]. Reliability: [0.0, 0.1): 15 fields, mean confidence 0.00, accuracy 0.067; [0.5, 0.6): 36 fields, mean confidence 0.50, accuracy 0.472; [0.9, 1.0): 419 fields, mean confidence 1.00, accuracy 0.979.

Gap, gemini-json minus on-device, at no review: 4.9 points [1.3, 8.1], paired bootstrap.

Gap, gemini-transcript minus on-device, at no review: -2.1 points [-6.8, 1.9], paired bootstrap.


### CORD train-split receipts, kept apart: 6 receipts, 30 fields

Confidence for transcript rows: committed.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: on-device, gemini-transcript. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| on-device | 93.3 [80.0, 100.0] | 83.3 [50.0, 100.0] | 83.3 [50.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.0 [0.0, 0.0] | 0 |
| gemini-json | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.0 [0.0, 0.0] | 0 |
| gemini-transcript | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.0 [0.0, 0.0] | 0 |
| all blank (floor) | 30.0 [16.7, 40.0] | 0.0 [0.0, 0.0] | 16.7 [0.0, 50.0] | 0.0 [0.0, 0.0] | 66.7 [33.3, 100.0] | 66.7 [33.3, 100.0] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | on-device | gemini-json | gemini-transcript | all blank (floor) |
| --- | --- | --- | --- | --- |
| unusable answer | 0 | 0 | 0 | 0 |
| invented value: zero | 0 | 0 | 0 | 0 |
| invented value: misattributed | 0 | 0 | 0 | 0 |
| invented value: not found in any transcript | 0 | 0 | 0 | 0 |
| missed label | 0 | 0 | 0 | 0 |
| missed label or item line (ambiguous) | 0 | 0 | 0 | 0 |
| never transcribed | 0 | 0 | 0 | 0 |
| blank, no transcript | 0 | 0 | 0 | 21 |
| copied value | 1 | 0 | 0 | 0 |
| wrong value | 1 | 0 | 0 | 0 |
| **all wrong fields** | 2 | 0 | 0 | 21 |

Where each wrong amount (not a blank) could have come from:

| Trace | on-device | gemini-json | gemini-transcript | all blank (floor) |
| --- | --- | --- | --- | --- |
| zero | 0 | 0 | 0 | 0 |
| another field's amount | 1 | 0 | 0 | 0 |
| on a line of a transcript | 1 | 0 | 0 | 0 |
| in no transcript | 0 | 0 | 0 | 0 |

Review curve, on-device: 2 of 6 receipts flagged; 0 of 2 wrong fields and 4 of 28 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 93.3 [80.0, 100.0] | 0.0 | 0.0 |  |
| 5% | 0 | 93.3 [80.0, 100.0] | 0.0 | 0.0 |  |
| 10% | 1 | 96.0 [82.0, 100.0] | 1.0 | 0.3 |  |
| 20% | 1 | 96.0 [82.0, 100.0] | 1.0 | 0.3 |  |
| 50% | 3 | 100.0 [90.0, 100.0] | 2.0 | 1.0 | random selection, not measurement |

ECE 0.133 [0.000, 0.333]. Reliability: [0.5, 0.6): 4 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 26 fields, mean confidence 1.00, accuracy 0.923.

Review curve, gemini-transcript: 2 of 6 receipts flagged; 0 of 0 wrong fields and 4 of 30 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 100.0 [100.0, 100.0] | 0.0 | 0.0 |  |
| 5% | 0 | 100.0 [100.0, 100.0] | 0.0 | 0.0 |  |
| 10% | 1 | 100.0 [100.0, 100.0] | 0.0 | 0.0 |  |
| 20% | 1 | 100.0 [100.0, 100.0] | 0.0 | 0.0 |  |
| 50% | 3 | 100.0 [100.0, 100.0] | 0.0 | 0.0 | random selection, not measurement |

ECE 0.067 [0.000, 0.133]. Reliability: [0.5, 0.6): 4 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 26 fields, mean confidence 1.00, accuracy 1.000.


