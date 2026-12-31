'use strict';
(()=>{const E=globalThis.ForgeStyleLab,$=id=>document.getElementById(id),profiles=E.profiles(),canvas=$('canvas'),ctx=canvas.getContext('2d');let playing=false,frame=0,anchor=0,request=0;
const style=$('style'),format=$('format'),seed=$('seed'),frames=$('frames'),words=$('words'),caption=$('caption'),seek=$('seek');
for(const p of profiles){const o=document.createElement('option');o.value=p.id;o.textContent=p.name;style.append(o)}
function bounded(input,min,max,def){const n=Number(input.value);return Number.isInteger(n)&&n>=min&&n<=max?n:def}
function project(){const p=profiles.find(p=>p.id===style.value);return {schema_version:1,style:p.id,name:p.name,format:format.value,fps:24,frames:bounded(frames,2,1800,60),seed:bounded(seed,0,2147483647,51),text:words.value.replace(/[\x00-\x1f]/g,'').slice(0,60),caption:caption.checked}}
function draw(){const p=project(),dims=E.dimensions[p.format];if(canvas.width!==dims[0]||canvas.height!==dims[1]){canvas.width=dims[0];canvas.height=dims[1]}frame=Math.max(0,Math.min(frame,p.frames-1));seek.max=p.frames-1;seek.value=frame;$('family').textContent=profiles.find(x=>x.id===p.style).family;$('position').textContent=frame+' / '+(p.frames-1);E.draw(ctx,{...p,frame});$('status').textContent=p.name+' · '+(p.frames/p.fps).toFixed(2)+' s · '+p.format}
function pause(){playing=false;cancelAnimationFrame(request);$('play').textContent='Play'}
function tick(now){if(!playing)return;frame=Math.floor((now-anchor)*24/1000)%project().frames;draw();request=requestAnimationFrame(tick)}
$('play').onclick=()=>{if(playing){pause();return}playing=true;$('play').textContent='Pause';anchor=performance.now()-frame*1000/24;request=requestAnimationFrame(tick)};
for(const el of [style,format,seed,frames,words,caption])el.addEventListener('change',()=>{pause();frame=0;draw()});seek.oninput=()=>{pause();frame=Number(seek.value);draw()};
$('save').onclick=()=>{const p=project(),url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=p.style+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
draw()})();
