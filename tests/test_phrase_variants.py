"""Synthetic picture and timing only: strict stable phrase profiles."""
import json, tempfile, unittest
from pathlib import Path
from test_finish_av import fixture,f

class PhraseVariants(unittest.TestCase):
    def test_profiles(self):
        for wide in (False,True):
            with tempfile.TemporaryDirectory() as d:
                root=Path(d);path,j=fixture(root)
                if wide:
                    f.run(["ffmpeg","-v","error","-y","-f","lavfi","-i","color=c=0x223344:s=640x360:r=30:d=3","-c:v","libx264","-pix_fmt","yuv420p",str(root/"picture.mp4")])
                words=json.loads((root/"words.json").read_text())
                for w in words:w["phrase_id"]="one"
                words[1]["emphasis"]=True
                (root/"words.json").write_text(json.dumps(words))
                for mode in ("phrase-clean","phrase-keyword"):
                    with self.subTest(mode=mode,wide=wide):
                        j.update(caption_style=mode, closing_start_frame=78, caption_read_ahead=False)
                        path.write_text(json.dumps(j));p=f.plan(path);out=root/mode;f.dump_plan(p,out)
                        self.assertEqual([w["frame"] for w in p["cues"]],[7,28,52])
                        events=[l for l in (out/"captions.ass").read_text().splitlines() if l.startswith("Dialogue:")]
                        self.assertNotIn(r"\c&H0085DFFF&",events[0])
                        self.assertIn(r"\alpha&HFF&",events[0])
                        self.assertEqual(r"\c&H0085DFFF&}second" in events[1],mode=="phrase-keyword")
                        self.assertEqual(r"\c&H0085DFFF&}second" in events[2],mode=="phrase-keyword")
                        self.assertNotIn("third",(out/"captions.srt").read_text().split("\n\n")[0])
                        q=f.render(p,out);self.assertTrue(q["full_decode"]);self.assertTrue(q["peak_gate"]);self.assertEqual(q["frames"],90)
                        def pixels(n):
                            b=f.subprocess.run(["ffmpeg","-v","error","-i",str(out/"finished.mp4"),"-vf",f"select=eq(n\\,{n})","-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
                            white={i//3 for i in range(0,len(b),3) if min(b[i:i+3])>175}
                            gold={i//3 for i in range(0,len(b),3) if b[i]>155 and b[i+1]>120 and b[i]-b[i+2]>45}
                            return white,gold
                        a,b=pixels(6),pixels(7);c,e=pixels(28),pixels(78)
                        self.assertEqual(a,(set(),set()));self.assertTrue(b[0]);self.assertFalse(b[1]);self.assertEqual(e,(set(),set()))
                        self.assertEqual(bool(c[1]),mode=="phrase-keyword")
                        self.assertGreater(len(b[0]&c[0]),len(b[0])*.75)
                        j.update(caption_read_ahead=True,caption_read_ahead_review=True);path.write_text(json.dumps(j))
                        with self.assertRaises(ValueError):f.plan(path)
if __name__=="__main__":unittest.main()
