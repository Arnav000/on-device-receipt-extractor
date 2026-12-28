"""Split CORD's unused training receipts into a development and a held-out part. Prints counts only.

    python data/split_cord_train.py           # write data/cord/train_split.json
    python data/split_cord_train.py --write   # also write the development part's images and labels
    python data/split_cord_train.py --write-holdout   # write the held-out part to data/cord/spare-holdout

--write-holdout is for the one sealed test (results/CORD_FINAL_PLAN.md). It works the split out again, stops if that
isn't the committed train_split.json, and never writes that file. eval/guard.mjs refuses the folder without --holdout.

The rule is in results/CORD_TRAIN_PLAN.md. A receipt is left out when it is one of 0-29, or when either
test of find_duplicates.py matches it to any test or validation receipt. Training receipts that match each
other are one group: only its first by hash is kept. The rest are ordered by hash and dealt out.
Needs: pip install datasets numpy
"""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from datasets import load_dataset

from find_duplicates import IMAGE_DISTANCE, amounts, dhash
from prepare_cord import gold_fields

SEED = "cord-train-split-1"
SEEN = 30  # 0-5 are in the holdout; 0-29 were loaded by an earlier duplicate check
DEV = 300
ROOT = Path(__file__).parent / "cord"


def order(rid):
    return hashlib.sha256(f"{SEED}:{rid}".encode()).hexdigest()


def fingerprint(ds):
    parses = [json.loads(g)["gt_parse"] for g in ds["ground_truth"]]
    return np.array([dhash(row["image"]) for row in ds]), [amounts(p) for p in parses]


def distances(a, b):
    return (a[:, None, :] != b[None, :, :]).sum(axis=2)


def as_text(split):
    return json.dumps(split, indent=0) + "\n"


def write_part(train, split, part, folder):
    """Write one part's images and labels to a folder that doesn't exist yet. Returns how many receipts."""
    if folder.exists():
        raise SystemExit(f"{folder} already exists; nothing written")
    # Filled under another name first, so that a run that stops can't leave a folder that looks whole.
    partial = folder.with_name(folder.name + ".partial")
    (partial / "images").mkdir(parents=True, exist_ok=True)
    lines = []
    for i, rid in enumerate(split):
        if split[rid] != part:
            continue
        row = train[i]
        row["image"].convert("RGB").save(partial / "images" / f"{rid}.png")
        lines.append(json.dumps({"id": rid, "fields": gold_fields(json.loads(row["ground_truth"])["gt_parse"])}))
    (partial / "gold.jsonl").write_text("\n".join(lines) + "\n", encoding="utf-8")
    partial.rename(folder)
    return len(lines)


def main():
    holdout = "--write-holdout" in sys.argv
    if holdout and (ROOT / "spare-holdout").exists():
        raise SystemExit("data/cord/spare-holdout already exists; nothing written")
    train = load_dataset("naver-clova-ix/cord-v2", split="train")
    others = [fingerprint(load_dataset("naver-clova-ix/cord-v2", split=s)) for s in ("test", "validation")]
    hashes, prices = fingerprint(train)
    known_hash = np.concatenate([h for h, _ in others])
    known_prices = {p for _, ps in others for p in ps if p}
    n = len(prices)
    image = (distances(hashes, known_hash) <= IMAGE_DISTANCE).any(axis=1)
    price = [p in known_prices for p in prices]
    out = {}
    for i in range(n):
        out[i] = "seen" if i < SEEN else "matches test or validation" if image[i] or price[i] else None

    # Groups of training receipts that match each other, whatever became of them above.
    parent = list(range(n))

    def find(i):
        while parent[i] != i:
            i = parent[i]
        return i

    near = distances(hashes, hashes) <= IMAGE_DISTANCE
    first = {}
    for i in range(n):
        for j in np.flatnonzero(near[i][:i]):
            parent[find(i)] = find(int(j))
        if prices[i]:
            parent[find(i)] = find(first.setdefault(prices[i], i))
    groups = {}
    for i in range(n):
        groups.setdefault(find(i), []).append(i)
    rid = "cord-train-{:04d}".format
    keep = []
    for members in groups.values():
        if any(out[i] for i in members):  # one member is out, so its copies are too
            for i in members:
                out[i] = out[i] or "matches a left-out training receipt"
            continue
        members.sort(key=lambda i: order(rid(i)))
        keep.append(members[0])
        for i in members[1:]:
            out[i] = "repeat of a kept receipt"
    keep.sort(key=lambda i: order(rid(i)))
    for k, i in enumerate(keep):
        out[i] = "dev" if k < DEV else "holdout"

    split = {rid(i): out[i] for i in range(n)}
    if holdout:
        if (ROOT / "train_split.json").read_text(encoding="utf-8") != as_text(split):
            raise SystemExit("the split worked out now is not the committed train_split.json; nothing written")
        print(f"the split matches; wrote {write_part(train, split, 'holdout', ROOT / 'spare-holdout')} held-out receipts")
        return
    (ROOT / "train_split.json").write_text(as_text(split), encoding="utf-8")
    for part in dict.fromkeys(sorted(split.values())):
        print(f"{part}: {sum(v == part for v in split.values())}")
    print("matched by image:", int(image[SEEN:].sum()), "by prices:", sum(price[SEEN:]), "without prices:", sum(not p for p in prices))

    if "--write" in sys.argv:
        folder = ROOT / "train-dev"
        (folder / "images").mkdir(parents=True, exist_ok=True)
        lines = []
        for i in sorted(i for i in range(n) if out[i] == "dev"):
            row = train[i]
            row["image"].convert("RGB").save(folder / "images" / f"{rid(i)}.png")
            lines.append(json.dumps({"id": rid(i), "fields": gold_fields(json.loads(row["ground_truth"])["gt_parse"])}))
        (folder / "gold.jsonl").write_text("\n".join(lines) + "\n", encoding="utf-8")
        print(f"wrote {len(lines)} receipts to {folder}")


if __name__ == "__main__":
    main()
