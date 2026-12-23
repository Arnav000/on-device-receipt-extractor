# Confidence signals on results/dev-resize-pooled/data

Answers: results/dev-resize-pooled/shipped/predictions.jsonl. 100 receipts, 10000 bootstrap resamples of receipts.

## committed

Review curve, committed: 12 of 100 receipts flagged; 11 of 29 wrong fields and 15 of 471 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 94.2 [91.6, 96.6] | 0.0 | 0.0 |  |
| 5% | 5 | 95.0 [92.3, 97.5] | 5.5 | 1.5 |  |
| 10% | 10 | 96.3 [93.4, 98.4] | 12.3 | 2.9 |  |
| 20% | 20 | 96.8 [94.4, 98.7] | 16.3 | 5.8 | random selection, not measurement |
| 50% | 50 | 96.8 [94.4, 98.7] | 21.0 | 14.5 | random selection, not measurement |

ECE 0.047 [0.024, 0.079]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 21 fields, mean confidence 0.50, accuracy 0.476; [0.9, 1.0): 474 fields, mean confidence 1.00, accuracy 0.962.

## agreement

Review curve, agreement: 52 of 100 receipts flagged; 11 of 29 wrong fields and 167 of 471 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 94.2 [91.6, 96.6] | 0.0 | 0.0 |  |
| 5% | 5 | 94.5 [91.8, 97.0] | 3.1 | 1.5 |  |
| 10% | 10 | 95.1 [92.3, 97.6] | 6.9 | 2.9 |  |
| 20% | 20 | 95.5 [92.6, 98.0] | 11.1 | 5.8 |  |
| 50% | 50 | 95.1 [90.9, 98.5] | 16.6 | 14.5 |  |

ECE 0.152 [0.117, 0.189]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.3, 0.4): 19 fields, mean confidence 0.33, accuracy 0.895; [0.6, 0.7): 154 fields, mean confidence 0.67, accuracy 0.942; [0.9, 1.0): 322 fields, mean confidence 1.00, accuracy 0.944.

## committed x agreement

Review curve, committed x agreement: 56 of 100 receipts flagged; 18 of 29 wrong fields and 174 of 471 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 94.2 [91.6, 96.6] | 0.0 | 0.0 |  |
| 5% | 5 | 94.6 [91.9, 97.0] | 3.4 | 1.5 |  |
| 10% | 10 | 95.3 [92.4, 97.8] | 7.7 | 2.9 |  |
| 20% | 20 | 97.2 [94.0, 99.3] | 17.8 | 5.8 |  |
| 50% | 50 | 97.3 [93.7, 99.9] | 22.3 | 14.5 |  |

ECE 0.143 [0.111, 0.182]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.3, 0.4): 26 fields, mean confidence 0.33, accuracy 0.769; [0.5, 0.6): 14 fields, mean confidence 0.50, accuracy 0.500; [0.6, 0.7): 147 fields, mean confidence 0.67, accuracy 0.966; [0.9, 1.0): 308 fields, mean confidence 1.00, accuracy 0.964.

## committed, agreement breaks ties

Review curve, committed, agreement breaks ties: 56 of 100 receipts flagged; 18 of 29 wrong fields and 174 of 471 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 94.2 [91.6, 96.6] | 0.0 | 0.0 |  |
| 5% | 5 | 95.2 [92.4, 97.7] | 6.4 | 1.5 |  |
| 10% | 10 | 96.4 [93.6, 98.5] | 12.7 | 2.9 |  |
| 20% | 20 | 97.4 [94.8, 99.3] | 18.6 | 5.8 |  |
| 50% | 50 | 97.3 [93.7, 99.9] | 22.3 | 14.5 |  |

ECE 0.047 [0.024, 0.079]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 21 fields, mean confidence 0.50, accuracy 0.476; [0.9, 1.0): 474 fields, mean confidence 1.00, accuracy 0.962.

## Paired difference from the committed rule

Wrong fields taken out by review (expected), signal minus committed, with a paired 95% interval:

| Signal | 5% | 10% | 20% | 50% |
| --- | --- | --- | --- | --- |
| agreement | -2.4 [-4.9, -0.3] | -5.3 [-9.4, -0.5] | -5.2 [-12.8, 1.5] | -4.4 [-11.6, 2.0] |
| committed x agreement | -2.0 [-4.3, -0.1] | -4.6 [-8.1, 0.4] | 1.6 [-6.5, 4.7] | 1.3 [-3.3, 5.1] |
| committed, agreement breaks ties | 0.9 [-0.5, 2.4] | 0.4 [-0.2, 2.4] | 2.3 [-0.3, 4.8] | 1.3 [-3.3, 5.1] |

