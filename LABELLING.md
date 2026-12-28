# Labelling rule

Corpus: CORD v2 (`naver-clova-ix/cord-v2` on Hugging Face), Indonesian shop and restaurant receipts, licensed CC-BY-4.0. Labels here derive from CORD's own `gt_parse` annotations and may be redistributed with attribution to CORD (Park et al., 2019).

Five fields, all amounts:

| Field | CORD source |
| --- | --- |
| subtotal | `sub_total.subtotal_price` |
| tax | `sub_total.tax_price` |
| total | `total.total_price` |
| cash | `total.cashprice` |
| change | `total.changeprice` |

Rules:

1. An amount is an integer in the receipt's currency units. All separators and symbols are dropped, so `1,591,600`, `1.591.600` and `Rp 1591600` are the same amount. CORD amounts are whole rupiah, but a few receipts print a decimal part (`316,017.00`, `9,817.8`). A trailing separator followed by one or two digits is that decimal part, and it is dropped before the separators are stripped, so `316,017.00` is 316017, not 31601700.
2. A field the receipt does not print is `null`. It is never computed from the other fields, even when the arithmetic would give it.
3. When CORD lists a key twice in one section, the first occurrence is the label.
4. A prediction is correct only when it equals the label exactly after rule 1. `null` matches only `null`.

Hand-check so far: receipts cord-test-0000 to 0011 (60 fields) were checked against the images, and all 60 agree with these rules (`data/cord/test/label_check.md`). Four of them are null where a model is likely to fill something in. On 0000 and 0008 the payment is by card, so there is no cash amount. 0009 prints only a Sub Total, so total is null. On 0001 change is null even though the arithmetic gives 0. Receipts 0012 to 0049 were then checked too: 250 fields across all 50 receipts. 11 disagreed. 8 of those were the decimal bug above, now fixed in `data/prepare_cord.py`. The other 3 were errors in CORD's own annotation (0018 has subtotal and total swapped; 0037 is missing its total), corrected in `data/cord/test/overrides.json`. One field is unreadable: 0039's total is cut off at the photo edge, so it stays null.

`normalizeAmount` in `src/record.js` applies the same decimal rule to predictions, so a model answer of "316,017.00" scores as 316017. One-digit decimals were added to both on 2026-12-29. The committed labels are from before that: the tax on `cord-train-0744` and `cord-train-0778` is still 98178 and 49541 in `data/cord/train-dev/gold.jsonl`, where the fixed script gives 9817 and 4954. They are kept so the published scores can be reproduced.
