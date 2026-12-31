/* Assemble approved local pictures only. Source audio is explicitly discarded.
   node tools/assemble.cjs examples/assembly.json [--render] */
'use strict';
const E=require('../engine.js');
const ok=(c,m)=>{if(!c)throw Error(m)};
function plan(job){
  const fps=job.fps;
  ok([24,25,30,50,60].includes(fps),'Invalid fps');
  ok(job.sound==='discard-source-audio','Acknowledge silent export with sound=discard-source-audio');
  const [w,h]=E.size(job.format);
  ok(Array.isArray(job.clips)&&job.clips.length&&job.clips.length<=32,'Use 1–32 clips');
  let filters=[],markers=[],files=[],length=0;
  for(const [i,c] of job.clips.entries()){
    ok(/^[a-zA-Z0-9_-]+\.(mp4|mov|mkv|webm)$/i.test(c.file)&&typeof c.file==='string','Local video basenames only');
    ok(c.approved===true&&typeof c.rights==='string'&&c.rights.trim().length>=6,'Clear source rights for clip '+(i+1));
    ok(Number.isSafeInteger(c.first)&&Number.isSafeInteger(c.stop)&&c.first>=0&&c.stop>c.first&&c.stop<=fps*36000,'Invalid frame interval');
    ok(c.fit==='contain'||c.fit==='cover','Choose contain or cover');
    files.push(c.file);
    const fmt=c.fit==='contain'?'decrease':'increase';
    const fit=c.fit==='contain'?'pad='+w+':'+h+':(ow-iw)/2:(oh-ih)/2:color=black':'crop='+w+':'+h;
    filters.push('['+i+':v:0]setpts=PTS-STARTPTS,fps='+fps+',trim=start_frame='+c.first+':end_frame='+c.stop+
      ',setpts=PTS-STARTPTS,scale='+w+':'+h+':force_original_aspect_ratio='+fmt+':force_divisible_by=2,'+fit+',setsar=1,format=yuv420p[v'+i+']');
    markers.push({source:c.file,sourceIn:c.first,outExclusive:c.stop,start:length,endExclusive:length+c.stop-c.first,reason:c.reason||''});
    length+=c.stop-c.first
  }
  ok(length<=fps*600,'Split into smaller reels');
  filters.push(files.map((_,i)=>'[v'+i+']').join('')+'concat=n='+files.length+':v=1:a=0,settb=expr=1/'+fps+',setpts=N[out]');
  return {fps,w,h,frames:length,seconds:length/fps,markers,files,graph:filters.join(';')}
}
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path'),run=require('node:child_process').execFileSync;
  const [input,flag,...extra]=process.argv.slice(2);
  ok(input&&!extra.length&&(!flag||flag==='--render'),'Use job.json [--render]');
  const job=JSON.parse(fs.readFileSync(input,'utf8')),p=plan(job);
  if(!flag){console.log(JSON.stringify(p,null,2));process.exit(0)}
  const args=['-hide_banner','-v','error','-nostdin','-n'];
  for(const file of p.files){
    const v=path.resolve('assets',file);
    ok(fs.lstatSync(v).isFile(),'Regular files only');
    const info=JSON.parse(run('ffprobe',['-v','error','-protocol_whitelist','file','-select_streams','v:0','-show_entries','stream=sample_aspect_ratio','-of','json',v],{encoding:'utf8'}));
    ok(info.streams.length&&[undefined,'N/A','1:1'].includes(info.streams[0].sample_aspect_ratio),'Normalize to square pixels before assembly');
    args.push('-protocol_whitelist','file','-i',v)
  }
  fs.mkdirSync('out',{recursive:true});
  const dir=fs.mkdtempSync(path.join('out','assembly-')),dest=path.join(dir,'partial.mp4');
  fs.writeFileSync(path.join(dir,'plan.json'),JSON.stringify({job,plan:p},null,2));
  run('ffmpeg',args.concat(['-filter_complex',p.graph,'-map','[out]','-an','-c:v','libx264','-crf','16','-preset','medium','-threads','4','-r',String(p.fps),'-fps_mode','cfr','-movflags','+faststart',dest]),{stdio:'inherit'});
  const result=JSON.parse(run('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_type,width,height,nb_read_frames,duration','-of','json',dest],{encoding:'utf8'}));
  const s=result.streams[0];
  ok(result.streams.length===1&&s.codec_type==='video'&&s.width===p.w&&s.height===p.h&&Number(s.nb_read_frames)===p.frames&&Math.abs(Number(s.duration)-p.seconds)<1/p.fps,'Short or misframed output. Review input intervals.');
  run('ffmpeg',['-v','error','-xerror','-i',dest,'-f','null','-']);
  fs.writeFileSync(path.join(dir,'probe.json'),JSON.stringify(result,null,2));
  fs.renameSync(dest,path.join(dir,'picture-only.mp4'));console.log('Check every cut in',dir);
}
module.exports={plan};
