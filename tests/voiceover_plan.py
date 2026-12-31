"""Synthetic local fixtures only; no private audio retained."""
import json, sys, tempfile, wave, struct, math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
import voiceover_plan as V
profiles={p["id"] for p in json.loads((V.ROOT/"portable/styles.json").read_text())["profiles"]}
assert len(V.RECIPES)==10
for r in V.RECIPES.values():
    assert r["primary"] in profiles and set(r["support"]) <= profiles
    for scene in [r["primary"],*r["support"]]:
        assert (V.ROOT/"examples/styles"/(scene+".json")).is_file()
words=[{"word":"Go.","start":.01,"end":.25},{"word":"now","start":.7,"end":1.0}]
assert V.validate_words("Go, now!",words,1.2)["status"]=="STRUCTURE_MATCH_ONLY"
for bad in [[],[dict(words[0],end=float("nan"))], [dict(words[0],start=True)], [dict(words[0],end=2),words[1]], [words[1],words[0]], [dict(words[0],word="bogus"),words[1]]]:
    try: V.validate_words("Go, now!",bad,1.2)
    except ValueError: pass
    else: raise AssertionError(bad)
with tempfile.TemporaryDirectory() as tmp:
    src=Path(tmp)/"audio.wav"
    with wave.open(str(src),"wb") as f:
        f.setparams((1,2,16000,19200,"NONE","not compressed"))
        f.writeframes(b"".join(struct.pack("<h",round(8000*math.sin(i*math.tau*440/16000)) if i<4800 or i>=10400 else 0) for i in range(19200)))
    for intent in V.RECIPES:
        report=V.plan(src,intent,30)
        assert report["minimum_frames_for_untrimmed_source"]==36 and report["status"]=="PLAN_ONLY"
        assert report["audio"]["quiet_intervals_seconds"] and report["alignment"]["status"]=="MISSING"
        assert report["publication_authorized"] is False and report["external_calls"] is False
    assert V.plan(src,"compare",30,"Go now",words)["alignment"]["status"]=="STRUCTURE_MATCH_ONLY"
    for params in [("unknown",30,None,None),("compare",True,None,None),("compare",30,"Go now",None),("compare",30,"wrong",words)]:
        try: V.plan(src,*params)
        except ValueError: pass
        else: raise AssertionError(params)
print(json.dumps({"status":"PASS","routes":10,"synthetic_probe_plans":11,"rejected_inputs":10,"publication_authorized":False}))
