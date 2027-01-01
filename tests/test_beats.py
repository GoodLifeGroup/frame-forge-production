import csv
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
from validate_beats import check, unique, validate

CSV = Path(__file__).resolve().parents[1]/"examples/action-study/mailbox.csv"
JSON = CSV.with_suffix(".beats.json")


class Beats(unittest.TestCase):
    def setUp(self):
        with CSV.open(encoding="utf-8", newline="") as f:
            self.rows = list(csv.DictReader(f))
        self.doc = json.loads(JSON.read_text(encoding="utf-8"))
        self.beats = self.doc["beats"]

    def reject(self):
        with self.assertRaises(ValueError):
            validate(self.rows, self.doc)

    def test_optional_companion(self):
        self.assertIsNone(check(CSV))
        self.assertEqual(check(CSV, JSON), 5)

    def test_duplicates(self):
        with self.assertRaises(ValueError):
            json.loads('{"frames": 10, "frames": 180}', object_pairs_hook=unique)
        self.beats.append(self.beats[0])
        self.reject()
        self.beats.pop()
        self.rows.append(self.rows[0])
        self.reject()

    def test_references(self):
        self.beats[0]["shot_id"] = "X"
        self.reject()
        self.beats.pop(0)
        self.reject()

    def test_text(self):
        for key in ("before", "action", "consequence", "sound_reason", "continuity_anchor"):
            with self.subTest(key=key):
                old = self.beats[0][key]
                self.beats[0][key] = "wrong" if key == "continuity_anchor" else " "
                self.reject()
                self.beats[0][key] = old

    def test_bounds(self):
        for v in (-1, 33, 12.0, True, "12"):
            self.beats[0]["decisive_frame"] = v
            self.reject()
        self.beats[0]["decisive_frame"] = 0
        self.assertEqual(validate(self.rows, self.doc), 5)
        self.doc["frames"] = 179
        self.reject()
        self.doc["frames"] = 180
        self.rows[0]["end_exclusive"] = "0"
        self.reject()

    def test_intentional_hold(self):
        beat = self.beats[-1]
        hold = beat.pop("planned_hold")
        self.reject()
        for change in (False, {}, {"reason": " "}, {"start_frame": 151},
                       {"end_exclusive": 166}, {"end_exclusive": 181}, {"start_frame": True}):
            beat["planned_hold"] = hold | change if isinstance(change, dict) and change else change
            self.reject()
        beat["planned_hold"] = hold
        self.assertEqual(validate(self.rows, self.doc), 5)
        self.assertEqual(hold["end_exclusive"] - hold["start_frame"], 14)

    def test_lane(self):
        bounds = self.beats[0]["caption_clearance"]
        bounds["bottom_exclusive"] = 1310
        self.assertEqual(validate(self.rows, self.doc), 5)
        bounds["bottom_exclusive"] = 1311
        self.reject()
        bounds.update(top=1540, bottom_exclusive=1920)
        self.assertEqual(validate(self.rows, self.doc), 5)
        self.doc["reserved_lane"]["top"] = False
        self.reject()


if __name__ == "__main__":
    unittest.main()
