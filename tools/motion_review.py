"""Locate low-change picture intervals in a local constant-frame-rate export.

Python 3.12+, ffmpeg and ffprobe. Use an MP4 with frame-count metadata.
Usage: python3 motion_review.py movie.mp4 report.json [--content-frames N]
The input is read only. Reports must use a new path. Times are approximate.
"""
import argparse
import hashlib
import json
import subprocess
from fractions import Fraction
from pathlib import Path

LIMITS = ("Review aid only. Motion in burned-in captions, a pan, grain or a cursor can "
          "mask a stagnant idea. Deliberate reading holds can be flagged. Check a clean "
          "picture pass, when available, alongside the captioned export. The scan "
          "cannot measure retention, comprehension, story quality or audio sync.")


def output(*args):
    return subprocess.check_output(args, text=True, stdin=subprocess.DEVNULL)


def raster(stream):
    sar = stream.get("sample_aspect_ratio", "1:1")
    aspect = 1 if sar in {"0:1", "N/A"} else Fraction(sar.replace(":", "/"))
    w, h = stream["width"] * aspect, stream["height"]
    rotation = next((s["rotation"] for s in stream.get("side_data_list", [])
                     if "rotation" in s), 0)
    if rotation % 90:
        raise ValueError("Normalize non-right-angle rotation before scanning")
    if rotation % 180:
        w, h = h, w
    return [max(1, round(240 * d / max(w, h))) for d in (w, h)]


def clock(seconds):
    mins, ms = divmod(round(1000 * seconds), 60000)
    return f"{mins // 60:02}:{mins % 60:02}:{ms / 1000:06.3f}"


def scan(source, content_frames=None):
    path = Path(source).resolve(strict=True)
    if not path.is_file():
        raise ValueError("Expected a local video file")
    info = json.loads(output("ffprobe", "-v", "error", "-protocol_whitelist", "file",
                             "-select_streams", "v:0", "-show_streams", "-of", "json", path))
    stream = info["streams"][0]
    frames = int(stream["nb_frames"])
    fps = Fraction(stream["avg_frame_rate"])
    if fps <= 0 or fps != Fraction(stream["r_frame_rate"]):
        raise ValueError("Use a constant-frame-rate master")
    n = frames if content_frames is None else content_frames
    if type(n) is not int or not 1 <= n <= frames:
        raise ValueError("Content frame count must lie within the master")
    duration = float(n / fps)
    w, h = raster(stream)
    filters = (f"trim=end_frame={n},setpts=PTS-STARTPTS,fps=5,"
               f"scale={w}:{h}:flags=fast_bilinear,format=gray,metadata=mode=delete,"
               "freezedetect=n=-43dB:d=1,metadata=mode=print:file=-")
    log = output("ffmpeg", "-nostdin", "-v", "error", "-xerror", "-protocol_whitelist",
                 "file", "-threads", "2", "-filter_threads", "1", "-i", path, "-map",
                 "0:v:0", "-vf", filters, "-an", "-f", "null", "-")
    rows = []
    for line in log.splitlines():
        key, _, value = line.partition("=")
        if key == "lavfi.freezedetect.freeze_start":
            rows.append(dict(start_s=float(value), end_s=duration, open_at_eof=True))
        elif key == "lavfi.freezedetect.freeze_end":
            rows[-1].update(end_s=min(duration, float(value)), open_at_eof=False)
    for row in rows:
        row["duration_s"] = round(row["end_s"] - row["start_s"], 6)
        row["end_s"] = round(row["end_s"], 6)
        row["review"] = clock(row["start_s"]) + " – " + clock(row["end_s"])

    def stats(group):
        lengths = [row["duration_s"] for row in group]
        return dict(spans=len(lengths), sum_s=round(sum(lengths), 6),
                    longest_s=max(lengths, default=0))

    with path.open("rb") as f:
        digest = hashlib.file_digest(f, "sha256").hexdigest()
    return dict(sha256=digest, fps=str(fps), video_frames=frames, content_frames=n,
                excluded_frames=frames - n, analyzed_s=round(duration, 6), raster=[w, h],
                method="FFmpeg 5 Hz gray fast_bilinear −43 dB minimum 1 second. "
                       "Open intervals end at the analyzed boundary by estimate.",
                closed=stats(r for r in rows if not r["open_at_eof"]),
                open=stats(r for r in rows if r["open_at_eof"]), all=stats(rows),
                intervals=rows, limits=LIMITS)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("movie", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("--content-frames", type=int, help="Number of frames before the ending")
    args = parser.parse_args()
    result = scan(args.movie, args.content_frames)
    with args.report.open("x", encoding="utf-8") as dest:
        json.dump(result, dest, indent=2, ensure_ascii=False)
        dest.write("\n")
    print(LIMITS)
    for entry in result["intervals"]:
        print(entry["review"], "open at boundary" if entry["open_at_eof"] else "closed")
