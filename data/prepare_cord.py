"""Write CORD v2 receipt images and gold labels for the five schema fields.

    python data/prepare_cord.py [--split test] [--limit 50]

Needs: pip install datasets pillow
Writes data/cord/<split>/images/<id>.png and data/cord/<split>/gold.jsonl.
Labels follow LABELLING.md.
"""

import argparse
import json
import re
from pathlib import Path

from datasets import load_dataset

FIELD_PATHS = {
    "subtotal": ("sub_total", "subtotal_price"),
    "tax": ("sub_total", "tax_price"),
    "total": ("total", "total_price"),
    "cash": ("total", "cashprice"),
    "change": ("total", "changeprice"),
}


def amount(value):
    if value is None:
        return None
    if isinstance(value, list):  # CORD sometimes repeats a key; the first occurrence is the printed one
        value = value[0] if value else None
        if value is None:
            return None
    # A trailing separator plus one or two digits is a printed decimal part ("316,017.00", "9,817.8"):
    # amounts are whole rupiah, so drop it before stripping the thousands separators.
    text = re.sub(r"[.,]\d{1,2}\s*$", "", str(value).strip())
    digits = re.sub(r"[^0-9]", "", text)
    return int(digits) if digits else None


def gold_fields(parse):
    out = {}
    for name, (group, key) in FIELD_PATHS.items():
        section = parse.get(group) or {}
        if isinstance(section, list):
            section = section[0] if section else {}
        out[name] = amount(section.get(key))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--split", default="test")
    ap.add_argument("--limit", type=int, default=50)
    args = ap.parse_args()

    root = Path(__file__).parent / "cord" / args.split
    (root / "images").mkdir(parents=True, exist_ok=True)
    ds = load_dataset("naver-clova-ix/cord-v2", split=args.split)
    # Hand-checked corrections where CORD's own annotation is wrong (see label_check.md).
    overrides_path = root / "overrides.json"
    overrides = json.loads(overrides_path.read_text(encoding="utf-8")) if overrides_path.exists() else {}
    overrides.pop("_note", None)
    with open(root / "gold.jsonl", "w", encoding="utf-8") as gold:
        for i, row in enumerate(ds):
            if i >= args.limit:
                break
            doc_id = f"cord-{args.split}-{i:04d}"
            row["image"].convert("RGB").save(root / "images" / f"{doc_id}.png")
            parse = json.loads(row["ground_truth"])["gt_parse"]
            fields = gold_fields(parse)
            fields.update(overrides.get(doc_id, {}))
            gold.write(json.dumps({"id": doc_id, "fields": fields}) + "\n")
    print(f"wrote {min(args.limit, len(ds))} documents to {root}")


if __name__ == "__main__":
    main()
