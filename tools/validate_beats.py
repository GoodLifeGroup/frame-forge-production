"""Optional SHOT-LEDGER.csv companion check. Supply a JSON file to opt in.

Each shot has one beat. Intervals are half-open. caption_clearance is the
declared vertical extent of essential artwork in pixels. A planned_hold
is null or an intentional reading hold starting at or after the decisive
frame. No pixel, audio, creative or approval checks are performed.
"""
import argparse
import csv
import json
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def unique(items):
    result = {}
    for key, value in items:
        require(key not in result, f"Duplicate JSON key {key}")
        result[key] = value
    return result


def words(obj, key):
    value = obj.get(key)
    require(isinstance(value, str) and value.strip(), f"Missing text in {key}")
    return value


def number(obj, key):
    value = obj.get(key)
    require(type(value) is int, f"Expected integer {key}")
    return value


def extent(obj, height):
    require(isinstance(obj, dict), "Expected vertical bounds")
    top, bottom = number(obj, "top"), number(obj, "bottom_exclusive")
    require(0 <= top < bottom <= height, "Invalid vertical bounds")
    return top, bottom


def validate(rows, doc):
    require(isinstance(doc, dict), "Expected companion object")
    height, frames = number(doc, "height"), number(doc, "frames")
    top, bottom = extent(doc.get("reserved_lane"), height)
    beats = doc.get("beats")
    require(isinstance(beats, list) and beats, "Expected non-empty beats list")
    shots = {}
    for row in rows:
        sid = words(row, "shot_id")
        require(sid not in shots and sid == sid.strip(), f"Duplicate or padded shot {sid}")
        for key in ("start_frame", "end_exclusive"):
            require((row.get(key) or "").isdecimal(), f"{sid} invalid CSV {key}")
        a, b = int(row["start_frame"]), int(row["end_exclusive"])
        require(0 <= a < b <= frames, f"{sid} invalid shot interval")
        shots[sid] = a, b, words(row, "continuity_anchor")

    seen = set()
    for beat in beats:
        require(isinstance(beat, dict), "Expected beat object")
        sid = words(beat, "shot_id")
        require(sid in shots and sid not in seen, f"Unknown or duplicate beat {sid}")
        seen.add(sid)
        a, b, anchor = shots[sid]
        require(words(beat, "continuity_anchor") == anchor, f"{sid} anchor differs")
        for key in ("before", "action", "consequence", "sound_reason"):
            words(beat, key)
        event = number(beat, "decisive_frame")
        require(a <= event < b, f"{sid} event outside shot")
        lo, hi = extent(beat.get("caption_clearance"), height)
        overrides = beat.get("caption_lane_overrides", [])
        require(isinstance(overrides,list),f"{sid} lane overrides must be list")
        at=a
        for lane in overrides:
            require(isinstance(lane,dict),f"{sid} invalid lane override")
            start,end=number(lane,"start_frame"),number(lane,"end_exclusive")
            require(at<=start<end<=b,f"{sid} lane override overlaps or exceeds shot")
            if start>at:
                require(hi<=top or lo>=bottom,f"{sid} artwork crosses default lane in uncovered range")
            ltop,lbottom=extent(lane,height)
            require(hi<=ltop or lo>=lbottom,f"{sid} alternate lane conflicts with art")
            words(lane,"reason")
            at=end
        if at<b:
            require(hi <= top or lo >= bottom, f"{sid} artwork conflicts with reserved lane")
        require("planned_hold" in beat, f"{sid} declare planned_hold or null")
        hold = beat["planned_hold"]
        if hold is not None:
            require(isinstance(hold, dict), f"{sid} invalid hold")
            start, end = number(hold, "start_frame"), number(hold, "end_exclusive")
            require(event <= start < end <= b, f"{sid} invalid reading hold")
            words(hold, "reason")
    require(seen == shots.keys(), f"Missing beats {sorted(shots.keys() - seen)}")
    return len(seen)


def check(ledger, companion=None):
    with Path(ledger).open(encoding="utf-8-sig", newline="") as source:
        if companion is None:
            return None
        rows = csv.DictReader(source, strict=True)
        require(len(set(rows.fieldnames or [])) == len(rows.fieldnames or []),
                "Duplicate CSV column")
        return validate(rows, json.loads(Path(companion).read_text(encoding="utf-8"),
                                         object_pairs_hook=unique))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ledger")
    parser.add_argument("companion", nargs="?")
    args = parser.parse_args()
    try:
        n = check(args.ledger, args.companion)
    except (ValueError, OSError, csv.Error) as exc:
        parser.error(str(exc))
    print("No companion supplied. Skipped." if n is None else
          f"{n} beat declarations checked. Creative and media review still required.")
