/* Local production handoff generator. No HTTP requests or posting. */
'use strict';
const E=require('../engine.js');
const arr=s=>s.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.map(w=>w.replace('’',"'"))||[];
const ok=(x,m)=>{if(!x)throw Error(m)};
function wordClock(project,words){
  const p=E.compile(project),fps=p.fps;
  ok(Array.isArray(words)&&words.length,'Expected an array of {word,start,end} in seconds');
  const count=new Map();
  let prev=0,idx=0;
  const cues=words.flatMap(w=>{
    ok(w&&typeof w.word==='string'&&w.word.trim().length<=38&&!/[\r\n<>]/.test(w.word)&&Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.start>=prev&&w.end>w.start,'Word timings must be ordered, positive and non-overlapping');
    prev=w.end;
    const parts=arr(w.word);ok(parts.length===1,'Use one word per timestamp');
    return parts.map(token=>{
      count.set(token,1+(count.get(token)||0));
      return {token,display:w.word.trim(),n:count.get(token),frame:4+Math.round(w.start*fps),end:4+Math.ceil(w.end*fps)};
    });
  });
  const starts=p.shots.map((s,i)=>{
    const tokens=arr(s.voice||'');ok(tokens.length,'Supply exact voice text on every shot');
    const start=i?cues[idx]?.frame-6:0;
    for(const token of tokens){
      ok(cues[idx]?.token===token,'Transcript mismatch at word '+(idx+1)+', expected '+token);
      cues[idx].shot=i+1;idx++;
    }
    return start;
  });
  ok(idx===cues.length,'Unassigned words at the end');
  const last=cues.at(-1).end+Math.round(1.3*fps);
  const timed={...project,voiceLeadFrames:4,shots:project.shots.map((shot,i)=>({...shot,sec:((starts[i+1]??last)-starts[i])/fps}))};
  E.compile(timed);return {timed,cues}
}
function subtitles(cues,fps){
  const stamp=f=>{
    const ms=Math.round(f*1000/fps);
    return new Date(ms).toISOString().slice(11,23).replace('.',',')
  };
  let batch=[],result=[],last=0;
  function flush(){
    const line=batch.map(c=>c.display).join(' ');
    const start=Math.max(last,batch[0].frame),end=batch.at(-1).end;
    ok(end>start,'Increase separation between words at caption boundaries');
    result.push([result.length+1,stamp(start)+' --> '+stamp(end),line].join('\n'));
    last=end;batch=[]
  }
  for(const cue of cues){
    const b=batch.at(-1);
    if(b&&(cue.shot!==b.shot||cue.frame-b.end>=fps*.52||cue.end-batch[0].frame>fps*3.25||
       batch.map(x=>x.display).join(' ').length+cue.display.length+1>38))flush();
    batch.push(cue);
  }
  if(batch.length)flush();
  return result.join('\n\n')+'\n'
}
function chapterList(p,chapters){
  if(!chapters?.length)return [];
  const secs=Math.floor(p.seconds);
  if(!Array.isArray(chapters)||chapters.length<3||chapters[0]?.start!==0||
     !chapters.every((c,i)=>Number.isInteger(c.start)&&c.start>=0&&typeof c.label==='string'&&c.label.trim()&&!/[\r\n]/.test(c.label)&&((chapters[i+1]?.start??secs)-c.start)>=10))return [];
  return chapters.map(c=>[Math.floor(c.start/60),c.start%60].map(n=>String(n).padStart(2,'0')).join(':')+' '+c.label)
}
function publish(p,meta){
  const chapters=chapterList(p,meta.chapters);
  const notes=[];
  if(!chapters.length)notes.push('No eligible chapters. Need three or more sections of at least ten seconds from 00:00.');
  const url=x=>typeof x==='string'&&/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(x)&&!/(example\.(org|com|net)|\.invalid|\.test|\.example|\.local)(\/|$)/i.test(x);
  const actual=Number.isFinite(meta.actualSeconds)&&meta.actualSeconds>0;
  const day=(meta.uploadDate||'').toString().slice(0,10);
  const dated=typeof meta.uploadDate==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(Z|[+-]\d\d:\d\d)$/.test(meta.uploadDate)&&Number.isFinite(Date.parse(meta.uploadDate))&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
  const hasDescription=typeof meta.description==='string'&&meta.description.trim().length>10;
  const ready=typeof (meta.title||p.name)==='string'&&(meta.title||p.name).trim().length>0&&meta.reviewed===true&&actual&&Math.abs(meta.actualSeconds-p.seconds)<.1&&dated&&hasDescription&&url(meta.thumbnailUrl)&&(url(meta.contentUrl)||url(meta.embedUrl));
  let video=null;
  if(ready){
    video={'@context':'https://schema.org','@type':'VideoObject',name:meta.title||p.name,
      description:meta.description,thumbnailUrl:meta.thumbnailUrl,uploadDate:meta.uploadDate,duration:'PT'+Number(meta.actualSeconds.toFixed(3))+'S'};
    for(const k of ['contentUrl','embedUrl'])if(url(meta[k]))video[k]=meta[k];
  }else notes.push('VideoObject withheld. Verify export duration, final copy, public image and video URLs, upload timestamp and approval.');
  return {chapters,video,notes}
}
function kit(project,meta={},words=null){
  const clock=words?wordClock(project,words):null,p=E.compile(clock?clock.timed:project);
  const shots=p.shots.map(s=>({id:s.i+1,start:s.start,endExclusive:s.end,seconds:s.len/p.fps,
    scene:s.mode,headline:s.title.join(' '),claim:s.note,voice:s.voice||'',camera:s.camera||null,action:s.via||s.stage||null,
    frames:[s.start,s.start+Math.round(.5*s.len),s.end-1]}));
  const broll=shots.map(s=>({id:s.id,needed:s.headline,reason:s.claim,source:'',creator:'',terms:'',fromSeconds:null,toSeconds:null,approved:false,alternative:s.scene}));
  const pub=publish(p,meta);
  const titles=[meta.title||p.name,meta.alternate||p.shots[0].title.join(' ')];
  const lines=['# '+titles[0],'','Alternate title','',titles[1],'','Description','',meta.description||'Draft needed. Use the verified event and a concrete result.'];
  if(pub.chapters.length)lines.push('','## Chapters','',...pub.chapters);
  lines.push('','## Checks','',...pub.notes,'','Verify every claim, URL, caption and asset. Nothing was posted.');
  const out={'timeline.json':shots,'asset-review.json':broll,'distribution.md':lines.join('\n')+'\n','planned.srt':E.script(p)};
  if(pub.video)out['video.jsonld']=pub.video;
  if(clock){out['retimed.json']=clock.timed;out['word-frames.json']=clock.cues;out['aligned.srt']=subtitles(clock.cues,p.fps)}
  return out
}
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const [project,meta,words]=process.argv.slice(2);
  const read=k=>JSON.parse(fs.readFileSync(k,'utf8'));
  if(!project)throw Error('node tools/desk.cjs films/channel.json [metadata.json] [words.json]');
  const data=kit(read(project),meta&&meta!=='-'?read(meta):{},words?read(words):null);
  fs.mkdirSync('out',{recursive:true});
  const dir=fs.mkdtempSync(path.join('out','desk-'));
  for(const [k,v] of Object.entries(data))fs.writeFileSync(path.join(dir,k),typeof v==='string'?v:JSON.stringify(v,null,2)+'\n');
  console.log('Review before release:',dir)
}
module.exports={kit,wordClock,chapterList,publish};
