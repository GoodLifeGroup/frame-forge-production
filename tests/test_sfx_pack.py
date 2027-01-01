import hashlib
import json
import struct
import sys
import tempfile
import unittest
import wave
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
import sfx_factory
import sfx_pack

class SoundPack(unittest.TestCase):
    def test_pack(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            original=sfx_factory.generate(root/"base")
            full=sfx_pack.generate(root/"full")
            self.assertEqual(len(full),36)
            self.assertEqual(full[:12],original)
            self.assertEqual(full,json.loads((root/"full"/"assets.json").read_text()))
            self.assertEqual(len({x["sha256"] for x in full}),36)
            other=sfx_pack.generate(root/"other")
            self.assertEqual(other,full)
            for a in full:
                path=root/"full"/a["path"]
                self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),a["sha256"])
                with wave.open(str(path)) as w:
                    self.assertEqual((w.getnchannels(),w.getsampwidth(),w.getframerate()),(1,2,48000))
                    n=w.getnframes();samples=struct.unpack("<"+"h"*n,w.readframes(n))
                self.assertEqual(samples[0],0);self.assertEqual(samples[-1],0)
                self.assertEqual(n*1000/48000,a["duration_ms"])
                self.assertAlmostEqual(max(range(n),key=lambda i:abs(samples[i]))*1000/48000,a["peak_offset_ms"],places=6)
                self.assertLess(max(abs(x) for x in samples),32767)
                self.assertEqual(a["rights"],"original")

if __name__=="__main__": unittest.main()
