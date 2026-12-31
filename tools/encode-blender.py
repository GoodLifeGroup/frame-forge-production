"""Encode a complete sequence from extras/iris.py or extras/helix.py, never a partial proof."""
import argparse, json, subprocess as sp
from pathlib import Path

def encode(name, root):
    n = {'iris':144, 'helix':120}[name]
    expected = [root / ('frame-%04d.png'%i) for i in range(n)]
    if sorted(root.glob('frame-*.png')) != expected:
        raise ValueError('Provide all %d consecutive PNGs starting at frame 0000'%n)
    sizes = set()
    for path in expected:
        with path.open('rb') as f:
            header = f.read(24)
            f.seek(-8, 2)
            if not header.startswith(b'\x89PNG\r\n\x1a\n') or f.read()!=b'IEND\xaeB\x60\x82':
                raise ValueError('Incomplete frame '+path.name)
        sizes.add(tuple(int.from_bytes(header[i:i+4],'big') for i in (16,20)))
    if len(sizes)!=1 or sorted(next(iter(sizes))) not in [[720,1280],[1080,1920]]:
        raise ValueError('Use consistent 720p or 1080p frames')
    dest = root / 'film.mp4'
    temp = root / 'partial.mp4'
    if dest.exists() or temp.exists():
        raise FileExistsError('Keep the old files or move them before encoding')
    vf = ('hqdn3d=2.8:2.2:3:2.2,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,'
          'setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709')
    if name=='iris':
        # Clean sampling noise spatially. Temporal filters may carry a previous angle across a hard cut.
        vf=('scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,'
            'guided=radius=3:eps=0.011:planes=7,'
            'setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709')
    sp.run(['ffmpeg','-nostdin','-v','error','-xerror','-n','-framerate','24','-start_number','0',
            '-i',root/'frame-%04d.png','-an','-vf',vf,'-c:v','libx264','-threads','4','-preset','medium',
            '-crf','14','-movflags','+faststart',temp],check=True)
    w,h = next(iter(sizes))
    meta = dict(scene=name,frames=n,seconds=n/24,w=w,h=h,fps=24,audio='mute',filter=vf)
    (root/'expected.json').write_text(json.dumps(meta,indent=2)+'\n')
    verify=Path(__file__).resolve().parents[1]/'verify.cjs'
    cmd="const [v,m,f]=process.argv.slice(1);console.log(JSON.stringify(require(v)(f,require(m)),null,2))"
    report = sp.check_output(['node','-e',cmd,verify,(root/'expected.json').resolve(),temp],text=True)
    (root/'verified.json').write_text(report)
    temp.rename(dest)
    print(report)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('scene',choices=['helix','iris'])
    parser.add_argument('frames',type=Path)
    a=parser.parse_args()
    encode(a.scene,a.frames)
