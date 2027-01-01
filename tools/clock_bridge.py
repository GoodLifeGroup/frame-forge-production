"""Transfer reviewed word timings from source seconds to a zero-offset finish.

This does not align speech. Use unshifted source audio and an exact transcript.
Reject ambiguity rather than repair or retime. All frame ends are exclusive.
"""
import argparse
import json
import math
from decimal import Decimal
from fractions import Fraction
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


MAX_SECONDS = 4 * 60 * 60

def ms(seconds):
    require(type(seconds) in (int, float, Decimal), "expected numeric seconds")
    d = Decimal(str(seconds))
    require(d.is_finite() and 0 <= d <= MAX_SECONDS, "seconds outside 0..14400")
    # The downstream planner parses JSON numbers through float. Never round an
    # acoustic onset across a frame edge or silently reduce source precision.
    exact = Fraction(d) * 1000
    if exact.denominator == 1:
        return int(exact)
    v = float(exact)
    require(Fraction(str(v)) == exact, "precision exceeds finish JSON round trip")
    return v


def frame(milliseconds, fps):
    return math.ceil(Fraction(str(milliseconds)) * fps / 1000)


def convert(words, script, duration_s, fps=30, *, landscape=False):
    rate = Fraction(str(fps))
    require(12 <= rate <= 60, "unsupported frame rate")
    require(isinstance(words, list) and words, "empty or invalid word list")
    limit = ms(duration_s)
    out, frames, spoken = [], [], []
    prior_end, prior_group, count = 0, None, 0
    for i, item in enumerate(words):
        require(isinstance(item, dict), f"bad word {i}")
        require('start_ms' not in item and 'end_ms' not in item, "expected seconds only")
        token = item.get("word")
        require(type(token) is str and token.split() == [token] and token.isprintable()
                and not any(c in token for c in '{}\\'), f"bad caption token {i}")
        a, b = ms(item.get('start')), ms(item.get('end'))
        require(prior_end <= a < b <= limit, f"overlap or range at word {i}")
        landing = frame(a, rate)
        require(not frames or landing > frames[-1], f"same-frame onsets at word {i}")
        note = dict(word=token, start_ms=a, end_ms=b)
        group = item.get("phrase_id")
        if group is not None:
            require(type(group) is int or (type(group) is str and group.strip()),
                    "invalid phrase ID")
            note["phrase_id"] = group
        count = count + 1 if group is not None and group == prior_group else 1
        require(count <= (10 if landscape else 3), "phrase exceeds profile word limit")
        if 'emphasis' in item:
            require(type(item['emphasis']) is bool, "emphasis must be boolean")
            note['emphasis'] = item['emphasis']
        if 'caption_y' in item:
            y = item['caption_y']
            require(type(y) is int and ((200 <= y <= 1000) if landscape else (350 <= y <= 1450)), "expected integer y in native profile")
            note['caption_y'] = y
        prior_end, prior_group = b, group
        out.append(note)
        spoken.append(token)
        frames.append(landing)
    require(spoken == script.split(), "transcript differs, including punctuation or case")
    return out, frames


def signature_frames(format_kind, fps=30, duration_s=None):
    """Default branded close length (not an instruction to always add one).
    Owner/platform-specific briefs may override. Preserve reveal and extend hold.
    """
    require(format_kind in ("vsl", "short"), "choose vsl or short")
    rate = Fraction(str(fps))
    require(12 <= rate <= 60, "unsupported frame rate")
    seconds = Fraction(str(duration_s if duration_s is not None else (5.5 if format_kind == "vsl" else 3.5)))
    require(0 < seconds <= 15, "invalid signature duration")
    return math.ceil(seconds*rate)


def closing_window(*, content_end, voice_samples, sample_rate, caption_end,
                   payoff_end, signature_frames, existing_close, fps=30):
    """Calculate a single clean join for an unbranded edit, voice starting at 0."""
    require(existing_close is False, "remove or replace prior signature in source first")
    values = (content_end, voice_samples, sample_rate, caption_end, payoff_end, signature_frames)
    require(all(type(v) is int and v >= 0 for v in values), "bad sample/frame count")
    require(min(content_end, sample_rate, signature_frames) > 0, "empty picture, rate or close")
    rate = Fraction(str(fps))
    require(12 <= rate <= 60, "unsupported frame rate")
    voice_end = math.ceil(voice_samples * rate / sample_rate)
    join = max(content_end, voice_end, caption_end, payoff_end)
    return dict(start_frame=join, end_exclusive=join + signature_frames,
                pictures_to_author_before_join=join - content_end)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("seconds", type=Path)
    p.add_argument("transcript", type=Path)
    p.add_argument("destination", type=Path)
    p.add_argument("--duration-s", required=True, type=Decimal)
    p.add_argument("--fps", default="30")
    p.add_argument("--landscape", action="store_true")
    args = p.parse_args()
    words = json.loads(args.seconds.read_text(encoding="utf-8"), parse_float=Decimal)
    result, onsets = convert(words, args.transcript.read_text(encoding="utf-8"),
                             args.duration_s, args.fps, landscape=args.landscape)
    with args.destination.open("x", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False, allow_nan=False)
        f.write("\n")
    print(json.dumps(dict(status="STRUCTURE_ONLY", word_time_unit="ms", fps=args.fps,
                          onset_frames=onsets, voice_lead_frames=0)))


if __name__ == "__main__":
    main()
