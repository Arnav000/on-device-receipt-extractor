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
