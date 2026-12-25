# Scores for results/dev-resize-pooled/data

Rows: on-device (results/dev-resize-pooled/shipped/predictions.jsonl), gemini-json (results/dev-cloud-gemini/pooled/cloud-json/predictions.jsonl), gemini-transcript (results/dev-cloud-gemini/pooled/cloud-transcript/predictions.jsonl).

### Headline set: 100 receipts, 500 fields

Confidence for transcript rows: committed.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: on-device, gemini-transcript. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| on-device | 98.8 [97.8, 99.6] | 98.0 [95.0, 100.0] | 100.0 [100.0, 100.0] | 99.0 [97.0, 100.0] | 99.0 [97.0, 100.0] | 98.0 [95.0, 100.0] | 0.0 [0.0, 0.0] | 0.9 [0.0, 2.0] | 1 |
| gemini-json | 98.6 [97.6, 99.6] | 96.0 [92.0, 99.0] | 100.0 [100.0, 100.0] | 99.0 [97.0, 100.0] | 98.0 [95.0, 100.0] | 100.0 [100.0, 100.0] | 0.6 [0.0, 1.9] | 1.2 [0.3, 2.4] | 0 |
| gemini-transcript | 96.0 [92.6, 98.8] | 97.0 [93.0, 100.0] | 98.0 [95.0, 100.0] | 94.0 [89.0, 98.0] | 94.0 [89.0, 98.0] | 97.0 [93.0, 100.0] | 0.6 [0.0, 1.9] | 4.2 [0.9, 8.5] | 1 |
| all blank (floor) | 33.0 [29.0, 37.0] | 36.0 [27.0, 45.0] | 55.0 [45.0, 65.0] | 5.0 [1.0, 10.0] | 32.0 [23.0, 41.0] | 37.0 [28.0, 47.0] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | on-device | gemini-json | gemini-transcript | all blank (floor) |
| --- | --- | --- | --- | --- |
| unusable answer | 0 | 0 | 5 | 0 |
| invented value: zero | 0 | 0 | 0 | 0 |
| invented value: misattributed | 0 | 1 | 1 | 0 |
| invented value: not found in any transcript | 0 | 0 | 0 | 0 |
| missed label | 2 | 0 | 8 | 0 |
| missed label or item line (ambiguous) | 1 | 0 | 0 | 0 |
| never transcribed | 0 | 0 | 1 | 0 |
| blank, no transcript | 0 | 4 | 0 | 335 |
| copied value | 1 | 0 | 3 | 0 |
| wrong value | 2 | 2 | 2 | 0 |
| **all wrong fields** | 6 | 7 | 20 | 335 |

Where each wrong amount (not a blank) could have come from:

| Trace | on-device | gemini-json | gemini-transcript | all blank (floor) |
| --- | --- | --- | --- | --- |
| zero | 0 | 0 | 0 | 0 |
| another field's amount | 1 | 1 | 3 | 0 |
| on a line of a transcript | 2 | 1 | 3 | 0 |
| in no transcript | 0 | 1 | 0 | 0 |

Review curve, on-device: 4 of 100 receipts flagged; 1 of 6 wrong fields and 8 of 494 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.8 [97.8, 99.6] | 0.0 | 0.0 |  |
| 5% | 5 | 99.2 [98.2, 99.8] | 2.0 | 0.3 | random selection, not measurement |
| 10% | 10 | 99.2 [98.3, 99.8] | 2.3 | 0.6 | random selection, not measurement |
| 20% | 20 | 99.2 [98.3, 99.8] | 2.7 | 1.2 | random selection, not measurement |
| 50% | 50 | 99.2 [98.3, 99.8] | 3.9 | 3.0 | random selection, not measurement |

ECE 0.022 [0.006, 0.047]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 4 fields, mean confidence 0.50, accuracy 0.750; [0.9, 1.0): 491 fields, mean confidence 1.00, accuracy 0.990.

Review curve, gemini-transcript: 5 of 100 receipts flagged; 10 of 20 wrong fields and 3 of 480 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 96.0 [92.6, 98.8] | 0.0 | 0.0 |  |
| 5% | 5 | 98.3 [95.8, 99.6] | 12.0 | 1.0 |  |
| 10% | 10 | 98.3 [96.5, 99.6] | 12.4 | 2.0 | random selection, not measurement |
| 20% | 20 | 98.3 [96.5, 99.6] | 13.3 | 4.0 | random selection, not measurement |
| 50% | 50 | 98.3 [96.5, 99.6] | 15.8 | 10.0 | random selection, not measurement |

ECE 0.022 [0.008, 0.044]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 0.000; [0.5, 0.6): 8 fields, mean confidence 0.50, accuracy 0.375; [0.9, 1.0): 487 fields, mean confidence 1.00, accuracy 0.979.

Gap, gemini-json minus on-device, at no review: -0.2 points [-1.4, 1.0], paired bootstrap; point estimate within 2 points: competitive; the whole interval is below 2.

Gap, gemini-transcript minus on-device, at no review: -2.8 points [-6.0, 0.0], paired bootstrap; point estimate within 2 points: competitive; the whole interval is below 2.


