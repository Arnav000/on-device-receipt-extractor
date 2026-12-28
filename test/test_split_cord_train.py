"""Tests of data/split_cord_train.py --write-holdout, on made-up receipts: nothing of CORD is loaded.

    .venv/Scripts/python test/test_split_cord_train.py

Not part of npm test, because it needs numpy and pillow.
"""

import io
import json
import sys
import tempfile
import types
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

import numpy as np
from PIL import Image

sys.modules["datasets"] = types.SimpleNamespace(load_dataset=None)
sys.path.insert(0, str(Path(__file__).parent.parent / "data"))
import split_cord_train as s  # noqa: E402


class Rows(list):
    """Enough of a dataset: rows by index, a column by name, and which rows were read."""

    def __getitem__(self, key):
        return [r[key] for r in self] if isinstance(key, str) else super().__getitem__(key)


def receipts(n, seed):
    rng = np.random.default_rng(seed)
    out = Rows()
    for i in range(n):
        image = Image.fromarray(rng.integers(0, 256, (40, 30, 3), dtype=np.uint8)).resize((300, 400))
        price = f"{seed * 1000 + i},000"
        parse = {"menu": [{"nm": "SECRET-ITEM", "price": price}], "sub_total": {"tax_price": "9,817.8"}, "total": {"total_price": price}}
        out.append({"image": image, "ground_truth": json.dumps({"gt_parse": parse})})
    return out


class WriteHoldout(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.data = {"train": receipts(60, 1), "test": receipts(5, 2), "validation": receipts(5, 3)}
        for target, value in (("ROOT", self.root), ("DEV", 12), ("load_dataset", lambda _, split: self.data[split])):
            p = mock.patch.object(s, target, value)
            p.start()
            self.addCleanup(p.stop)

    def run_main(self, *args):
        out = io.StringIO()
        with mock.patch.object(sys, "argv", ["x", *args]), redirect_stdout(out):
            s.main()
        return out.getvalue()

    def test_writes_exactly_the_held_out_part_and_prints_only_counts(self):
        self.run_main()
        split = json.loads((self.root / "train_split.json").read_text(encoding="utf-8"))
        want = [rid for rid, part in split.items() if part == "holdout"]
        self.assertEqual(len(want), 18)
        printed = self.run_main("--write-holdout")
        folder = self.root / "spare-holdout"
        gold = [json.loads(line) for line in (folder / "gold.jsonl").read_text(encoding="utf-8").splitlines()]
        self.assertEqual([g["id"] for g in gold], want)
        self.assertEqual(sorted(p.stem for p in (folder / "images").iterdir()), want)
        self.assertEqual(gold[0]["fields"]["tax"], 9817)
        self.assertEqual(printed, "the split matches; wrote 18 held-out receipts\n")

    def test_stops_when_the_split_is_not_the_committed_one(self):
        self.run_main()
        file = self.root / "train_split.json"
        changed = file.read_text(encoding="utf-8").replace('"holdout"', '"dev"', 1)
        file.write_text(changed, encoding="utf-8")
        with self.assertRaisesRegex(SystemExit, "not the committed"):
            self.run_main("--write-holdout")
        self.assertFalse(any(self.root.glob("spare-holdout*")))
        self.assertEqual(file.read_text(encoding="utf-8"), changed)

    def test_never_overwrites_and_an_interrupted_run_leaves_no_whole_looking_folder(self):
        self.run_main()
        with mock.patch.object(s, "gold_fields", side_effect=RuntimeError("stopped")), self.assertRaises(RuntimeError):
            self.run_main("--write-holdout")
        self.assertFalse((self.root / "spare-holdout").exists())
        self.run_main("--write-holdout")
        with self.assertRaisesRegex(SystemExit, "already exists"):
            self.run_main("--write-holdout")


if __name__ == "__main__":
    unittest.main()
