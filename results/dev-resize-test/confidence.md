# Confidence signals on data/cord/test

Answers: results/dev-resize-test/shipped/predictions.jsonl. 50 receipts, 10000 bootstrap resamples of receipts.

## committed

Review curve, committed: 3 of 50 receipts flagged; 1 of 5 wrong fields and 6 of 245 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.0 [96.4, 99.6] | 0.0 | 0.0 |  |
| 5% | 3 | 98.7 [96.6, 100.0] | 2.0 | 0.3 |  |
| 10% | 5 | 98.7 [97.1, 100.0] | 2.1 | 0.5 | random selection, not measurement |
| 20% | 10 | 98.7 [97.1, 100.0] | 2.4 | 1.0 | random selection, not measurement |
| 50% | 25 | 98.7 [97.1, 100.0] | 3.4 | 2.5 | random selection, not measurement |

ECE 0.036 [0.008, 0.086]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 0.500; [0.9, 1.0): 243 fields, mean confidence 1.00, accuracy 0.984.

## agreement

Review curve, agreement: 30 of 50 receipts flagged; 4 of 5 wrong fields and 114 of 245 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.0 [96.4, 99.6] | 0.0 | 0.0 |  |
| 5% | 3 | 98.3 [96.5, 99.7] | 1.0 | 0.3 |  |
| 10% | 5 | 98.7 [96.9, 100.0] | 2.0 | 0.5 |  |
| 20% | 10 | 99.1 [97.6, 100.0] | 3.3 | 1.0 |  |
| 50% | 25 | 99.7 [98.7, 100.0] | 4.6 | 2.5 |  |

ECE 0.175 [0.124, 0.232]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.3, 0.4): 12 fields, mean confidence 0.33, accuracy 0.917; [0.6, 0.7): 101 fields, mean confidence 0.67, accuracy 0.970; [0.9, 1.0): 132 fields, mean confidence 1.00, accuracy 0.992.

## committed x agreement

Review curve, committed x agreement: 30 of 50 receipts flagged; 4 of 5 wrong fields and 114 of 245 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.0 [96.4, 99.6] | 0.0 | 0.0 |  |
| 5% | 3 | 98.3 [96.5, 99.7] | 1.0 | 0.3 |  |
| 10% | 5 | 98.7 [96.9, 100.0] | 2.0 | 0.5 |  |
| 20% | 10 | 99.1 [97.6, 100.0] | 3.3 | 1.0 |  |
| 50% | 25 | 99.7 [98.7, 100.0] | 4.6 | 2.5 |  |

ECE 0.177 [0.127, 0.235]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.3, 0.4): 14 fields, mean confidence 0.33, accuracy 0.857; [0.6, 0.7): 99 fields, mean confidence 0.67, accuracy 0.980; [0.9, 1.0): 132 fields, mean confidence 1.00, accuracy 0.992.

## committed, agreement breaks ties

Review curve, committed, agreement breaks ties: 30 of 50 receipts flagged; 4 of 5 wrong fields and 114 of 245 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.0 [96.4, 99.6] | 0.0 | 0.0 |  |
| 5% | 3 | 98.7 [96.6, 100.0] | 2.0 | 0.3 |  |
| 10% | 5 | 98.9 [97.3, 100.0] | 2.5 | 0.5 |  |
| 20% | 10 | 99.1 [97.7, 100.0] | 3.3 | 1.0 |  |
| 50% | 25 | 99.7 [98.7, 100.0] | 4.6 | 2.5 |  |

ECE 0.036 [0.008, 0.086]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 0.500; [0.9, 1.0): 243 fields, mean confidence 1.00, accuracy 0.984.

## Paired difference from the committed rule

Wrong fields taken out by review (expected), signal minus committed, with a paired 95% interval:

| Signal | 5% | 10% | 20% | 50% |
| --- | --- | --- | --- | --- |
| agreement | -1.0 [-1.5, 0.9] | -0.1 [-1.8, 1.8] | 0.8 [-0.4, 2.5] | 1.2 [0.0, 2.6] |
| committed x agreement | -1.0 [-1.5, 0.9] | -0.1 [-1.8, 1.8] | 0.8 [-0.4, 2.5] | 1.2 [0.0, 2.6] |
| committed, agreement breaks ties | 0.0 [-0.1, 0.9] | 0.4 [-0.2, 1.8] | 0.8 [-0.2, 2.5] | 1.2 [0.0, 2.6] |

