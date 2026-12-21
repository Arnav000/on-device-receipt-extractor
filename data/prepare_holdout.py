"""Write the holdout's images, and compare its hand labels with CORD's annotations.

    python data/prepare_holdout.py             # images only
    python data/prepare_holdout.py --compare   # list fields where the labels and CORD differ

The labels in data/cord/holdout/gold.jsonl were read off the images, not taken from CORD.
See data/cord/holdout/LABELLING.md.
"""

import argparse
import json
from pathlib import Path

from datasets import load_dataset

from prepare_cord import FIELD_PATHS, gold_fields

ROOT = Path(__file__).parent / "cord" / "holdout"

# Left out because their amounts are identical to another receipt's (data/find_duplicates.py).
# Four match a receipt in the used test/validation sets; validation 58 and 73 match a
# holdout receipt.
DUPLICATES = {
    "validation": {59, 58, 73},  # 59 = test 0038 (same photo); 58 ~ test 0080; 73 ~ test 0068
    "test": {84, 93, 96},  # ~ validation 0014, validation 0027/0044, validation 0004
}
PICKS = {
    "test": [i for i in range(50, 100) if i not in DUPLICATES["test"]],
    "validation": [i for i in range(50, 100) if i not in DUPLICATES["validation"]],
    "train": list(range(6)),  # fills the six places the duplicates left
}


def rows():
    for split, picks in PICKS.items():
        ds = load_dataset("naver-clova-ix/cord-v2", split=split)
        for i in picks:
            yield f"cord-{split}-{i:04d}", ds[i]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--compare", action="store_true")
    args = ap.parse_args()
    if not args.compare:
        (ROOT / "images").mkdir(parents=True, exist_ok=True)
        n = 0
        for doc_id, row in rows():
            row["image"].convert("RGB").save(ROOT / "images" / f"{doc_id}.png")
            n += 1
        print(f"wrote {n} images to {ROOT / 'images'}")
        return
    lines = (ROOT / "gold.jsonl").read_text(encoding="utf-8").splitlines()
    gold = {d["id"]: d["fields"] for d in map(json.loads, lines)}
    differ = 0
    for doc_id, row in rows():
        cord = gold_fields(json.loads(row["ground_truth"])["gt_parse"])
        for f in FIELD_PATHS:
            if gold[doc_id][f] != cord[f]:
                differ += 1
                print(f"{doc_id} {f}: label {gold[doc_id][f]}, CORD {cord[f]}")
    print(f"{differ} of {len(gold) * len(FIELD_PATHS)} fields differ")


if __name__ == "__main__":
    main()
