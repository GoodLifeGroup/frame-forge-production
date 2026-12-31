// Map reviewed speech anchors onto editable shot boundaries. All time values are seconds on the unshifted voice.
// node tools/align.cjs films/mail.json examples/anchor-words.json examples/anchors.json out/new-cut
'use strict';
const E=require('../engine.js'),fs=require('node:fs'),path=require('node:path');
const need=(ok,msg)=>{if(!ok)throw new Error(msg)};
function clean(v){need(typeof v==='string','Text required');return v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function align(src,raw,anchors){
 const film=E.compile(src),fps=film.fps,lead=film.voiceLeadFrames??0;
 const {cuts,tail=1.3,duration}=anchors;
 need(Array.isArray(raw)&&raw.length>0&&Array.isArray(cuts)&&cuts.length===film.shots.length-1,'One entry per cut after the first shot');
 let last=-1,end=0;
 const words=[];
 for(const item of raw){
  const [word,a,b]=Array.isArray(item)?item:[item.word,item.start,item.end];
  need(Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&a>=last&&b>a,'Unordered or invalid timestamps');
  last=a;end=Math.max(end,b);
  for(const part of clean(word).split(' '))if(part)words.push({part,a,b});
 }
 need(words.length&&Number.isFinite(tail)&&tail>=0&&tail<=15,'Review words or tail');
 if(duration!=null)need(Number.isFinite(duration)&&duration>=end,'Voice duration shorter than final word');
 const rows=cuts.map(({phrase,occurrence=1,frames=0,edge='start'},i)=>{
   const q=clean(phrase).split(' ');
   need(q[0]&&Number.isInteger(occurrence)&&occurrence>0&&Number.isInteger(frames)&&Math.abs(frames)<=fps*3&&['start','end'].includes(edge),'Invalid anchor '+(i+1));
   const hits=[];
   for(let n=0;n<=words.length-q.length;n++)if(q.every((w,j)=>w===words[n+j].part))hits.push(n);
   need(occurrence<=hits.length,'Missing occurrence '+occurrence+' of '+phrase);
   const pos=hits[occurrence-1],seconds=edge==='start'?words[pos].a:words[pos+q.length-1].b;
   return {phrase,occurrence,seconds,edge,offset:frames,start:lead+Math.round(seconds*fps)+frames,shot:i+2}
 });
 const bounds=[0,...rows.map(r=>r.start),lead+Math.ceil(Math.max(end+tail,duration??0)*fps-1e-8)];
 const project={...src,shots:src.shots.map((s,i)=>({...s,sec:(bounds[i+1]-bounds[i])/fps}))};
 const out=E.compile(project);
 need(out.shots.every((s,i)=>s.start===bounds[i])&&out.frames===bounds.at(-1),'Rounding error');
 return {project,report:{fps,lead,frames:out.frames,anchors:rows,review:'Listen across every cut. Source phrases are timing references.'}};
}
module.exports=align;
if(require.main===module){
 const args=process.argv.slice(2);need(args.length===4,'Supply project, words, anchors and new folder');
 const {project,report}=align(...args.slice(0,3).map(f=>JSON.parse(fs.readFileSync(f,'utf8'))));
 const dir=args[3];fs.mkdirSync(path.dirname(dir),{recursive:true});fs.mkdirSync(dir);
 for(const [k,item] of Object.entries({project,report}))fs.writeFileSync(path.join(dir,k+'.json'),JSON.stringify(item,null,2)+'\n',{flag:'wx'});
 console.log(report)
}
