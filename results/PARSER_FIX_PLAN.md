# Fixing the parser's recurring errors on the 300

Started on 2026-12-29, after the decimal fix (`7b02c46`).

## The 300 are now development data

**From this commit, the 300 CORD training receipts in `data/cord/train-dev` are development data.** Their errors have been read and the parser is about to be changed because of them.

- Any score on them after this point is a development number, not a result. It will flatter the parser: on CORD's first development receipts, tuning cost 5.6 points (3.1 to 8.3) when measured held out.
- The published 94.1% and its gaps to the cloud were scored before any of this. They stay as they are, and belong to the previous parser (`fce9c61`).
- Only the 304 sealed training receipts can give the new parser a held-out score. They stay closed, and opening them needs a separate yes from Arnav.

## How a fix is chosen

Set before any parser code is changed:

1. **It recurs.** The cause made errors on at least 3 of the 300 receipts.
2. **It has a general rule**, about how receipts are laid out or add up, or a word that names the field on any receipt. A rule that names a shop doesn't qualify.
3. **The error is the parser's.** Fields where the label may be wrong, and amounts the model misread, are not fixed for.
4. **It pays for itself.** Each fix is run on the saved transcripts of every receipt already read, CORD and SROIE, and each changed field is listed. A fix that breaks about as much as it repairs is dropped.

Each fix gets a failing test first and its own commit. The confidence rule and the prompts aren't touched. The two spent held-out sets aren't reread.

## The breakdown, before any fix

The parser with the decimal fix differs from the label on **91 of 1,500 fields, on 68 receipts**. That is the previous parser's 89 plus the two taxes it now reads correctly and the label has wrong.
Each field has one main cause, sorted by hand from the saved transcripts. Every field is in [`error-causes.tsv`](cord-train-dev/error-causes.tsv).

| Cause | Fields | Receipts | General rule? | Decision |
| --- | --- | --- | --- | --- |
| **The label may be wrong, or follows another convention** | **23** | | | not fixed for |
| Only a `Sub Total` is printed, and CORD calls it the total | 10 | 5 | no: the page reads what is printed | leave |
| The label looks wrong against the image | 10 | 10 | | leave |
| `ITEMS TOTAL` and `SUBTOTAL` both printed, CORD takes the first | 2 | 2 | no | leave |
| The image is too faint to tell | 1 | 1 | | leave |
| **The model misread or lost the amount** | **11** | 11 | no parser rule can recover it | leave |
| **The parser missed or misplaced it** | **57** | | | |
| A tax line with an unread label (`PJR`, `P01`, `TX1`, `PBJ`, `INC(+)`) | 10 | 10 | yes: the amount is 10% of the rest of the bill | **fix 1** |
| A total with an unread label under subtotal and tax (`DU`, `HOLD`) | 5 | 5 | yes: subtotal, charges and tax add up to it | **fix 2** |
| A subtotal with an unread or misread label (`NETTO`, `SUBTITI`, `TAXABLE1`) | 6 | 6 | yes: with the charges and tax under it, it adds up to the total | **fix 3** |
| A `TOTAL` line above the subtotal taken as the total (`ITEMS TOTAL`, `Total Menu 13`) | 3 | 3 | yes: the bill is printed below its subtotal | **fix 4** |
| Subtotal labelled `HARGA JUAL` ("selling price") | 4 | 4 | a label, probably one chain's | **fix 5**, the weaker kind |
| Total on a line `Qty: 3 Amount: 262,000` | 3 | 3 | a label, one shop's in all three | **leave**: a shop's layout |
| Total before or after rounding | 3 | 3 | known: CORD labels the amount before rounding, SROIE usually the one after | leave, as before |
| Subtotal labelled `GROSS TOTAL` | 2 | 2 | a label | leave: under 3 receipts |
| Subtotal on a `Total Item 4 118,101` line | 2 | 2 | a label | leave: under 3 |
| `T-CASH`, an e-wallet, read as cash | 2 | 2 | yes | leave: under 3 |
| Cash with an unread label, seven different wordings | 7 | 7 | no: one receipt each | leave |
| Change with an unread label, three different wordings | 3 | 3 | no: one receipt each | leave |
| Tax amount on the line after its rate | 1 | 1 | yes | leave: one receipt |
| One-off layouts | 6 | 5 | no | leave |

- **23 of the 91 aren't clear errors of the page**, so even a perfect parser would score well under 100% against these labels. The ten that look wrong were judged by one AI assistant that also works on this parser, and
  it knew both answers. Two are the one-decimal taxes. The labels aren't changed.
- **On 38 of the 91, Gemini gives the page's answer.**
- **Causes 1 to 3 are read by arithmetic, not by adding labels**, because the labels differ by shop and are often misread. Nothing is computed into the record: the amount must be printed.
- **The 10% in fix 1 is Indonesia's usual restaurant tax and VAT rate.** It is a fact about that country in this period, not about receipts. A 10% service charge would look the same, so lines that name one are excluded.

## Result

**All five fixes were kept. The parser now differs from the label on 70 of the 1,500 fields, down from 91: 21 repaired, none broken.** That is 95.3% on these receipts, **a development number and not a result**. The rules were written from
these errors, so it flatters the parser and must not be set beside the 94.1% or Gemini's 95.7%.

| Fix | Repaired on the 300 | Elsewhere | Not repaired, of its cause |
| --- | --- | --- | --- |
| 1. A tax line read by its 10% (`6a5bba0`) | 7: six of the ten, and `0030` | 2 on CORD's first development receipts | 4 |
| 2. A total read by the sum of the bill (`9cf8267`) | 4, all from one shop | | 1 |
| 3. A subtotal read by the sum of the bill (`5a2cea1`) | 3 | | 3 |
| 4. A total above the subtotal gives way (`41de1b3`) | 3 | 1 on SROIE | 0 |
| 5. `HARGA JUAL` is a subtotal (`55a5a31`) | 4 | | 0 |

- **What is left, 70 fields:** 23 where the label may be wrong or follows another convention, 11 the model misread, and 36 the parser misses. No cause among the 36 that was left alone has both a general rule and three receipts.
- **Side effects** were checked after each fix on the saved transcripts of all 930 receipts already read. Together the changes repaired 24 fields, broke none that matched its label, and changed three others:
  `0495`'s tax is now the 546 printed on it, where the label says 10,000; one SROIE total is wrong either way; and one SROIE service charge (`SRVC 5%`) is no longer taken for tax. SROIE labels only totals, so that last one was judged from its transcript.
- **A wider version of fix 1 was tried and dropped.** Looking above the first label too would repair three more taxes, but it read an item on `cord-train-0717` as tax.
- **Review.** One reviewer who hadn't written the changes found that the first version took a 10% service charge (`SC 5,000`), a discount or an e-wallet payment for tax, and let a line such as `TOTAL PCS 3` replace a correct total. None of the 930 receipts
  showed a new error of this kind. The rules were tightened, with those cases as tests (`27ecc70`), and lost no repair. That last change was tested but not reviewed again.
- **Three existing tests had an example changed**, because the parser now reads the amount each one used as unreadable. What they check is the same.
- **The page itself** read nine of these receipts, one or more for each fix and one for the decimal fix, on the RTX 4060. All nine tables matched what the parser gives on the saved transcripts.

**What can still go wrong.** An unread line that is 10% of the rest of the bill and isn't tax, such as a delivery fee, is read as tax with full confidence. Reading an amount also clears the doubt it cast on blank fields: the blanks still wrong on
`cord-train-0077` (subtotal) and in one older reading of `cord-test-0027` (cash) are no longer flagged. The confidence rule's code wasn't changed.

## Frozen, 2026-12-29

**The parser is frozen at commit `27ecc70`, blob `241cb2c` of `src/record.js`.** No parser change follows, and GLM-OCR stays as the reading model. It has no held-out score. [CORD_FINAL_PLAN.md](CORD_FINAL_PLAN.md) says how it would be tested on the 304, which needs a separate yes from Arnav.

**A correction to the breakdown, made after the freeze: one of the 57 parser errors was the model's.** On `cord-train-0322` the amounts are printed slightly higher than their labels, and the model wrote the total's amount on the line above `Total.` instead of beside it. That makes 56 the parser's and 12
the model's, and 35 and 12 among the 70 left. The tables above and `error-causes.tsv` keep the first sorting.

- **How it was checked.** Reading order can only matter where the label and its amount came out on different lines, or where a fix depends on which line comes first. Those receipts were compared with their images: `0030`, `0257`, `0284`, `0297`, `0322`, `0392` and `0750`. Apart from `0322`, the transcript follows the print.
- **The model shares the blame in another way**: it misread some of the labels the parser then didn't know. Five were confirmed on the images: `PB1` as `P01` and `ITEMS :1` as `ITEMS-1` (`0734`), `PB1` as `PG1` (`0754`), `PPN` as `FPN` (`0077`) and `Kembalian` as `Sembilan` (`0544`). Others, such as `SUBTITI`, look the same but weren't checked.
