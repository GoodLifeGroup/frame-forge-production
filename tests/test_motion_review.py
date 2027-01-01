"""Run offline with python3 -B test_motion_review.py. Temporary fixtures self-delete."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
import motion_review as review


class Review(unittest.TestCase):
    def test_orientation(self):
        self.assertEqual(review.raster(dict(width=1920, height=1080,
                                          side_data_list=[dict(rotation=-90)])), [135, 240])

    def test_offline(self):
        with tempfile.TemporaryDirectory() as tmp:
            video, report = Path(tmp, "fixture.mp4"), Path(tmp, "report.json")
            for size, expected in [("160x90", [240, 135]), ("90x160", [135, 240])]:
                graph = (f"color=white:s={size}:d=2:r=30[a];color=black:s={size}:d=2:r=30[b];"
                         "[a][b]concat=n=2:v=1:a=0")
                subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi",
                                "-i", graph, "-an", "-c:v", "libx264", "-threads", "1",
                                "-pix_fmt", "yuv420p", video], check=True)
                result = review.scan(video)
                self.assertEqual(result["raster"], expected)
                self.assertEqual(result["closed"]["sum_s"], 2)
                self.assertEqual(result["open"]["sum_s"], 2)
                self.assertEqual(result["all"]["sum_s"], 4)
                self.assertEqual(result["intervals"][1]["start_s"], 2)
                self.assertEqual(review.scan(video, 15)["all"]["spans"], 0)
                for n in [0, -1, 121]:
                    with self.assertRaises(ValueError):
                        review.scan(video, n)
            subprocess.run([sys.executable, "-B", review.__file__, video, report,
                            "--content-frames", "60"], check=True, capture_output=True)
            cropped = json.loads(report.read_text())
            self.assertEqual(cropped["excluded_frames"], 60)
            self.assertEqual(cropped["closed"]["spans"], 0)
            self.assertEqual(cropped["open"]["sum_s"], 2)
            self.assertEqual(cropped["intervals"][0]["review"], "00:00:00.000 – 00:00:02.000")


    def test_overlay_can_hide_a_static_background(self):
        with tempfile.TemporaryDirectory() as tmp:
            video = Path(tmp, "overlay.mp4")
            # A flashing bar stands in for a high-contrast, changing caption.
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-f", "lavfi",
                            "-i", "color=black:s=90x160:d=4:r=30",
                            "-vf", "drawbox=x=5:y=95:w=80:h=30:c=white:t=fill:"
                                   "enable='lt(t,2)*lt(mod(t,0.4),0.2)'",
                            "-c:v", "libx264", "-threads", "1", video], check=True)
            result = review.scan(video)
            self.assertEqual(result["closed"]["spans"], 0)
            self.assertTrue(1.8 <= result["open"]["sum_s"] <= 2.4)
            self.assertEqual(review.scan(video, 60)["all"]["spans"], 0)


if __name__ == "__main__":
    unittest.main()
