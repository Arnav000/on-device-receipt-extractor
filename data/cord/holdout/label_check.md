# Label check: holdout, 100 receipts, 500 fields

The labels in `gold.jsonl` were read from the images and committed (`0328c8d`) before CORD's annotations for these receipts were opened. They were then compared once, with `python data/prepare_holdout.py --compare`. 497 of 500 fields agree. The three that differ were settled by the image, and no label changed:

| Receipt | Field | Label | CORD | What the image prints |
| --- | --- | --- | --- | --- |
| test 0071 | subtotal | 198000 | null | `Sub Total 198000` |
| test 0071 | total | null | 198000 | no total line; the line under Sub Total is blurred. CORD files the Sub Total amount as the total |
| test 0095 | change | 201 | null | `KEMBALI 201`; CORD's annotation has no change |

Receipts where the rule had to choose:

- test 0051 and 0089: the subtotal is the amount on the `ITEMS` line.
- test 0057 and 0076: the only grand amount is on the cash line, so total is null.
- test 0071: change is printed as 22000, though 200200 less 198000 is 2200. The label is what is printed.
- test 0099: `TUNAI 0` beside `NON TUNAI 75,000`, so cash is 0.
- validation 0061: change is `Total Kembalian 1,800`; the line above it is blurred.
- validation 0077: the tax is already inside the subtotal; 5272.73 is labelled 5272.
- validation 0094: `OTHERS 7.280` is probably the tax but isn't labelled as one, so tax is null.

Nothing has been scored on this set.
