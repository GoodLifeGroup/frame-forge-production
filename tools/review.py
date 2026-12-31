#!/usr/bin/env python3
"""Extract frame-exact editorial review evidence from a local encoding, not source artwork."""
import argparse, json, math, subprocess, sys
from pathlib import Path
from forge import ROOT, read_json, plan, verify, sha, require
def sample_indices(shots,frames):
    if not shots:
        return sorted({0,frames//4,frames//2,3*frames//4,frames-1})
    indices={0,frames-1}
    for shot in shots:
        start,end=shot['start'],shot['end']
        require(0<=start<end<=frames,'invalid shot boundary')
        indices.update({start,(start+end-1)//2,end-1})
        if start: indices.add(start-1)
    return sorted(indices)
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('job');ap.add_argument('media');ap.add_argument('name',help='New review directory name under out/')
    args=ap.parse_args()
    try:
        import re
        require(re.fullmatch(r'[a-zA-Z0-9_-]{1,80}',args.name),'invalid evidence directory name')
        job=read_json(args.job);p=Path(args.media).resolve()
        route=plan(job);receipt=verify(job,p)
        require(receipt['status']=='TECHNICAL_PASS','verify first: '+str(receipt['issues']))
        inds=sample_indices(route.get('shots'),job['frames'])
        require(len(inds)<=360,'too many samples')
        out=ROOT/'out';out.mkdir(exist_ok=True);require(out.resolve()==out,'out cannot be symlink')
        dest=out/args.name;dest.mkdir(exist_ok=False)
        sheets=[]
        for page,offset in enumerate(range(0,len(inds),12),1):
            indices=inds[offset:offset+12]
            selector='+'.join('eq(n\\,'+str(f)+')' for f in indices)
            cols=3; rows=math.ceil(len(indices)/cols)
            width=360 if job['format']=='wide' else 228
            ff=['ffmpeg','-v','error','-xerror','-protocol_whitelist','file','-i',str(p),'-vf',f'select={selector},scale={width}:-2,tile={cols}x{rows}:padding=4:margin=4:color=white','-frames:v','1','-threads','1','-n',str(dest/f'page-{page:02}.png')]
            subprocess.run(ff,cwd=ROOT,check=True,timeout=300,capture_output=True)
            file=dest/f'page-{page:02}.png';require(file.is_file(),'missing evidence sheet')
            sheets.append({'file':file.name,'sha256':sha(file),'columns':cols,'cells':[{'frame':f,'seconds':round(f/job['fps'],4)} for f in indices]})
        report={'job_id':job['id'],'media_sha256':receipt['media_sha256'],'source_sha256':route['source_sha256'],'sampling':'per shot start, midpoint, end, adjacent cut; fallback quartiles','sheets':sheets,'creative_approval':'PENDING','observation':'Read row-major; each tile maps to its frame in this file. Review actual playback as well.'}
        (dest/'review.json').write_text(json.dumps(report,indent=2)+'\n')
        print(json.dumps(report,indent=2))
    except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError) as e:
        print(str(e),file=sys.stderr);return 2
    return 0
if __name__=='__main__':sys.exit(main())
