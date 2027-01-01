"""Audit a frame-indexed shot ledger before final review. This is metadata,
not image similarity or automatic editorial approval. Use stable underlying
source/setup IDs: crops, recolors and pan changes are NOT new shot identities.
"""
import argparse
from collections import defaultdict
from fractions import Fraction
import json
from pathlib import Path

def audit(doc):
    fps=Fraction(str(doc["fps"]))
    if not 12<=fps<=60: raise ValueError("fps outside 12..60")
    shots=doc["shots"]
    if not isinstance(shots,list) or not shots: raise ValueError("empty shots")
    seen=set(); by_source=defaultdict(list); by_family=defaultdict(list)
    flags=[]; prior=0
    for shot in shots:
        a,b=shot["start_frame"],shot["end_exclusive"]
        if type(a)!=int or type(b)!=int or a<prior or b<=a: raise ValueError("unordered/overlapping shot")
        prior=b
        for field in ("shot_id","source_id","family","purpose"):
            if not isinstance(shot[field],str) or not shot[field].strip(): raise ValueError("missing "+field)
        sid=shot["shot_id"]
        if sid in seen: raise ValueError("duplicate shot_id")
        seen.add(sid)
        by_source[shot["source_id"]].append(shot)
        by_family[shot["family"]].append(shot)
    for source,items in by_source.items():
        for i,s in enumerate(items[1:],1):
            gap=Fraction(s["start_frame"]-items[i-1]["end_exclusive"],1)/fps
            justification=s.get("callback_reason","")
            if i>=3 or gap<90 or not isinstance(justification,str) or not justification.strip():
                flags.append({"source_id":source,"shot_id":s["shot_id"],"appearance":i+1,"gap_seconds":float(gap),"callback_reason":justification,
                              "reason":"review recurrence; create different action/composition unless intentional callback"})
    for family,items in by_family.items():
        seconds=sum(Fraction(x["end_exclusive"]-x["start_frame"],1)/fps for x in items)
        if len(items)>=4:
            flags.append({"family":family,"appearances":len(items),"seconds":float(seconds),"reason":"review family saturation and visual diversity"})
    return {"status":"REVIEW_REQUIRED","shots":len(shots),"unique_sources":len(by_source),"flags":flags,
            "source_counts":{k:len(v) for k,v in by_source.items()},"family_counts":{k:len(v) for k,v in by_family.items()},
            "limitations":"Declared IDs only. Compare contact sheets AND full playback; a justified return to story/evidence can be appropriate."}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("ledger",type=Path);p.add_argument("report",type=Path);a=p.parse_args()
    with a.report.open("x") as out: json.dump(audit(json.loads(a.ledger.read_text())),out,indent=2)
