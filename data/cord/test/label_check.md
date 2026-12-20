# Gold label hand-check, cord-test-0000 to cord-test-0049

Rule source: LABELLING.md (rule 1 drops separators; rule 2 says a field the receipt does not print is null, never computed). Each image was opened and read directly. "Not printed" means no line on the receipt carries that field.

| id | field | gold | receipt shows | verdict | note |
| --- | --- | --- | --- | --- | --- |
| cord-test-0000 | subtotal | 60000 | Subtotal 60.000 | agree | |
| cord-test-0000 | tax | 5455 | TAX 5.455 | agree | |
| cord-test-0000 | total | 60000 | TOTAL (Qty 2.00) 60.000 | agree | |
| cord-test-0000 | cash | null | not printed (EDC CIMB NIAGA card line 60.000) | agree | Paid by card; a model that reads any tender line as cash would score 60000 here |
| cord-test-0000 | change | null | not printed | agree | |
| cord-test-0001 | subtotal | null | not printed | agree | Items 17500+46000+27500 sum to the total but no subtotal line |
| cord-test-0001 | tax | null | not printed | agree | |
| cord-test-0001 | total | 91000 | TOTAL 91000 | agree | |
| cord-test-0001 | cash | 91000 | CASH 91000 | agree | |
| cord-test-0001 | change | null | not printed | agree | Change would compute to 0 but rule 2 keeps it null |
| cord-test-0002 | subtotal | 28000 | SUB TOTAL 28,000 | agree | Hand shadow over labels; amounts clear |
| cord-test-0002 | tax | null | not printed | agree | |
| cord-test-0002 | total | 28000 | TOTAL SALES 28,000 | agree | |
| cord-test-0002 | cash | 100000 | CASH 100,000 | agree | |
| cord-test-0002 | change | 72000 | CHANGE 72,000 | agree | |
| cord-test-0003 | subtotal | 11000 | SUBTOTAL 11,000 | agree | |
| cord-test-0003 | tax | null | not printed | agree | |
| cord-test-0003 | total | 11000 | TOTAL 11,000 | agree | |
| cord-test-0003 | cash | 11000 | CASH 11,000 | agree | |
| cord-test-0003 | change | null | not printed | agree | |
| cord-test-0004 | subtotal | 194000 | SUB_TOTAL 194,000 | agree | Faint crumpled print; arithmetic 194000-19400=174600 confirms the read |
| cord-test-0004 | tax | null | not printed (DISCOUNT 19,400 is not tax) | agree | |
| cord-test-0004 | total | 174600 | TOTAL 174,600 | agree | |
| cord-test-0004 | cash | 200000 | CASH 200,000 | agree | |
| cord-test-0004 | change | 25400 | CHANGE 25,400 | agree | 200000-174600=25400 confirms the read |
| cord-test-0005 | subtotal | 28182 | SUBTTL 28.182 | agree | |
| cord-test-0005 | tax | 2818 | PB-1 10% 2.818 | agree | PB-1 is the restaurant tax line |
| cord-test-0005 | total | 31000 | TOTAL 31.000 | agree | |
| cord-test-0005 | cash | 31000 | CASH 31.000 | agree | |
| cord-test-0005 | change | null | not printed | agree | |
| cord-test-0006 | subtotal | null | not printed | agree | |
| cord-test-0006 | tax | null | not printed | agree | |
| cord-test-0006 | total | 46000 | TOTAL 46,000 | agree | |
| cord-test-0006 | cash | 50000 | CASH 50,000 | agree | |
| cord-test-0006 | change | 4000 | CHANGE 4,000 | agree | |
| cord-test-0007 | subtotal | 100909 | Subtotal 100,909 | agree | |
| cord-test-0007 | tax | 10091 | PB1 (10%) 10,091 | agree | |
| cord-test-0007 | total | 111000 | Total 111,000 | agree | |
| cord-test-0007 | cash | 111000 | Cash Rp.111,000 | agree | |
| cord-test-0007 | change | null | not printed | agree | |
| cord-test-0008 | subtotal | 45455 | Sub Total 45,455 | agree | |
| cord-test-0008 | tax | 4545 | PB1 (10%) 4,545 | agree | |
| cord-test-0008 | total | 50000 | Total 50,000 | agree | |
| cord-test-0008 | cash | null | not printed (Card Payment 50,000) | agree | Paid by card; same ambiguity as cord-test-0000 |
| cord-test-0008 | change | null | not printed | agree | |
| cord-test-0009 | subtotal | 36000 | Sub Total 36000 | agree | |
| cord-test-0009 | tax | null | not printed | agree | Discount (0 %) has no amount |
| cord-test-0009 | total | null | not printed | agree | No total line; subtotal 36000 is the bill but rule 2 keeps total null |
| cord-test-0009 | cash | 50000 | Tunai 50000 | agree | Tunai = cash |
| cord-test-0009 | change | 14000 | Kembalian 14000 | agree | Kembalian = change |
| cord-test-0010 | subtotal | 17000 | SUB TOTAL 17,000 | agree | |
| cord-test-0010 | tax | null | not printed | agree | |
| cord-test-0010 | total | 17000 | GRAND TOTAL 17,000 | agree | |
| cord-test-0010 | cash | 20000 | CASH IDR 20,000 | agree | |
| cord-test-0010 | change | 3000 | CHANGE DUE 3,000 | agree | |
| cord-test-0011 | subtotal | null | not printed | agree | |
| cord-test-0011 | tax | null | not printed | agree | |
| cord-test-0011 | total | 230000 | TOTAL 230,000 | agree | |
| cord-test-0011 | cash | 230000 | CASH 230,000 | agree | Small print under TOTAL; legible |
| cord-test-0011 | change | 0 | CHANGE 0 | agree | Printed as 0, so 0 (not null) is right |
| cord-test-0012 | subtotal | null | not printed | agree | |
| cord-test-0012 | tax | null | not printed | agree | |
| cord-test-0012 | total | 120000 | TOTAL (2 item) 120,000 | agree | |
| cord-test-0012 | cash | null | not printed (CC.Visa.BCA 120,000) | agree | Paid by card |
| cord-test-0012 | change | 0 | Total Kembalian 0 | agree | Printed as 0 |
| cord-test-0013 | subtotal | 46636 | TOTAL 46,636 (then DPP 46,636) | agree | Pre-tax line is labelled TOTAL; GRAND TOTAL is the bill |
| cord-test-0013 | tax | 4664 | TAX 10.00 % 4,664 | agree | |
| cord-test-0013 | total | 51300 | GRAND TOTAL 51,300 | agree | |
| cord-test-0013 | cash | 52000 | TUNAI 52,000 | agree | |
| cord-test-0013 | change | 700 | KEMBALI 700 | agree | |
| cord-test-0014 | subtotal | 238000 | SUBTOTAL 238,000 | agree | |
| cord-test-0014 | tax | 25585 | PB1 25,585 | agree | Service 17,850 is not tax |
| cord-test-0014 | total | 281435 | TOTAL 281,435 | agree | |
| cord-test-0014 | cash | 200000 | CASH 200,000 | agree | Coupon 100,000 also tendered |
| cord-test-0014 | change | 18565 | Change 18,565 | agree | 300000-281435=18565 confirms the read |
| cord-test-0015 | subtotal | null | not printed | agree | |
| cord-test-0015 | tax | null | not printed | agree | |
| cord-test-0015 | total | 63000 | TOTAL 63.000 | agree | |
| cord-test-0015 | cash | 70000 | CASH 70.000 | agree | |
| cord-test-0015 | change | 7000 | CHANGED 7.000 | agree | |
| cord-test-0016 | subtotal | 63636 | Sub Total 63,636 | agree | |
| cord-test-0016 | tax | 6364 | PB1 (10%) 6,364 | agree | |
| cord-test-0016 | total | 70000 | Total 70,000 | agree | |
| cord-test-0016 | cash | 100000 | Cash Payment 100,000 | agree | |
| cord-test-0016 | change | 30000 | Change 30,000 | agree | |
| cord-test-0017 | subtotal | 91000 | Subtotal 91,000 | agree | |
| cord-test-0017 | tax | null | not printed | agree | Discount (0) is not tax |
| cord-test-0017 | total | 91000 | TOTAL Rp. 91,000 | agree | |
| cord-test-0017 | cash | null | not printed (Debit 91,000) | agree | Paid by card |
| cord-test-0017 | change | null | not printed | agree | |
| cord-test-0018 | subtotal | null | Sub Total 156000 | DISAGREE | Should be 156000; see Disagreements |
| cord-test-0018 | tax | null | not printed | agree | |
| cord-test-0018 | total | 156000 | not printed | DISAGREE | No total line; should be null, as on cord-test-0009 |
| cord-test-0018 | cash | 156000 | Tunai 156000 | agree | |
| cord-test-0018 | change | 0 | Kembalian Rp. 0 | agree | Printed as 0 |
| cord-test-0019 | subtotal | 160000 | NET SALES 160000 | agree | Faint, crumpled |
| cord-test-0019 | tax | 16000 | TAX 16000 | agree | |
| cord-test-0019 | total | 176000 | AMOUNT DUE 176000 | agree | |
| cord-test-0019 | cash | null | not printed | agree | Line below AMOUNT DUE is blurred out |
| cord-test-0019 | change | null | not printed | agree | |
| cord-test-0020 | subtotal | 325600 | SUBTOTAL 325,600 | agree | |
| cord-test-0020 | tax | 34351 | 10% PB1 34,351 | agree | Service chrg 17,908 is not tax |
| cord-test-0020 | total | 377859 | TOTAL 377,859 | agree | |
| cord-test-0020 | cash | null | not printed | agree | |
| cord-test-0020 | change | null | not printed | agree | |
| cord-test-0021 | subtotal | null | not printed | agree | |
| cord-test-0021 | tax | null | not printed | agree | |
| cord-test-0021 | total | 38000 | ***TOTAL Rp38.000 | agree | |
| cord-test-0021 | cash | 50000 | CASH Rp50.000 | agree | |
| cord-test-0021 | change | 12000 | CHANGE Rp12.000 | agree | |
| cord-test-0022 | subtotal | null | not printed | agree | |
| cord-test-0022 | tax | null | not printed | agree | |
| cord-test-0022 | total | 40000 | TOTAL 40,000 | agree | |
| cord-test-0022 | cash | 100000 | CASH 100,000 | agree | |
| cord-test-0022 | change | 60000 | CHANGE 60,000 | agree | |
| cord-test-0023 | subtotal | null | not printed | agree | |
| cord-test-0023 | tax | null | not printed | agree | |
| cord-test-0023 | total | 63000 | TOTAL 63,000 | agree | Green-tinted photo; legible |
| cord-test-0023 | cash | 70000 | CASH 70,000 | agree | |
| cord-test-0023 | change | 7000 | CHANGE 7,000 | agree | |
| cord-test-0024 | subtotal | null | not printed | agree | |
| cord-test-0024 | tax | null | not printed | agree | |
| cord-test-0024 | total | 118000 | Total. Rp.118.000 | agree | |
| cord-test-0024 | cash | null | not printed (Debet Card 118.000) | agree | Paid by card |
| cord-test-0024 | change | null | not printed | agree | |
| cord-test-0025 | subtotal | null | not printed | agree | |
| cord-test-0025 | tax | null | not printed | agree | |
| cord-test-0025 | total | 43000 | TOTAL 43,000 | agree | |
| cord-test-0025 | cash | 50000 | CASH 50,000 | agree | |
| cord-test-0025 | change | 7000 | CHANGE 7,000 | agree | |
| cord-test-0026 | subtotal | 138000 | Subtotal Rp 138.000 | agree | |
| cord-test-0026 | tax | null | not printed | agree | |
| cord-test-0026 | total | 138000 | Total Rp 138.000 | agree | |
| cord-test-0026 | cash | 138000 | Cash Rp 138.000 | agree | |
| cord-test-0026 | change | 0 | Change Rp 0 | agree | Printed as 0 |
| cord-test-0027 | subtotal | 56000 | SUBTOTAL 56,000 | agree | |
| cord-test-0027 | tax | 5600 | TAX 10% 5,600 | agree | |
| cord-test-0027 | total | 61600 | TOTAL 61,600 | agree | |
| cord-test-0027 | cash | 61600 | CHARGES 61,600 | agree | Tender line does not say cash or card; CORD tags it cashprice. See watch list |
| cord-test-0027 | change | null | not printed | agree | |
| cord-test-0028 | subtotal | 369000 | Sub Total 369,000 | agree | |
| cord-test-0028 | tax | 38745 | VAT 38,745 | agree | Service 18,450 is not tax |
| cord-test-0028 | total | 426195 | TOTAL 426,195 | agree | |
| cord-test-0028 | cash | null | not printed | agree | |
| cord-test-0028 | change | null | not printed | agree | |
| cord-test-0029 | subtotal | 132636 | SUB. TOTAL 132,636 | agree | |
| cord-test-0029 | tax | 13264 | RESTAURANT TAX 13,264 | agree | |
| cord-test-0029 | total | 145900 | GRAND TOTAL 145,900 | agree | |
| cord-test-0029 | cash | null | not printed (~BCA EDC [145,900]) | agree | Paid by card |
| cord-test-0029 | change | null | not printed | agree | |
| cord-test-0030 | subtotal | 28636 | Subtotal 28,636 | agree | |
| cord-test-0030 | tax | 2864 | PB1 (10%) 2,864 | agree | |
| cord-test-0030 | total | 31500 | Dine In Total 31,500 | agree | |
| cord-test-0030 | cash | 50000 | Cash 50,000 | agree | |
| cord-test-0030 | change | 18500 | Change 18,500 | agree | |
| cord-test-0031 | subtotal | 85500 | SUBTTL 85,500 | agree | |
| cord-test-0031 | tax | 18126 | PB1 10% 18,126 | agree | SVC CHG 6% 10,260 is not tax |
| cord-test-0031 | total | 113886 | TOTAL 113,886 | agree | |
| cord-test-0031 | cash | null | not printed | agree | Receipt ends at TOTAL |
| cord-test-0031 | change | null | not printed | agree | |
| cord-test-0032 | subtotal | 24000 | SUB-TOTAL 24.000 | agree | |
| cord-test-0032 | tax | null | not printed | agree | |
| cord-test-0032 | total | 24000 | GRANDTOTAL 24.000 | agree | |
| cord-test-0032 | cash | 50000 | CASH 50.000 | agree | |
| cord-test-0032 | change | 26000 | CHANGED 26.000 | agree | |
| cord-test-0033 | subtotal | 117500 | SUBTTL 117,500 | agree | |
| cord-test-0033 | tax | 19557 | PB1 10% 19,557 | agree | SVC CHG 6% 11,070 is not tax |
| cord-test-0033 | total | 148127 | TOTAL 148,127 | agree | Photo is cut just below TOTAL |
| cord-test-0033 | cash | null | not printed | agree | Nothing visible below TOTAL |
| cord-test-0033 | change | null | not printed | agree | |
| cord-test-0034 | subtotal | 85000 | Subtotal 85.000 | agree | Small scan; legible |
| cord-test-0034 | tax | 8500 | Pajak (10%) 8.500 | agree | Pajak = tax |
| cord-test-0034 | total | 93500 | Total 93.500 | agree | |
| cord-test-0034 | cash | 100000 | Tunai 100.000 | agree | |
| cord-test-0034 | change | 6500 | Kembali 6.500 | agree | |
| cord-test-0035 | subtotal | null | not printed | agree | |
| cord-test-0035 | tax | null | not printed | agree | |
| cord-test-0035 | total | 54000 | TOTAL 54,000 | agree | Second digit partly smudged; 104000-50000=54000 confirms |
| cord-test-0035 | cash | 104000 | CASH 104,000 | agree | |
| cord-test-0035 | change | 50000 | CHANGE 50,000 | agree | Second digit partly smudged |
| cord-test-0036 | subtotal | 40000 | ITEMS :1 40,000 | agree | Unlabelled item-sum line; CORD tags it subtotal. See watch list |
| cord-test-0036 | tax | null | not printed | agree | |
| cord-test-0036 | total | 40000 | Total........ 40,000 | agree | |
| cord-test-0036 | cash | 100000 | Pay Cash 100,000 | agree | |
| cord-test-0036 | change | 60000 | Change :60,000 | agree | |
| cord-test-0037 | subtotal | null | not printed | agree | |
| cord-test-0037 | tax | null | not printed | agree | |
| cord-test-0037 | total | null | TOTAL 20.000 | DISAGREE | Should be 20000; see Disagreements |
| cord-test-0037 | cash | 50000 | CASH 50.000 | agree | |
| cord-test-0037 | change | 30000 | CHANGED 30.000 | agree | |
| cord-test-0038 | subtotal | 561800 | ITEMS :13 561,800 | agree | Same item-sum line as cord-test-0036 |
| cord-test-0038 | tax | 60394 | PB1 60,394 | agree | Service charge 42,135 is not tax |
| cord-test-0038 | total | 664329 | Total........ 664,329 | agree | A cut-off line below it is unreadable |
| cord-test-0038 | cash | null | not printed | agree | |
| cord-test-0038 | change | null | not printed | agree | |
| cord-test-0039 | subtotal | null | not printed | agree | Very faint; three DISKON lines, no subtotal line |
| cord-test-0039 | tax | null | not printed | agree | |
| cord-test-0039 | total | null | TOTAL HRG : (amount cut off at photo edge) | unreadable | Line exists but the amount is cut off; items after discount sum to 3,112,800, equal to the card line. Null is defensible because the photo does not show it |
| cord-test-0039 | cash | null | not printed (BAYAR CREDIT CARD 3,112,800) | agree | Paid by card |
| cord-test-0039 | change | null | not printed | agree | |
| cord-test-0040 | subtotal | null | not printed | agree | |
| cord-test-0040 | tax | null | not printed | agree | |
| cord-test-0040 | total | 68000 | TOTAL 68,000 | agree | Faded scan; 54000+14000=68000 confirms |
| cord-test-0040 | cash | 100000 | CASH 100,000 | agree | |
| cord-test-0040 | change | 32000 | CHANGE 32,000 | agree | |
| cord-test-0041 | subtotal | 31601700 | Subtotal 316017.00 | DISAGREE | ".00" read as digits; should be 316017 |
| cord-test-0041 | tax | null | not printed | agree | Service Charge 5% + 48982.68 is not tax |
| cord-test-0041 | total | 36500000 | TOTAL 365000.00 | DISAGREE | ".00" read as digits; should be 365000 |
| cord-test-0041 | cash | null | not printed | agree | |
| cord-test-0041 | change | null | not printed | agree | |
| cord-test-0042 | subtotal | 15000 | Sub Total 15,000 | agree | |
| cord-test-0042 | tax | 1500 | P.Rest 10 % 1.500 | agree | Restaurant tax |
| cord-test-0042 | total | 16500 | Total 16,500 | agree | |
| cord-test-0042 | cash | 50000 | Cash 50,000 | agree | |
| cord-test-0042 | change | 33500 | Kembali 33,500 | agree | |
| cord-test-0043 | subtotal | 16500000 | Subtotal: Rp165000.00 | DISAGREE | ".00" read as digits; should be 165000 |
| cord-test-0043 | tax | 1500000 | Total Tax Included: Rp15000.00 | DISAGREE | Should be 15000 |
| cord-test-0043 | total | 16500000 | Total: Rp165000.00 | DISAGREE | Should be 165000 |
| cord-test-0043 | cash | 20000000 | Customer Paid Cash: Rp200000.00 | DISAGREE | Should be 200000 |
| cord-test-0043 | change | 3500000 | Customer Change: Rp35000.00 | DISAGREE | Should be 35000 |
| cord-test-0044 | subtotal | null | not printed | agree | |
| cord-test-0044 | tax | null | not printed | agree | |
| cord-test-0044 | total | 30000 | TOTAL 30.000 | agree | |
| cord-test-0044 | cash | 50000 | CASH 50.000 | agree | |
| cord-test-0044 | change | 20000 | CHANGED 20.000 | agree | |
| cord-test-0045 | subtotal | null | not printed | agree | |
| cord-test-0045 | tax | null | not printed | agree | |
| cord-test-0045 | total | 88000 | TOTAL 88.000 | agree | |
| cord-test-0045 | cash | 88000 | CASH 88.000 | agree | |
| cord-test-0045 | change | 0 | CHANGED 0 | agree | Printed as 0 |
| cord-test-0046 | subtotal | null | not printed | agree | Two blurred lines above Total: cannot be read |
| cord-test-0046 | tax | null | not printed | agree | |
| cord-test-0046 | total | 40000 | Total: 40,000 | agree | |
| cord-test-0046 | cash | 40000 | Cash: 40,000 | agree | |
| cord-test-0046 | change | 0 | CHANGE 0 | agree | Printed as 0 |
| cord-test-0047 | subtotal | null | not printed | agree | |
| cord-test-0047 | tax | null | not printed | agree | Total discount 0.00 is not tax |
| cord-test-0047 | total | 6300000 | Total 63,000.00 | DISAGREE | ".00" read as digits; should be 63000 |
| cord-test-0047 | cash | null | not printed (Card Payment DEBIT CARD 63,000.00) | agree | Paid by card |
| cord-test-0047 | change | null | not printed | agree | |
| cord-test-0048 | subtotal | 22728 | Subtotal: 22,728 | agree | Printed below PB1 |
| cord-test-0048 | tax | 2272 | PB1: 2,272 | agree | |
| cord-test-0048 | total | 25000 | Total: 25,000 | agree | |
| cord-test-0048 | cash | 100000 | Cash: 100,000 | agree | |
| cord-test-0048 | change | 75000 | CHANGE: 75,000 | agree | |
| cord-test-0049 | subtotal | 23000 | SUBTOTAL 23,000 | agree | |
| cord-test-0049 | tax | null | not printed | agree | |
| cord-test-0049 | total | 23000 | DUE 23,000 | agree | DUE is the bill line |
| cord-test-0049 | cash | 50000 | CASH 50,000 | agree | Shadow over first digit; 23000+27000=50000 confirms |
| cord-test-0049 | change | 27000 | CHANGE 27,000 | agree | |

## Counts

- Fields checked: 250 (50 receipts x 5 fields)
- Agreed: 238 (0000-0011: 60; 0012-0049: 178)
- Disagreed: 11 (all in 0012-0049; see Disagreements)
- Unreadable: 1 (cord-test-0039 total)

## Watch list (agree, but likely to look like model errors)

- cord-test-0000 cash, cord-test-0008 cash: gold null, receipt prints a card-payment amount equal to the total. Correct under the schema (cash is CORD's cashprice), but a model reading the tender line will be scored wrong.
- cord-test-0009 total: gold null, receipt has no total line. A model that copies the subtotal into total will be scored wrong; rule 2 says that is right.
- cord-test-0001 change: gold null though change computes to 0. A model that computes it will be scored wrong.
- cord-test-0012 cash, cord-test-0017 cash, cord-test-0024 cash, cord-test-0029 cash, cord-test-0039 cash, cord-test-0047 cash: gold null, paid by card or debit. Same trap as cord-test-0000.
- cord-test-0013 subtotal: the pre-tax line is labelled TOTAL (46,636) and the bill is GRAND TOTAL. A model that reads the TOTAL line as total will be scored wrong.
- cord-test-0027 cash: gold 61600 from a line labelled CHARGES, which does not say cash or card. CORD tags it cashprice. Kept as agree, but this is the weakest agree in the set: under the card-payment reading it would be null.
- cord-test-0036 subtotal, cord-test-0038 subtotal: gold comes from an "ITEMS :n" line with no subtotal label. A model that leaves subtotal null will be scored wrong.
- cord-test-0014, 0020, 0028, 0031, 0033, 0038 tax: a service-charge line sits next to the tax line. A model that takes the service charge, or adds the two, will be scored wrong. On cord-test-0041 the only such line is a service charge, so tax is null.
- cord-test-0039 total: gold null. The TOTAL HRG line exists but its amount is cut off at the photo edge; the card line shows 3,112,800.

## Disagreements

Gold is unchanged. The proposed label is what the receipt prints under LABELLING.md, reading a trailing ".00" as a decimal mark rather than a separator.

Rule 1 drops every separator on the premise that CORD amounts have no decimals. Three receipts (0041, 0043, 0047) print two decimal places, so the ".00" was kept as two extra digits and the amount is 100 times too large. Eight of the 11 disagreements are this one cause. The fix belongs in the label derivation (strip a trailing ".dd" before dropping separators), not in per-row edits.

| id | field | gold | proposed | why |
| --- | --- | --- | --- | --- |
| cord-test-0018 | subtotal | null | 156000 | Receipt prints Sub Total 156000 |
| cord-test-0018 | total | 156000 | null | No total line; CORD put the Sub Total amount under total. Rule 2 keeps it null, as on cord-test-0009 |
| cord-test-0037 | total | null | 20000 | Receipt prints TOTAL 20.000 |
| cord-test-0041 | subtotal | 31601700 | 316017 | Printed 316017.00 |
| cord-test-0041 | total | 36500000 | 365000 | Printed 365000.00 |
| cord-test-0043 | subtotal | 16500000 | 165000 | Printed Rp165000.00 |
| cord-test-0043 | tax | 1500000 | 15000 | Printed Rp15000.00 |
| cord-test-0043 | total | 16500000 | 165000 | Printed Rp165000.00 |
| cord-test-0043 | cash | 20000000 | 200000 | Printed Rp200000.00 |
| cord-test-0043 | change | 3500000 | 35000 | Printed Rp35000.00 |
| cord-test-0047 | total | 6300000 | 63000 | Printed 63,000.00 |
