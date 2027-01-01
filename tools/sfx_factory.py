#!/usr/bin/env python3
"""Generate deterministic original, nonmusical sound effects; no external assets."""
import argparse
import hashlib
import json
import math
import random
import struct
import wave
from pathlib import Path

RATE=48000
SPECS={
    "soft-click":(.09,"click"), "dry-pop":(.12,"pop"), "paper-flick":(.29,"paper"),
    "typing-tick":(.07,"tick"), "short-whoosh":(.30,"whoosh"), "long-whoosh":(.70,"whoosh"),
    "soft-impact":(.42,"impact"), "subtle-riser":(.71,"rise"), "confirmation-tap":(.18,"confirm"),
    "clock-tick":(.12,"tick"), "paper-slide":(.47,"paper"), "objection-thud":(.27,"impact"),
}

def signal(name,seed):
    d,kind=SPECS[name]; n=round(d*RATE); rng=random.Random(seed)
    values=[]; lp=0.; smooth=0.
    for i in range(n):
        t=i/RATE; x=t/d; noise=rng.uniform(-1,1)
        lp += .04*(noise-lp); smooth += .22*(noise-smooth)
        high=noise-lp
        if kind in ("click","tick","confirm"):
            v=(.65*high+.35*math.sin(2*math.pi*(1350 if kind=="confirm" else 530)*t))*math.exp(-t/(.025 if kind=="confirm" else .009))
        elif kind=="pop":
            v=(.6*math.sin(2*math.pi*(150*t-210*t*t))+.4*smooth)*math.exp(-t/.022)
        elif kind=="paper":
            v=(.6*high+.4*smooth)*(math.sin(math.pi*x)**1.5)*(.5+.5*math.cos(2*math.pi*17*t)**2)
        elif kind=="whoosh":
            v=(lp*(1-x)+smooth*x)*math.sin(math.pi*x)**2
        elif kind=="impact":
            v=(.75*math.sin(2*math.pi*(83*t-65*t*t))+.25*smooth)*math.exp(-t/.075)
        else:
            v=(.8*smooth+.2*high)*x**2
        edge=min(1,i/(RATE*.003),(n-1-i)/(RATE*.009))
        values.append(v*max(0,edge))
    peak=max(abs(v) for v in values)
    normalized=[round(v/peak*0.63*32767) for v in values]
    peak_index=max(range(n),key=lambda i: abs(normalized[i]))
    return normalized,peak_index

def generate(out):
    out.mkdir(parents=True,exist_ok=True); assets=[]
    for i,name in enumerate(SPECS):
        v,peak=signal(name,7000+i); path=out/(name+".wav")
        with wave.open(str(path),"wb") as f:
            f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE)
            f.writeframes(struct.pack("<"+"h"*len(v),*v))
        assets.append({"path":path.name,"rights":"original","rights_reference":"Frame Forge deterministic nonmusical SFX factory, no external source",
                       "role":SPECS[name][1],"duration_ms":len(v)/RATE*1000,"peak_offset_ms":peak/RATE*1000,
                       "sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"recommended_start_gain_db":-20})
    (out/"assets.json").write_text(json.dumps(assets,indent=2)+"\n")
    return assets

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,required=True);a=p.parse_args()
    print(f"Generated {len(generate(a.out))} original nonmusical effects")
