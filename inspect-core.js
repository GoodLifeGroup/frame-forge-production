/* A coarse local change detector. No inference about authorship. */
(function(root){
'use strict';
function need(ok,msg){if(!ok)throw Error(msg)}
function gray(rgba){
  need(rgba&&rgba.length&&rgba.length%4===0,'Supply RGBA pixels');
  const out=new Uint8Array(rgba.length/4);
  for(let i=0;i<out.length;i++)out[i]=(54*rgba[i*4]+183*rgba[i*4+1]+19*rgba[i*4+2])>>8;
  return out
}
function delta(a,b){
  need(a.length&&a.length===b.length,'Inconsistent pixel samples');
  let s=0;
  for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);
  return s/(a.length*255);
}
function candidates(rows,duration,threshold=.03,min=.45){
  need(Number.isFinite(duration)&&duration>0&&threshold>0&&threshold<=1&&min>0,'Review thresholds');
  const chosen=[];
  let last=-1;
  for(const row of rows){
    need(Number.isFinite(row.d)&&row.d>=0&&row.d<=1&&Number.isFinite(row.t)&&row.t>=0&&row.t>last&&row.t<duration,'Bad time sample');
    last=row.t;
  }
  const peaks=rows.filter((v,i)=>v.t>=min&&duration-v.t>=min&&v.d>=threshold&&v.d>(rows[i-1]?.d??-1)&&v.d>=(rows[i+1]?.d??-1));
  for(const item of peaks.sort((a,b)=>b.d-a.d||a.t-b.t))
    if(chosen.every(t=>Math.abs(t-item.t)>=min))chosen.push(item.t);
  return chosen.sort((a,b)=>a-b)
}
function shots(duration,cuts){
  need(duration>0&&Number.isFinite(duration)&&Array.isArray(cuts),'Bad duration or cuts');
  const bounds=[0,...cuts,duration];
  return bounds.slice(1).map((b,i)=>{
    const a=bounds[i];need(Number.isFinite(b)&&b-a>.001,'Each cut must follow the previous one and precede the end');
    return {id:i+1,inSec:a,outSec:b,midSec:(a+b)/2,length:b-a}
  })
}
function report(plan,info,comments){
  const lines=['# Picture study','','This is a working shot log. Retain only observations and cleared material. No attribution of production method.','',
    'Length '+info.duration.toFixed(3)+' s · '+info.width+' × '+info.height+' · '+info.rate+' samples/s · change threshold '+info.threshold+'.',
    '','## Rhythm','','| Shot | In (s) | Out (s) | Length | Observation |','|---|---|---|---|---|'];
  for(const s of plan){
    const comment=String(comments[s.id]||'Review').replace(/[|<>\r\n\[\]()]/g,' ');
    lines.push('| '+s.id+' | '+[s.inSec,s.outSec,s.length].map(x=>x.toFixed(3)).join(' | ')+' | '+comment+' |');
  }
  return lines.concat(['','## New production','','State the viewer question, the evidence and the change in the final frame. Choose a different subject and original composition. Record the camera, motion cue, audio event and rights per shot. Recheck actual cuts in an editor.','']).join('\n')
}
function edl(plan,file,fps=30,format='wide'){
  need([24,25,30,50,60].includes(fps),'Choose an output fps');
  return {format,fps,sound:'discard-source-audio',clips:plan.map(s=>({
    file,first:Math.round(s.inSec*fps),stop:Math.round(s.outSec*fps),
    fit:'contain',approved:false,rights:'',reason:'Review interval '+s.id
  }))}
}
const api={gray,delta,candidates,shots,report,edl};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Inspector=api;
})(globalThis);
