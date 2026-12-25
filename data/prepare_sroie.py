"""Write one part of SROIE: images and gold totals, for the split in data/sroie/split.json.

    python data/prepare_sroie.py <folder with train.parquet and test.parquet> dev-1

Writes data/sroie/<part>/images/<id>.jpg and data/sroie/<part>/gold.jsonl ({"id", "shop", "total"},
the total exactly as SROIE labels it). Any holdout part needs --holdout: see results/SROIE_PLAN.md.
Needs: pip install pyarrow
"""

import json
import sys
from pathlib import Path

import pyarrow.parquet as pq


def main():
    src, part = Path(sys.argv[1]), sys.argv[2]
    if "holdout" in part and "--holdout" not in sys.argv:
        sys.exit("holdout refused: pass --holdout only for the one held-out run")
    root = Path(__file__).parent / "sroie"
    split = json.loads((root / "split.json").read_text(encoding="utf-8"))
    wanted = {rid: v["shop"] for rid, v in split.items() if v["part"] == part}
    if not wanted:
        sys.exit(f"no part called {part}")
    (root / part / "images").mkdir(parents=True, exist_ok=True)
    gold = []
    for name in ("train", "test"):
        table = pq.read_table(src / f"{name}.parquet", columns=["image", "objects"])
        for i in range(table.num_rows):
            rid = f"sroie-{name}-{i:04d}"
            if rid not in wanted:
                continue
            row = table.slice(i, 1).to_pylist()[0]
            (root / part / "images" / f"{rid}.jpg").write_bytes(row["image"]["bytes"])
            gold.append({"id": rid, "shop": wanted[rid], "total": row["objects"]["entities"]["total"]})
    lines = [json.dumps(g) for g in sorted(gold, key=lambda g: g["id"])]
    (root / part / "gold.jsonl").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {len(gold)} receipts to {root / part}")


if __name__ == "__main__":
    main()
