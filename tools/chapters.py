"""Compile chapter masters one at a time, retain sound and attach real MP4 chapter markers."""
import argparse, sys
import hashlib
import json
import re
import subprocess as sp
import tempfile
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SIZES = {"wide": (1920, 1080), "tall": (1080, 1920), "square": (1080, 1080), "feed": (1080,1350)}
FF = ['ffmpeg','-nostdin','-v','error','-xerror','-n']
LOCAL = ['-protocol_whitelist','file']

def require(valid, reason):
    if not valid:
        raise ValueError(reason)

def probe(file, count=False):
    return json.loads(sp.check_output(['ffprobe','-v','error',*LOCAL,
        *(['-count_frames'] if count else []),'-show_streams','-show_chapters','-of','json',file]))

def digest(file):
    h=hashlib.sha256()
    with file.open('rb') as src:
        for block in iter(lambda:src.read(1<<20),b''):
            h.update(block)
    return h.hexdigest()

def plan(spec):
    fps=spec['fps']
    require(type(fps) is int and fps in (24,25,30,50,60),'Choose a supported integer frame rate')
    w,h=SIZES[spec['shape']]
    chapters=spec['chapters']
    require(isinstance(chapters,list) and 1<=len(chapters)<=250,'Supply 1 to 250 chapters')
    result=[]
    total=0
    for chapter in chapters:
        title=chapter['title']
        require(isinstance(title,str) and 0<len(title.strip())<=90 and title.isprintable(),'Short printable title needed')
        rel=chapter['file']
        require(re.fullmatch(r'(?:examples/renders|assets)/[A-Za-z0-9_-]+[.]mp4',rel),'Use a local MP4 in assets or examples/renders')
        file=ROOT/rel
        require(file.is_file() and file.resolve()==file,'Missing or linked input '+rel)
        require(chapter.get('approved') is True and len(chapter['rights'].strip())>=6,'Confirm rights for '+rel)
        probe_data=probe(file)
        vid,=[s for s in probe_data['streams'] if s['codec_type']=='video']
        sound=[s for s in probe_data['streams'] if s['codec_type']=='audio']
        require(len(sound)<=1,'First mix the source to one soundtrack')
        require((vid['width'],vid['height'])==(w,h) and vid.get('sample_aspect_ratio','1:1')=='1:1','Render at the target shape first. No crops or upscales.')
        require(vid.get('color_space')=='bt709' and vid.get('color_transfer')=='bt709','Use SDR Rec.709 masters')
        require(vid['r_frame_rate']==vid['avg_frame_rate'] and int(vid['nb_frames'])>0,'Use a constant rate source')
        rate=Fraction(vid['avg_frame_rate'])
        n=round(int(vid['nb_frames'])*fps/rate)
        first,last=chapter.get('first',0),chapter.get('stop',n)
        require(type(first) is type(last) is int and 0<=first<last<=n,'Bad range on output timeline for '+rel)
        result.append(dict(file=rel,sha256=digest(file),title=title,first=first,stop=last,
            start=total,frames=last-first,source_fps=str(rate),audio=bool(sound),rights=chapter['rights']))
        total+=last-first
    return dict(width=w,height=h,fps=fps,frames=total,seconds=total/fps,chapters=result)

def render(job):
    fps,n=job['fps'],job['frames']
    samples=48000//fps
    out=ROOT/'out'
    out.mkdir(exist_ok=True)
    work=Path(tempfile.mkdtemp(dir=out,prefix='episode-'))
    (work/'timeline.json').write_text(json.dumps(job,indent=2)+'\n')
    print(work,flush=True,file=__import__("sys").stderr)
    with tempfile.TemporaryDirectory(dir=work) as tmp:
        d=Path(tmp)
        track=d/'stereo.s16'
        playlist=[]
        markers=[';FFMETADATA1']
        with track.open('wb', buffering=0) as pcm:
            for i,part in enumerate(job['chapters']):
                src=ROOT/part['file']
                require(digest(src)==part['sha256'],'Source changed since review')
                first,stop=part['first'],part['stop']
                count=part['frames']
                movie=d/('%04d.mp4'%i)
                vf=f'setpts=PTS-STARTPTS,fps={fps},trim=start_frame={first}:end_frame={stop},setpts=PTS-STARTPTS,format=yuv420p'
                sp.run([*FF,'-threads','3',*LOCAL,'-i',src,'-vf',vf,'-map','0:v:0','-an','-map_chapters','-1',
                        '-c:v','libx264','-threads','3','-preset','fast','-crf','14','-bf','0',
                        '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
                        '-video_track_timescale',str(48000),movie],check=True)
                require(int(probe(movie)['streams'][0]['nb_frames'])==count,'Incomplete chapter '+str(i))
                # Feed exactly N stereo samples per frame into a single final AAC encode.
                if part['audio']:
                    af=f'aresample=48000,atrim=start_sample={first*samples}:end_sample={stop*samples},asetpts=PTS-STARTPTS,apad=whole_len={count*samples}'
                    sp.run([*FF,*LOCAL,'-i',src,'-map','0:a:0','-af',af,'-ac','2','-f','s16le','pipe:1'],stdout=pcm,check=True)
                else:
                    for _ in range(count):
                        pcm.write(bytes(samples*4))
                boundary=part['start']+count
                require(pcm.tell()==boundary*samples*4,'PCM timeline drift')
                playlist.extend(['file '+movie.name,'duration %.9f'%(count/fps)])
                title=''.join(('\\' if x in '\\;#=' else '')+x for x in part['title'])
                markers.extend(['[CHAPTER]',f'TIMEBASE=1/{fps}',f'START={part["start"]}',f'END={boundary}',f'title={title}'])
        (d/'index.txt').write_text('\n'.join(playlist)+'\n')
        (d/'chapters.txt').write_text('\n'.join(markers)+'\n',encoding='utf8')
        dest=work/'partial.mp4'
        sp.run([*FF,'-f','concat','-safe','1','-i',d/'index.txt','-f','s16le','-ar','48000','-ac','2','-i',track,
                '-f','ffmetadata','-i',d/'chapters.txt','-map','0:v:0','-map','1:a:0','-map_chapters','2','-map_metadata','2',
                '-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',dest],check=True)
    info=probe(dest,True)
    v,a=info['streams'][:2]
    require(int(v['nb_read_frames'])==n and abs(float(v['duration'])-n/fps)<.001 and Fraction(v['avg_frame_rate'])==fps,'Video timeline drift')
    require(a['codec_name']=='aac' and abs(float(a['duration'])-n/fps)<.03,'Sound duration mismatch')
    require(len(info['chapters'])==len(job['chapters']),'Chapter count mismatch')
    for part,chapter in zip(job['chapters'],info['chapters']):
        require(chapter['tags']['title']==part['title'] and abs(float(chapter['start_time'])-part['start']/fps)<.002,'Chapter label or time mismatch')
    sp.run([*FF,'-threads','3','-i',dest,'-map','0:v:0','-map','0:a:0','-f','null','-'],check=True)
    final=work/'episode.mp4'
    dest.rename(final)
    receipt=dict(status='PASS',frames=n,seconds=n/fps,audio='stereo AAC',samples_per_channel=n*samples,
                 chapters=info['chapters'],sha256=digest(final))
    (work/'verified.json').write_text(json.dumps(receipt,indent=2)+'\n')
    return final

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('job',type=Path)
    parser.add_argument('--render',action='store_true')
    args=parser.parse_args()
    job=plan(json.loads(args.job.read_text(encoding='utf8')))
    if args.render:
        print(render(job))
    else:
        print(json.dumps(job,indent=2))
