"""Original synthetic fixture for stable phrase-follow captions. No external media."""
import json, tempfile, unittest
from pathlib import Path
from test_finish_av import fixture, f

class PhraseFollow(unittest.TestCase):
    def test_visual_and_policy(self):
        for wide in (False,True):
            with self.subTest(wide=wide), tempfile.TemporaryDirectory() as d:
                root=Path(d);path,j=fixture(root)
                if wide:
                    f.run(["ffmpeg","-v","error","-y","-f","lavfi","-i","color=c=0x223344:s=640x360:r=30:d=3","-c:v","libx264","-pix_fmt","yuv420p",str(root/"picture.mp4")])
                words=json.loads((root/"words.json").read_text())
                for w in words:w["phrase_id"]="one"
                (root/"words.json").write_text(json.dumps(words))
                j.update(caption_style="phrase-follow",closing_start_frame=78)
                path.write_text(json.dumps(j))
                p=f.plan(path); self.assertEqual([c["frame"] for c in p["cues"]],[7,28,52])
                for ahead in (False,True):
                    j.update(caption_read_ahead=ahead,caption_read_ahead_review=ahead)
                    path.write_text(json.dumps(j));p=f.plan(path)
                    out=root/("ahead" if ahead else "locked");f.dump_plan(p,out)
                    ass=(out/"captions.ass").read_text()
                    events=[line for line in ass.splitlines() if line.startswith("Dialogue:")]
                    self.assertEqual(len(events),3)
                    self.assertIn(r"\c&H0085DFFF&}First",events[0])
                    self.assertIn(r"\c&H0085DFFF&}second",events[1])
                    self.assertEqual(r"\alpha&HFF&" in events[0],not ahead)
                    self.assertNotIn("third", (out/"captions.srt").read_text().split("\n\n")[0])
                    q=f.render(p,out);self.assertTrue(q["full_decode"]);self.assertTrue(q["peak_gate"])
                    def pixels(n):
                        raw=f.subprocess.run(["ffmpeg","-v","error","-i",str(out/"finished.mp4"),"-vf",f"select=eq(n\\,{n})","-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
                        return {i//3 for i in range(0,len(raw),3) if raw[i]>155 and raw[i+1]>120 and raw[i]-raw[i+2]>45}
                    self.assertFalse(pixels(6))
                    a,b=pixels(7),pixels(28)
                    self.assertTrue(a);self.assertTrue(b)
                    self.assertLess(len(a&b),len(a)*.12)
                    self.assertFalse(pixels(78))
                j["caption_read_ahead_review"]=False;path.write_text(json.dumps(j))
                with self.assertRaises(ValueError): f.plan(path)
                j["caption_read_ahead"]=False
                words[1]["caption_y"]=850; (root/"words.json").write_text(json.dumps(words))
                path.write_text(json.dumps(j))
                with self.assertRaises(ValueError):f.plan(path)
if __name__=="__main__":unittest.main()
