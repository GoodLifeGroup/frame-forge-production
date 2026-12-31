'use strict';
const $=id=>document.getElementById(id),E=globalThis.Forge,library=globalThis.REELS;
let p,raw,run=0,playing=false,abort=false,working=false,images=Object.create(null);
const cv=$('view'),ctx=cv.getContext('2d'),range=$('frame');
function info(s,bad=false){$('note').textContent=s;$('note').className=bad?'bad':''}
function safe(fn){return async()=>{try{await fn()}catch(e){stop();info(e.message,true)}}}
function save(data,name,type){
  const a=document.createElement('a'),url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  a.download=name;a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function frame(f){
  f=Math.min(p.frames-1,Math.max(0,f));range.value=f;
  const issues=E.draw(ctx,p,f,$('shape').value,{guides:$('guides').checked,images});
  $('time').value=(f/p.fps).toFixed(2)+' / '+p.seconds.toFixed(2)+' s';
  const i=E.at(p,f).s.i;
  if(+$('shot').value!==i){$('shot').value=String(i);readShot()}
  [...$('cuts').children].forEach((e,j)=>e.setAttribute('aria-current',String(i===j)));
  if(issues.length)info(issues[0],true);
}
let soundContext,soundSource,soundBuffer,undoStack=[];
function haltAudio(){
  if(soundSource){soundSource.stop();soundSource.disconnect();soundSource=null}
}
function startAudio(f){
  haltAudio();
  if(!$('listen').checked)return;
  soundContext ||= new AudioContext({sampleRate:48000});
  if(!soundBuffer){
    const data=E.foley(p);
    soundBuffer=soundContext.createBuffer(1,data.length,48000);soundBuffer.copyToChannel(data,0)
  }
  soundSource=soundContext.createBufferSource();soundSource.buffer=soundBuffer;
  soundSource.connect(soundContext.destination);soundContext.resume();soundSource.start(0,f/p.fps);
}
$('listen').onchange=()=>{if(playing)startAudio(+range.value)};
function stop(){haltAudio();playing=false;run++;$('play').textContent='Play'}
function resize(){
  stop();[cv.width,cv.height]=E.size($('shape').value);
  frame(+range.value);
}
function apply(o,keep=false){
  const film=E.compile(o);
  for(const s of film.shots)if(s.mode==='poster'&&!images[s.file])throw Error('Select local image '+s.file+' then apply');
  stop();soundBuffer=null;if(!keep){$('hook').value='';undoStack=[]}raw=o;p=film;$('edit').value=JSON.stringify(o,null,2);
  range.max=p.frames-1;range.value=0;
  $('shot').replaceChildren(...p.shots.map((s,i)=>new Option((i+1)+' · '+(s.beat||s.title.join(' ')),i)));
  $('undoShot').disabled=!undoStack.length;
  $('shot').value='0';readShot();
  $('cuts').replaceChildren(...p.shots.map(s=>{
    const b=document.createElement('button');b.textContent=(s.i+1)+' · '+(s.beat||s.mode);b.onclick=()=>{stop();frame(s.start)};return b
  }));
  info(p.name+'  ·  '+p.frames+' frames');resize();
}
Object.entries(library).forEach(([k,v])=>$('film').add(new Option(v.name,k)));
$('film').value=Object.hasOwn(library,location.hash.slice(1))?location.hash.slice(1):library.mail?'mail':Object.keys(library)[0];
$('film').onchange=safe(()=>apply(library[$('film').value]));
$('shape').onchange=safe(resize);$('guides').onchange=()=>frame(+range.value);
$('apply').onclick=safe(()=>apply(JSON.parse($('edit').value)));
$('revert').onclick=()=>apply(raw);
$('open').onchange=safe(async()=>{const file=$('open').files[0];if(!file)return;$('edit').value=await file.text();apply(JSON.parse($('edit').value))});
$('images').onchange=safe(async()=>{
  for(const file of $('images').files)images[file.name]=await createImageBitmap(file);
  info('Images loaded. Apply the film to use them.');
});
range.oninput=()=>{stop();frame(+range.value)};
$('play').onclick=()=>{
  if(playing)return stop();playing=true;$('play').textContent='Pause';
  const a=+range.value===p.frames-1?0:+range.value;startAudio(a);
  const key=++run,start=performance.now();
  function tick(now){
    if(key!==run)return;
    const f=a+Math.floor(Math.max(0,now-start)*p.fps/1000);
    frame(f);if(f>=p.frames-1)return stop();requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick);
};
function clean(){
  if(JSON.stringify(JSON.parse($('edit').value))!==JSON.stringify(raw))throw Error('Apply your changes before exporting.')
}
$('save').onclick=safe(()=>{clean();save(JSON.stringify(raw,null,2),'my-film.json','application/json')});
$('srt').onclick=safe(()=>{clean();save(E.script(p),'planned.srt','text/plain')});
$('sound').onclick=safe(()=>{clean();save(E.wav(p),'foley.wav','audio/wav')});
$('still').onclick=safe(()=>{clean();stop();const f=+range.value;E.draw(ctx,p,f,$('shape').value,{images});cv.toBlob(b=>{if(b)save(b,'frame-'+f+'.png')});frame(f)});
$('cancel').onclick=()=>{abort=true};
$('video').onclick=safe(async()=>{
  if(working)return;clean();stop();
  if(p.seconds>90)throw Error('Use the CLI above 90 seconds.');
  working=true;abort=false;
  const before=+range.value,controls=[...document.querySelectorAll('button,input,select,textarea')].filter(b=>b.id!=='cancel');
  controls.forEach(b=>b.disabled=true);$('cancel').hidden=false;
  try{
    const frames=[];let bytes=0;
    for(let i=0;i<p.frames;i++){
      if(abort){info('Cancelled.');return}
      const issues=E.draw(ctx,p,i,$('shape').value,{images});
      if(issues.length)throw Error(issues[0]);
      const b=await new Promise(resolve=>cv.toBlob(resolve,'image/jpeg',.91));
      if(!b||b.type!=='image/jpeg')throw Error('JPEG unavailable. Use the CLI.');
      frames.push(new Uint8Array(await b.arrayBuffer()));bytes+=b.size;
      if(bytes>240000000)throw Error('Browser memory budget reached. Render with the CLI.');
      if(i%5===0)info('Encoding '+(i+1)+' of '+p.frames+' frames');
    }
    const parts=makeAVI(cv.width,cv.height,p.fps,frames,E.wav(p).subarray(44));
    const blob=new Blob(parts,{type:'video/x-msvideo'});
    info('AVI ready · '+(blob.size/1e6).toFixed(1)+' MB');
    save(blob,'film-'+$('shape').value+'.avi');
  }finally{controls.forEach(b=>b.disabled=false);$('cancel').hidden=true;working=false;frame(before)}
});
function readShot(){
 const s=p.shots[+$('shot').value];
 $('duration').value=s.sec;$('quiet').checked=!(s.fx&&s.fx!=='none')
}
$('shot').onchange=()=>{stop();readShot();frame(p.shots[+$('shot').value].start)};
const bank=[];
for(const [key,film] of Object.entries(library)){
 const group=document.createElement('optgroup');group.label=film.name;
 film.shots.forEach((s,i)=>{
   group.append(new Option((s.beat||s.title.join(' '))+' · '+s.sec+'s',key+'-'+i));
   bank.push({...s,theme:s.theme||film.theme})
 });
 $('bank').append(group)
}
for(const task of ['retime','copyShot','before','after','undoShot','insertShot','removeShot']){
 $(task).onclick=safe(()=>{
   clean();stop();let i=+$('shot').value;
   if(task==='undoShot'){
     if(!undoStack.length)return;
     const last=undoStack.pop();apply(last.project,true);frame(p.shots[last.i].start);return
   }
   const next=structuredClone(raw),shots=next.shots;
   const savePoint={project:raw,i};
   if(task==='retime'){
     const s=shots[i];s.sec=Number($('duration').value);
     s.fx=$('quiet').checked?'none':s.fx&&s.fx!=='none'?s.fx:'brush'
   }else if(task==='insertShot'){
     const insert=structuredClone(bank[$('bank').selectedIndex]);
     shots.splice(i+1,0,insert);i++
   }else if(task==='removeShot'){
     if(shots.length===1)throw Error('Keep at least one shot.');
     shots.splice(i,1);i=Math.min(i,shots.length-1)
   }else if(task==='copyShot'){
     shots.splice(i+1,0,structuredClone(shots[i]));i++
   }else{
     const j=i+(task==='before'?-1:1);if(!shots[j])return;
     [shots[i],shots[j]]=[shots[j],shots[i]];i=j
   }
   E.compile(next);undoStack.push(savePoint);if(undoStack.length>40)undoStack.shift();
   apply(next,true);frame(p.shots[i].start)
 })
}
const requested=new URLSearchParams(location.search).get('shape');
if(Object.hasOwn(E.formats,requested))$('shape').value=requested;
apply(library[$('film').value]);

$('contact').onclick=safe(async()=>{
  clean();stop();
  const shape=$('shape').value,vertical=shape!=='wide';
  const cols=vertical?4:3,w=vertical?404:640,h=Math.round(w*cv.height/cv.width);
  const out=document.createElement('canvas'),one=document.createElement('canvas');
  out.width=cols*w;out.height=12/cols*(h+48);
  [one.width,one.height]=E.size(shape,2/3);
  const dest=out.getContext('2d'),brush=one.getContext('2d');
  dest.fillStyle='#10151e';dest.fillRect(0,0,out.width,out.height);
  dest.fillStyle='#f2eee8';dest.font='20px monospace';
  const list=p.shots.length===6?p.shots.flatMap(s=>[s.start+Math.min(4,s.len-1),s.start+Math.round(s.len*.68)]):
    Array.from({length:12},(_,i)=>Math.round(i*(p.frames-1)/11));
  const warnings=new Set();
  list.forEach((f,i)=>{
    E.draw(brush,p,f,shape,{images}).forEach(s=>warnings.add(s));
    const x=i%cols*w,y=Math.floor(i/cols)*(h+48);
    dest.drawImage(one,x,y,w,h);
    dest.fillText('#'+(E.at(p,f).s.i+1)+'   f'+f+'   '+(f/p.fps).toFixed(2)+' s',x+11,y+h+30);
  });
  const png=await new Promise(resolve=>out.toBlob(resolve,'image/png'));
  if(!png)throw Error('Could not encode sheet');
  save(png,'proof-'+shape+'.png');info([...warnings][0]||'Review the 12 samples before a full render.',warnings.size>0)
});

$('cover').onclick=safe(async()=>{
  clean();stop();
  const n=+range.value,s=E.at(p,n).s;
  const source=document.createElement('canvas'),out=document.createElement('canvas');
  source.width=1920;source.height=1080;
  const problems=E.draw(source.getContext('2d'),p,n,'wide',{images});
  if(problems.length)throw Error(problems[0]);
  out.width=1200;out.height=630;
  const c=out.getContext('2d');
  const [bg,ink,hot,dim]=s.mode==='atlas'?E.swatches.ledger:p.colors||E.swatches[s.theme];
  c.fillStyle=bg;c.fillRect(0,0,1200,630);
  // Recompose at 1.91:1. Take the illustration from the same frame.
  const atlas=s.mode==='atlas';
  if(s.mode==='crossing'){
    const {u,t}=E.at(p,n),{x,pan,zoom}=E.crossingPose(s,u,t,1920,1080);
    c.drawImage(source,Math.round(420+(x+pan)*zoom),0,1080,1080,570,0,630,630)
  }else c.drawImage(source,atlas?805:901,atlas?0:57,atlas?1080:960,atlas?1080:960,570,0,630,630);
  c.fillStyle=hot;c.fillRect(44,49,94,13);
  c.textAlign='left';c.textBaseline='middle';
  c.font='bold 20px sans-serif';c.fillStyle=ink;
  c.fillText(p.series.toUpperCase(),44,100,484);
  let copy=$('hook').value.trim()||s.title.join(' '),rows,size;
  for(size=86;size>=44;size-=2){
    c.font='800 '+size+'px sans-serif';
    rows=[''];
    for(const word of copy.split(/\s+/)){
      let v=(rows.at(-1)+' '+word).trim();
      if(rows.at(-1)&&c.measureText(v).width>485)rows.push(word);
      else rows[rows.length-1]=v
    }
    if(rows.length<=4&&rows.length*size*1.05<345&&rows.every(line=>c.measureText(line).width<=485))break;
  }
  if(size<44)throw Error('Shorten the cover headline.');
  rows.forEach((v,i)=>c.fillText(v,44,316+(i-(rows.length-1)/2)*size*1.05));
  c.fillStyle=dim;c.font='bold 24px sans-serif';c.fillText(s.tag,44,554,475);
  const b=await new Promise(done=>out.toBlob(done,'image/png'));
  if(!b)throw Error('Could not create the share card.');
  save(b,'share-'+n+'.png');info('Review the 1200 × 630 crop and headline at phone size.');
});

const reviews=[],versions=[];
let selected=null;
cv.onclick=event=>{
  if(working)return;
  stop();const b=cv.getBoundingClientRect();
  if(!(b.width*b.height))return;
  const k=Math.min(b.width/cv.width,b.height/cv.height);
  const w=cv.width*k,h=cv.height*k;
  const f=+range.value,x=(event.clientX-b.left-(b.width-w)/2)/w,y=(event.clientY-b.top-(b.height-h)/2)/h;
  if(x<0||x>1||y<0||y>1){selected=null;$('point').textContent='Click inside the picture.';return}
  selected={f,x,y,shape:$('shape').value,project:raw};
  $('point').textContent='Frame '+f+' · '+Math.round(x*100)+'% across, '+Math.round(y*100)+'% down';
};
$('mark').onclick=safe(()=>{
  clean();stop();
  const f=+range.value,note=$('observation').value.trim(),shape=$('shape').value;
  if(!note)throw Error('Enter a specific observation.');
  if(selected&&(selected.f!==f||selected.shape!==shape||selected.project!==raw)){
    selected=null;$('point').textContent='';throw Error('Picture changed. Choose the point again or use the centre.');
  }
  const v=JSON.stringify(raw);
  let version=versions.indexOf(v);
  if(version===-1){version=versions.length;versions.push(v)}
  const {x,y}=selected||{x:.5,y:.5};
  reviews.push({version,shape,frame:f,shot:E.at(p,f).s.i+1,seconds:f/p.fps,x:+x.toFixed(4),y:+y.toFixed(4),note});
  selected=null;$('observation').value='';
  $('point').textContent=reviews.length+' saved in memory. Save review JSON before closing.';
});
$('review').onclick=safe(()=>{
  if(!reviews.length)throw Error('Log at least one observation.');
  save(JSON.stringify({projects:versions.map(v=>JSON.parse(v)),reviews},null,2),'frame-review.json','application/json');
});
