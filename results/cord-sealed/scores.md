### CORD training receipts, sealed until this test: 304 receipts, 1520 fields

Confidence for transcript rows: committed.

Accuracy in percent with a 95% interval from 10000 bootstrap resamples of receipts (all five fields of a receipt move together).

"Misattributed" and "not found in any transcript" look in every transcript of the receipt from these rows: on-device. Scoring other rows together can move a field between those two.

| Row | All fields | subtotal | tax | total | cash | change | Invented, of fields not printed | Blank, of fields printed | Unusable answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| on-device | 95.7 [94.4, 96.9] | 94.1 [91.4, 96.7] | 95.7 [93.4, 98.0] | 94.1 [91.4, 96.7] | 96.7 [94.4, 98.7] | 98.0 [96.4, 99.3] | 1.9 [0.8, 3.2] | 3.5 [2.2, 4.9] | 2 |
| gemini-json | 97.4 [96.4, 98.3] | 94.1 [91.1, 96.7] | 97.4 [95.4, 99.0] | 98.0 [96.4, 99.3] | 98.4 [96.7, 99.7] | 99.0 [97.7, 100.0] | 1.7 [0.6, 2.9] | 1.7 [1.0, 2.5] | 0 |
| earlier parser | 94.1 [92.6, 95.6] | 93.4 [90.5, 96.1] | 95.1 [92.4, 97.4] | 91.4 [88.2, 94.4] | 95.1 [92.4, 97.4] | 95.7 [93.4, 98.0] | 1.0 [0.2, 2.0] | 6.2 [4.5, 8.1] | 0 |
| all blank (floor) | 31.4 [29.1, 33.9] | 31.6 [26.6, 36.8] | 50.0 [44.4, 55.6] | 3.3 [1.3, 5.6] | 35.5 [30.3, 41.1] | 36.8 [31.6, 42.4] | 0.0 [0.0, 0.0] | 100.0 [100.0, 100.0] | 0 |

Wrong fields by category (first that fits; every wrong field has exactly one):

| Category | on-device | gemini-json | earlier parser | all blank (floor) |
| --- | --- | --- | --- | --- |
| unusable answer | 3 | 0 | 0 | 0 |
| invented value: zero | 0 | 0 | 0 | 0 |
| invented value: misattributed | 9 | 7 | 5 | 0 |
| invented value: not found in any transcript | 0 | 1 | 0 | 0 |
| missed label | 24 | 0 | 0 | 0 |
| missed label or item line (ambiguous) | 7 | 0 | 0 | 0 |
| never transcribed | 2 | 0 | 0 | 0 |
| blank, no transcript | 0 | 18 | 65 | 1042 |
| copied value | 6 | 3 | 5 | 0 |
| wrong value | 14 | 11 | 14 | 0 |
| **all wrong fields** | 65 | 40 | 89 | 1042 |

Where each wrong amount (not a blank) could have come from:

| Trace | on-device | gemini-json | earlier parser | all blank (floor) |
| --- | --- | --- | --- | --- |
| zero | 0 | 0 | 0 | 0 |
| another field's amount | 9 | 6 | 7 | 0 |
| on a line of a transcript | 20 | 11 | 17 | 0 |
| in no transcript | 0 | 5 | 0 | 0 |

Review curve, on-device: 72 of 304 receipts flagged; 31 of 65 wrong fields and 135 of 1455 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 95.7 [94.4, 96.9] | 0.0 | 0.0 |  |
| 5% | 15 | 96.5 [95.3, 97.6] | 14.5 | 3.2 |  |
| 10% | 30 | 97.2 [96.1, 98.1] | 27.0 | 6.4 |  |
| 20% | 61 | 98.1 [97.2, 98.9] | 41.8 | 13.0 |  |
| 50% | 152 | 98.4 [97.7, 99.1] | 53.2 | 32.5 | random selection, not measurement |

ECE 0.071 [0.055, 0.088]. Reliability: [0.0, 0.1): 10 fields, mean confidence 0.00, accuracy 0.700; [0.2, 0.3): 66 fields, mean confidence 0.25, accuracy 0.803; [0.5, 0.6): 90 fields, mean confidence 0.50, accuracy 0.833; [0.9, 1.0): 1354 fields, mean confidence 1.00, accuracy 0.975.

Gap, gemini-json minus on-device, at no review: 1.6 points [0.4, 3.0], paired bootstrap.

Gap, gemini-json minus earlier parser, at no review: 3.2 points [1.7, 4.9], paired bootstrap.

Gap, on-device minus earlier parser, at no review: 1.6 points [0.7, 2.5], paired bootstrap.

Verdict: **unsettled**, from the first gap's unrounded interval, 0.394736842 to 2.960526316.

Against the earlier parser, the frozen one fixes 31 fields and breaks 7.

Unanswered receipts, scored as five blanks. Page: none. Gemini: none. Requests sent: 333.

gemini-3.5-flash-lite was version 3.5-flash-lite-07-2026 before the run and 3.5-flash-lite-07-2026 after it.
