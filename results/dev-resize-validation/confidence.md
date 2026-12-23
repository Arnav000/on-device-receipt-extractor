# Confidence signals on data/cord/validation

Answers: results/dev-resize-validation/shipped/predictions.jsonl. 50 receipts, 10000 bootstrap resamples of receipts.

## committed

Review curve, committed: 1 of 50 receipts flagged; 0 of 1 wrong fields and 2 of 249 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 99.6 [98.8, 100.0] | 0.0 | 0.0 |  |
| 5% | 3 | 99.6 [98.8, 100.0] | 0.0 | 0.1 | random selection, not measurement |
| 10% | 5 | 99.6 [98.8, 100.0] | 0.1 | 0.1 | random selection, not measurement |
| 20% | 10 | 99.6 [98.8, 100.0] | 0.2 | 0.2 | random selection, not measurement |
| 50% | 25 | 99.6 [98.8, 100.0] | 0.5 | 0.5 | random selection, not measurement |

ECE 0.008 [0.000, 0.020]. Reliability: [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 248 fields, mean confidence 1.00, accuracy 0.996.

## agreement

Review curve, agreement: 17 of 50 receipts flagged; 1 of 1 wrong fields and 57 of 249 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 99.6 [98.8, 100.0] | 0.0 | 0.0 |  |
| 5% | 3 | 99.8 [99.1, 100.0] | 0.6 | 0.1 |  |
| 10% | 5 | 100.0 [99.5, 100.0] | 1.0 | 0.1 |  |
| 20% | 10 | 100.0 [100.0, 100.0] | 1.0 | 0.2 |  |
| 50% | 25 | 100.0 [100.0, 100.0] | 1.0 | 0.5 | random selection, not measurement |

ECE 0.081 [0.045, 0.120]. Reliability: [0.3, 0.4): 6 fields, mean confidence 0.33, accuracy 0.833; [0.6, 0.7): 52 fields, mean confidence 0.67, accuracy 1.000; [0.9, 1.0): 192 fields, mean confidence 1.00, accuracy 1.000.

## committed x agreement

Review curve, committed x agreement: 17 of 50 receipts flagged; 1 of 1 wrong fields and 59 of 249 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 99.6 [98.8, 100.0] | 0.0 | 0.0 |  |
| 5% | 3 | 99.8 [99.1, 100.0] | 0.6 | 0.1 |  |
| 10% | 5 | 100.0 [99.5, 100.0] | 1.0 | 0.1 |  |
| 20% | 10 | 100.0 [100.0, 100.0] | 1.0 | 0.2 |  |
| 50% | 25 | 100.0 [100.0, 100.0] | 1.0 | 0.5 | random selection, not measurement |

ECE 0.085 [0.048, 0.125]. Reliability: [0.3, 0.4): 6 fields, mean confidence 0.33, accuracy 0.833; [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 1.000; [0.6, 0.7): 52 fields, mean confidence 0.67, accuracy 1.000; [0.9, 1.0): 190 fields, mean confidence 1.00, accuracy 1.000.

## committed, agreement breaks ties

Review curve, committed, agreement breaks ties: 17 of 50 receipts flagged; 1 of 1 wrong fields and 59 of 249 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 99.6 [98.8, 100.0] | 0.0 | 0.0 |  |
| 5% | 3 | 99.7 [98.9, 100.0] | 0.4 | 0.1 |  |
| 10% | 5 | 99.9 [99.2, 100.0] | 0.8 | 0.1 |  |
| 20% | 10 | 100.0 [99.9, 100.0] | 1.0 | 0.2 |  |
| 50% | 25 | 100.0 [100.0, 100.0] | 1.0 | 0.5 | random selection, not measurement |

ECE 0.008 [0.000, 0.020]. Reliability: [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 1.000; [0.9, 1.0): 248 fields, mean confidence 1.00, accuracy 0.996.

## Paired difference from the committed rule

Wrong fields taken out by review (expected), signal minus committed, with a paired 95% interval:

| Signal | 5% | 10% | 20% | 50% |
| --- | --- | --- | --- | --- |
| agreement | 0.6 [0.0, 1.8] | 0.9 [0.0, 2.4] | 0.8 [0.0, 2.5] | 0.5 [0.0, 1.6] |
| committed x agreement | 0.6 [0.0, 1.8] | 0.9 [0.0, 2.4] | 0.8 [0.0, 2.5] | 0.5 [0.0, 1.6] |
| committed, agreement breaks ties | 0.4 [0.0, 1.4] | 0.7 [0.0, 2.0] | 0.8 [0.0, 2.5] | 0.5 [0.0, 1.6] |

