# Third-party material

## CORD receipts

Seunghyun Park, Seung Shin, Bado Lee, Junyeop Lee, Jaeheung Surh, Minjoon Seo and Hwalsuk Lee, "CORD: A Consolidated Receipt Dataset for Post-OCR Parsing", 2019.

- Source: https://github.com/clovaai/cord and https://huggingface.co/datasets/naver-clova-ix/cord-v2
- Licence: Creative Commons Attribution 4.0 International, https://creativecommons.org/licenses/by/4.0/. It comes without warranties, as section 5 of the licence says.

Material here that is taken or derived from CORD, and what was changed:

| Where | What it is | Change |
| --- | --- | --- |
| `samples/*.jpg` | three receipt photos | shrunk and saved as JPEG |
| `samples/samples.json` | their labels and text | labels reduced to five amounts; text read by GLM-OCR |
| `data/cord/`, and `gold.jsonl` files under `results/` | labels | reduced to five amounts by the rule in `LABELLING.md`, and corrected where a check found them wrong |
| CORD runs under `results/`, and receipt lines quoted in tests, comments and notes | receipt text | read from the photos by GLM-OCR, Qwen3-VL, Gemini and a second cloud model, or quoted |

The CORD authors have not endorsed this project.

## SROIE

Zheng Huang et al., "ICDAR2019 Competition on Scanned Receipt OCR and Information Extraction", 2019, https://arxiv.org/abs/2103.10213.

The organisers' public pages and paper state no licence for the data. Copies elsewhere say CC BY 4.0. Only receipt numbers, totals, amounts read and scores are here, plus a few generic lines such as "Net Total" in the tests. No images or transcripts are included.

## Models

GLM-OCR (Z.ai, MIT licence) and transformers.js (Hugging Face, Apache 2.0) are downloaded by the browser when used. Neither is copied into this repository.

## Pillow

`eval/bicubic.js` is a port of Pillow's `src/libImaging/Resample.c`, used only for one measurement. Pillow's licence:

```
The Python Imaging Library (PIL) is

    Copyright © 1997-2011 by Secret Labs AB
    Copyright © 1995-2011 by Fredrik Lundh and contributors

Pillow is the friendly PIL fork. It is

    Copyright © 2010 by Jeffrey 'Alex' Clark and contributors

Like PIL, Pillow is licensed under the open source MIT-CMU License:

By obtaining, using, and/or copying this software and/or its associated
documentation, you agree that you have read, understood, and will comply
with the following terms and conditions:

Permission to use, copy, modify and distribute this software and its
documentation for any purpose and without fee is hereby granted,
provided that the above copyright notice appears in all copies, and that
both that copyright notice and this permission notice appear in supporting
documentation, and that the name of Secret Labs AB or the author not be
used in advertising or publicity pertaining to distribution of the software
without specific, written prior permission.

SECRET LABS AB AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS
SOFTWARE, INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS.
IN NO EVENT SHALL SECRET LABS AB OR THE AUTHOR BE LIABLE FOR ANY SPECIAL,
INDIRECT OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE
OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
```
