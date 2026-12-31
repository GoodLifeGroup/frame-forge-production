'use strict';
const $=id=>document.getElementById(id),T=globalThis.Takes,E=globalThis.Forge,reels=globalThis.REELS;
let a,b,d,frame=0,active=false,token=0,loadId=0,change='light';
function stop(){active=false;token++;$('play').textContent='Play pair'}
function wrap(fn){return async()=>{try{stop();await fn()}catch(e){$('notice').textContent=e.message}}}
const seek=$('seek');
function paint(cv,p,n,scale=.5){
 const [w,h]=E.size($('shape').value,scale);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 return E.draw(cv.getContext('2d'),p,n,$('shape').value)
}
function caption(id,q,n){
 const shot=E.at(q,n).s,style=shot.mode==='crossing'?Object.keys(T.specs).map(k=>shot[k]).join(' · '):shot.title.join(' ');
 $('label'+id).textContent=id+'  /  '+q.name+'  ·  f'+n+'  /  '+style;
}
function show(n){
 frame=Math.min(d.length-1,Math.max(0,n));seek.value=frame;
 const [i,j]=d.frame(frame);
 const warnings=[...paint($('a'),d.A,i),...paint($('b'),d.B,j)];
 caption('A',d.A,i);caption('B',d.B,j);
 $('clock').textContent='A '+(i/d.A.fps).toFixed(2)+' s  /  B '+(j/d.B.fps).toFixed(2)+' s';
 $('notice').textContent=[...new Set(warnings)].join(' · ')||($('sync').value==='phase'?'Progress matched. Speeds may differ.':'Time matched. Review the full length of each take separately.');
}
function setup(A,B,axis,mode,n=0,clear=true){
 const next=T.pair(A,B,mode);
 stop();loadId++;d=next;a=A;b=B;change=axis;
 $('sync').value=mode;$('axis').value=axis;
 for(let op of $('axis').options)if(Object.hasOwn(T.specs,op.value))op.disabled=!A.shots.some(s=>s.mode==='crossing');
 if(clear){$('notes').value='';$('pick').value='Undecided'}
 seek.max=d.length-1;
 $('jumps').replaceChildren();
 for(let [i,j] of d.samples){
   const bt=document.createElement('button');bt.textContent='f'+i+' / '+j;bt.onclick=()=>{stop();show(i)};$('jumps').appendChild(bt)
 }
 show(n)
}
for(const [id,p] of Object.entries(reels))$('source').add(new Option(p.name,id));
$('source').add(new Option('From local file','local'));$('source').options[$('source').options.length-1].disabled=true;
function select(){
 const project=reels[$('source').value],axis=project.shots.some(s=>s.mode==='crossing')?'light':'same';
 setup(project,T.variant(project,axis),axis,$('sync').value)
}
$('source').onchange=wrap(select);
$('axis').onchange=wrap(()=>{const k=$('axis').value;setup(a,T.variant(a,k),k,d.mode,frame)});
$('sync').onchange=wrap(()=>setup(a,b,change,$('sync').value,frame,false));
$('shape').onchange=wrap(()=>show(frame));seek.oninput=wrap(()=>show(+seek.value));
$('back').onclick=wrap(()=>show(frame-1));$('next').onclick=wrap(()=>show(frame+1));
$('play').onclick=()=>{
 if(active)return stop();
 const run=++token,base=frame===d.length-1?0:frame,start=performance.now();
 active=true;$('play').textContent='Pause';
 function step(now){
   if(run!==token)return;
   show(base+Math.floor(Math.max(0,now-start)*d.A.fps/1000));
   if(frame===d.length-1)stop();else requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
};
for(const id of ['openA','openB','restore'])$(id).onchange=wrap(async()=>{
 const seq=++loadId,file=$(id).files[0];$(id).value='';if(!file)return;
 if(file.size>(id==='restore'?6000000:1000000))throw Error('File too large');
 const p=JSON.parse(await file.text());if(seq!==loadId)return;
 if(id==='openA'){
   setup(p,T.variant(p,'same'),'same',d.mode);$('source').value='local'
 }else if(id==='openB')setup(a,p,'custom',d.mode,frame);
 else {
   if(p.schema!=='astra-takes/1'||!Array.isArray(p.projects)||p.projects.length!==2||
      !['custom','same',...Object.keys(T.specs)].includes(p.change)||typeof p.note!=='string'||p.note.length>3000||
      !['Undecided','Keep A','Keep B','Revise both'].includes(p.choice))throw Error('Invalid review');
   const [x,y]=p.projects;
   if(p.change!=='custom'&&JSON.stringify(y)!==JSON.stringify(T.variant(x,p.change)))throw Error('The claimed change differs from the saved projects');
   const check=T.record(x,y,p.mode,p.shape,p.current[0],p.change,p.choice,p.note);
   if(JSON.stringify(check.current)!==JSON.stringify(p.current)||JSON.stringify(check.samples)!==JSON.stringify(p.samples))throw Error('Review timing mismatch');
   $('shape').value=p.shape;setup(x,y,p.change,p.mode,p.current[0],false);$('source').value='local';
   $('notes').value=p.note;$('pick').value=p.choice
 }
});
function save(name,blob){
 if(!blob){$('notice').textContent='Image encoding failed';return}
 const link=document.createElement('a'),url=URL.createObjectURL(blob);
 link.download=name;link.href=url;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function json(name,v){save(name+'.json',new Blob([JSON.stringify(v)+'\n'],{type:'application/json'}))}
$('saveB').onclick=wrap(()=>json('take-B',b));
$('receipt').onclick=wrap(()=>json('take-review',T.record(a,b,d.mode,$('shape').value,frame,change,$('pick').value,$('notes').value)));
$('proof').onclick=wrap(()=>{
 const shape=$('shape').value,scale=640/E.size(shape)[0],[w,h]=E.size(shape,scale);
 const out=document.createElement('canvas'),tmp=document.createElement('canvas'),gap=20,pitch=h+54;
 out.width=w*2+gap*3;out.height=108+pitch*5;
 const c=out.getContext('2d');c.fillStyle='#101216';c.fillRect(0,0,out.width,out.height);
 c.fillStyle='#c4f18f';c.font='bold 28px sans-serif';c.fillText('TAKES   /   '+change.toUpperCase()+'    ·    '+shape+'    ·    '+d.mode+'    /    '+$('pick').value,20,45);
 c.fillStyle='#fff';c.font='22px sans-serif';
 d.samples.forEach((pair,i)=>pair.forEach((n,j)=>{
   const q=j?d.B:d.A,x=gap+j*(w+gap),y=115+i*pitch,s=E.at(q,n).s;
   const v=s.mode==='crossing'&&Object.hasOwn(T.specs,change)?s[change]:q.name;
   c.fillText((j?'B':'A')+'   f'+n+'   /   '+v+'   /   '+(n/q.fps).toFixed(2)+' s',x,y-14,w);
   paint(tmp,q,n,scale);c.drawImage(tmp,x,y)
 }));
 out.toBlob(b=>save('takes-'+shape+'.png',b),'image/png')
});
$('source').value='crossing';select();
