"""Self-contained local FFmpeg/libass regression for progressive frame landings.
 
Run python3 Subtitle-Clock-Test.py with FFmpeg and libass on PATH.
Uses color frames, a test square and no production material. Clock only.
A failure in the baseline is reported for comparison. The revised path must
pass. Each marker occupies exactly one intended frame. No offset is added
to audio, source timing, the final PTS or the exported frame rate.
"""
from fractions import Fraction
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import json
import unittest
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
from finish_av import caption_filter

HEADER="""[Script Info]
ScriptType: v4.00+
PlayResX: 32
PlayResY: 32
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Test,Arial,10,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
INK=r"{\an7\pos(0,0)\p1}m 0 0 l 32 0 32 32 0 32"
def stamp(frame, rate):
    n = int(Fraction(100*frame,1)/rate)
    return f"{n//360000}:{(n//6000)%60:02}:{(n//100)%60:02}.{n%100:02}"

def sampling_filter(rate):
    # Sample subtitles 1/3 millisecond into the picture exposure. This is
    # shorter than the smallest slack between ASS centisecond boundaries
    # and the preceding frame throughout the tested range (up to 60 fps).
    # Use this only for authored, already frame-quantized, discrete events.
    return caption_filter(rate,"clock.ass")

def measure(folder, rate, length, starts, revised):
    markers=[f"Dialogue: 0,{stamp(i,rate)},{stamp(i+1,rate)},Test,,0,0,0,,{INK}" for i in starts]
    (folder/'clock.ass').write_text(HEADER+'\n'.join(markers)+'\n')
    base=f"settb={rate.denominator}/{rate.numerator},setpts=N,ass=clock.ass"
    chain=sampling_filter(rate) if revised else base
    command=['ffmpeg','-nostdin','-v','error','-xerror','-threads','1','-filter_threads','1',
             '-f','lavfi','-i',f'color=c=black:s=32x32:r={rate}',
             '-vf',chain+',crop=4:4,extractplanes=y','-frames:v',str(length),
             '-fps_mode','passthrough','-threads','1','-f','rawvideo','-']
    data=subprocess.check_output(command,cwd=folder)
    if len(data)!=16*length:raise RuntimeError('Frame count changed')
    actual={f for f,s in enumerate(data[::16]) if s>128}
    return dict(fps=str(rate),mode='guarded' if revised else 'baseline',frames=length,
                marker_count=len(starts),missing=sorted(starts-actual),unexpected=sorted(actual-starts))
def main():
    with TemporaryDirectory() as d:
        for rate in map(Fraction,['30','24000/1001','30000/1001','60']):
            length=int(rate*637)
            starts={0,3,222,399,888,1566,1656,3477,length-3}
            starts.update(range(2013,length-100,147))
            starts.update([int(rate*600)-1,int(rate*600)+1])
            for revised in [False,True]:
                result=measure(Path(d),rate,length,starts,revised)
                print(json.dumps(result),flush=True)
                if revised and (result['missing'] or result['unexpected']):
                    raise RuntimeError('Caption clock failed')
class SubtitleClock(unittest.TestCase):
    def test_marker_frames(self):
        main()

if __name__=='__main__':
    unittest.main()
