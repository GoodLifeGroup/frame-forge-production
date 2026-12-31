'use strict';
const films=[
 ['mail','Whale Mail','Illustrated adventure',24,'1920 × 1080','Foley','One letter. No street address. Follow a little courier from the lighthouse to a rather large recipient.'],
 ['mail-short','Whale Mail · portrait','Vertical cut',24,'1080 × 1920','Foley','Follow the seal across the chart and watch for an answer above the water. The shots are composed for a taller frame.'],
 ['ember','Borrowed Light','Animated short',25,'1920 × 1080','Foley','The last cable car crosses the valley. Far below it, a fox finds a light that has fallen out of the sky.'],
 ['ember-short','Borrowed Light · portrait','Vertical cut',25,'1080 × 1920','Foley','The same eight shots with a taller field of view. Watch where the fox looks as it wakes and follow the arc of the leap.'],
 ['crossing','Last car home','2D animation',9,'1920 × 1080','Silent','The cabin glides across a valley at dusk. Watch the passengers lean with the wind and the near pines slide past the mountains. Compare takes to change the weather or camera.'],
 ['fit','The fit check','Illustrated spot',17,'1080 × 1920','Foley','A service van, an open road and one last request. Is there time to take it? Try the fictional job review after the film.'],
 ['channel','One seat over the Channel','Map explainer',27.5,'1920 × 1080','Foley','London to Paris, August 1919. Follow the single passenger and an unusual consignment across a paper map. The coasts are approximate and the flight path is illustrative.'],
 ['night','Night shift','Visual mystery',16,'1080 × 1920','Foley','The last train has left. A ticket, an empty locker and a red bag tell a short story about reading two digits in the wrong order.'],
];
const $=id=>document.getElementById(id);
for(const [key,title,type,sec] of films){
 const button=document.createElement('button'),label=document.createElement('strong'),info=document.createElement('small');
 label.textContent=title;info.textContent=type+'  ·  '+sec+' s';
 label.append(info);button.dataset.film=key;button.append(label);
 button.onclick=()=>{if(location.hash!=='#'+key)location.hash=key;else ($('reel').hidden?$('player'):$('play')).focus()};$('list').append(button)
}
// The audio element is the transport clock, including on silent timelines.
let film=null, media=null, af=0, position=-1, shape='wide', quiet=false;
const canvas=$('live'), context=canvas.getContext('2d'), slider=$('scrub');
function stamp(n){
 n=Math.floor(n);
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}
function show(frame){
 frame=Math.max(0,Math.min(film.frames-1,frame));
 if(frame===position)return;
 Forge.draw(context,film,frame,shape);
 position=frame;slider.value=frame;
 $('time').textContent=stamp((frame+1)/film.fps)+' / '+stamp(film.seconds);
}
function tick(){
 if(media&&!media.paused&&!media.ended){
   show(Math.floor(media.currentTime*film.fps));af=requestAnimationFrame(tick)
 }
}
function stopLive(){
 cancelAnimationFrame(af);
 if(media){media.pause();media.onended=null;media.onplay=null;media.onpause=null;URL.revokeObjectURL(media.src)}
 media=null;position=-1;
}
function openLive(key,title,dims,audio){
 film=Forge.compile(REELS[key.replace(/-short$/,'')]);
 shape=dims.startsWith('1080')?'tall':'wide';
 [canvas.width,canvas.height]=Forge.size(shape);
 canvas.setAttribute('aria-label',title);
 slider.max=film.frames-1;
 media=new Audio(URL.createObjectURL(new Blob([Forge.wav(film)],{type:'audio/wav'})));
 media.muted=audio==='Silent'||quiet;
 $('sound').hidden=audio==='Silent';$('sound').textContent=quiet?'Unmute':'Mute';
 $('play').textContent='Play';show(0);
 media.onplay=()=>{cancelAnimationFrame(af);$('play').textContent='Pause';tick()};
 media.onpause=()=>{$('play').textContent='Play';cancelAnimationFrame(af)};
 media.onended=()=>{show(film.frames-1);$('play').textContent='Replay'};
}
$('play').onclick=canvas.onclick=async()=>{
 if(!media)return;
 if(!media.paused){media.pause();return}
 if(media.ended||position===film.frames-1)media.currentTime=0;
 const active=media;
 try{await media.play()}catch(e){if(active===media)$('play').textContent='Retry'}
};
$('sound').onclick=()=>{quiet=!quiet;media.muted=quiet;$('sound').textContent=quiet?'Unmute':'Mute'};
slider.oninput=()=>{show(+slider.value);media.currentTime=position/film.fps};
$('bigger').hidden=!document.fullscreenEnabled;
$('bigger').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('reel').requestFullscreen();
document.onfullscreenchange=()=>{$('bigger').textContent=document.fullscreenElement?'Exit':'Expand'};

function pick(){
 const [key,title,type,sec,dims,audio,desc]=films.find(r=>'#'+r[0]===location.hash)||films[0];
 const scene=false;
 stopLive();$('player').pause();$('player').hidden=!scene;$('reel').hidden=scene;
 openLive(key,title,dims,audio);
 $('player').setAttribute('aria-label',title+' · '+audio);
 $('title').textContent=title;$('synopsis').textContent=desc;
 $('meta').textContent=type+'  /  '+dims+'  /  '+(scene?24:30)+' FPS  /  '+audio+(scene?'  /  MP4':'  /  Live');
 for(const b of $('list').children)b.setAttribute('aria-current',String(b.dataset.film===key));
 $('links').replaceChildren();
 function add(url,text,save=false){const a=document.createElement('a');a.href=url;a.textContent=text;if(save)a.download=url.split('/').pop();$('links').append(a)}
 add('docs/RENDER.md','Export MP4');
 {
   const source=key.replace(/-short$/,'');
   const shape=dims.startsWith('1080')?'tall':'wide';
   add('index.html?shape='+shape+'#'+source,'Edit in studio');add('films/'+source+'.json','Project JSON')
 }
 if(key==='fit')add('examples/fit-demo/index.html','Try the fit check');
 if(key==='crossing')add('takes.html','Change one variable');
 if(key==='channel')add('docs/SOURCES-V2.md','Map sources');
 if(['postboat','mail','mail-short'].includes(key))add('docs/OCEAN.md','How we made it');
}
addEventListener('hashchange',pick);pick();
