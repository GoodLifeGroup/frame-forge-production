import json
import os
import sys
import tempfile
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
from clock_bridge import convert, closing_window

DATA = [{"word": w, "start": a, "end": b, "phrase_id": 1}
        for w, a, b in (("First", .21, .49), ("second", .91, 1.31), ("third", 1.72, 2.1))]
TEXT = "First second third"


class Timing(unittest.TestCase):
    def test_match(self):
        words, frames = convert(DATA, TEXT, 3)
        self.assertEqual(frames, [7, 28, 52])
        self.assertEqual([w["start_ms"] for w in words], [210, 910, 1720])
        self.assertEqual(words[-1]["phrase_id"], 1)
        self.assertEqual(DATA[0]["start"], .21)

    def test_late_edge(self):
        for start, expected in [("1.001", 30), ("1.0010001", 31)]:
            w = [dict(DATA[0], start=Decimal(start), end=1.4, caption_y=1100, emphasis=True)]
            converted, frames = convert(w, "First", 2, "30000/1001")
            self.assertEqual(frames, [expected])
            self.assertTrue(converted[0]["emphasis"])
            self.assertEqual(converted[0]["caption_y"], 1100)

    def test_holds(self):
        for a in [True, None, "0", float("nan"), -1, .49, 9, Decimal(".2100000000000000001")]:
            with self.subTest(a=a), self.assertRaises(ValueError):
                convert([dict(DATA[0], start=a)], "First", 3)
        for k, v in [('end', 1), ('caption_y', 320), ('word', 'first'),
                     ('word', '{First}'), ('emphasis', 1), ('start_ms', 210)]:
            with self.subTest(k=k), self.assertRaises(ValueError):
                convert([{**DATA[0], k:v}] + DATA[1:], TEXT, 3)
        with self.assertRaises(ValueError):
            convert([dict(DATA[0], end=.216), dict(DATA[1], start=.22)], "First second", 3)
        with self.assertRaises(ValueError):
            convert(DATA + [dict(DATA[-1], start=2.4, end=2.5)], TEXT+" third", 3)

    def test_join(self):
        job = dict(content_end=60, voice_samples=96001, sample_rate=48000,
                   caption_end=60, payoff_end=60, signature_frames=90, existing_close=False)
        self.assertEqual(closing_window(**job), dict(start_frame=61, end_exclusive=151,
                                                      pictures_to_author_before_join=1))
        for name in ('caption_end', 'content_end', 'payoff_end'):
            self.assertEqual(closing_window(**{**job, name: 66})["end_exclusive"], 156)
        with self.assertRaises(ValueError):
            closing_window(**dict(job, existing_close=True))

    def test_review_checkout(self):
        root = Path(__file__).resolve().parents[1]
        sys.path[:0] = [str(root / "tools"), str(root / "tests")]
        import test_finish_av
        import finish_av
        import voiceover_plan
        with tempfile.TemporaryDirectory() as d:
            job, _ = test_finish_av.fixture(Path(d))
            self.assertEqual(voiceover_plan.validate_words(TEXT, DATA, 3)['words'], 3)
            converted, frames = convert(DATA, TEXT, 3)
            (Path(d) / 'words.json').write_text(json.dumps(converted))
            self.assertEqual([w['frame'] for w in finish_av.plan(job)['cues']], frames)


if __name__ == "__main__":
    unittest.main()
