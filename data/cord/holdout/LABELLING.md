# Holdout labelling rule

100 CORD v2 receipts (CC-BY-4.0, Park et al., 2019) kept for one use: the cloud-baseline comparison. **Do not score, inspect errors on, or tune against this set before then.** Once it has been scored it is a development set, as validation is now.

## Which receipts

| CORD split | Receipts | Count |
| --- | --- | --- |
| test | 0050–0099 except 0084, 0093, 0096 | 47 |
| validation | 0050–0099 except 0058, 0059, 0073 | 47 |
| train | 0000–0005, to fill the six places | 6 |

None is in `data/cord/test/` or `data/cord/validation/` (receipts 0000–0049 of those splits). Ids keep CORD's own split and index. Rebuild the images with `python data/prepare_holdout.py`.

## Duplicates

`data/find_duplicates.py` compares every pair two ways: a 256-bit difference hash of the image (distance 50 or less), and the full list of prices in CORD's annotation. It finds both known validation pairs (0016/0038 and 0027/0044). Every pair it listed was then viewed side by side. Pairs sharing at least 60% of their prices, or with an image distance of 75 or less, were listed as well; the 6 closest of those on price were viewed and all were different purchases.

| Left out | Matches | What it is |
| --- | --- | --- |
| validation 0059 | test 0038 (used) | the same photo |
| test 0084 | validation 0014 (used) | same shop, same amounts, items in another order |
| test 0093 | validation 0027 and 0044 (used) | same shop, item and amounts, another photo |
| test 0096 | validation 0004 (used) | same shop and amounts, a different variant |
| validation 0058 | test 0080 (holdout) | same shop and amounts, a different variant |
| validation 0073 | test 0068 (holdout) | same shop chain, item and amounts |

Only the first is certainly the same receipt. The others go too: the same layout with the same five answers is not a second independent receipt. Receipts from one shop with different amounts stay in.

## How the labels were made

an AI assistant (an AI model), not a person, read each image and wrote down all five fields before seeing CORD's annotation for it. Faint, cropped or partly blurred receipts were enlarged first. GLM-OCR's output and the field parser were not run on these receipts.

## Rules

Rules 1, 2 and 4 of `LABELLING.md` at the repository root apply: an amount is an integer with separators and a printed two-digit decimal part dropped (`Rp5272.73` is 5272); a field the receipt doesn't print is `null` and is never computed; a prediction counts only when it equals the label exactly. A printed 0 is 0. A printed minus sign is dropped (`Cash CHANGE -16,000` is 16000). Labels are what the receipt prints, even when its sums don't close.

Which printed line is which field, following how the test and validation labels treat the same lines:

- **subtotal**: Subtotal, SUBTTL, NET SALES. Also an amount on an `ITEMS :n` line. Where a receipt prints `TOTAL`, then tax, then `GRAND TOTAL`, the first is the subtotal.
- **tax**: Tax, PB1, PPN, Pajak, P.Rest, P.Resto. Not service charge or rounding. `Pajak -` prints no amount, so it is null. A line labelled only `OTHERS` is not a tax line.
- **total**: Total, Grand Total, TL, Due, Total Due, Total Sales, Total Bayar. If the only grand amount is on the `CASH` line, it is cash and total is null.
- **cash**: the cash handed over: Cash, Tunai, Tendered, CATEND, Bayar, Uang Bayar, Pay Cash. Where a tendered line and a cash line differ, the tendered one. Cards, e-wallets, vouchers and gift cards are not cash. `TUNAI 0` is 0.
- **change**: Change, Changed, CG, Kembali, Kembalian. Where a receipt prints a `Total Kembalian`, that one.
- CORD's publishers blurred some lines. A blurred line counts as not printed.
