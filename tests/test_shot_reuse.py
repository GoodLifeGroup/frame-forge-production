import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
from shot_reuse import audit
from clock_bridge import convert,signature_frames
class Standards(unittest.TestCase):
    def test_repetition(self):
        shots=[{"shot_id":str(i),"source_id":"street","family":"wide","purpose":"new chapter","start_frame":i*3000,"end_exclusive":i*3000+30,"callback_reason":"opening motif returns"} for i in range(4)]
        q=audit({"fps":30,"shots":shots})
        self.assertEqual(q["source_counts"]["street"],4)
        self.assertTrue(any(x.get("appearance")==4 for x in q["flags"]))
        self.assertTrue(any(x.get("family")=="wide" for x in q["flags"]))
        shots[1]["start_frame"]=10
        with self.assertRaises(ValueError):audit({"fps":30,"shots":shots})
    def test_long_clock(self):
        w=[{"word":"Late","start":600.033,"end":600.2,"phrase_id":1},{"word":"phrase","start":600.21,"end":600.5,"phrase_id":1}]
        a,b=convert(w,"Late phrase",946.133,"30000/1001",landscape=True)
        self.assertEqual(a[0]["start_ms"],600033)
        self.assertEqual(b,[17984,17989])
        self.assertEqual(signature_frames("vsl",30),165)
        self.assertEqual(signature_frames("short",30),105)
