"""Split SROIE by shop into a held-out part and development batches. Prints counts only.

    python data/split_sroie.py <folder with train.parquet and test.parquet>

Writes data/sroie/split.json: receipt id -> {part, shop}, where shop is a number, not a name.
The rule is in results/SROIE_PLAN.md. Needs: pip install pyarrow
"""

import difflib
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

import pyarrow.parquet as pq

SEED = "sroie-split-1"
PER_SHOP = 5  # a shop's other receipts go to "spare": one shop has dozens and would swamp a batch
HELD_OUT = 250  # shops are added in hash order until each part holds at least this many receipts
BATCH = 100


def shop_key(company):
    text = re.sub(r"[^A-Z0-9 ]", "", (company or "").upper())
    return re.sub(r"\b(SDN|BHD|S B|M|CO|REG NO|ENTERPRISE)\b", "", text).replace(" ", "")


def main():
    src = Path(sys.argv[1])
    rows = []
    for split in ("train", "test"):
        table = pq.read_table(src / f"{split}.parquet", columns=["image", "objects"])
        for i, row in enumerate(table.to_pylist()):
            image = hashlib.sha256(row["image"]["bytes"]).hexdigest()
            rows.append((f"sroie-{split}-{i:04d}", shop_key(row["objects"]["entities"]["company"]), image))

    # One shop: the same name, a name at least 85% alike (typos), or the same image.
    names = sorted({r[1] for r in rows})
    parent = {n: n for n in names}

    def find(n):
        while parent[n] != n:
            n = parent[n]
        return n

    for i, a in enumerate(names):
        for b in names[i + 1:]:
            m = difflib.SequenceMatcher(None, a, b, autojunk=False)
            if a and m.real_quick_ratio() >= 0.85 and m.quick_ratio() >= 0.85 and m.ratio() >= 0.85:
                parent[find(b)] = find(a)
    by_image = {}
    for _, name, image in rows:
        parent[find(name)] = find(by_image.setdefault(image, name))

    shops, seen = {}, set()
    repeats = [rid for rid, _, image in rows if image in seen or seen.add(image)]
    for rid, name, _ in rows:
        if rid not in repeats:
            shops.setdefault(find(name), []).append(rid)
    order = sorted(shops, key=lambda n: hashlib.sha256(f"{SEED}:{n}".encode()).hexdigest())

    out, parts, part, need = {}, [], "holdout", HELD_OUT
    count = 0
    for number, name in enumerate(order):
        ids = sorted(shops[name], key=lambda rid: hashlib.sha256(f"{SEED}:{rid}".encode()).hexdigest())
        for k, rid in enumerate(ids):
            out[rid] = {"part": part if k < PER_SHOP else f"spare-{part}", "shop": number}
        count += min(len(ids), PER_SHOP)
        if count >= need:
            parts.append(part)
            part, need, count = f"dev-{len(parts)}", BATCH, 0

    dest = Path(__file__).parent / "sroie" / "split.json"
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(json.dumps(dict(sorted(out.items())), indent=0) + "\n", encoding="utf-8")
    print(len(rows), "receipts,", len(shops), "shops,", len(repeats), "repeated images dropped,", sum(r[1] == "" for r in rows), "without a company")
    for p in dict.fromkeys(v["part"] for v in out.values()):
        ids = [k for k, v in out.items() if v["part"] == p]
        sizes = Counter(out[k]["shop"] for k in ids)
        print(p, len(ids), "receipts,", len(sizes), "shops, largest", max(sizes.values()))


if __name__ == "__main__":
    main()
