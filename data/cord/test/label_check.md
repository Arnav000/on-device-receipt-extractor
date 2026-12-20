# Gold label hand-check, cord-test-0000 to cord-test-0011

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

## Counts

- Fields checked: 60 (12 receipts x 5 fields)
- Agreed: 60
- Disagreed: 0
- Unreadable: 0

## Watch list (agree, but likely to look like model errors)

- cord-test-0000 cash, cord-test-0008 cash: gold null, receipt prints a card-payment amount equal to the total. Correct under the schema (cash is CORD's cashprice), but a model reading the tender line will be scored wrong.
- cord-test-0009 total: gold null, receipt has no total line. A model that copies the subtotal into total will be scored wrong; rule 2 says that is right.
- cord-test-0001 change: gold null though change computes to 0. A model that computes it will be scored wrong.
