"""Read-only local audio intake and editorial route. No speech model or external calls."""
import argparse
import hashlib
import json
import math
import re
import subprocess
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RECIPES = {r["intent"]: r for r in json.loads((ROOT / "portable/editorial-recipes.json").read_text())["recipes"]}

def run(args, timeout=120):
    proc = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
    if proc.returncode:
        raise ValueError(f"{args[0]} failed ({proc.returncode}): {proc.stderr[-700:]}")
    return proc

def tokens(text):
    return re.findall(r"[^\W_]+(?:['’\-][^\W_]+)*", unicodedata.normalize("NFKC", text).casefold().replace("’", "'"))

def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def probe(path):
    path = Path(path).resolve(strict=True)
    if not path.is_file() or path.stat().st_size == 0:
        raise ValueError("Supply a non-empty local audio file")
    data = json.loads(run(["ffprobe", "-protocol_whitelist", "file,pipe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]).stdout)
    aud = [s for s in data["streams"] if s["codec_type"] == "audio"]
    if len(aud) != 1 or any(s["codec_type"] == "video" and not s.get("disposition", {}).get("attached_pic") for s in data["streams"]):
        raise ValueError("Expected a single narration stream, not a movie or multitrack mix")
    a = aud[0]
    duration = float(a.get("duration") or data["format"]["duration"])
    if not math.isfinite(duration) or not 0 < duration <= 600:
        raise ValueError("Voiceover must be between zero and ten minutes")
    original = digest(path)
    log = run(["ffmpeg", "-hide_banner", "-nostdin", "-protocol_whitelist", "file,pipe", "-xerror", "-i", str(path), "-map", "0:a:0",
               "-af", "silencedetect=noise=-35dB:d=0.15,ebur128=peak=true", "-f", "null", "-"]).stderr
    gaps = [[float(m.group(1)), float(m.group(2))] for m in re.finditer(
        r"silence_start:\s*([\d.]+).*?silence_end:\s*([\d.]+)", log, re.S)]
    loud = re.findall(r"Integrated loudness:\s*I:\s*([-\d.]+) LUFS", log)
    peak = re.findall(r"True peak:\s*Peak:\s*([-\d.]+|[-+]inf) dBFS", log)
    if original != digest(path):
        raise ValueError("Input changed during analysis")
    return {"sha256":original, "bytes":path.stat().st_size,"codec":a["codec_name"],
            "sample_rate":int(a["sample_rate"]),"channels":int(a["channels"]),
            "duration_seconds":duration,"quiet_intervals_seconds":gaps,
            "integrated_lufs":float(loud[-1]) if loud else None,
            "true_peak_dbtp":float(peak[-1]) if peak and peak[-1] not in ("-inf","+inf") else None,
            "quiet_intervals_are_not_word_boundaries":True,"decode":"PASS"}

def validate_words(transcript, words, duration):
    if not isinstance(words, list) or not words or not tokens(transcript):
        raise ValueError("Supply non-empty script and word timing array")
    end = 0
    spoken = []
    for w in words:
        if not isinstance(w, dict) or not isinstance(w.get("word"), str) or len(tokens(w["word"])) != 1:
            raise ValueError("One token per word")
        start, final = w.get("start"), w.get("end")
        if any(type(t) not in (int,float) or not math.isfinite(t) for t in (start, final)):
            raise ValueError("Invalid word time")
        if not 0 <= end <= start < final <= duration:
            raise ValueError("Word outside audio or overlapping")
        end = final
        spoken.extend(tokens(w["word"]))
    if spoken != tokens(transcript):
        raise ValueError("Timed words do not match reference transcript")
    return {"status":"STRUCTURE_MATCH_ONLY","words":len(spoken),"last_word_end":end,
            "listening_verification":"REQUIRED"}

def plan(audio, intent, fps=30, transcript=None, words=None):
    if intent not in RECIPES or type(fps) is not int or fps not in (24,25,30,60):
        raise ValueError("Choose a registered intent and delivery frame rate")
    if (transcript is None) != (words is None):
        raise ValueError("Provide both transcript and word timings, or neither")
    a = probe(audio)
    alignment = validate_words(transcript, words, a["duration_seconds"]) if words is not None else {"status":"MISSING","listening_verification":"REQUIRED"}
    warnings = []
    if a["true_peak_dbtp"] is None:
        warnings.append("True peak unavailable; measure before mastering")
    elif a["true_peak_dbtp"] > -1:
        warnings.append("Source true peak above -1 dBTP; preserve source and use reversible gain/limiting if needed")
    if a["integrated_lufs"] is None or a["integrated_lufs"] < -50:
        warnings.append("Check for silence or unintelligible source")
    return {"status":"PLAN_ONLY", "recipe":RECIPES[intent], "audio":a, "fps":fps,
            "minimum_frames_for_untrimmed_source":math.ceil(a["duration_seconds"]*fps),
            "alignment":alignment,"warnings":warnings,"next":"Listen, verify exact transcript and word landmarks; define scenes, not just starters; use tools/desk.cjs where compatible.",
            "creative_approval":"PENDING","publication_authorized":False,"external_calls":False,
            "short_direction":{"version":"1.1","required_for_new_shorts":True,"initialize":"python3 tools/direct_short.py init private/direction.json","validate":"python3 tools/direct_short.py plan private/direction.json","standard":"portable/ACTION-LED-DIRECTION.md","status":"NOT_RUN"}}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("action",choices=["list","plan"])
    p.add_argument("--audio",type=Path)
    p.add_argument("--intent",choices=sorted(RECIPES))
    p.add_argument("--fps",type=int,default=30)
    p.add_argument("--transcript",type=Path)
    p.add_argument("--words",type=Path)
    args=p.parse_args()
    if args.action=="list":
        print(json.dumps(list(RECIPES.values()),indent=2));return
    if not args.audio or not args.intent:
        p.error("plan requires --audio and --intent")
    try:
        report=plan(args.audio,args.intent,args.fps,args.transcript.read_text() if args.transcript else None,json.loads(args.words.read_text()) if args.words else None)
        print(json.dumps(report,indent=2,allow_nan=False))
    except (ValueError,OSError,subprocess.TimeoutExpired,KeyError) as exc:
        p.exit(2,f"HOLD: {exc}\n")
if __name__ == "__main__":
    main()
