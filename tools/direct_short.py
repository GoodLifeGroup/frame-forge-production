"""Short-form direction v1.1: plan and review contracts, not an artistic oracle.

No network, generation, provider calls or media uploads. The caller supplies
local evidence and reviewer observations. Existing historical jobs are unchanged.
"""
import argparse
import hashlib
import json
import re
import sys
import subprocess
from fractions import Fraction
from collections import Counter
from pathlib import Path

VERSION = "1.1"
COMPOSITIONS = {"detail", "wide", "over-shoulder", "portrait", "split", "cutaway",
                "spatial-type", "diagram", "evidence", "observational", "title-card"}
FUNCTIONS = {"question", "action", "obstacle", "mechanism", "reaction", "evidence",
             "contrast", "payoff", "reflection", "label", "transition"}
CAPTION_FILES = ("captions.ass", "captions.srt", "captions.remotion.json")
REVIEW_CHECKS = ("first_image", "anticipation", "visual_consequence", "picture_only",
                 "quiet_holds", "composition", "caption_lock", "audio_clock",
                 "truth_rights", "actual_playback", "phone_scale", "weakest_revision")

def require(cond, msg):
    if not cond:
        raise ValueError(msg)

def unique(pairs):
    d = {}
    for k, v in pairs:
        require(k not in d, "duplicate JSON key: " + k)
        d[k] = v
    return d

def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"), object_pairs_hook=unique)

def clean(s):
    return re.sub(r"\W+", " ", s.casefold()).strip()

def word(obj, key):
    v = obj.get(key)
    require(isinstance(v, str) and v.strip() and len(v) <= 2500, "missing/invalid " + key)
    return v.strip()

def integer(obj, key):
    v = obj.get(key)
    require(type(v) is int, "integer required: " + key)
    return v

def digest(path):
    with Path(path).open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def caption_receipt(directory):
    root = Path(directory)
    require(root.is_dir(), "caption folder missing")
    return {name: digest(root/name) for name in CAPTION_FILES}

def compare_captions(approved, candidate):
    a, b = caption_receipt(approved), caption_receipt(candidate)
    return {"status": "BYTE_IDENTICAL" if a == b else "HOLD_CAPTION_CHANGE",
            "approved": a, "candidate": b, "changed": [k for k in a if a[k] != b[k]],
            "limits": "Same narration/timeline and files only. Inspect encoded pixels and audible onsets. A new narration requires a new alignment."}

def issue(code, sid, why):
    return {"code": code, "shot_id": sid, "reason": why}

def plan(doc):
    require(isinstance(doc, dict) and doc.get("direction_version") == VERSION, "direction version mismatch")
    fps, content_frames = integer(doc,"fps"), integer(doc,"content_frames")
    require(fps in (24,25,30,48,50,60) and 0 < content_frames <= 36000, "invalid content clock")
    for k in ("audience", "promise", "visual_thesis", "dominant_route", "caption_policy"):
        word(doc,k)
    require(doc["caption_policy"] in ("preserve-approved", "new-narration-use-approved-preset", "no-speech"), "caption policy invalid")
    hooks = doc.get("openings")
    require(isinstance(hooks,list) and len(hooks) >= 2, "compare at least two opening concepts")
    for h in hooks:
        require(isinstance(h,dict), "invalid opening")
        for k in ("id","first_image","question","stakes","visible_event","why"):
            word(h,k)
    require(len({h["id"] for h in hooks}) == len(hooks), "duplicate opening id")
    require(doc.get("chosen_opening") in {h["id"] for h in hooks}, "choose an opening")
    word(doc,"selection_reason")
    flags = []
    signatures = {(clean(h["question"]),clean(h["visible_event"]),clean(h["stakes"])) for h in hooks}
    if len(signatures) < 2:
        flags.append(issue("COSMETIC_OPENINGS",None,"Openings need different events, stakes or questions, not surface variants."))
    shots = doc.get("shots")
    require(isinstance(shots,list) and shots, "shots required")
    by_id = {}
    previous = 0
    for s in shots:
        require(isinstance(s,dict),"invalid shot")
        sid=word(s,"shot_id"); a=integer(s,"start_frame"); b=integer(s,"end_exclusive")
        require(sid not in by_id and a==previous and a<b<=content_frames,"duplicate, gap, overlap, or out-of-range shot: "+sid)
        previous=b; by_id[sid]=s
        for k in ("source_id","before","visible_action","consequence","expected_next",
                  "camera_reason","continuity_anchor","semantic_trigger","viewer_change","asset_rights"):
            word(s,k)
        require(s.get("composition") in COMPOSITIONS and s.get("function") in FUNCTIONS,"invalid shot composition/function: "+sid)
        require(s["asset_rights"] in ("original","cleared","owner-supplied","pending"),"invalid rights disposition")
        if s["asset_rights"]=="pending":
            flags.append(issue("HOLD_RIGHTS",sid,"Confirm actual asset rights before render."))
        event=integer(s,"decisive_frame")
        require(a<=event<b,"decisive frame outside shot: "+sid)
        require("hold" in s,"declare hold or null")
        if s["hold"] is not None:
            h=s["hold"]
            require(isinstance(h,dict) and event<=integer(h,"start_frame")<integer(h,"end_exclusive")<=b,"invalid reading hold")
            word(h,"reason")
        require(type(s.get("essential_evidence")) is bool and type(s.get("visible_in_clean_pass")) is bool,"explicit evidence and clean-pass flags required")
        if s["essential_evidence"] and not s["visible_in_clean_pass"]:
            flags.append(issue("EVIDENCE_HIDDEN",sid,"Clean picture pass must retain essential graphic or documentary evidence."))
        if s["composition"]=="title-card" or s["function"]=="label" or clean(s["before"])==clean(s["consequence"]):
            flags.append(issue("NO_VISIBLE_CHANGE",sid,"Review whether the picture changes understanding; labels alone are not action."))
        if b-a>=fps*5 and s["hold"] is None and s["function"] in ("label","transition"):
            flags.append(issue("UNJUSTIFIED_STASIS",sid,"Long static interval needs evidence/reading reason or an editorial change."))
    require(previous==content_frames,"content coverage must be exact (exclude separately approved closing signature)")
    expected_sources={}
    for i,s in enumerate(shots):
        sid=s["shot_id"]; target=word(s,"payoff_shot"); frame=integer(s,"payoff_frame")
        require(target in by_id,"unknown payoff shot: "+sid)
        ts=by_id[target]
        require(ts["start_frame"]<=frame<ts["end_exclusive"] and frame>=s["decisive_frame"],"payoff must occur at or after event in declared shot: "+sid)
        if s["source_id"] in expected_sources:
            if not str(s.get("callback_reason","")).strip():
                flags.append(issue("REUSED_SETUP",sid,"Same stable setup without narrative callback/comparison reason."))
        expected_sources[s["source_id"]]=True
        if i>=2 and s["composition"]==shots[i-1]["composition"]==shots[i-2]["composition"]:
            if s.get("hold") is None and not str(s.get("repetition_reason","")).strip():
                flags.append(issue("COMPOSITION_RUN",sid,"Three similar compositions; review actual change, not cosmetic pan/recolor."))
    # Optional reference read: transfer function, not clock; creator material never bundled.
    ref=doc.get("reference_analysis",[])
    require(isinstance(ref,list),"reference analysis must be a list")
    for r in ref:
        for k in ("reference_id","observed_event","why_here","target_shot","target_semantic_trigger","rights_status"):
            word(r,k)
        require(r["target_shot"] in by_id,"unknown target reference shot")
        require(r["rights_status"] in ("reference-only","original","cleared","owner-supplied"),"unqualified reference")
        require(clean(r["target_semantic_trigger"])==clean(by_id[r["target_shot"]]["semantic_trigger"]),"reference must map to target meaning")
        require(type(r.get("reference_seconds")) in (int,float) and 0<=r["reference_seconds"]<=3600,"invalid measured time")
    history=doc.get("history",[])
    require(isinstance(history,list),"history must be list")
    for h in history:
        for k in ("source_id","film_id","function"):word(h,k)
        if h["source_id"] in expected_sources:
            flags.append(issue("CROSS_FILM_REUSE",None,"Prior film uses setup "+h["source_id"]+"; confirm deliberate series continuity, not filler."))
    return {"direction_version":VERSION,"status":"HOLD_EDITORIAL_REVIEW" if flags else "PLAN_READY_FOR_DRAFT",
            "shots":len(shots),"frames":content_frames,"fps":fps,"composition_counts":dict(Counter(s["composition"] for s in shots)),
            "flags":flags,"history_status":"DECLARED" if history else "NOT_PROVIDED","creative_approval":"PENDING",
            "publication_authorized":False,"limitations":"Metadata-only. No pixel, retention, performance, actual rights, or creative approval verified."}

def probe_picture(path):
    require(Path(path).suffix.lower() in (".mp4",".mov",".mkv",".webm"),"encoded review video required")
    done=subprocess.run(["ffprobe","-v","error","-protocol_whitelist","file","-count_frames","-show_streams","-of","json",str(path)],capture_output=True,text=True,timeout=300)
    require(done.returncode==0,"ffprobe failed")
    streams=json.loads(done.stdout)["streams"]
    video=[s for s in streams if s.get("codec_type")=="video"]
    require(len(video)==1,"one picture track required")
    v=video[0]
    fps=Fraction(v["avg_frame_rate"])
    require(fps==Fraction(v["r_frame_rate"]),"picture rate differs from declared frame rate")
    return {"width":v["width"],"height":v["height"],"fps":str(fps),"frames":int(v["nb_read_frames"]),
            "audio":any(s.get("codec_type")=="audio" for s in streams)}

def review(doc, receipt, root):
    result=plan(doc)
    require(isinstance(receipt,dict),"review receipt required")
    require(receipt.get("plan_sha256")==hashlib.sha256(json.dumps(doc,sort_keys=True,separators=(",",":"),ensure_ascii=False).encode()).hexdigest(),"review plan revision mismatch")
    artifacts={}; media={}
    for k in ("captioned_master","clean_picture","weak_before","weak_after"):
        p=(Path(root)/word(receipt,k)).resolve()
        require(p.is_relative_to(Path(root).resolve()) and p.is_file() and p.stat().st_size>0,"invalid local artifact "+k)
        artifacts[k]=digest(p);media[k]=probe_picture(p)
    require(artifacts["captioned_master"]!=artifacts["clean_picture"],"clean picture must be separately exported")
    require(artifacts["weak_before"]!=artifacts["weak_after"],"weak interval comparison must differ")
    master,clean_media=media["captioned_master"],media["clean_picture"]
    require(master["width"]==clean_media["width"] and master["height"]==clean_media["height"] and master["fps"]==clean_media["fps"]==str(doc["fps"]),"clean/master raster or clock differs")
    require(master["frames"]>=doc["content_frames"] and clean_media["frames"] in (doc["content_frames"],master["frames"]),"content frame mismatch")
    require(not clean_media["audio"],"clean picture pass must be silent")
    before,after=media["weak_before"],media["weak_after"]
    require(all(before[k]==after[k] for k in ("width","height","fps","frames")),"weak comparisons must use matched raster and clock")
    checks=receipt.get("checks",{})
    for k in REVIEW_CHECKS:
        c=checks.get(k,{})
        require(c.get("status") in ("PASS","FAIL","BLOCKED","NOT_RUN"),"missing review check "+k)
        word(c,"observation")
    failures=[k for k in REVIEW_CHECKS if checks[k]["status"]!="PASS"]
    cap=None
    if doc["caption_policy"]=="preserve-approved":
        dirs=[]
        for k in ("approved_captions","candidate_captions"):
            p=(Path(root)/word(receipt,k)).resolve();require(p.is_relative_to(Path(root).resolve()),"caption path escapes review root");dirs.append(p)
        cap=compare_captions(*dirs)
        if cap["status"]!="BYTE_IDENTICAL":failures.append("caption_files_changed")
    resolutions=receipt.get("flag_resolutions",{})
    unresolved=[]
    for f in result["flags"]:
        key=f["code"]+":"+str(f["shot_id"])
        # pending rights/hidden evidence require correcting plan; cannot waive
        if f["code"] in ("HOLD_RIGHTS","EVIDENCE_HIDDEN") or not isinstance(resolutions.get(key),str) or len(resolutions[key].strip())<20:unresolved.append(f)
    require(receipt.get("reviewer_role") in ("self","independent","owner"),"reviewer role required")
    return {"status":"HOLD_REVIEW" if failures or unresolved else "EVIDENCE_READY_FOR_OWNER",
            "failures":failures,"unresolved_flags":unresolved,"artifact_sha256":artifacts,
            "caption_comparison":cap,"encoded_metadata":media,"reviewer_role_declared":receipt["reviewer_role"],
            "creative_approval":"PENDING_OWNER","publication_authorized":False,
            "limitations":"Hashes bind supplied bytes only; visual notes and reviewer role are declarations. Owner must actually watch, confirm claims and accept."}

def skeleton():
    return {"direction_version":VERSION,"fps":30,"content_frames":0,"audience":"","promise":"","visual_thesis":"",
            "dominant_route":"","caption_policy":"new-narration-use-approved-preset",
            "openings":[{"id":x,"first_image":"","question":"","stakes":"","visible_event":"","why":""} for x in ("A","B")],
            "chosen_opening":"","selection_reason":"","shots":[],
            "reference_analysis":[],"history":[]}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="op",required=True)
    a=sub.add_parser("init");a.add_argument("path")
    a=sub.add_parser("plan");a.add_argument("path")
    a=sub.add_parser("captions");a.add_argument("approved");a.add_argument("candidate")
    a=sub.add_parser("review");a.add_argument("path");a.add_argument("receipt");a.add_argument("--root",required=True)
    a=p.parse_args()
    try:
        if a.op=="init":
            with Path(a.path).open("x") as f:json.dump(skeleton(),f,indent=2)
            return 0
        if a.op=="plan":r=plan(read(a.path))
        elif a.op=="captions":r=compare_captions(a.approved,a.candidate)
        else:r=review(read(a.path),read(a.receipt),a.root)
        print(json.dumps(r,indent=2,allow_nan=False))
        return 2 if r["status"].startswith("HOLD") else 0
    except (ValueError, OSError, TypeError, KeyError, AttributeError, OverflowError, subprocess.SubprocessError) as e:
        print(json.dumps({"status":"BLOCKED","error":str(e),"publication_authorized":False}),file=sys.stderr)
        return 2
if __name__=="__main__":
    sys.exit(main())
