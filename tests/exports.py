"""Exercise cache corruption recovery, local WAV mixing, invalid durations, a preset and reassembly."""
from pathlib import Path
import subprocess as sp, json, hashlib, tempfile, shutil
from contextlib import contextmanager

repo=Path(__file__).resolve().parents[1]
out=repo/'out'
out.mkdir(exist_ok=True)
def run(*args,fail=False):
    result=sp.run(args,capture_output=True,text=True,cwd=repo)
    if (result.returncode!=0)!=fail:raise RuntimeError(str(args[:2])+result.stderr[-450:])
    return result.stderr if fail else result.stdout
def wav(p,d):
    run('ffmpeg','-v','error','-f','lavfi','-i','anoisesrc=color=pink:seed=29:duration='+str(d)+':amplitude=0.17','-ar','44100',p)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def render(*args):
    text=run('node','render.cjs',*args)
    assert 'Decoded and checked' in text
    return repo/text.splitlines()[0].removeprefix('Output ')
def validate():
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        test=Path(tmp)/'cache-test.json'
        project=json.loads((repo/'films/fit.json').read_text())
        project['shots']=project['shots'][:1]
        project['shots'][0]['sec']=1
        project['voiceLeadFrames']=4
        test.write_text(json.dumps(project))
        wav(Path(tmp)/'short.wav',.6)
        wav(Path(tmp)/'long.wav',1)
        assert 'Align your WAV' in run('node','render.cjs',test,'square','draft','--voice='+tmp+'/long.wav',fail=True)
        args=[test,'square','draft','--voice='+tmp+'/short.wav','--cache']
        d=render(*args)
        bad=d/'frames/9.png'
        prior=[sha(p) for p in (bad,d/'film.mp4',d/'sheet.png')]
        bad.write_bytes(b'simulated interrupted frame')
        assert render(*args)==d
        after=[sha(p) for p in (bad,d/'film.mp4',d/'sheet.png')]
        assert prior==after,[x==y for x,y in zip(prior,after)]
        run('node','verify.cjs',d)
        proof=json.loads((d/'verified.json').read_text())
        assert proof['audio']=='aac' and proof['frames']==30
        # Detect a false no-op on mixing. The late noise segment must actually be present.
        import array, math
        samples=array.array('h',sp.check_output(['ffmpeg','-v','error','-i',d/'film.mp4','-f','s16le','-ac','1','-ar','48000','-']))
        window=samples[26400:31200]
        rms=math.sqrt(sum(v*v for v in window)/len(window))
        assert rms>30
        channel=render('films/channel.json','wide','draft','--mute')/'film.mp4'
        job=json.loads((repo/'examples/assembly.json').read_text())
        with tempfile.TemporaryDirectory(dir=repo/'assets') as t:
            # Assembly accepts only basenames. Use a unique local regular file, delete only our copy.
            with tempfile.NamedTemporaryFile(dir=repo/'assets',suffix='.mp4',delete=False) as fp:
                with channel.open('rb') as v:shutil.copyfileobj(v,fp)
            try:
                for clip in job['clips']:clip['file']=Path(fp.name).name
                jobpath=Path(tmp)/'reel.json'
                jobpath.write_text(json.dumps(job))
                text=run('node','tools/assemble.cjs',jobpath,'--render')
                assembly=repo/text.strip().split(' in ')[-1]
                info=json.loads((assembly/'probe.json').read_text())['streams'][0]
                assert int(info['nb_read_frames'])==295
                assert abs(float(info['duration'])-295/30)<.0001
            finally:Path(fp.name).unlink()
        print(json.dumps(dict(status='PASS',voice_test='generated noise, 44100 Hz to AAC 48000 Hz, four-frame offset',late_rms=round(rms,3),too_long='rejected',cached_frames=30,corrupt_frame=9,restored_hashes=prior,assembly=info),indent=2))
if __name__=='__main__':validate()
