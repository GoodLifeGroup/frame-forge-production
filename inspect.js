'use strict';
const $=id=>document.getElementById(id),v=$('film'),sheet=$('sheet'),draw=sheet.getContext('2d'),A=globalThis.Inspector;
const mini=document.createElement('canvas');
mini.width=48;mini.height=27;
const brush=mini.getContext('2d',{willReadFrequently:true});
let url,info,rows=[],plan=[],page=0,busy=false,abort=false,comments={},draft='',complete=false,scanned=false;
const message=s=>$('status').textContent=s;
function requireIt(x,msg){if(!x)throw Error(msg)}
function check(){
  requireIt(v.readyState>=2&&Number.isFinite(v.duration)&&v.duration>0&&v.duration<=600,'Choose a playable video no longer than ten minutes and let it load.')
}
function seek(t){
  return new Promise((resolve,reject)=>{
    if(abort)return reject(Error('Stopped.'));
    if(Math.abs(v.currentTime-t)<1e-6&&!v.seeking&&v.readyState>=2)return resolve();
    function clear(){clearTimeout(timer);v.removeEventListener('seeked',done);v.removeEventListener('error',err)}
    // The decoder can signal seeked one paint before drawImage sees the
    // requested picture. Let the compositor present it before comparing pixels.
    function done(){
      clear();
      requestAnimationFrame(()=>requestAnimationFrame(()=>abort?reject(Error('Stopped.')):resolve()))
    }
    function err(){clear();reject(Error('Cannot decode this position. Use a compatible local file.'))}
    const timer=setTimeout(err,15000);
    v.addEventListener('seeked',done);v.addEventListener('error',err);v.currentTime=t;
  })
}
function lock(x){
  busy=x;v.controls=!x;
  for(const e of document.querySelectorAll('button, input, select, textarea'))if(e.id!=='cancel')e.disabled=x;
  $('cancel').hidden=!x
}
function action(id,fn){
  $(id).onclick=async()=>{
    if(busy)return;
    abort=false;lock(true);v.pause();
    try{check();await fn()}catch(e){message(e.message)}finally{lock(false)}
  };
}
function reset(){
  page=0;plan=[];comments={};complete=false;sheet.height=1;
  $('notes').replaceChildren();$('count').textContent='No shots yet'
}
$('source').onchange=()=>{
  const file=$('source').files[0];if(!file)return;
  if(url)URL.revokeObjectURL(url);
  reset();scanned=false;rows=[];info=null;$('times').value='';
  url=URL.createObjectURL(file);v.src=url;v.load();message('Loading locally…');
};
v.onloadeddata=()=>{if(!busy)message(v.duration.toFixed(2)+' s · '+v.videoWidth+' × '+v.videoHeight+' · Ready to scan.')};
v.onerror=()=>message('Unsupported video. Try a local H.264 MP4 or WebM.');
$('cancel').onclick=()=>{abort=true};
$('cut').oninput=()=>{$('value').value=$('cut').value+'%'};
function digits(n){return +n.toFixed(4)}
function readTimes(){
  return $('times').value.trim().split(/[,\s]+/).filter(Boolean).map(Number);
}
function suggest(){
  requireIt(scanned,'Scan a local file first.');
  info.threshold=+$('cut').value/100;
  $('times').value=A.candidates(rows,info.duration,info.threshold).map(digits).join(', ');
}
async function rebuild(){
  requireIt(scanned,'Scan first.');
  const shots=A.shots(info.duration,readTimes());
  if(JSON.stringify(shots)!==JSON.stringify(plan))comments={};
  plan=shots;draft=$('times').value;page=0;await show()
}
action('scan',async()=>{
  reset();rows=[];scanned=false;const rate=+$('rate').value;
  info={duration:v.duration,width:v.videoWidth,height:v.videoHeight,rate};
  let previous=null;
  for(let i=0;i<Math.ceil(v.duration*rate);i++){
    const t=i/rate;if(t>=v.duration)break;
    if(i%6===0)message('Sampling '+t.toFixed(1)+' / '+v.duration.toFixed(1)+' s');
    await seek(t);
    brush.drawImage(v,0,0,48,27);
    const curr=A.gray(brush.getImageData(0,0,48,27).data);
    rows.push({t,d:previous?A.delta(previous,curr):0});previous=curr;
  }
  scanned=true;suggest();await rebuild()
});
action('suggest',async()=>{suggest();await rebuild()});
action('apply',rebuild);
action('add',()=>{
  requireIt(scanned&&v.currentTime>0&&v.currentTime<v.duration,'Scan, then move the playhead inside the clip.');
  $('times').value=[...new Set([...readTimes(),digits(v.currentTime)])].sort((a,b)=>a-b).join(', ');
  message('Rebuild the sheet to update the export.');
});
function ready(){
  requireIt(plan.length&&scanned,'Scan a video first.');
  requireIt(draft===$('times').value,'Apply the edited boundaries first.');
}
async function show(){
  ready();complete=false;
  const part=plan.slice(page*12,page*12+12),old=v.currentTime;
  sheet.height=Math.ceil(part.length/3)*338;
  draw.fillStyle='#0a101a';draw.fillRect(0,0,sheet.width,sheet.height);
  draw.fillStyle='#ffffeb';draw.font='24px monospace';
  $('count').value=(page+1)+' / '+Math.ceil(plan.length/12);
  $('notes').replaceChildren();
  for(let i=0;i<part.length;i++){
    const s=part[i],x=i%3*500,y=Math.floor(i/3)*338;
    message('Sampling shot '+s.id+' of '+plan.length);
    await seek(s.midSec);
    const scale=Math.min(484/v.videoWidth,272/v.videoHeight),w=v.videoWidth*scale,h=v.videoHeight*scale;
    draw.drawImage(v,x+(500-w)/2,y+144-h/2,w,h);
    draw.fillText('#'+s.id+'    '+s.inSec.toFixed(2)+' – '+s.outSec.toFixed(2)+' s',x+12,y+313,475);
    const label=document.createElement('label'),field=document.createElement('input'),jump=document.createElement('button');
    label.textContent='Observation '+s.id+' · '+s.length.toFixed(2)+' s';
    field.type='text';field.placeholder='Subject, movement, light or cut';field.maxLength=240;
    field.value=comments[s.id]||'';field.oninput=()=>{comments[s.id]=field.value};
    jump.textContent='Seek to '+s.inSec.toFixed(2)+' s';jump.onclick=()=>{if(!busy){v.pause();v.currentTime=s.inSec}};
    field.disabled=jump.disabled=true;label.appendChild(field);$('notes').append(label,jump)
  }
  await seek(Math.min(old,Math.max(0,v.duration-.04)));
  complete=true;message(plan.length+' proposed shots. Check each transition at playback speed.')
}
action('previous',async()=>{ready();page=Math.max(0,page-1);await show()});
action('next',async()=>{ready();page=Math.min(Math.ceil(plan.length/12)-1,page+1);await show()});
function save(data,name,type){
  ready();const a=document.createElement('a');
  const tmp=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  a.href=tmp;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(tmp),60000);
}
action('png',async()=>{
  ready();requireIt(complete,'Rebuild the sheet first.');
  const b=await new Promise(resolve=>sheet.toBlob(resolve,'image/png'));requireIt(b,'PNG failed');
  save(b,'study-'+(page+1)+'.png','image/png')
});
action('md',()=>save(A.report(plan,info,comments),'VIDEO.md','text/markdown'));
action('json',()=>save(JSON.stringify({info,plan,comments,rows},null,2),'cut-review.json','application/json'));
action('list',()=>{
  ready();requireIt(plan.length<=32,'Choose 32 or fewer shots for assembly.');
  const job=A.edl(plan,$('source').files[0].name,30,v.videoHeight>v.videoWidth?'tall':'wide');
  requireIt(job.clips.every(c=>c.stop>c.first),'At least one cut is shorter than a frame at 30 fps.');
  save(JSON.stringify(job,null,2),'unapproved.json','application/json')
});
