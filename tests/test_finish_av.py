#!/usr/bin/env python3
"""Offline fixture: no music, copyrighted assets, or actual speech. Signal timing only."""
import hashlib
import importlib.util
import json
import math
import struct
import tempfile
import unittest
import wave
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
import finish_av as f
import sfx_factory as s

def fixture(root):
    f.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","lavfi","-i","color=c=0x223344:s=360x640:r=30:d=3","-c:v","libx264","-pix_fmt","yuv420p",str(root/"picture.mp4")])
    def wav(name,signal):
        with wave.open(str(root/name),"wb") as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(48000)
            w.writeframes(struct.pack("<"+"h"*144000,*(round(32767*signal(i/48000)) for i in range(144000))))
    wav("voice.wav",lambda t: .26*math.sin(2*math.pi*390*t)*any(a<=t<b for a,b in [(0.21,.49),(.91,1.31),(1.72,2.1)]))
    wav("bed-fixture.wav",lambda t: .12*math.sin(2*math.pi*173*t))
    (root/"script.txt").write_text("First second third")
    words=[{"word":w,"start_ms":a,"end_ms":b} for w,a,b in [("First",210,490),("second",910,1310),("third",1720,2100)]]
    (root/"words.json").write_text(json.dumps(words))
    assets=s.generate(root/"sfx")
    a=assets[0]; a["path"]="sfx/"+a["path"]
    job={"picture":"picture.mp4","voice":"voice.wav","script":"script.txt","words":"words.json","word_time_unit":"ms","caption_style":"editorial-pop",
         "music":{"path":"bed-fixture.wav","rights":"original","rights_reference":"synthetic test tone, not music","gain_db":-23},
         "sfx":[{"asset":a,"anchor_ms":910,"peak_offset_ms":a["peak_offset_ms"],"duration_ms":a["duration_ms"],"gain_db":-18,"role":"comparison","reason":"fixture event"}]}
    path=root/"job.json";path.write_text(json.dumps(job));return path,job

class AV(unittest.TestCase):
    def test_full(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);path,j=fixture(root);p=f.plan(path)
            self.assertEqual([x["frame"] for x in p["cues"]],[7,28,52])
            self.assertEqual(p["cues"][0]["end_frame"],28)
            self.assertLess(p["sfx"][0]["start_ms"],910)
            self.assertLessEqual(abs(p["sfx"][0]["start_sample"]/48+p["sfx"][0]["peak_offset_ms"]-910),1/48)
            out=root/"out";f.dump_plan(p,out);q=f.render(p,out)
            self.assertTrue(q["full_decode"]);self.assertEqual(q["frames"],90);self.assertTrue(q["voice_source_unchanged"]);self.assertTrue(q["peak_gate"])
            self.assertEqual(len(json.loads((out/"captions.remotion.json").read_text())),3)
            # Caption pixel changes exactly on selected first frame (static picture).
            def frame(n):
                result=f.subprocess.run(["ffmpeg","-v","error","-i",str(out/"finished.mp4"),"-vf",f"select=eq(n\\,{n})","-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True)
                return result.stdout
            def bright(n): return sum(1 for v in frame(n) if v>180)
            self.assertLess(bright(6),100)
            self.assertGreater(bright(7),500)
            self.assertGreater(bright(27),500)
            self.assertNotEqual(hashlib.sha256(frame(27)).digest(),hashlib.sha256(frame(28)).digest())
            self.assertLess(bright(63),100)
            for change in ("rights","transcript","late","missing_music","early"):
                mod=json.loads(json.dumps(j))
                if change=="rights": mod["music"]["rights"]="unknown"
                elif change=="transcript": (root/"script.txt").write_text("Wrong text")
                elif change=="late": mod["sfx"][0]["anchor_ms"]=3000
                elif change=="early": mod["sfx"][0]["anchor_ms"]=0
                else: del mod["music"]
                path.write_text(json.dumps(mod))
                with self.assertRaises(ValueError,msg=change): f.plan(path)
                (root/"script.txt").write_text("First second third")
    def test_progressive_and_adapter(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);path,j=fixture(root)
            words=json.loads((root/"words.json").read_text())
            for w in words: w["phrase_id"]="one"
            words[1]["emphasis"]=True
            words[1]["caption_y"]=1100
            (root/"words.json").write_text(json.dumps(words))
            j["caption_style"]="editorial-progressive"
            path.write_text(json.dumps(j))
            p=f.plan(path); out=root/"out"; f.dump_plan(p,out)
            self.assertEqual([x["display"] for x in p["cues"]],["First","First second","First second third"])
            self.assertEqual([x["text"] for x in json.loads((out/"captions.remotion.json").read_text())],["First"," second"," third"])
            self.assertIn("First second", (out/"captions.srt").read_text())
            self.assertNotIn("{", (out/"captions.srt").read_text())
    def test_frame_quantization(self):
        for fps in [f.Fraction(24),f.Fraction(30),f.Fraction(60),f.Fraction(30000,1001)]:
            for ms in [0,1,33,34,99,110,1001,1450.7]:
                n=f.frame_at(ms,fps)
                self.assertGreaterEqual(f.frame_ms(n,fps)+1e-9,ms)
                self.assertLess(f.frame_ms(n,fps)-ms,1000/float(fps)+1e-9)
    def test_factory(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);a=s.generate(root/"a");b=s.generate(root/"b")
            self.assertEqual(a,b);self.assertEqual(len(a),12)
            self.assertTrue(all(0<=x["peak_offset_ms"]<x["duration_ms"] for x in a))

class Landscape(unittest.TestCase):
    def test_wide_progressive(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);path,j=fixture(root)
            f.run(["ffmpeg","-v","error","-y","-f","lavfi","-i","color=c=0x223344:s=640x360:r=30:d=3","-c:v","libx264","-pix_fmt","yuv420p",str(root/"picture.mp4")])
            words=json.loads((root/"words.json").read_text())
            for w in words:w["phrase_id"]="one"
            (root/"words.json").write_text(json.dumps(words))
            j["caption_style"]="landscape-progressive";j["closing_start_frame"]=78
            path.write_text(json.dumps(j));p=f.plan(path);out=root/"out"
            f.dump_plan(p,out);q=f.render(p,out)
            self.assertTrue(q["no_music"]["full_decode"]);self.assertTrue(q["no_music"]["peak_gate"])
            self.assertEqual(q["no_music"]["frames"],90)
            self.assertEqual(f.sha(out/"mix.wav")==f.sha(out/"mix-no-music.wav"),False)
            def frame(n,path=out/"finished.mp4"):
                return f.subprocess.run(["ffmpeg","-v","error","-i",str(path),"-vf",f"select=eq(n\\,{n})","-frames:v","1","-f","rawvideo","-pix_fmt","gray","-"],capture_output=True,check=True).stdout
            def ink(n):
                return {i for i,v in enumerate(frame(n)) if v>180}
            self.assertFalse(ink(6))
            self.assertTrue(ink(7))
            self.assertGreater(len(ink(28)),len(ink(7)))
            self.assertGreater(len(ink(7)&ink(28))/len(ink(7)),.9)
            self.assertFalse(ink(78))
            self.assertEqual(frame(28),frame(28,out/"finished-no-music.mp4"))
            words[1]["caption_y"]=800
            (root/"words.json").write_text(json.dumps(words))
            with self.assertRaises(ValueError):f.plan(path)

if __name__=="__main__": unittest.main()
