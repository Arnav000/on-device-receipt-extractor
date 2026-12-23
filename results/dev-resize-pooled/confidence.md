# Confidence signals on results/dev-resize-pooled/data

Answers: results/dev-resize-pooled/shipped/predictions.jsonl. 100 receipts, 10000 bootstrap resamples of receipts.

## committed

Review curve, committed: 4 of 100 receipts flagged; 1 of 6 wrong fields and 8 of 494 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.8 [97.8, 99.6] | 0.0 | 0.0 |  |
| 5% | 5 | 99.2 [98.2, 99.8] | 2.0 | 0.3 | random selection, not measurement |
| 10% | 10 | 99.2 [98.3, 99.8] | 2.3 | 0.6 | random selection, not measurement |
| 20% | 20 | 99.2 [98.3, 99.8] | 2.7 | 1.2 | random selection, not measurement |
| 50% | 50 | 99.2 [98.3, 99.8] | 3.9 | 3.0 | random selection, not measurement |

ECE 0.022 [0.006, 0.047]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 4 fields, mean confidence 0.50, accuracy 0.750; [0.9, 1.0): 491 fields, mean confidence 1.00, accuracy 0.990.

## agreement

Review curve, agreement: 47 of 100 receipts flagged; 5 of 6 wrong fields and 171 of 494 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.8 [97.8, 99.6] | 0.0 | 0.0 |  |
| 5% | 5 | 99.0 [98.1, 99.8] | 1.5 | 0.3 |  |
| 10% | 10 | 99.4 [98.5, 100.0] | 3.3 | 0.6 |  |
| 20% | 20 | 99.6 [99.0, 100.0] | 4.5 | 1.2 |  |
| 50% | 50 | 100.0 [99.8, 100.0] | 6.0 | 3.0 | random selection, not measurement |

ECE 0.128 [0.095, 0.163]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.3, 0.4): 18 fields, mean confidence 0.33, accuracy 0.889; [0.6, 0.7): 153 fields, mean confidence 0.67, accuracy 0.980; [0.9, 1.0): 324 fields, mean confidence 1.00, accuracy 0.997.

## committed x agreement

Review curve, committed x agreement: 47 of 100 receipts flagged; 5 of 6 wrong fields and 173 of 494 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.8 [97.8, 99.6] | 0.0 | 0.0 |  |
| 5% | 5 | 99.0 [98.1, 99.8] | 1.5 | 0.3 |  |
| 10% | 10 | 99.4 [98.5, 100.0] | 3.3 | 0.6 |  |
| 20% | 20 | 99.6 [98.9, 100.0] | 4.4 | 1.2 |  |
| 50% | 50 | 100.0 [99.8, 100.0] | 6.0 | 3.0 | random selection, not measurement |

ECE 0.131 [0.098, 0.167]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.3, 0.4): 20 fields, mean confidence 0.33, accuracy 0.850; [0.5, 0.6): 2 fields, mean confidence 0.50, accuracy 1.000; [0.6, 0.7): 151 fields, mean confidence 0.67, accuracy 0.987; [0.9, 1.0): 322 fields, mean confidence 1.00, accuracy 0.997.

## committed, agreement breaks ties

Review curve, committed, agreement breaks ties: 47 of 100 receipts flagged; 5 of 6 wrong fields and 173 of 494 right fields flagged.

| Review share | Receipts reviewed | Accuracy on the rest | Wrong fields reviewed (expected) | Random review: wrong fields reviewed | |
| --- | --- | --- | --- | --- | --- |
| 0% | 0 | 98.8 [97.8, 99.6] | 0.0 | 0.0 |  |
| 5% | 5 | 99.2 [98.3, 99.8] | 2.2 | 0.3 |  |
| 10% | 10 | 99.4 [98.6, 100.0] | 3.3 | 0.6 |  |
| 20% | 20 | 99.6 [98.9, 100.0] | 4.4 | 1.2 |  |
| 50% | 50 | 100.0 [99.8, 100.0] | 6.0 | 3.0 | random selection, not measurement |

ECE 0.022 [0.006, 0.047]. Reliability: [0.0, 0.1): 5 fields, mean confidence 0.00, accuracy 1.000; [0.5, 0.6): 4 fields, mean confidence 0.50, accuracy 0.750; [0.9, 1.0): 491 fields, mean confidence 1.00, accuracy 0.990.

## Paired difference from the committed rule

Wrong fields taken out by review (expected), signal minus committed, with a paired 95% interval:

| Signal | 5% | 10% | 20% | 50% |
| --- | --- | --- | --- | --- |
| agreement | -0.6 [-2.0, 1.5] | 1.0 [-1.3, 3.2] | 1.8 [0.0, 4.2] | 2.1 [0.5, 4.1] |
| committed x agreement | -0.6 [-2.0, 1.5] | 1.0 [-1.3, 3.2] | 1.7 [0.0, 4.2] | 2.1 [0.5, 4.1] |
| committed, agreement breaks ties | 0.2 [-0.1, 1.4] | 1.1 [-0.2, 3.0] | 1.7 [0.0, 4.2] | 2.1 [0.5, 4.1] |

