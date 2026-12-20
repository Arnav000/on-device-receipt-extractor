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

1. An amount is an integer in the receipt's currency units. All separators and symbols are dropped, so `1,591,600`, `1.591.600` and `Rp 1591600` are the same amount. CORD amounts are whole rupiah, so no decimal handling is needed.
2. A field the receipt does not print is `null`. It is never computed from the other fields, even when the arithmetic would give it.
3. When CORD lists a key twice in one section, the first occurrence is the label.
4. A prediction is correct only when it equals the label exactly after rule 1. `null` matches only `null`.

Known gap: these labels are CORD's, not hand-checked. Before publishing a number, hand-check a sample of them and record any disagreements here.
