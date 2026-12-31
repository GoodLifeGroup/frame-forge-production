#!/usr/bin/env python3
"""Frame Forge portable job boundary. Never invokes a shell or an external service."""
import argparse, hashlib, json, os, re, subprocess, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PROFILES={p['id']:p for p in json.loads((ROOT/'portable/styles.json').read_text())['profiles']}
DIM={'wide':(1920,1080),'tall':(1080,1920),'square':(1080,1080),'feed':(1080,1350)}
FIELDS=set(json.loads((ROOT/'portable/job.schema.json').read_text())['required'])
def sha(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
def require(v,msg):
    if not v: raise ValueError(msg)
def read_json(p):
    def unique(pairs):
        d={}
        for k,v in pairs:
            require(k not in d,'duplicate JSON key: '+k)
            d[k]=v
        return d
    return json.loads(Path(p).read_text(encoding='utf-8'),object_pairs_hook=unique)
def source_path(s):
    require(isinstance(s,str) and len(s)<256 and re.fullmatch(r'[A-Za-z0-9_./-]+',s) and '\\' not in s,'invalid source path')
    p=ROOT/s
    require(not Path(s).is_absolute() and '..' not in Path(s).parts and p.resolve().is_relative_to(ROOT),'source escapes repository')
    require(p.is_file() and p.resolve()==p,'source missing or symlink')
    require(p.parts[len(ROOT.parts)] in {'films','templates','extras','examples'},'source outside approved directories')
    return p
def cmd(args,timeout=60):
    result=subprocess.run(args,cwd=ROOT,check=True,text=True,capture_output=True,timeout=timeout)
    return result.stdout
def plan(job):
    require(isinstance(job,dict) and set(job)==FIELDS,'job fields do not match schema')
    require(type(job['schema_version']) is int and job['schema_version']==1,'schema_version must be 1')
    require(isinstance(job['id'],str) and re.fullmatch(r'[a-z][a-z0-9-]{0,63}',job['id']),'invalid id')
    require(isinstance(job['style'],str) and job['style'] in PROFILES,'unknown style')
    profile=PROFILES[job['style']]
    require(job['outcome'] in profile['outcomes'],'outcome/style conflict')
    require(job['format'] in DIM and job['preset'] in {'draft','hd','uhd'},'invalid delivery dimensions/preset')
    require(type(job['fps']) is int and job['fps'] in {24,25,30,48,50,60},'invalid fps')
    require(type(job['frames']) is int and 1<=job['frames']<=36000,'invalid frame count')
    require(job['audio'] in {'foley','silent','approved-voice'} and job['rights'] in {'original','cleared','pending'},'invalid audio/rights')
    require(isinstance(job['brief'],str) and 0<len(job['brief'])<=2000,'invalid brief')
    p=source_path(job['project'])
    w,h=DIM[job['format']]; scale={'draft':.5,'hd':1,'uhd':2}[job['preset']]
    expected={'width':int(w*scale),'height':int(h*scale),'fps':job['fps'],'frames':job['frames'],'has_audio':job['audio']!='silent'}
    route={'job_id':job['id'],'job_sha256':hashlib.sha256(json.dumps(job,sort_keys=True,separators=(',',':')).encode()).hexdigest(),
           'source_sha256':sha(p),'engine':profile['engine'],'profile_status':profile['status'],
           'expected':expected,'seconds':job['frames']/job['fps'],'action':'MANUAL_REVIEW','command':None,
           'creative_approval':'PENDING','publication_authorized':False}
    if job['rights']=='pending':
        route['action']='HOLD_RIGHTS';return route
    if p.parent==ROOT/'examples/styles':
        require(p.suffix=='.json','Style Lab source must be JSON')
        raw=read_json(p)
        require(isinstance(raw,dict) and raw.get('style')==job['style'],'job/style source mismatch')
        require(job['preset'] in {'draft','hd'},'Style Lab supports draft and HD only')
        route['engine']='style-lab';route['profile_status']='render-ready-starter'
        if job['audio']!='silent':
            route['action']='HOLD_ASSETS';return route
        require(raw.get('format')==job['format'] and raw.get('fps')==job['fps'] and raw.get('frames')==job['frames'],'job timing/format differs from starter')
        checked=json.loads(cmd(['node','stylelab/render.cjs','plan',job['project']]))
        require(checked['style']==job['style'],'invalid compiled style')
        if job['format']=='feed' and job['preset']=='draft':route['expected']['height']=676
        route['shots']=[{'start':0,'end':job['frames'],'mode':'style-lab','tag':job['style']}]
        route['action']='LOCAL_RENDER_READY'
        route['command']=['node','stylelab/render.cjs','render',job['project'],job['preset']]
    elif profile['engine']=='canvas' and profile['status']=='native':
        require(p.parent in {ROOT/'films',ROOT/'templates'} and p.suffix=='.json','Canvas source must be reviewed JSON in films/ or templates/')
        raw=read_json(p)
        require(isinstance(raw,dict) and isinstance(raw.get('shots'),list),'invalid source project')
        # Poster assets may contain user data. Voice assets require manual authorization and alignment.
        if any(isinstance(s,dict) and s.get('mode')=='poster' for s in raw['shots']) or job['audio']=='approved-voice':
            route['action']='HOLD_ASSETS';return route
        js="const fs=require('fs');const e=require('./engine.js');const p=e.compile(JSON.parse(fs.readFileSync(process.argv[1],'utf8')));console.log(JSON.stringify({fps:p.fps,frames:p.frames,shots:p.shots.map(s=>({start:s.start,end:s.end,mode:s.mode,tag:s.tag}))}))"
        compiled=json.loads(cmd(['node','-e',js,str(p)]))
        require(compiled['fps']==job['fps'] and compiled['frames']==job['frames'],'job timing differs from compiled project')
        route['shots']=compiled['shots']
        route['action']='LOCAL_RENDER_READY'
        route['command']=['node','render.cjs',job['project'],job['format'],job['preset'],'--ss='+('1' if job['preset']=='draft' else '1.5')]+(['--mute'] if job['audio']=='silent' else [])
    elif profile['status']=='candidate' or profile['status']=='prototype-needed':
        route['action']='HOLD_UNVALIDATED_ENGINE_OR_STYLE'
    return route
def verify(job,media):
    route=plan(job); p=Path(media).resolve()
    require(p.is_file() and p.suffix.lower() in {'.mp4','.mov','.webm','.mkv'},'local video file required')
    require(route['action']!='HOLD_RIGHTS','rights gate blocks verification for release')
    result=json.loads(cmd(['ffprobe','-v','error','-protocol_whitelist','file','-count_frames','-show_streams','-show_format','-of','json',str(p)],timeout=300))
    video=[s for s in result['streams'] if s['codec_type']=='video']; audio=[s for s in result['streams'] if s['codec_type']=='audio']
    require(len(video)==1,'expected precisely one picture stream'); require(len(audio)<=1,'unexpected extra audio streams')
    v=video[0]; e=route['expected']; from fractions import Fraction
    issues=[]
    for k,actual,expected in [('width',v.get('width'),e['width']),('height',v.get('height'),e['height']),('frames',int(v.get('nb_read_frames','0')),e['frames']),('fps',Fraction(v['avg_frame_rate']),e['fps']),('audio',bool(audio),e['has_audio'])]:
        if actual!=expected: issues.append(f'{k}: {actual} != {expected}')
    duration=float(v.get('duration',result['format']['duration']))
    if abs(duration-route['seconds'])>1/e['fps']+.002: issues.append('picture duration differs by over one frame')
    decode=subprocess.run(['ffmpeg','-v','error','-xerror','-protocol_whitelist','file','-i',str(p),'-f','null','-'],capture_output=True,cwd=ROOT,timeout=300)
    if decode.returncode: issues.append('full decode failed')
    if audio:
        ad=float(audio[0].get('duration',result['format']['duration']))
        if abs(ad-duration)>max(.12,2/e['fps']): issues.append('audio duration mismatch')
    return {'job_id':job['id'],'status':'FAIL' if issues else 'TECHNICAL_PASS','issues':issues,'media_sha256':sha(p),'bytes':p.stat().st_size,'expected':e,'actual':{'width':v['width'],'height':v['height'],'frames':int(v.get('nb_read_frames','0')),'fps':v['avg_frame_rate'],'duration':duration,'audio':bool(audio),'pix_fmt':v.get('pix_fmt'),'color_space':v.get('color_space')},'source_sha256':route['source_sha256'],'job_sha256':route['job_sha256'],'creative_approval':'PENDING','publication_authorized':False,'source_to_media_provenance':'not established by media verification alone'}
def main():
    ap=argparse.ArgumentParser(description=__doc__); sub=ap.add_subparsers(dest='op',required=True)
    for op in ['plan','verify','render']:
        s=sub.add_parser(op); s.add_argument('job')
        if op=='verify':s.add_argument('media')
    a=ap.parse_args()
    try:
        job=read_json(a.job); route=plan(job)
        if a.op=='verify':
            receipt=verify(job,a.media); print(json.dumps(receipt,indent=2));return 1 if receipt['status']=='FAIL' else 0
        if a.op=='plan': print(json.dumps(route,indent=2));return 0
        require(route['action']=='LOCAL_RENDER_READY','render gate: '+route['action'])
        require(job['preset']=='draft','automated adapter only permits drafts; review plan and invoke native renderer manually for masters')
        require(job['frames']<=1800,'automated draft limited to 1800 frames')
        # Serialize renderer invocations (renderer derives output directory from source).
        out=ROOT/'out';out.mkdir(exist_ok=True);require(out.resolve()==out,'out must not be a symlink')
        lock=out/'forge-render.lock'
        with lock.open('x') as f: f.write(str(os.getpid()))
        try:
            require(sha(source_path(job['project']))==route['source_sha256'],'source changed since plan')
            result=cmd(route['command'],timeout=1200)
            print(result,file=sys.stderr)
            if route['engine']=='style-lab':
                rendered=json.loads(result);target=Path(rendered['output']).resolve()
                require(target.is_relative_to(out),'unexpected output')
                require(rendered['media_sha256']==sha(target) and rendered['source_sha256']==route['source_sha256'],'renderer receipt mismatch')
            else:
                match=re.search(r'^Output (out/[^\r\n]+)$',result,re.M); require(match,'renderer output missing')
                target=(ROOT/match.group(1)/'film.mp4').resolve()
            require(target.is_relative_to(out),'unexpected output')
            require(sha(source_path(job['project']))==route['source_sha256'],'source changed during render')
            receipt=verify(job,target); receipt['source_to_media_provenance']='local adapter invoked native renderer; source hash checked before and after; renderer verified output'
            print(json.dumps(receipt,indent=2))
            return 1 if receipt['status']=='FAIL' else 0
        finally:lock.unlink()
    except (ValueError,TypeError,KeyError,OSError,subprocess.SubprocessError) as exc:
        print(json.dumps({'status':'BLOCKED','error':str(exc),'publication_authorized':False}),file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
