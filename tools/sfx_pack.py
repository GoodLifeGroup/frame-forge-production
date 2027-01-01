#!/usr/bin/env python3
"""Offline original nonmusical sound pack, extending sfx_factory without changing its sound hashes."""
import argparse
import hashlib
import json
import math
import random
import struct
import wave
from pathlib import Path

import sfx_factory as base

RATE = base.RATE
# name: duration, generator family, semantic role, starting gain dB.
EXTRA = {
    "interface-toggle": (.12, "toggle", "interface", -22),
    "interface-select": (.16, "select", "interface", -22),
    "interface-disabled": (.19, "disabled", "objection", -24),
    "interface-notification": (.25, "notification", "confirmation", -23),
    "keyboard-single": (.10, "key", "interface", -25),
    "cursor-scrub": (.27, "scrub", "interface", -26),
    "paper-turn": (.47, "turn", "paper", -21),
    "paper-tear": (.26, "tear", "paper", -23),
    "paper-stamp": (.26, "stamp", "proof", -22),
    "pencil-sketch": (.52, "sketch", "annotation", -25),
    "marker-stroke": (.38, "marker", "annotation", -24),
    "chalk-texture": (.42, "chalk", "annotation", -26),
    "airy-swipe": (.34, "air", "transition", -22),
    "reverse-sweep": (.64, "reverse", "anticipation", -24),
    "cloth-swipe": (.44, "cloth", "transition", -23),
    "quick-wind": (.16, "wind", "transition", -24),
    "soft-low-hit": (.52, "low", "reveal", -22),
    "muted-knock": (.24, "knock", "decision", -23),
    "wood-tap": (.18, "wood", "comparison", -23),
    "glass-tick": (.24, "glass", "proof", -26),
    "data-drop": (.30, "drop", "reveal", -23),
    "data-lock": (.22, "lock", "confirmation", -22),
    "tension-breath": (.90, "breath", "anticipation", -28),
    "final-soft-pulse": (.44, "pulse", "brand-close", -25),
}

def envelope(x, power=1):
    return max(0, math.sin(math.pi*x))**power

def signal(name, seed):
    d, kind, _, _ = EXTRA[name]
    n = round(d*RATE)
    rng = random.Random(seed)
    low = mid = high_state = 0.0
    out=[]
    for i in range(n):
        t=i/RATE; x=t/d; w=rng.uniform(-1,1)
        low += .016*(w-low); mid += .14*(w-mid); high_state += .65*(w-high_state)
        high=w-high_state; band=mid-low; noisy=high+.4*band
        sine=lambda f: math.sin(2*math.pi*f*t)
        decay=lambda f: math.exp(-t*f)
        if kind=="toggle":
            v=(.65*high+.35*sine(920))*decay(85)+(.65*band+.35*sine(450))*math.exp(-max(t-.048,0)*70)*(t>=.048)
        elif kind=="select":
            v=(.38*high+.62*sine(760))*decay(36)
        elif kind=="disabled":
            v=(.72*sine(185)+.28*band)*decay(30)*(1-.55*math.sin(2*math.pi*16*t)**2)
        elif kind=="notification":
            v=(.46*sine(980)+.26*sine(1470)+.28*high)*decay(24)
        elif kind=="key":
            v=(.75*noisy+.25*sine(360))*decay(100)
        elif kind=="scrub":
            v=noisy*envelope(x,1.4)*(.25+.75*math.sin(2*math.pi*47*t)**2)
        elif kind=="turn":
            v=(.72*noisy+.28*band)*envelope(x,1.3)*(.6+.4*math.sin(2*math.pi*13*t)**2)
        elif kind=="tear":
            v=high*envelope(x,.5)*(.3+.7*math.sin(2*math.pi*37*t)**2)
        elif kind=="stamp":
            v=(.54*sine(128)+.35*band+.11*high)*decay(30)
        elif kind=="sketch":
            v=(.65*high+.35*band)*envelope(x,.7)*(.35+.65*math.sin(2*math.pi*31*t)**2)
        elif kind=="marker":
            v=(.6*band+.24*high+.16*sine(240))*envelope(x,1.7)
        elif kind=="chalk":
            v=(.8*high+.2*band)*envelope(x,.8)*(.15+.85*math.sin(2*math.pi*54*t)**2)
        elif kind=="air":
            v=(.35*band+.65*high)*envelope(x,3)
        elif kind=="reverse":
            v=(.6*band+.4*high)*x**2.8
        elif kind=="cloth":
            v=(.8*band+.2*high)*envelope(x,1.6)*(.75+.25*math.sin(2*math.pi*18*t)**2)
        elif kind=="wind":
            v=(.45*low+.55*band)*envelope(x,2.7)
        elif kind=="low":
            v=(.8*math.sin(2*math.pi*(105*t-52*t*t))+.2*low)*decay(14)
        elif kind=="knock":
            v=(.5*sine(143)+.35*sine(286)+.15*noisy)*decay(31)
        elif kind=="wood":
            v=(.52*sine(370)+.28*sine(607)+.2*band)*decay(43)
        elif kind=="glass":
            v=(.55*sine(1530)+.30*sine(2387)+.15*high)*decay(32)
        elif kind=="drop":
            v=(.78*math.sin(2*math.pi*(510*t-700*t*t))+.22*band)*decay(26)
        elif kind=="lock":
            v=(.56*sine(580)+.44*noisy)*decay(65)+(.5*sine(315)+.5*band)*math.exp(-max(t-.058,0)*52)*(t>=.058)
        elif kind=="breath":
            v=(.75*low+.25*band)*envelope(x,1.8)
        else:
            v=(.69*sine(118)+.31*sine(236))*decay(16)
        edge=max(0,min(1,i/(RATE*.003),(n-1-i)/(RATE*.013)))
        out.append(v*edge)
    mx=max(abs(x) for x in out)
    samples=[round(x/mx*.63*32767) for x in out]
    peak=max(range(n), key=lambda i: abs(samples[i]))
    return samples,peak

def generate(out):
    assets=base.generate(out)
    for i,(name,(d,kind,role,gain)) in enumerate(EXTRA.items()):
        samples,peak=signal(name,18200+i)
        path=out/(name+".wav")
        with wave.open(str(path),"wb") as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE)
            w.writeframes(struct.pack("<"+"h"*len(samples),*samples))
        assets.append({"path":path.name,"rights":"original","rights_reference":"Frame Forge original procedural nonmusical SFX pack; no external sources",
                       "role":role,"duration_ms":len(samples)*1000/RATE,"peak_offset_ms":peak*1000/RATE,
                       "sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"recommended_start_gain_db":gain})
    (out/"assets.json").write_text(json.dumps(assets,indent=2)+"\n")
    return assets

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    a=p.parse_args(); print(f"Generated {len(generate(a.out))} original nonmusical sound effects")
