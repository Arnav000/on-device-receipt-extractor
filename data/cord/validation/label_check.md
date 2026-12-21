# Gold label hand-check, cord-validation-0000 to cord-validation-0049

Rule source: LABELLING.md (rule 1 drops separators and a trailing two-digit decimal part; rule 2 says a field the receipt does not print is null, never computed). Each image was opened and read directly. "Not printed" means no line on the receipt carries that field. The "receipt shows" column is the amount as read off the image, normalised by rule 1.

| id | field | gold | receipt shows | verdict | note |
| --- | --- | --- | --- | --- | --- |
| cord-validation-0000 | subtotal | null | not printed | agree |  |
| cord-validation-0000 | tax | null | not printed | agree |  |
| cord-validation-0000 | total | 45500 | 45500 | agree |  |
| cord-validation-0000 | cash | 50000 | 50000 | agree |  |
| cord-validation-0000 | change | 4500 | 4500 | agree |  |
| cord-validation-0001 | subtotal | null | not printed | agree |  |
| cord-validation-0001 | tax | null | not printed | agree |  |
| cord-validation-0001 | total | 23000 | 23000 | agree |  |
| cord-validation-0001 | cash | 50000 | 50000 | agree |  |
| cord-validation-0001 | change | 27000 | 27000 | agree |  |
| cord-validation-0002 | subtotal | 18181 | 18181 | agree |  |
| cord-validation-0002 | tax | 1818 | 1818 | agree |  |
| cord-validation-0002 | total | 20000 | 20000 | agree |  |
| cord-validation-0002 | cash | 100000 | 100000 | agree |  |
| cord-validation-0002 | change | 80000 | 80000 | agree |  |
| cord-validation-0003 | subtotal | 28000 | 28000 | agree |  |
| cord-validation-0003 | tax | 0 | 0 | agree | PB1 printed as 0, so 0 (not null) |
| cord-validation-0003 | total | 28000 | 28000 | agree |  |
| cord-validation-0003 | cash | 28000 | 28000 | agree |  |
| cord-validation-0003 | change | 0 | 0 | agree |  |
| cord-validation-0004 | subtotal | 41000 | 41000 | agree | Unlabelled ITEMS :1 line; CORD tags it subtotal (same pattern as test 0036) |
| cord-validation-0004 | tax | null | not printed | agree |  |
| cord-validation-0004 | total | 41000 | 41000 | agree |  |
| cord-validation-0004 | cash | 50000 | 50000 | agree |  |
| cord-validation-0004 | change | 9000 | 9000 | agree |  |
| cord-validation-0005 | subtotal | 7273 | 7273 | agree | Printed NETT AMT |
| cord-validation-0005 | tax | 727 | 727 | agree | Printed TAX AMT |
| cord-validation-0005 | total | 8000 | 8000 | agree |  |
| cord-validation-0005 | cash | 8000 | 8000 | agree |  |
| cord-validation-0005 | change | null | not printed | agree |  |
| cord-validation-0006 | subtotal | null | not printed | agree |  |
| cord-validation-0006 | tax | null | not printed | agree |  |
| cord-validation-0006 | total | 123000 | 123000 | agree | First digit of two item prices clipped, but TOTAL and CARD both read 123,000 and items sum to it; the ',000' of the total is partly clipped yet legible |
| cord-validation-0006 | cash | null | not printed | agree | Paid by card (CARD 123,000) |
| cord-validation-0006 | change | null | not printed | agree |  |
| cord-validation-0007 | subtotal | 63636 | 63636 | agree |  |
| cord-validation-0007 | tax | 5409 | 5409 | agree |  |
| cord-validation-0007 | total | 59500 | 59500 | agree | Total is after the 9,545 discount; PB1 5,409 is the tax |
| cord-validation-0007 | cash | 100000 | 100000 | agree |  |
| cord-validation-0007 | change | 40500 | 40500 | agree |  |
| cord-validation-0008 | subtotal | 11700 | 11700 | agree |  |
| cord-validation-0008 | tax | null | not printed | agree |  |
| cord-validation-0008 | total | 11700 | 11700 | agree |  |
| cord-validation-0008 | cash | 20000 | 20000 | agree |  |
| cord-validation-0008 | change | 8300 | 8300 | agree |  |
| cord-validation-0009 | subtotal | null | not printed | agree |  |
| cord-validation-0009 | tax | null | not printed | agree |  |
| cord-validation-0009 | total | 20000 | 20000 | agree |  |
| cord-validation-0009 | cash | 20000 | 20000 | agree |  |
| cord-validation-0009 | change | 0 | 0 | agree |  |
| cord-validation-0010 | subtotal | null | not printed | agree |  |
| cord-validation-0010 | tax | null | not printed | agree |  |
| cord-validation-0010 | total | 60000 | 60000 | agree |  |
| cord-validation-0010 | cash | 60000 | 60000 | agree |  |
| cord-validation-0010 | change | 0 | 0 | agree |  |
| cord-validation-0011 | subtotal | 81000 | 81000 | agree |  |
| cord-validation-0011 | tax | 8100 | 8100 | agree |  |
| cord-validation-0011 | total | 89100 | 89100 | agree |  |
| cord-validation-0011 | cash | null | not printed | agree | Paid by card (Kartu 89.100) |
| cord-validation-0011 | change | 0 | 0 | agree | Printed as 0 |
| cord-validation-0012 | subtotal | null | not printed | agree |  |
| cord-validation-0012 | tax | null | not printed | agree |  |
| cord-validation-0012 | total | 72000 | 72000 | agree |  |
| cord-validation-0012 | cash | null | not printed | agree | Paid by GoPay (72.000) |
| cord-validation-0012 | change | 0 | 0 | agree | Printed as 0 |
| cord-validation-0013 | subtotal | 41364 | 41364 | agree |  |
| cord-validation-0013 | tax | 4136 | 4136 | agree |  |
| cord-validation-0013 | total | 45500 | 45500 | agree |  |
| cord-validation-0013 | cash | 50000 | 50000 | agree |  |
| cord-validation-0013 | change | 4500 | 4500 | agree | Printed as -4,500; rule 1 drops the sign symbol, so 4500 (see watch list) |
| cord-validation-0014 | subtotal | 36000 | 36000 | agree |  |
| cord-validation-0014 | tax | 3600 | 3600 | agree |  |
| cord-validation-0014 | total | 39600 | 39600 | agree |  |
| cord-validation-0014 | cash | null | not printed | agree | Tender line is labelled Other 39.600, not cash; CORD leaves cash null |
| cord-validation-0014 | change | null | not printed | agree |  |
| cord-validation-0015 | subtotal | 54000 | 54000 | agree |  |
| cord-validation-0015 | tax | 5400 | 5400 | agree |  |
| cord-validation-0015 | total | 59400 | 59400 | agree |  |
| cord-validation-0015 | cash | 100000 | 100000 | agree |  |
| cord-validation-0015 | change | 40600 | 40600 | agree |  |
| cord-validation-0016 | subtotal | null | not printed | agree | A line labelled TT (20,000) sits above TOTAL; see watch list |
| cord-validation-0016 | tax | null | not printed | agree |  |
| cord-validation-0016 | total | 20000 | 20000 | agree |  |
| cord-validation-0016 | cash | 100000 | 100000 | agree |  |
| cord-validation-0016 | change | 80000 | 80000 | agree |  |
| cord-validation-0017 | subtotal | 20000 | 20000 | agree |  |
| cord-validation-0017 | tax | null | not printed | agree |  |
| cord-validation-0017 | total | 20000 | 20000 | agree |  |
| cord-validation-0017 | cash | 100000 | 100000 | agree |  |
| cord-validation-0017 | change | 80000 | 80000 | agree |  |
| cord-validation-0018 | subtotal | null | not printed | agree |  |
| cord-validation-0018 | tax | null | not printed | agree |  |
| cord-validation-0018 | total | 25000 | 25000 | agree |  |
| cord-validation-0018 | cash | 100000 | 100000 | agree |  |
| cord-validation-0018 | change | 75000 | 75000 | agree |  |
| cord-validation-0019 | subtotal | null | not printed | agree |  |
| cord-validation-0019 | tax | null | not printed | agree |  |
| cord-validation-0019 | total | 42500 | 42500 | agree |  |
| cord-validation-0019 | cash | 50000 | 50000 | agree |  |
| cord-validation-0019 | change | 7500 | 7500 | agree |  |
| cord-validation-0020 | subtotal | 15000 | 15000 | agree |  |
| cord-validation-0020 | tax | 1500 | 1500 | agree |  |
| cord-validation-0020 | total | 16500 | 16500 | agree |  |
| cord-validation-0020 | cash | 20000 | 20000 | agree |  |
| cord-validation-0020 | change | 3500 | 3500 | agree |  |
| cord-validation-0021 | subtotal | 194726 | 194726 | agree | Printed Net Total; Srv Ch 9,736 is not tax |
| cord-validation-0021 | tax | 20446 | 20446 | agree |  |
| cord-validation-0021 | total | 224908 | 224908 | agree |  |
| cord-validation-0021 | cash | null | not printed | agree | Paid by Visa |
| cord-validation-0021 | change | null | not printed | agree |  |
| cord-validation-0022 | subtotal | 280000 | 280000 | agree |  |
| cord-validation-0022 | tax | 28000 | 28000 | agree |  |
| cord-validation-0022 | total | 308000 | 308000 | agree |  |
| cord-validation-0022 | cash | null | not printed | agree | Paid by BCA Card |
| cord-validation-0022 | change | null | not printed | agree |  |
| cord-validation-0023 | subtotal | 18182 | 18182 | agree | Printed Subtotal; layout shifts values one line (PAJAK 10% = 1,818) |
| cord-validation-0023 | tax | 1818 | 1818 | agree |  |
| cord-validation-0023 | total | 20000 | 20000 | agree |  |
| cord-validation-0023 | cash | 20000 | 20000 | agree |  |
| cord-validation-0023 | change | null | not printed | agree |  |
| cord-validation-0024 | subtotal | null | not printed | agree |  |
| cord-validation-0024 | tax | null | not printed | agree |  |
| cord-validation-0024 | total | 80500 | 80500 | agree |  |
| cord-validation-0024 | cash | 100000 | 100000 | agree |  |
| cord-validation-0024 | change | 19500 | 19500 | agree |  |
| cord-validation-0025 | subtotal | 180000 | 180000 | agree |  |
| cord-validation-0025 | tax | 18900 | 18900 | agree | Printed Pb 1; Service Charge 9,000 is not tax |
| cord-validation-0025 | total | 207900 | 207900 | agree |  |
| cord-validation-0025 | cash | null | not printed | agree |  |
| cord-validation-0025 | change | null | not printed | agree |  |
| cord-validation-0026 | subtotal | null | not printed | agree |  |
| cord-validation-0026 | tax | null | not printed | agree |  |
| cord-validation-0026 | total | 35000 | 35000 | agree |  |
| cord-validation-0026 | cash | null | not printed | agree |  |
| cord-validation-0026 | change | null | not printed | agree |  |
| cord-validation-0027 | subtotal | 16363 | 16363 | agree | Same image as cord-validation-0044 |
| cord-validation-0027 | tax | 1636 | 1636 | agree |  |
| cord-validation-0027 | total | 17999 | 17999 | agree |  |
| cord-validation-0027 | cash | null | not printed | agree |  |
| cord-validation-0027 | change | null | not printed | agree |  |
| cord-validation-0028 | subtotal | null | not printed | agree |  |
| cord-validation-0028 | tax | null | not printed | agree |  |
| cord-validation-0028 | total | 22000 | 22000 | agree |  |
| cord-validation-0028 | cash | 22000 | 22000 | agree |  |
| cord-validation-0028 | change | 0 | 0 | agree |  |
| cord-validation-0029 | subtotal | 30000 | 30000 | agree |  |
| cord-validation-0029 | tax | null | not printed | agree |  |
| cord-validation-0029 | total | null | not printed | agree | No total line; subtotal 30000 is the bill but rule 2 keeps total null |
| cord-validation-0029 | cash | 50000 | 50000 | agree |  |
| cord-validation-0029 | change | 20000 | 20000 | agree |  |
| cord-validation-0030 | subtotal | null | not printed | agree |  |
| cord-validation-0030 | tax | null | not printed | agree |  |
| cord-validation-0030 | total | 21000 | 21000 | agree |  |
| cord-validation-0030 | cash | 50000 | 50000 | agree |  |
| cord-validation-0030 | change | 29000 | 29000 | agree |  |
| cord-validation-0031 | subtotal | null | not printed | agree |  |
| cord-validation-0031 | tax | null | not printed | agree |  |
| cord-validation-0031 | total | 24000 | 24000 | agree |  |
| cord-validation-0031 | cash | 24000 | 24000 | agree |  |
| cord-validation-0031 | change | 0 | 0 | agree |  |
| cord-validation-0032 | subtotal | 6000 | 6000 | agree |  |
| cord-validation-0032 | tax | null | not printed | agree |  |
| cord-validation-0032 | total | 6000 | 6000 | agree |  |
| cord-validation-0032 | cash | null | not printed | agree |  |
| cord-validation-0032 | change | null | not printed | agree |  |
| cord-validation-0033 | subtotal | null | not printed | agree |  |
| cord-validation-0033 | tax | null | not printed | agree |  |
| cord-validation-0033 | total | 57500 | 57500 | agree |  |
| cord-validation-0033 | cash | 7500 | 7500 | agree | Gift card GIFT50 50,000 also tendered; CASH line is 7,500 |
| cord-validation-0033 | change | 0 | 0 | agree |  |
| cord-validation-0034 | subtotal | 243000 | 243000 | agree |  |
| cord-validation-0034 | tax | 25758 | 25758 | agree | PB1 10%; SVC CHG 14,580 is not tax |
| cord-validation-0034 | total | 283338 | 283338 | agree |  |
| cord-validation-0034 | cash | null | not printed | agree | Paid by Visa |
| cord-validation-0034 | change | null | not printed | agree |  |
| cord-validation-0035 | subtotal | 261000 | 261000 | agree |  |
| cord-validation-0035 | tax | 27666 | 27666 | agree | PB1 10%; SVC CHG 15,660 is not tax |
| cord-validation-0035 | total | 304326 | 304326 | agree |  |
| cord-validation-0035 | cash | null | not printed | agree | Receipt ends at TOTAL |
| cord-validation-0035 | change | null | not printed | agree |  |
| cord-validation-0036 | subtotal | 17272 | 17272 | agree |  |
| cord-validation-0036 | tax | 1727 | 1727 | agree |  |
| cord-validation-0036 | total | 18999 | 18999 | agree |  |
| cord-validation-0036 | cash | 18999 | 18999 | agree | Last digit partly under the logo; legible, equals total |
| cord-validation-0036 | change | null | not printed | agree |  |
| cord-validation-0037 | subtotal | 63636 | 63636 | agree |  |
| cord-validation-0037 | tax | 6364 | 6364 | agree |  |
| cord-validation-0037 | total | 70000 | 70000 | agree |  |
| cord-validation-0037 | cash | 70000 | 70000 | agree |  |
| cord-validation-0037 | change | null | not printed | agree |  |
| cord-validation-0038 | subtotal | null | not printed | agree | Second photo of the same receipt as cord-validation-0016 |
| cord-validation-0038 | tax | null | not printed | agree |  |
| cord-validation-0038 | total | 20000 | 20000 | agree |  |
| cord-validation-0038 | cash | 100000 | 100000 | agree |  |
| cord-validation-0038 | change | 80000 | 80000 | agree |  |
| cord-validation-0039 | subtotal | 89000 | 89000 | agree |  |
| cord-validation-0039 | tax | 8900 | 8900 | agree |  |
| cord-validation-0039 | total | 97900 | 97900 | agree |  |
| cord-validation-0039 | cash | 100000 | 100000 | agree |  |
| cord-validation-0039 | change | 2100 | 2100 | agree |  |
| cord-validation-0040 | subtotal | 345000 | 345000 | agree |  |
| cord-validation-0040 | tax | 34500 | 34500 | agree | Service 0 and Discount 0 are not tax |
| cord-validation-0040 | total | 379500 | 379500 | agree |  |
| cord-validation-0040 | cash | null | not printed | agree |  |
| cord-validation-0040 | change | null | not printed | agree |  |
| cord-validation-0041 | subtotal | 2000000 | 2000000 | agree |  |
| cord-validation-0041 | tax | 212460 | 212460 | agree | Service 140,000 is not tax |
| cord-validation-0041 | total | 2352460 | 2352460 | agree |  |
| cord-validation-0041 | cash | null | not printed | agree | Paid by card |
| cord-validation-0041 | change | 0 | 0 | agree | Printed as 0 |
| cord-validation-0042 | subtotal | 53000 | 53000 | agree |  |
| cord-validation-0042 | tax | null | not printed | agree |  |
| cord-validation-0042 | total | 53000 | 53000 | agree |  |
| cord-validation-0042 | cash | null | not printed | agree | Paid by Visa |
| cord-validation-0042 | change | 0 | 0 | agree | CHANGE DUE printed as 0 |
| cord-validation-0043 | subtotal | null | not printed | agree |  |
| cord-validation-0043 | tax | null | not printed | agree |  |
| cord-validation-0043 | total | 278000 | 278000 | agree |  |
| cord-validation-0043 | cash | 300000 | 300000 | agree |  |
| cord-validation-0043 | change | 22000 | 22000 | agree |  |
| cord-validation-0044 | subtotal | 16363 | 16363 | agree | Same image as cord-validation-0027 |
| cord-validation-0044 | tax | 1636 | 1636 | agree |  |
| cord-validation-0044 | total | 17999 | 17999 | agree |  |
| cord-validation-0044 | cash | null | not printed | agree |  |
| cord-validation-0044 | change | null | not printed | agree |  |
| cord-validation-0045 | subtotal | 240000 | 240000 | agree |  |
| cord-validation-0045 | tax | 26160 | 26160 | agree | PB1 26,160; Service 21,600 is not tax |
| cord-validation-0045 | total | 287760 | 287760 | agree |  |
| cord-validation-0045 | cash | null | not printed | agree |  |
| cord-validation-0045 | change | null | not printed | agree |  |
| cord-validation-0046 | subtotal | null | not printed | agree |  |
| cord-validation-0046 | tax | null | not printed | agree |  |
| cord-validation-0046 | total | 22000 | 22000 | agree |  |
| cord-validation-0046 | cash | 22000 | 22000 | agree |  |
| cord-validation-0046 | change | 0 | 0 | agree |  |
| cord-validation-0047 | subtotal | 42000 | 42000 | agree | Unlabelled ITEMS :1 line, as on 0004 |
| cord-validation-0047 | tax | null | not printed | agree |  |
| cord-validation-0047 | total | 42000 | 42000 | agree |  |
| cord-validation-0047 | cash | 50000 | 50000 | agree |  |
| cord-validation-0047 | change | 8000 | 8000 | agree |  |
| cord-validation-0048 | subtotal | 55908 | 55908 | agree |  |
| cord-validation-0048 | tax | 5592 | 5592 | agree | P.Rest 10 % (restaurant tax) |
| cord-validation-0048 | total | 61500 | 61500 | agree |  |
| cord-validation-0048 | cash | 70000 | 70000 | agree |  |
| cord-validation-0048 | change | 8500 | 8500 | agree |  |
| cord-validation-0049 | subtotal | 74000 | 74000 | agree |  |
| cord-validation-0049 | tax | 7400 | 7400 | agree |  |
| cord-validation-0049 | total | null | not printed | agree | No total line; the only grand amount is labelled CASH 81.400, so total stays null by rule 2 |
| cord-validation-0049 | cash | 81400 | 81400 | agree | Printed CASH 81.400 |
| cord-validation-0049 | change | null | not printed | agree |  |

## Counts

- Fields checked: 250 (50 receipts x 5 fields)
- Agreed: 250
- Disagreed: 0
- Unreadable: 0
- Overrides written: 0 (data/cord/validation/overrides.json holds only its _note)

## Watch list (agree, but likely to look like model errors)

- Card or e-wallet payments with gold cash null: 0006 (CARD), 0011 (Kartu), 0012 (GoPay), 0014 (Other), 0021 (Visa), 0022 (BCA Card), 0034 (Visa), 0041 (Card), 0042 (Visa). A model that reads the tender line as cash will be scored wrong.
- cord-validation-0029 total: gold null, no total line (only Sub Total 30000). A model that copies subtotal into total will be scored wrong.
- cord-validation-0049 total: gold null; the only grand amount is labelled CASH 81.400, which gold files under cash. A model that also fills total will be scored wrong.
- cord-validation-0016, 0038 subtotal: gold null although an unlabelled-looking TT line (20,000) sits above TOTAL. This is the one pair where it is arguable CORD should have tagged a subtotal, as it did for the ITEMS line on 0004 and 0047 (and test 0036, 0038). Left as agree because TT is not a subtotal label; if the owner wants consistency with the ITEMS lines, set subtotal to 20000 on both.
- cord-validation-0004, 0047 subtotal: gold comes from an "ITEMS :1" line with no subtotal label. A model that leaves subtotal null will be scored wrong.
- cord-validation-0013 change: the receipt prints -4,500; gold is 4500 under rule 1. A model that keeps the sign will be scored wrong.
- cord-validation-0033 cash: gold 7500 (the CASH line); a 50,000 gift-card tender (GIFT50) also appears. A model that adds them or takes 50,000 will be scored wrong.
- cord-validation-0003 tax: PB1 printed as 0, so gold is 0, not null.
- cord-validation-0021, 0034, 0035, 0041, 0045, 0025 tax: a service-charge line sits next to the tax line; a model that takes or adds it will be scored wrong.
- cord-validation-0027 and 0044 are the same image with identical gold; 0016 and 0038 likewise. They count twice in any accuracy figure.

## Disagreements

None. No override was needed for the validation split.
