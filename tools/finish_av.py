#!/usr/bin/env python3
"""Local audio-first finishing pass. Python standard library + FFmpeg/libass.
No transcription, network, paid generation, or claim of perceptual approval.
"""
import argparse
import hashlib
import json
import math
import re
import subprocess
from fractions import Fraction
from pathlib import Path

RATE = 48000
RIGHTS = {"original", "licensed", "owner-approved"}
PHRASE_STYLES = {"phrase-follow", "phrase-clean", "phrase-keyword"}
STYLES = {
    # Original interpretation, not the canonical Rova preset/payload.
    "center-pop-inspired": {"font": "Inter ExtraBold", "size": 112, "y": 960, "outline": 3, "shadow": 2, "blur": 1.45, "pop": False},
    "editorial-pop": {"font": "DejaVu Sans", "size": 94, "y": 1350, "outline": 4, "shadow": 1, "blur": 0, "pop": True},
    "editorial-progressive": {"font": "DejaVu Sans", "size": 88, "y": 1350, "outline": 4, "shadow": 1, "blur": 0, "pop": True},
    "creator-clean": {"font": "DejaVu Sans", "size": 75, "y": 1310, "outline": 4, "shadow": 1, "blur": 0, "pop": False},
    "proof-minimal": {"font": "DejaVu Sans", "size": 64, "y": 1420, "outline": 3, "shadow": 1, "blur": 0, "pop": False},
}

def require(ok, msg):
    if not ok: raise ValueError(msg)

def run(args, cwd=None):
    p = subprocess.run(args, cwd=cwd, capture_output=True, text=True)
    if p.returncode:
        raise RuntimeError(f"{args[0]} failed: {p.stderr[-4000:]}")
    return p.stdout, p.stderr

def probe(path):
    out, _ = run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)])
    return json.loads(out)

def track(info, kind):
    return next((s for s in info["streams"] if s["codec_type"] == kind), None)

def duration(info, stream=None):
    value = (stream or {}).get("duration")
    if not value or value == "N/A": value = info["format"]["duration"]
    return float(value)

def resolve(root, relative):
    p = (root / relative).resolve()
    require(p.is_file(), f"missing input {relative}")
    return p

def sha(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for block in iter(lambda: f.read(1024*1024), b""): h.update(block)
    return h.hexdigest()

def local_asset(root, a):
    require(isinstance(a, dict) and a.get("rights") in RIGHTS and str(a.get("rights_reference", "")).strip(),
            "asset requires explicit original/licensed/owner-approved use and rights_reference")
    p = resolve(root, a["path"])
    i = probe(p)
    stream = track(i, "audio")
    require(stream is not None, f"no audio: {p.name}")
    return p, duration(i, stream)

def finite(v, low, high, label):
    require(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and low <= v <= high, f"{label} must be in {low}..{high}")
    return v

def caption_safe(s):
    require(isinstance(s, str) and s.strip() and not any(c in s for c in "{}\\\r\n"), "caption text must be nonempty plain text (no ASS markup)")
    return s

def frame_at(ms, fps):
    # First frame not preceding the acoustic onset.
    return math.ceil(Fraction(str(ms))*fps/1000)

def frame_ms(frame, fps):
    return float(Fraction(frame*1000, 1)/fps)

def ass_time(frame, fps):
    # ASS centisecond floor of the selected frame time; for supported FPS
    # this is strictly later than the prior frame and <= selected frame.
    cs = (Fraction(frame*100, 1)/fps).__floor__()
    return f"{cs//360000}:{(cs//6000)%60:02}:{(cs//100)%60:02}.{cs%100:02}"

def caption_filter(fps, filename="captions.ass"):
    """Sample discrete ASS events 1/3 ms inside exposure; restore CFR PTS."""
    fps = Fraction(fps)
    require(12 <= fps <= 60, "unsupported frame rate")
    a,b = fps.numerator,fps.denominator
    return f"settb=1/{a*3000},setpts=N*{b*3000}+{a},ass={filename},settb={b}/{a},setpts=N"


def srt_time(ms):
    n = round(ms)
    return f"{n//3600000:02}:{(n//60000)%60:02}:{(n//1000)%60:02},{n%1000:03}"

def plan(jobfile):
    root = jobfile.resolve().parent
    j = json.loads(jobfile.read_text())
    picture = resolve(root, j["picture"])
    voice = resolve(root, j["voice"])
    script = resolve(root, j["script"]).read_text().strip()
    words = json.loads(resolve(root, j["words"]).read_text())
    require(j.get("word_time_unit") == "ms", "word_time_unit must explicitly be ms")
    vi, ai = probe(picture), probe(voice)
    v, a = track(vi, "video"), track(ai, "audio")
    require(v and a, "picture must contain video, voice must contain audio")
    require(track(vi, "audio") is None, "picture must be silent (export picture-only; avoid double mixing)")
    fps = Fraction(v["r_frame_rate"])
    require(fps == Fraction(v["avg_frame_rate"]) and 12 <= fps <= 60, "constant picture frame rate 12..60 required")
    wide = v["width"]*9 == v["height"]*16
    require(wide or v["width"]*16 == v["height"]*9, "native 9:16 or 16:9 required")
    style = j.get("caption_style", "landscape-progressive" if wide else "editorial-pop")
    follow = style in PHRASE_STYLES
    require(follow or ((style == "landscape-progressive") if wide else (style in STYLES)), "caption style must match native aspect")
    read_ahead = j.get("caption_read_ahead", False)
    require(type(read_ahead) is bool and (not read_ahead or style == "phrase-follow"), "read-ahead requires phrase-follow")
    if read_ahead:
        require(j.get("caption_read_ahead_review") is True, "read-ahead requires explicit phrase/spoiler review")
    n = v.get("nb_frames")
    require(n and n != "N/A", "picture must have known frame count (CFR MP4)")
    n = int(n)
    end_ms = frame_ms(n, fps)
    voice_ms = duration(ai, a)*1000
    require(voice_ms <= end_ms+0.5, "picture ends before voice; extend picture, do not retime voice")
    require(isinstance(words, list) and len(words) and " ".join(w["word"].strip() for w in words).split() == script.split(), "corrected word list must match actual spoken transcript exactly")
    cues = []
    prior_group = None
    spoken_group = []
    prev_start, prev_frame, prev_end = -1, -1, 0
    for index,w in enumerate(words):
        word = caption_safe(w["word"].strip())
        if follow: require(len(word.split())==1, "stable phrase captions require individual word tokens")
        start = finite(w["start_ms"], 0, voice_ms, "word.start_ms")
        end = finite(w["end_ms"], start, voice_ms, "word.end_ms")
        require(end > start and start > prev_start and start >= prev_end, "words must have increasing starts and positive duration")
        frame = frame_at(start,fps)
        require(frame > prev_frame and frame < n, "two words share frame or exceed picture: correct timing/use higher FPS or deliberate phrase grouping")
        group = w.get("phrase_id")
        require(group is None or isinstance(group,(str,int)), "phrase_id must be string/integer")
        if group is not None and group == prior_group: spoken_group.append(word)
        else: spoken_group = [word]
        require(len(spoken_group)<=(6 if follow else 10 if wide else 3), "progressive phrase exceeds profile limit")
        prior_group = group
        y = w.get("caption_y")
        if y is not None: finite(y,200 if wide else 350,1000 if wide else 1450,"caption_y")
        require(isinstance(w.get("emphasis",False),bool),"emphasis must be boolean")
        cues.append({"word":word,"display":" ".join(spoken_group),"emphasis":w.get("emphasis",False),"caption_y":y,
                     "start_ms":start,"end_ms":end,"frame":frame,"index":index})
        prev_start,prev_frame,prev_end = start,frame,end
    st = ({"font":"DejaVu Sans","size":56,"y":942,"outline":4,"shadow":1,"blur":0,"pop":False}
          if wide or follow else dict(STYLES[style]))
    if follow:
        # Fixed, role-specific typography in design coordinates. Existing defaults untouched.
        size = (68 if wide else 76) if style=="phrase-follow" else (54 if wide else 66) if style=="phrase-clean" else (60 if wide else 72)
        st = {"font":"DejaVu Sans","size":size,"y":945 if wide else 1370,
              "outline":4 if wide else 5,"shadow":1,"blur":0,"pop":False}
    if j.get("font"):
        require(j.get("font_substitution_review") is True, "font override requires explicit review")
        st["font"] = caption_safe(j["font"])
    require("," not in st["font"],"invalid font")
    hold = j.get("hold_through_pauses",True)
    require(isinstance(hold,bool),"hold_through_pauses must be boolean")
    # Silence after voice defaults to blank; only a deliberate hold can extend it.
    last = j.get("final_hold_ms", min(400,max(0,end_ms-cues[-1]["end_ms"])) if wide else 0)
    finite(last,0,max(0,end_ms-cues[-1]["end_ms"]),"final_hold_ms")
    close = j.get("closing_start_frame", n)
    require(type(close) is int and 0 < close <= n, "invalid closing start")
    require(frame_at(cues[-1]["end_ms"],fps) <= close, "speech crosses closing start")
    if wide or follow:
        for k,c in enumerate(cues):
            if len(c["display"].split()) > 1:
                require(c["caption_y"] == cues[k-1]["caption_y"], "landscape lane change mid-phrase")
        require(all(c["caption_y"] is None or int(c["caption_y"])==c["caption_y"] for c in cues), "lane y must be integer")
    for k,c in enumerate(cues):
        next_frame = cues[k+1]["frame"] if k+1<len(cues) else close
        if hold and k+1<len(cues):
            finish=next_frame if not (wide or follow) else min(next_frame,max(c["frame"]+1,frame_at(c["end_ms"]+600,fps)))
        else:
            finish=min(next_frame,max(c["frame"]+1,frame_at(c["end_ms"]+(last if k+1==len(cues) else 0),fps)))
        require(c["frame"]<finish<=close,"caption outside content")
        c["end_frame"] = finish
        c["actual_frame_ms"] = frame_ms(c["frame"],fps)
        c["quantization_ms"] = c["actual_frame_ms"]-c["start_ms"]
    # Music is optional only by deliberate rationale. A bed must be long enough;
    # don't assume loop seam or reuse protected source music.
    music = None
    if j.get("music"):
        m = j["music"]
        p, d = local_asset(root,m)
        require(d*1000+0.5 >= end_ms,"music bed too short; provide full-length licensed/original edit")
        music={"path":p,"gain_db":finite(m.get("gain_db",-23),-40,-12,"music gain_db"),
               "fade_in_ms":finite(m.get("fade_in_ms",100),0,end_ms/2,"music fade in"),
               "fade_out_ms":finite(m.get("fade_out_ms",400),0,end_ms/2,"music fade out"),
               "rights_reference":m["rights_reference"], "sha256":sha(p)}
    else:
        require(str(j.get("no_music_reason","")).strip(),"provide original/cleared bed or intentional no_music_reason")
    effects=[]
    for k,e in enumerate(j.get("sfx",[])):
        p,d = local_asset(root,e["asset"])
        dur = finite(e["duration_ms"],10,min(10000,d*1000),"sfx duration_ms")
        off = finite(e.get("source_offset_ms",0),0,d*1000-dur+0.5,"sfx source_offset_ms")
        peak = finite(e["peak_offset_ms"],0,dur,"sfx peak_offset_ms")
        anchor = finite(e["anchor_ms"],0,end_ms,"sfx anchor_ms")
        start = anchor-peak
        require(start>=0 and start+dur<=end_ms+0.5,f"effect {k} outside picture; trim or change anchor")
        reason = str(e.get("reason","")).strip()
        require(reason and e.get("role"),"each effect needs a semantic role and reason")
        gain = finite(e.get("gain_db",-18),-42,-6,"sfx gain_db")
        # Explicit, repeatable speech protection; additional dynamic duck in mix.
        overlaps = any(c["start_ms"]<start+dur and c["end_ms"]>start for c in cues)
        effects.append({"path":p,"duration_ms":dur,"source_offset_ms":off,"peak_offset_ms":peak,
                        "anchor_ms":anchor,"start_ms":start,"start_sample":round(start*RATE/1000),
                        "gain_db":gain,"speech_overlap":overlaps,"role":e["role"],"reason":reason,
                        "rights_reference":e["asset"]["rights_reference"],"sha256":sha(p)})
    require(effects or str(j.get("no_sfx_reason","")).strip(),"provide purposeful effects or intentional no_sfx_reason")
    return {"picture":picture,"voice":voice,"voice_sha256":sha(voice),"fps":fps,"frames":n,
            "duration_ms":end_ms,"voice_ms":voice_ms,"wide":wide,"closing_start_frame":close,"style":style,"style_params":st,"cues":cues,"caption_read_ahead":read_ahead,
            "music":music,"sfx":effects,"voice_gain_db":finite(j.get("voice_gain_db",0),-12,12,"voice gain_db"),
            "status":"DRAFT_REQUIRES_AUDIBLE_ONSET_AND_FULL_PLAYBACK_QA"}

def write_captions(p,out):
    fps, n, st = p["fps"],p["frames"],p["style_params"]
    wide = p.get("wide", False)
    lines=["[Script Info]","ScriptType: v4.00+",f"PlayResX: {1920 if wide else 1080}",f"PlayResY: {1080 if wide else 1920}","WrapStyle: 2","ScaledBorderAndShadow: yes","",
           "[V4+ Styles]","Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
           f"Style: Main,{st['font']},{st['size']},&H00FFFFFF,&H00FFFFFF,&H00101010,&H80000000,-1,0,0,0,100,100,0,0,1,{st['outline']},{st['shadow']},5,100,100,100,1",
           "","[Events]","Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    srt,remotion=[],[]
    for c in p["cues"]:
        if p["style"] in PHRASE_STYLES:
            # Same line breaks, font size and glyph positions throughout.
            # Only the active word changes color at measured onset.
            k=c["index"]; group_start=k-len(c["display"].split())+1
            group_end=k+1
            while group_end<len(p["cues"]) and len(p["cues"][group_end]["display"].split())>1:
                group_end+=1
            group=p["cues"][group_start:group_end]
            tokens=[x["word"] for x in group]
            width=1560 if wide else 880
            def fits(tokens):
                return len(" ".join(tokens))*st["size"]*.80 <= width
            split=len(tokens)
            if not fits(tokens):
                choices=[i for i in range(1,len(tokens)) if fits(tokens[:i]) and fits(tokens[i:])]
                require(choices,"stable phrase exceeds two safe lines; rebreak phrase")
                split=min(choices,key=lambda i:abs(len(" ".join(tokens[:i]))-len(" ".join(tokens[i:]))))
            parts=[]
            for i,x in enumerate(group):
                if i: parts.append(r"\N" if i==split else " ")
                if x["index"]>k and not p.get("caption_read_ahead",False):
                    tag=r"{\alpha&HFF&\c&H00FFFFFF&}"
                elif (p["style"]=="phrase-follow" and x["index"]==k) or (p["style"]=="phrase-keyword" and x["index"]<=k and x["emphasis"]):
                    tag=r"{\alpha&H00&\c&H0085DFFF&}"
                else:
                    tag=r"{\alpha&H00&\c&H00FFFFFF&}"
                parts.append(tag+x["word"])
            ypos=int(c["caption_y"] if c["caption_y"] is not None else st["y"])
            fmt=rf"\an2\pos({960 if wide else 540},{ypos})"
            lines.append(f"Dialogue: 0,{ass_time(c['frame'],fps)},{ass_time(c['end_frame'],fps)},Main,,0,0,0,,{{{fmt}}}"+''.join(parts))
            # Sidecar remains speech-locked even if visual read-ahead is approved.
            srt.append(f"{k+1}\n{srt_time(frame_ms(c['frame'],fps))} --> {srt_time(frame_ms(c['end_frame'],fps))}\n{c['display']}\n")
            remotion.append({"text":(" " if k else "")+c["word"],"startMs":c["start_ms"],"endMs":c["end_ms"],"timestampMs":c["start_ms"],"confidence":None})
            continue
        if wide:
            # Future glyphs are transparent, preserving prior word positions.
            k=c["index"]; group_end=k+1
            while group_end<len(p["cues"]) and len(p["cues"][group_end]["display"].split())>1:
                group_end+=1
            group_start=k-len(c["display"].split())+1
            group=p["cues"][group_start:group_end]
            tokens=[x["word"] for x in group]
            require(len(" ".join(tokens))<=100,"landscape phrase too long; rebreak")
            def fits(tokens):
                return len(" ".join(tokens))*st["size"]*.80 <= 1560
            split=len(tokens)
            if not fits(tokens):
                choices=[i for i in range(1,len(tokens)) if fits(tokens[:i]) and fits(tokens[i:])]
                require(choices,"landscape phrase does not fit two lines; rebreak")
                split=min(choices,key=lambda i:abs(len(" ".join(tokens[:i]))-len(" ".join(tokens[i:]))))
            parts=[]
            for i,x in enumerate(group):
                if i: parts.append(r"\N" if i==split else " ")
                if x["index"]==k+1: parts.append(r"{\alpha&HFF&}")
                if x["index"]<=k and x["emphasis"]:
                    parts.append(r"{\c&H0064D7F7&}"+x["word"]+r"{\c&H00FFFFFF&}")
                else: parts.append(x["word"])
            ypos=int(c["caption_y"] if c["caption_y"] is not None else st["y"])
            fmt=r"\an2\pos(960,"+str(ypos)+")"
            lines.append(f"Dialogue: 0,{ass_time(c['frame'],fps)},{ass_time(c['end_frame'],fps)},Main,,0,0,0,,{{{fmt}}}"+''.join(parts))
            srt.append(f"{k+1}\n{srt_time(frame_ms(c['frame'],fps))} --> {srt_time(frame_ms(c['end_frame'],fps))}\n{c['display']}\n")
            remotion.append({"text":(" " if k else "")+c["word"],"startMs":c["start_ms"],"endMs":c["end_ms"],"timestampMs":c["start_ms"],"confidence":None})
            continue
        word=c["display"] if p["style"]=="editorial-progressive" else c["word"]
        # Conservative width estimate; final rendered frame inspection remains mandatory.
        size=min(st["size"],int(880/(max(1,len(word))*.72)))
        require(size>=38,f"word too long for caption safe box: {word}")
        ypos = c['caption_y'] if c['caption_y'] is not None else st['y']
        fmt=rf"\an5\pos(540,{int(ypos)})\fs{size}"
        if st["blur"]: fmt += rf"\blur{st['blur']}"
        if st["pop"]: fmt += r"\fscx106\fscy106\t(0,90,\fscx100\fscy100)"
        if c["emphasis"] and p["style"].startswith("editorial"):
            # Optional intentional accent, never on unspoken words.
            if p["style"]=="editorial-progressive" and " " in word:
                prefix, active = word.rsplit(" ",1)
                word = prefix + r" {\c&H0064D7F7&}" + active
            else: fmt += r"\c&H0064D7F7&"
        lines.append(f"Dialogue: 0,{ass_time(c['frame'],fps)},{ass_time(c['end_frame'],fps)},Main,,0,0,0,,{{{fmt}}}{word}")
        srt.append(f"{c['index']+1}\n{srt_time(frame_ms(c['frame'],fps))} --> {srt_time(frame_ms(c['end_frame'],fps))}\n{c['display'] if p['style']=='editorial-progressive' else c['word']}\n")
        remotion.append({"text":(" " if c["index"] else "")+c["word"],"startMs":c["start_ms"],"endMs":c["end_ms"],"timestampMs":c["start_ms"],"confidence":None})
    (out/"captions.ass").write_text("\n".join(lines)+"\n")
    (out/"captions.srt").write_text("\n".join(srt))
    (out/"captions.remotion.json").write_text(json.dumps(remotion,indent=2)+"\n")

def mix_audio(p,out,filename):
    total = p["duration_ms"]/1000
    exact_samples=round(total*RATE)
    args=["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(p["voice"])]
    filters=[f"[0:a]aresample={RATE},aformat=sample_fmts=fltp:channel_layouts=stereo,volume={p['voice_gain_db']}dB,apad,atrim=end_sample={exact_samples},asetpts=PTS-STARTPTS[vox]"]
    stems=["[dry]"]
    groups=(1 if p["music"] else 0)+(1 if p["sfx"] else 0)
    if groups:
        filters.append(f"[vox]asplit={groups+1}[dry]"+("".join(f"[key{i}]" for i in range(groups))))
    else: filters.append("[vox]anull[dry]")
    idx=1
    key=0
    if p["music"]:
        m=p["music"]; args+=["-i",str(m["path"])]
        f=f"[{idx}:a]aresample={RATE},aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=end_sample={exact_samples},asetpts=PTS-STARTPTS,volume={m['gain_db']}dB"
        if m["fade_in_ms"]: f+=f",afade=t=in:st=0:d={m['fade_in_ms']/1000}"
        if m["fade_out_ms"]: f+=f",afade=t=out:st={total-m['fade_out_ms']/1000}:d={m['fade_out_ms']/1000}"
        filters+=[f+"[bed]",f"[bed][key{key}]sidechaincompress=threshold=0.025:ratio=6:attack=15:release=240:makeup=1[duckbed]"]
        stems.append("[duckbed]");idx+=1;key+=1
    fx=[]
    for e in p["sfx"]:
        args+=["-i",str(e["path"])]
        dur=e["duration_ms"]/1000; fade=min(.006,dur/4)
        lbl=f"[fx{idx}]"; fx.append(lbl)
        filters.append(f"[{idx}:a]aresample={RATE},aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=start={e['source_offset_ms']/1000}:duration={dur},asetpts=PTS-STARTPTS,afade=t=in:st=0:d={fade},afade=t=out:st={dur-fade}:d={fade},volume={e['gain_db']-(4 if e['speech_overlap'] else 0)}dB,adelay={e['start_sample']}S:all=1,apad,atrim=end_sample={exact_samples}{lbl}")
        idx+=1
    if fx:
        filters.append("".join(fx)+f"amix=inputs={len(fx)}:normalize=0:duration=longest[fxbus]")
        filters.append(f"[fxbus][key{key}]sidechaincompress=threshold=0.04:ratio=3:attack=8:release=120:makeup=1[duckfx]")
        stems.append("[duckfx]")
    filters.append("".join(stems)+f"amix=inputs={len(stems)}:normalize=0:duration=first,alimiter=limit=0.85:level=0:latency=1,atrim=end_sample={exact_samples}[mix]")
    run(args+["-filter_complex",";".join(filters),"-map","[mix]","-c:a","pcm_s24le",str(out/filename)])

def render(p,out):
    require(not (out/"finished.mp4").exists(),"output exists; make a new version directory")
    out.mkdir(parents=True,exist_ok=True)
    write_captions(p,out)
    total=p["duration_ms"]/1000
    mix_audio(p,out,"mix.wav")
    run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(p["picture"]),"-i",str(out/"mix.wav"),
         "-vf",caption_filter(p["fps"]),"-r",str(p["fps"]),"-fps_mode","cfr","-map","0:v:0","-map","1:a:0","-c:v","libx264","-crf","17","-pix_fmt","yuv420p",
         "-c:a","aac","-b:a","256k","-movflags","+faststart","-frames:v",str(p["frames"]),str(out/"finished.mp4")],cwd=out)
    info=probe(out/"finished.mp4"); v=track(info,"video"); a=track(info,"audio")
    require(v and a and int(v["nb_frames"])==p["frames"] and Fraction(v["avg_frame_rate"])==p["fps"],"final frame count/fps mismatch")
    require(abs(duration(info,a)-total)<.06,"final audio duration mismatch")
    require(sha(p["voice"])==p["voice_sha256"],"source voice changed")
    run(["ffmpeg","-v","error","-i",str(out/"finished.mp4"),"-f","null","-"])
    _,meter=run(["ffmpeg","-hide_banner","-nostats","-i",str(out/"finished.mp4"),"-vn","-af","ebur128=peak=true","-f","null","-"])
    summary=meter.rsplit("Summary:",1)[-1]
    peak=re.search(r"Peak:\s*(-?[\d.]+) dBFS",summary)
    loud=re.search(r"I:\s*(-?[\d.]+) LUFS",summary)
    report={"status":p["status"],"frames":p["frames"],"fps":str(p["fps"]),"voice_source_unchanged":True,
            "full_decode":True,"measured_true_peak_dbfs":float(peak.group(1)) if peak else None,
            "measured_integrated_lufs":float(loud.group(1)) if loud else None,
            "requires_review":["actual audible word onsets both sides","caption layout and font","voice intelligibility","effect anchors and density","music fit/fades","phone playback and platform safe areas"]}
    report["peak_gate"]= bool(peak and float(peak.group(1))<=-1)
    if p["music"]:
        mix_audio({**p,"music":None},out,"mix-no-music.wav")
        alternate=out/"finished-no-music.mp4"
        run(["ffmpeg","-hide_banner","-loglevel","error","-n","-i",str(out/"finished.mp4"),"-i",str(out/"mix-no-music.wav"),"-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-b:a","256k","-movflags","+faststart",str(alternate)])
        av=probe(alternate); vv=track(av,"video"); aa=track(av,"audio")
        require(int(vv["nb_frames"])==p["frames"] and Fraction(vv["avg_frame_rate"])==p["fps"] and abs(duration(av,aa)-total)<.06,"alternate duration/frame mismatch")
        run(["ffmpeg","-v","error","-i",str(alternate),"-f","null","-"])
        _,alt_meter=run(["ffmpeg","-hide_banner","-nostats","-i",str(alternate),"-vn","-af","ebur128=peak=true","-f","null","-"])
        alt_peak=re.search(r"Peak:\s*(-?[\d.]+) dBFS",alt_meter.rsplit("Summary:",1)[-1])
        alt_loud=re.search(r"I:\s*(-?[\d.]+) LUFS",alt_meter.rsplit("Summary:",1)[-1])
        report["no_music"]={"file":alternate.name,"frames":p["frames"],"video_stream_copied":True,"full_decode":True,"peak_gate":bool(alt_peak and float(alt_peak.group(1))<=-1),"integrated_lufs":float(alt_loud.group(1)) if alt_loud else None}
    else:
        report["no_music"]={"file":"finished.mp4","reason":"main intentionally contains no music"}
    (out/"qa.json").write_text(json.dumps(report,indent=2)+"\n")
    return report

def dump_plan(p,out):
    out.mkdir(parents=True,exist_ok=True)
    (out/"plan.json").write_text(json.dumps(p,indent=2,default=str)+"\n")
    write_captions(p,out)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("job",type=Path)
    parser.add_argument("--out",required=True,type=Path)
    parser.add_argument("--render",action="store_true")
    args=parser.parse_args()
    out=args.out.resolve(); p=plan(args.job)
    require(not (out/"finished.mp4").exists(),"finished output exists; create a versioned directory")
    dump_plan(p,out)
    if args.render: print(json.dumps(render(p,out),indent=2))
    else: print("PLAN ONLY - human onset and sound-design review required")
if __name__=="__main__": main()
