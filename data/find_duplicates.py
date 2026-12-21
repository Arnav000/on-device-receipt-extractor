"""Find receipts that appear more than once among CORD receipts.

    python data/find_duplicates.py test:0-99 validation:0-99 [train:0-49 ...]

Two photos of one receipt differ in every pixel, so two tests are used and either is enough to
list a pair for a look:
  image:      256-bit difference hash of the grey image, Hamming distance <= 50
  annotation: the same item prices, sub_total and total sections in CORD's annotation
Prints ids and which test fired, never the annotation itself, so labelling can stay blind to it.
"""

import json
import sys

import numpy as np
from datasets import load_dataset

IMAGE_DISTANCE = 50


def dhash(image):
    small = np.asarray(image.convert("L").resize((17, 16)), dtype=int)
    return (small[:, 1:] > small[:, :-1]).ravel()


def amounts(parse):
    """Every price in the annotation, digits only, sorted. Item names vary with transcription."""
    found = []

    def walk(node, key=""):
        if isinstance(node, dict):
            for k, v in node.items():
                walk(v, k)
        elif isinstance(node, list):
            for v in node:
                walk(v, key)
        elif "price" in key:
            digits = "".join(c for c in str(node) if c.isdigit())
            if digits:
                found.append(digits)

    walk(parse)
    return tuple(sorted(found))


def load(spec):
    split, _, span = spec.partition(":")
    lo, hi = (int(x) for x in span.split("-"))
    rows = load_dataset("naver-clova-ix/cord-v2", split=split).select(range(lo, hi + 1))
    for i, row in enumerate(rows, lo):
        parse = json.loads(row["ground_truth"])["gt_parse"]
        yield f"cord-{split}-{i:04d}", dhash(row["image"]), amounts(parse)


def main():
    docs = [d for spec in sys.argv[1:] for d in load(spec)]
    for i, (id_a, hash_a, amounts_a) in enumerate(docs):
        for id_b, hash_b, amounts_b in docs[i + 1:]:
            distance = int((hash_a != hash_b).sum())
            same = bool(amounts_a) and amounts_a == amounts_b
            if distance <= IMAGE_DISTANCE or same:
                print(f"{id_a} {id_b} image distance {distance}{' | same amounts' if same else ''}")
    print(f"compared {len(docs)} receipts")


if __name__ == "__main__":
    main()
