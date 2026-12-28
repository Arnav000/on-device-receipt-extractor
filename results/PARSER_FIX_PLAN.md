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
