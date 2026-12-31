/* Frame Forge. One scene clock for the browser and CLI. No libraries here. */
(function (root) {
'use strict';
const PI=Math.PI, TAU=PI*2, sin=Math.sin,cos=Math.cos;
const limit=x=>Math.min(1,Math.max(0,x));
const smooth=x=>limit(x)**2*(3-2*limit(x));
const arrive=x=>1-(1-limit(x))**4;
const mix=(a,b,t)=>a+(b-a)*t;
function rng(seed){
  let s=seed>>>0;
  return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
}
const formats={wide:[1920,1080],tall:[1080,1920],square:[1080,1080],feed:[1080,1350]};
const modes=['planet','debris','orbits','lens','wave','tiles','bars','race','type','poster','atlas','platform','evidence','linkage','crossing','dispatch','alpine','courier','post'];
const swatches={
  ledger:['#efebe3','#1d1c20','#edbd2e','#1d1c20','#f1ede4'],
  vault:['#090f1b','#f9f0dd','#ff7d65','#c0d7e4','#273c54'],
  eclipse:['#070b17','#f6f4ea','#ffb882','#9cbbd4','#162135'],
  press:['#f3efe5','#182f2f','#aa3824','#476562','#e2ddcf'],
  pine:['#102d28','#fff7e7','#e8fc85','#b6d7c1','#20453e'],
  carbon:['#0c0d10','#fff8ed','#ff6634','#c0c3ca','#24262d'],
  iris:['#161233','#fffbfc','#91fce7','#c6b9f7','#302958']
};
function check(ok,msg){if(!ok)throw Error(msg)}
function validText(s,n){return typeof s==='string'&&s.trim()&&s.length<=n&&!/[\u0000-\u001f]/.test(s)}
function compile(p){
  check(p && validText(p.name,50)&&validText(p.series,40),'Supply name and series');
  check([24,25,30,50,60].includes(p.fps),'Choose 24, 25, 30, 50 or 60 fps');
  if(p.voiceLeadFrames!=null)check(Number.isInteger(p.voiceLeadFrames)&&p.voiceLeadFrames>=0&&p.voiceLeadFrames<=p.fps,'voice lead must be at most one second');
  check(Number.isInteger(p.seed)&&p.seed>=0,'Seed must be a nonnegative integer');
  check(Array.isArray(p.shots)&&p.shots.length&&p.shots.length<=120,'Use 1 to 120 shots');
  if(p.colors)check(Array.isArray(p.colors)&&p.colors.length===5&&p.colors.every(c=>/^#[a-f\d]{6}$/i.test(c)),'Use five hex colors');
  let frames=0;
  const shots=p.shots.map((s,i)=>{
    const ok=(v,m)=>check(v,'Shot '+(i+1)+' · '+m);
    ok(s&&modes.includes(s.mode),'unknown mode');
    if(s.mode==='post'){
      if(s.hull!=null)ok(/^#[a-f0-9]{6}$/i.test(s.hull),'use a six digit hull color');
      if(s.route!=null)ok(s.beat==='chart'&&Array.isArray(s.route)&&s.route.length===4&&s.route.every(a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isFinite(x)&&x>=.12&&x<=.88)),'use four inset coordinates');
    }
    if(beats[s.mode])ok(beats[s.mode].includes(s.beat),'unknown story beat');
    ok(Number.isFinite(s.sec)&&s.sec>=1&&s.sec<=60,'duration 1-60 seconds');
    ok(Array.isArray(s.title)&&s.title.length&&s.title.length<=3&&s.title.every(l=>validText(l,32)),'title needs 1-3 short lines');
    ok(validText(s.note,105),'note needed, max 105 characters');
    ok(validText(s.tag,30),'short tag needed');
    ok(!s.voice||validText(s.voice,380),'voice text too long');
    const theme=s.theme||p.theme;
    ok(Object.hasOwn(swatches,theme),'unknown palette');
    if(['bars','tiles'].includes(s.mode)) {
      ok(Array.isArray(s.rows)&&s.rows.length>=2&&s.rows.length<=4,'supply 2-4 rows');
      for(const r of s.rows)ok(Array.isArray(r)&&validText(r[0],23)&&(s.mode==='bars'?Number.isFinite(r[1])&&r[1]>=0:validText(r[1],24)),'bad row');
      if(s.mode==='bars')ok(s.rows.some(r=>r[1]>0),'need positive maximum');
      if(s.select!=null)ok(Number.isInteger(s.select)&&s.select>=0&&s.select<s.rows.length,'invalid selection');
    }
    if(s.mode==='crossing')for(const [k,values] of Object.entries(crossingOptions))ok(values.includes(s[k]),'choose '+k+' from '+values.join(', '));
    if(s.mode==='dispatch'){
      const n={queue:3,ticket:2,week:5,hold:2,check:3};
      ok(Object.hasOwn(n,s.panel)&&Array.isArray(s.rows)&&s.rows.length===n[s.panel],'wrong dispatch panel or row count');
      const [a,b]=({ticket:[12,12],week:[6,12],hold:[12,10]})[s.panel]||[23,28];
      for(const r of s.rows)ok(Array.isArray(r)&&validText(r[0],a)&&validText(r[1],b),'bad dispatch label');
      if(['week','hold','ticket'].includes(s.panel))ok(validText(s.code,16),'dispatch code needed');
      if(s.panel==='hold')ok(s.sec>2&&validText(s.word,6),'short stamp needed');
    }
    if(s.mode==='race')ok(s.sec>=2.5,'race needs at least 2.5 seconds');
    if(s.mode==='type'&&s.word!=null)ok(validText(s.word,9),'word must fit');
    if(s.mode==='poster')ok(validText(s.file,65)&&/^[a-zA-Z0-9_-]+\.(jpg|png|jpeg)$/i.test(s.file),'use a local JPG or PNG basename');
    if(s.fx!=null)ok(['brush','tick','thud','none'].includes(s.fx),'unknown effect');
    if(s.mode==='atlas'){
      ok(s.title.length<=2&&s.note.length<=78&&(s.word==null||validText(s.word,8)),'atlas needs short cards');
      if(s.via!=null)ok(Array.isArray(s.via)&&s.via.length===2&&s.via.every(x=>Number.isFinite(x)&&x>=0&&x<=1),'bad flight range');
      if(s.camera!=null)ok(Array.isArray(s.camera)&&s.camera.length===3&&s.camera.every(Number.isFinite)&&Math.abs(s.camera[0]-1.02)<=.32&&Math.abs(s.camera[1]-50.21)<=.18&&s.camera[2]>=.95&&s.camera[2]<=1.18,'camera outside Channel coverage');
    }
    const start=frames,len=Math.round(s.sec*p.fps);
    frames+=len;
    return {...s,theme,start,len,end:frames,i};
  });
  check(frames<=p.fps*600,'Split reels longer than 10 minutes');
  return {...p,shots,frames,seconds:frames/p.fps};
}
function at(p,f){
  check(Number.isInteger(f)&&f>=0&&f<p.frames,'Frame outside timeline');
  const s=p.shots.find(s=>f<s.end);
  return {s,u:(f-s.start)/s.len,t:(f-s.start)/p.fps,clock:f/p.fps};
}
function size(shape,scale=1){
  check(Object.hasOwn(formats,shape)&&scale>0&&scale<=4,'bad size');
  return formats[shape].map(x=>Math.max(2,Math.round(x*scale/2)*2));
}
function stamp(ms,separator=','){
  const pad=(x,n=2)=>String(x).padStart(n,'0');
  return pad(Math.floor(ms/3600000))+':'+pad(Math.floor(ms/60000)%60)+':'+pad(Math.floor(ms/1000)%60)+separator+pad(ms%1000,3);
}
function script(p){
  const ms=f=>stamp(Math.round(f*1000/p.fps));
  return p.shots.map((s,i)=>(i+1)+'\n'+ms(s.start)+' --> '+ms(s.end)+'\n'+(s.voice||s.title.join(' ')+' '+s.note)+'\n').join('\n');
}
// A fixed 1000-unit stage for each illustration. Cameras move around its centre.
function painter(c,face,issues){
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function line(x,y,X,Y,color,w=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  function oval(x,y,r,b,color,width=0,start=0,end=TAU){
    c.beginPath();c.ellipse(x,y,r,b,0,start,end);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}
  }
  function dot(x,y,r,color){oval(x,y,r,r,color)}
  function gradient(g,stops){stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
  const radial=(x,y,r,...stops)=>gradient(c.createRadialGradient(x,y,0,x,y,r),stops);
  const linear=(x,y,X,Y,...stops)=>gradient(c.createLinearGradient(x,y,X,Y),stops);
  function text(str,x,y,max,size,color,weight=600,align='left',font=face){
    c.font=weight+' '+size+'px '+font;
    let w=c.measureText(str).width;
    const used=Math.min(size,size*max/Math.max(w,1));
    if(used<size*.64)issues.push('Shorten "'+str+'"');
    c.font=weight+' '+used+'px '+font;
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y,max);
    return used;
  }
  return {rect,line,oval,dot,radial,linear,text};
}

// The Channel. Coast segments extracted from johan/world.geo.json (public domain).
// Straight generalized join across the Belgian coast. Extend the mainland closure offshore of the frame.
const coastVertices=[[[-3.005005,58.635],[-4.073828,57.553025],[-3.055002,57.690019],[-1.959281,57.6848],[-2.219988,56.870017],[-3.119003,55.973793],[-2.085009,55.909998],[-2.005676,55.804903],[-1.114991,54.624986],[-0.430485,54.464376],[0.184981,53.325014],[0.469977,52.929999],[1.681531,52.73952],[1.559988,52.099998],[1.050562,51.806761],[1.449865,51.289428],[0.550334,50.765739],[-0.787517,50.774989],[-2.489998,50.500019],[-2.956274,50.69688],[-3.617448,50.228356],[-4.542508,50.341837],[-5.245023,49.96],[-5.776567,50.159678],[-4.30999,51.210001],[-3.414851,51.426009],[-3.422719,51.426848],[-4.984367,51.593466],[-5.267296,51.9914],[-4.222347,52.301356],[-4.770013,52.840005],[-4.579999,53.495004],[-3.093831,53.404547],[-3.09208,53.404441],[-2.945009,53.985],[-3.614701,54.600937],[-3.630005,54.615013],[-4.844169,54.790971],[-5.082527,55.061601],[-4.719112,55.508473],[-5.047981,55.783986],[-5.586398,55.311146],[-5.644999,56.275015],[-6.149981,56.78501],[-5.786825,57.818848],[-5.009999,58.630013],[-4.211495,58.550845],[-3.005005,58.635]],[[-1.901351,43.422802],[-1.384225,44.02261],[-1.193798,46.014918],[-2.225724,47.064363],[-2.963276,47.570327],[-4.491555,47.954954],[-4.59235,48.68416],[-3.295814,48.901692],[-1.616511,48.644421],[-1.933494,49.776342],[-0.989469,49.347376],[1.338761,50.127173],[1.639001,50.946606],[2.513573,51.148506],[3.314971,51.345755],[3.830289,51.620545],[4.705997,53.091798],[6.074183,53.510403],[22,56],[22,22],[-10,22]]];
// Smooth once when loading. Public-domain coastlines are for orientation only.
function roundCoast(verts){
  let points=verts.slice();
  if(points.at(-1)[0]===points[0][0]&&points.at(-1)[1]===points[0][1])points.pop();
  for(let pass=0;pass<3;pass++){
    const links=points;
    points=links.flatMap(([x,y],i)=>{
      const [a,b]=links[(i+1)%links.length];
      return [.18,.82].map(t=>[mix(x,a,t),mix(y,b,t)]);
    });
  }
  return points;
}
const coast=coastVertices.map(roundCoast);
const startPort=[-.38889,51.46139],endPort=[2.435,48.96];
function flightGeometry(s,prev,f,W,H){
  const t=s.start+Math.floor((f-s.start)/2)*2,local=t-s.start;
  const wide=W>H,tall=H>1500,square=H===W;
  const cx=W*(wide?.685:.49),cy=H*(wide?.51:tall?.527:.515);
  const k=smooth(local/22),key=s.camera||[1.02,50.21,1];
  const last=prev&&prev.mode==='atlas'?prev.camera||[1.02,50.21,1]:key;
  const lon=mix(last[0],key[0],k),lat=mix(last[1],key[1],k);
  const zoom=Math.exp(mix(Math.log(last[2]),Math.log(key[2]),k));
  const scale=(wide?213:tall?245:square?122:167)*zoom;
  const project=([a,b])=>[cx+(a-lon)*scale*cos(50.2*PI/180),cy+(lat-b)*scale];
  const A=project(startPort),B=project(endPort);
  const mid=[(A[0]+B[0])/2+scale*.72,(A[1]+B[1])/2-scale*.45];
  const curve=q=>A.map((a,i)=>a*(1-q)**2+2*mid[i]*q*(1-q)+B[i]*q*q);
  const hop=s.via||[0,1],v=mix(hop[0],hop[1],smooth(local/Math.max(1,s.len-12)));
  return {A,B,project,curve,v,t,local,wide,tall,square,zoom,cx,cy};
}
function atlas(c,P,p,s,f,W,H){
  const {A,B,project,curve,v,t,local,wide,tall,square}=flightGeometry(s,p.shots[s.i-1],f,W,H);
  const {rect,text,line,dot,oval}=P;
  const board='#efebe3',paper='#f1ede4',ink='#1d1c20',gold='#edbd2e';
  const serif='Georgia, "DejaVu Serif", serif',mono='"Courier New", monospace';
  const seed=rng(p.seed+Math.floor(t/8)%3),jitter=()=>seed()*3-1.5;
  const base=rng(p.seed);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const poly=(points,fill,stroke,width=1,closed=true)=>{
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    if(closed)c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  };
  rect(0,0,W,H,board);
  c.save();c.lineJoin='round';c.lineCap='round';
  c.globalAlpha=.2;
  for(let y=-4;y<H+16;y+=22){
    c.beginPath();c.moveTo(0,y);
    for(let x=0;x<W;x+=116)c.bezierCurveTo(x+32,y-6,x+76,y+6,x+116,y);
    c.strokeStyle=ink;c.lineWidth=1;c.stroke();
  }
  c.globalAlpha=1;
  // Faint graticule drawn beneath the land.
  c.globalAlpha=.27;c.setLineDash([1,10]);
  for(let v=-12;v<=14;v+=2){
    const [x,y]=project([v,50+v]);
    if(x>0&&x<W)line(x,0,x,H,ink,1.65);
    if(y>0&&y<H)line(0,y,W,y,ink,1.65);
  }
  c.setLineDash([]);c.globalAlpha=1;
  const land=coast.map(r=>r.map(project));
  for(const ln of land){
    for(const width of [76,48,28,14]){
      poly(ln,null,ink+'62',width+2);
      poly(ln,null,board,width);
    }
  }
  for(const [index,ln] of land.entries()){
    poly(ln,paper,ink,5);c.save();c.clip();
    if(index===0){
      const reveal=s.i===0?limit(local/16):1;
      c.globalAlpha=.89;rect(0,H*(1-reveal),W,H*reveal,gold);c.globalAlpha=1;
    }
    const dx=(A[0]+A[1])%22;
    c.globalAlpha=.29;
    for(let x=-H+dx;x<W;x+=22)line(x,H,x+H,0,ink,1.3);
    if(index===0)for(let x=-H;x<W;x+=39)line(x,0,x+H,H,ink,1);
    c.restore();
  }
  const paperCard=(x,y,w,h,angle,color,draw)=>{
    c.save();c.translate(x+jitter(),y+jitter());c.rotate(angle+jitter()*.0037);
    const scale=local<2?1.06:local<6?.983:1;c.scale(scale,scale);
    rect(-w/2+7,-h/2+9,w,h,ink+'37');rect(-w/2,-h/2,w,h,color);draw();c.restore();
  };
  for(let i=0;i<2;i++){
    const point=i?B:A;
    const label=i?'PARIS':'LONDON';
    const xx=clamp(point[0]+(i?-252:-124),wide?930:145,W-145);
    const yy=point[1]+(i?0:195);
    line(...point,xx,yy,paper,8);line(...point,xx,yy,ink,3);
    paperCard(xx,yy,222,55,i?.023:-.027,paper,()=>text(label,0,2,197,39,ink,800,'center',serif));
    dot(...point,16,paper);dot(...point,11,ink);dot(...point,4,gold)
  }
  const track=Array.from({length:43},(_,i)=>curve(i*v/42));
  c.setLineDash([22,15]);poly(track,null,ink,5,false);c.setLineDash([]);
  let [px,py]=curve(v),[dx,dy]=curve(v+.001);
  c.save();c.translate(px,py);c.rotate(Math.atan2(dy-py,dx-px)+sin(t/13)*.055);
  const z=(wide||tall?1:.78)*(1+.04*sin(t/18));c.scale(z,z);
  const shape=[[84,0],[65,-10],[27,-12],[9,-82],[-14,-82],[-5,-10],[-54,-5],[-64,-29],[-74,-29],[-71,0],[-74,29],[-64,29],[-54,5],[-5,10],[-14,82],[9,82],[27,12],[65,10]];
  poly(shape.map(([x,y])=>[x+6,y+6]),ink+'55',ink+'55',12);
  poly(shape,ink,paper,12);poly(shape,ink);
  line(0,-74,0,74,gold,5);dot(31,0,6,paper);line(79,-21,79,21,ink,3);
  c.restore();
  const titleW=wide?672:W-166;
  const cardY=wide?490:tall?317:square?148:186;
  const cardH=wide?660:tall?330:square?210:257;
  const cardX=wide?432:W*.49;
  paperCard(cardX,cardY,titleW,cardH,-.017,paper,()=>{
    const x=-titleW/2+34,y=-cardH/2+26;
    rect(x,y,wide?500:Math.min(titleW-55,565),wide?62:45,gold);
    text(s.tag.toUpperCase(),x+14,y+(wide?32:24),wide?470:533,wide?28:25,ink,700,'left',mono);
    const big=wide?78:tall?75:square?50:60;
    s.title.forEach((name,i)=>{
      const a=s.i===0?name.length:Math.max(0,Math.min(name.length,Math.floor(local)+2-(i?s.title[0].length:0)));
      const shown=name.slice(0,a);
      const measured=()=>{c.font='700 '+big+'px '+serif;return c.measureText(name).width};
      const fs=Math.min(big,big*(titleW-74)/Math.max(1,measured()));
      if(shown)text(shown,x,y+(wide?164:tall?124:square?86:101)+i*(big+5),titleW-70,fs,ink,700,'left',serif);
    });
    if(wide){
      line(x,34,titleW/2-33,34,ink,3);
      const wrap=lines(c,s.note,titleW-79,36,serif);
      wrap.forEach((str,i)=>text(str,x,92+48*i,titleW-65,36,ink,500,'left',serif));
      rect(x,267,120,9,gold);
    }
  });
  if(!wide){
    const h=tall?245:square?165:197;
    paperCard(W*.49,tall?1600:square?916:1142,W-155,h,.011,paper,()=>{
      const fs=tall?43:square?32:37;
      const a=lines(c,s.note,W-225,fs,serif);a.forEach((l,i)=>text(l,0,(i-(a.length-1)/2)*fs*1.23,W-207,fs,ink,500,'center',serif));
    });
  }
  const word=String(s.word||'');
  if(word){
    const fw=wide?68:tall?67:50,x=wide?430:W*.72,y=wide?890:tall?566:square?317:390;
    for(let i=0;i<word.length;i++){
      if(local<10+i*3)break;
      const color=i%3===0?ink:i%3===1?gold:paper;
      paperCard(x+fw*(i-(word.length-1)/2),y,fw-3,fw*1.18,(base()-.5)*.17,color,()=>{
        text(word[i],0,2,fw*.84,fw*.85,color===ink?paper:ink,800,'center',i%2?serif:mono)
      });
    }
  }
  for(let k=0;k<200;k++){
    const x=base()*W,y=base()*H;
    line(x,y,x+base()*11,y+base()*3,ink+'16',.6+base());
  }
  c.restore();
}


// Original shadow-theatre miniature. Three depth layers, articulated walk and one continuous prop.
function night(c,P,s,u,t,clock){
  const {rect,dot,line,text,oval,radial,linear}=P;
  const black='#111421',blue='#24334a',lit='#ffd593',red='#ff6253',frost='#baddea',r=rng(197);
  const phase=clock*8.1;
  const L=s.mode==='evidence';
  c.save();c.beginPath();c.rect(-482,-418,964,836);c.clip();
  rect(-490,-430,980,860,linear(0,-420,0,380,'#070d1b','#2d4861','#162032'));
  if(L){
    for(let x=-500;x<500;x+=52)line(x,-425,x,425,'#9bc2df20');
    for(let y=-420;y<420;y+=52)line(-500,y,500,y,'#9bc2df20');
    const docs=[[-209,-155,-.084,'CLAIM TICKET','18'],[193,-120,.067,'LOCKER','81'],[0,209,-.033,'MATCH','18']];
    function sheet(x,y,a,title,id,j){
      const k=arrive((t-.28*j)/.38);
      if(!k)return;
      c.save();c.translate(x+8*(1-k),y-105*(1-k));c.rotate(a+.008*sin(clock*2+j));
      rect(-142,-115,313,250,black+'88');rect(-157,-125,314,248,'#f1e7d0');
      text(title,0,-70,274,32,black,700,'center','monospace');
      line(-132,-36,132,-36,black,2);
      text(id,0,42,267,123,black,800,'center','Georgia, serif');
      dot(0,-106,11,red);c.restore()
    }
    line(-209,-261,193,-226,red,4);
    if(s.stage==='solve')line(-209,-261,0,100,red,5);
    docs.forEach((d,i)=>{if(i<2||s.stage==='solve')sheet(...d,i)});
    if(s.stage!=='solve'){
      text('18  /  81',0,128,696,94,lit,700,'center','monospace');
      text('CHECK THE ORDER',0,235,690,44,frost,600,'center','monospace');
    }
    const x=s.stage==='solve'?0:194,y=s.stage==='solve'?247:-66;
    const radius=smooth((t-.8)/.55);
    if(radius>0)oval(x,y,130,75,red,8,0,radius*TAU);
  }else{
    const pan=85*smooth(u);
    for(let j=0;j<2;j++){
      const stride=89+j*41;
      for(let i=-7;i<9;i++){
        const x=i*stride-pan*(j+1)*.36,y=-322+r()*190+j*86;
        rect(x,y,stride-4,565,j?black:blue);
        for(let a=0;a<4;a++)for(let b=0;b<6;b++){
          const on=r()>.8;
          rect(x+9+a*(stride-15)/4,y+16+b*33,10,17,on?lit+'96':'#7288a329');
        }
      }
    }
    rect(-500,117,1000,329,linear(0,100,0,420,'#43536b',black));
    for(let i=-6;i<=6;i++)line(i*75-pan,117,i*232-pan,425,'#cfefff40',2);
    for(let j=0;j<8;j++)line(-500,117+j*j*7,500,117+j*j*7,'#def4ff2a',2);
    const found=s.stage==='found';
    c.save();c.translate(215-pan,0);
    rect(-135,-183,280,351,'#0b1120');
    for(let i=0;i<2;i++){
      const x=-127+134*i;
      rect(x,-175,128,334,i===0&&found?lit:'#38536a');
      text(i?'81':'18',x+64,-106,112,55,i||!found?frost:black,800,'center','monospace');
      for(let k=0;k<5;k++)line(x+22,-47+k*13,x+103,-47+k*13,black,4)
      rect(x+99,51,12,52,black);
    }
    if(found){
      rect(-114,63,105,74,red);line(-77,59,-43,59,black,9);
      rect(-93,64,6,73,black);rect(-45,64,6,73,black)
    }
    c.restore();
    const personX=(found?-159:-350)+smooth(u)*(found?90:202);
    const swing=sin(phase)*(1-smooth((u-.52)/.37));
    c.save();c.translate(personX,206);
    oval(0,5,115,23,black+'88');
    for(let sign of [-1,1]){
      const x=17*sign,foot=x+swing*64*sign,y=-4-33*Math.max(0,cos(phase)*sign)*Math.abs(swing);
      line(x,-154,x+swing*24*sign+13,-78,black,35);
      line(x+swing*24*sign+13,-78,foot,y,black,28);
      line(foot-10,y,foot+34,y,black,14);
    }
    c.translate(0,-5*Math.abs(swing));
    rect(-54,-293,109,154,black);rect(-14,-340,32,49,black);
    oval(2,-364,45,54,black);oval(9,-365,43,52,'#bcc9cc');
    oval(23,-363,28,44,'#e7e4d6');
    rect(-58,-291,117,16,red);
    line(-35,-259,-32+swing*22,-176,'#263047',30);
    line(-32+swing*22,-176,21+swing*36,-148,'#263047',27);
    dot(27+swing*36,-146,15,'#d9d6c9');c.restore();
    c.save();c.translate(55-pan*1.45,-336);
    c.fillStyle=linear(0,0,0,548,'#ffe4af68','#ffedcf00');c.beginPath();c.moveTo(-36,0);c.lineTo(36,0);c.lineTo(294,548);c.lineTo(-269,548);c.closePath();c.fill();
    rect(-88,-10,176,20,lit);dot(0,0,198,radial(0,0,198,'#ffdf9470','#ffdf9400'));c.restore();
    for(let i=0;i<78;i++){
      let x=r()*1100-505,y=(r()*906+clock*380)%906-464;
      line(x,y,x-7,y+32,'#daf2ff32',2);
    }
    rect(-510,332,1020,190,black);rect(-510,316,1020,16,blue)
  }
  c.restore();
}


// Crank radius r, connecting rod length l and slide axis y=0.
// In model space the rod has constant length. Sampling does not depend on the previous frame.
function linkageAt(time,r=142,l=405,period=3){
  check([time,r,l,period].every(Number.isFinite)&&r>0&&l>r&&period>0,'Invalid linkage');
  const angle=time*TAU/period-PI/2;
  const x=-215+r*cos(angle),y=r*sin(angle);
  const pin=x+Math.sqrt(l*l-y*y);
  return {x,y,pin,angle,r,l}
}
function linkage(c,P,s,clock,t){
  const {dot,line,oval,text,rect,linear,radial}=P;
  const {x,y,pin,r,l,angle}=linkageAt(clock);
  const edge='#102b33',steel='#42626a',foil='#dbe6df',night='#0b2029',gold='#ffa35b',ivory='#fcf1da';
  const tint='#8bc7c2';
  const wheel=-215,mid=wheel+l;
  c.save();c.translate(0,s.stage==='trace'?-92:-12);
  const etch=(a,b,radius)=>{
    dot(a,b,radius+3,night);
    dot(a,b,radius,linear(a-radius,b-radius,a+radius,b+radius,'#fdf7ea','#88a0a1','#e2e4d1'));
    dot(a,b,radius*.57,edge);dot(a,b,radius*.31,ivory)
  };
  // Dimension ticks, rails and the circular path.
  for(let j=-4;j<=4;j++){
    line(-461,j*67,453,j*67,'#abe9e619',1.5);
    line(j*96,-272,j*96,272,'#abe9e619',1.5)
  }
  for(let i=0;i<72;i++){
    const a=i*TAU/72,k=i%6?205:191;
    line(wheel+214*cos(a),214*sin(a),wheel+k*cos(a),k*sin(a),i%6?steel:foil,i%6?2:4)
  }
  dot(wheel,0,184,linear(-380,-184,-20,184,'#79949b',edge,'#44636d'));
  dot(wheel,0,178,night);dot(wheel,0,169,radial(wheel-58,-80,260,'#39515b','#112833'));
  for(let i=0;i<6;i++){
    let a=angle+i*PI/3;
    dot(wheel+97*cos(a),97*sin(a)+3,31,'#567077');
    dot(wheel+97*cos(a),97*sin(a),31,night);
  }
  oval(wheel,0,r,r,'#eaf2dc7f',2);
  for(let i=0;i<=30;i++){
    const a=mid-r+i*r/15;
    line(a,128,a,i%5?138:151,i%5?steel:ivory,2)
  }
  for(let j of [-1,1]){
    rect(-12,87*j-8,407,16,steel);
    rect(-12,87*j-8,407,4,foil);
    for(let i of [0,1])dot(6+i*372,87*j,4,night)
  }
  // Force path. The piston is drawn behind both connecting-rod bearings.
  rect(pin-52,-75,104,150,linear(0,-75,0,75,'#7d9d9d','#feedd0','#a5b1a7','#527079'));
  for(let i=0;i<3;i++)rect(pin+24+i*8,-75,4,150,edge);
  for(let [a,b,d,col] of [[0,5,46,night],[0,0,42,'#bf6936'],[0,-4,31,gold]]){
    c.lineCap='round';line(wheel,b,x,y+b,col,d);
  }
  etch(wheel,0,32);
  line(x,y+6,pin,6,night,43);
  line(x,y,pin,0,foil,39);line(x,y,pin,0,steel,23);line(x,y-3,pin,-3,'#b9cfca',7);
  for(let [a,b] of [[x,y],[pin,0]]){dot(a,b,35,steel);etch(a,b,28)}
  if(s.stage==='trace'){
    // Position vs time over one revolution. The rightmost sample is current.
    const px=425,low=252,high=472;
    for(let j=0;j<3;j++)line(-px,low+110*j,px,low+110*j,steel,1.5);
    const trace=q=>[px*(2*q-1),high-(high-low)*((linkageAt(clock-3+3*q).pin-mid)/r+1)*.5];
    c.beginPath();
    for(let i=0;i<=126;i++){const pt=trace(i/126);if(!i)c.moveTo(...pt);else c.lineTo(...pt)}
    c.lineWidth=7;c.strokeStyle=gold;c.stroke();
    dot(...trace(1),12,ivory);dot(...trace(1),6,gold);
    text('POSITION / LAST 3 s',6,207,408,32,ivory,700,'left','monospace');
  }else if(s.stage==='stroke'){
    for(let x0 of [mid-r,mid+r])line(x0,161,x0,287,tint,3);
    line(mid-r,248,mid+r,248,gold,5);
    for(let j of [-1,1])for(let k of [-1,1])line(mid+r*j,248,mid+(r-26)*j,248+12*k,gold,5)
    text('2 × RADIUS',mid,328,433,42,ivory,700,'center','monospace');
    line(pin,81,pin,129,gold,6)
  }else{
    for(let i=1;i<=28;i++){
      const a=angle-.04*i;
      dot(wheel+228*cos(a),228*sin(a),9*(1-i/32),gold)
    }
    text('TURN',wheel,324,325,46,ivory,700,'center','monospace');
    text('SLIDE',mid,324,325,46,ivory,700,'center','monospace');
    line(pin,86,pin,201,gold,4);dot(pin,201,10,gold)
  }
  c.restore()
}

// Dispatch desk. All measurements are in the same 1000-unit artboard as the other modes.
function dispatch(c,P,s,u,t,pal){
  const {text,rect,dot,line,oval,linear}=P;
  const [bg,ink,accent,dim,plate]=pal;
  const paper='#fff9e8',pine='#103d35',red='#bc3d21',olive='#d3ea6b',dust='#e2dac4';
  const type=(label,x,y,width,sz,col=pine,align='left')=>text(label,x,y,width,sz,col,800,align);
  function slip(x,y,angle,w,h,fn){
    c.save();c.translate(x,y);c.rotate(angle);
    for(let i=14;i>0;i-=2)rect(-w/2+3,-h/2+i,w,h,'rgba(8,28,17,.04)');
    rect(-w/2,-h/2,w,h,linear(0,-h/2,0,h/2,paper,'#f5efd9',paper));
    for(let i=0;i<2;i++)dot((i-.5)*w,0,15,bg);
    fn();c.restore()
  }
  function check(x,y,k,col){
    line(x,y,x+24*limit(k*2),y+20*limit(k*2),col,11);
    if(k>.5)line(x+24,y+20,x+24+42*(k*2-1),y+20-51*(k*2-1),col,11)
  }
  function stamp(word,when){
    const k=t-when;if(k<0)return;
    const z=1+.28*(1-arrive(k/.15))-.06*sin(PI*limit(k/.22));
    c.save();c.translate(30,238);c.rotate(-.1);c.scale(z,z);
    c.fillStyle=red;c.fillRect(-300,-119,600,238);
    c.strokeStyle=paper;c.lineWidth=5;c.strokeRect(-285,-105,570,210);
    type(word,0,3,517,158,paper,'center');
    const rnd=rng(915);for(let j=0;j<265;j++)rect(-295+rnd()*582,-117+rnd()*231,1+6*rnd(),1.4,'rgba(255,251,234,.42)');
    c.restore()
  }
  c.lineCap='round';
  if(s.panel==='queue'||s.panel==='check'){
    const final=s.panel==='check';
    s.rows.forEach(([a,b],i)=>{
      let k=arrive((t-.16*i+.1)/.66),y=(i-1)*250;
      slip((1-k)*(i===1?-115:115)+4*sin(t*1.5+i),y,(i-1)*.025+.004*sin(t+i),850,214,()=>{
        rect(-404,-89,116,178,final?pine:i?dust:olive);
        type(final?'0'+(i+1):'ABC'[i],-346,0,96,final?50:76,final?paper:pine,'center');
        type(a,-245,-30,608,54);
        type(b,-244,39,595,37,red);
        for(let j=-9;j<=9;j++)rect(-270,j*11,2,5,pine);
      })
    });
  }else if(s.panel==='ticket'){
    const z=.84+.16*arrive(t/.7)+.027*u;
    c.scale(z,z);
    slip(0,0,-.036+.018*u,800,650,()=>{
      rect(-368,-287,736,102,pine);
      type(s.code,-339,-234,350,65,paper);
      type('REVIEW',330,-234,271,37,olive,'right');
      s.rows.forEach(([a,b],i)=>{
        const y=-84+155*i;
        type(a.toUpperCase(),-330,y,300,34);
        type(b,12,y,311,53);
        line(-330,y+70,330,y+70,'#b7b29c',2);
        const k=smooth((t-.58-i*.76)/.42);
        if(k>0)oval(156,y,177,58,red,9,3.3,3.3+k*6.25)
      });
      for(let j=0;j<86;j++)rect(-328+j*5.2,196,1+(7*j)%4,61,pine);
      type('01 / 03',331,227,196,41,pine,'right')
    });
  }else if(s.panel==='week'){
    slip(0,0,.027-.03*u,824,724,()=>{
      rect(-412,-362,824,159,red);
      for(let i=0;i<12;i++){dot(-353+i*64,-325,13,pine);rect(-358+i*64,-406,10,86,'#a0a79b')}
      type(s.code,0,-257,696,54,paper,'center');
      s.rows.forEach(([day,slot],i)=>{
        let y=-136+105*i,k=arrive((t-.4-i*.28)/.28);
        type(day,-328,y,167,42);
        rect(-109,y-36,450,73,dust);rect(-109,y-36,k*450,73,pine);
        if(k>.85)type(slot,111,y,390,40,paper,'center')
      });
    });
  }else{
    slip(0,-22,-.03+.025*u,805,624,()=>{
      type(s.code,-333,-220,640,55);line(-335,-163,330,-163,pine,4);
      s.rows.forEach(([a,b],i)=>{
        type(a,-335,-88+97*i,370,46);
        type(b,323,-88+97*i,250,45,i?red:pine,'right');
      });
      check(-10,-81,arrive((t-.22)/.45),pine)
    });
    stamp(s.word,1.26)
  }
}

function art(c,P,p,s,u,t,clock,pal,images){
  const {rect,line,oval,dot,text,radial,linear}=P;
  const [bg,ink,hot,dim,plate]=pal;
  const random=rng(p.seed+s.i*331);
  c.save();
  if(s.mode==='dispatch')dispatch(c,P,s,u,t,pal);
  else if(s.mode==='linkage')linkage(c,P,s,clock,t);
  else if(s.mode==='platform'||s.mode==='evidence')night(c,P,s,u,t,clock);
  else if(s.mode==='planet'){
    c.rotate(-.285+.045*u);
    const z=.93+.12*smooth(u);c.scale(z,z);
    dot(0,0,500,radial(0,0,500,'#4575aa55','#284d8928','#28507900'));
    const rings=front=>{
      const r=rng(p.seed+1);
      for(let j=0;j<155;j++){
        let radius=306+j*1.32;
        if((j>83&&j<96)||(j>131&&j<135))continue;
        c.globalAlpha=(.22+.65*r())*(front?1:.73);
        oval(0,0,radius,radius*.236,j<35?'#807e87':j<87?'#e9c3a1':'#e4d7c8',1+r()*1.55,front?0:PI,front?PI:TAU);
      }
      c.globalAlpha=1;
    };
    rings(false);
    const R=241;
    c.save();dot(0,0,R,'#e8bc8c');c.clip();
    rect(-R,-R,2*R,2*R,linear(0,-R,0,R,'#7996af','#f9dfbd','#c98653','#f3c185','#725c64'));
    for(let j=-R;j<R;j+=1.4){
      const a=sin(j*.055)+.53*sin(.17*j)+.3*sin(j*.52);
      c.globalAlpha=.03+.12*random()+.12*Math.abs(a);
      c.strokeStyle=a>0?'#ffe2b9':'#8b3e2d';c.lineWidth=1.2+random()*3;
      c.beginPath();c.moveTo(-R,j);
      c.bezierCurveTo(-120,j+58+sin(clock*.9+j*.08)*3,120,j+58,R,j);c.stroke();
    }
    c.globalAlpha=1;
    rect(-R,-R,2*R,2*R,radial(-156,-155,425,'#fff4ca5e','#ffc98706','#371c2554','#0b1020f7','#090e1cff'));
    oval(0,0,R-1,R-1,linear(-170,-200,100,160,'#fff8e2','#ead5c83f','#abc9f629'),3);
    c.restore();rings(true);
    for(let i=0;i<4;i++){
      const a=clock*.17+i*1.34+.27,x=470*cos(a),y=145*sin(a);
      if(sin(a)>0||Math.hypot(x,y)>260)dot(x,y,4+i,radial(x-3,y-3,9+i,'#fff4db','#978b82','#25253a'));
    }
  } else if(s.mode==='debris'){
    c.rotate(-.38);
    for(let i=0;i<740;i++){
      const side=random(),r=1.1+side**6*18;
      const first=random()*1340,yy=(random()-.5)*565;
      const x=(first+t*(17+87*side))%1340-670;
      const y=yy+sin(x/310)*22;
      if(Math.abs(yy+48)<19||Math.abs(yy-135)<7)continue;
      c.globalAlpha=limit((655-Math.abs(x))/90)*(.45+side*.55);
      if(r<4){dot(x,y,r,dim);continue}
      c.save();c.translate(x,y);c.rotate(i+t*.2);
      c.fillStyle=linear(-r,-r,r,r,'#ffffff','#95b6c4','#2e3444','#121926');
      c.beginPath();
      for(let k=0;k<7;k++){
        let a=k*TAU/7,b=r*(.8+.35*random());
        if(k)c.lineTo(b*cos(a),b*sin(a));else c.moveTo(b*cos(a),b*sin(a));
      }
      c.closePath();c.fill();c.restore();
    }
  } else if(s.mode==='orbits'){
    const k=1.7;
    for(let j=0;j<7;j++){
      const r=134+j*47, a=t*k*(134/r)**1.5-.4;
      oval(0,0,r,r,dim+'50',2);
      for(let h=0;h<44;h++){
        c.globalAlpha=(1-h/44)*.87;
        dot(r*cos(a-h*.014),r*sin(a-h*.014),4,j===0?hot:dim);
      }
      c.globalAlpha=1;dot(r*cos(a),r*sin(a),j===0?15:10,j===0?hot:ink);
    }
    dot(0,0,88,radial(-35,-42,136,'#fff4c7','#de8752','#473442','#181c28'));
  } else if(s.mode==='lens'){
    const a=arrive(t/1.35)+u*.12;
    dot(0,32,480,radial(0,32,480,'#000000ef','#000000aa','#00000000'));
    dot(0,0,423,linear(-370,-340,290,350,'#ffddbb','#45444a','#111115','#76797e','#151617'));
    dot(0,0,416,'#101014');
    c.save();c.rotate(-1.33+a*1.18);
    for(let i=0;i<216;i++){
      c.rotate(TAU/216);
      line(0,-410,0,i%9?-390:-358,i%9?'#55565e':ink,i%9?2:4);
      if(!(i%27))text(String(i/27+1).padStart(2,'0'),0,-327,85,31,dim,600,'center');
    }
    c.restore();
    dot(0,0,295,linear(-200,-230,210,240,'#dedbd3','#37393f','#0e0f12','#68686a'));
    dot(0,0,286,'#16171c');
    c.save();c.rotate(a*.7);
    for(let i=0;i<100;i++){c.rotate(TAU/100);line(0,-282,0,-261,'#69696e',3)}
    for(let i=0;i<12;i++){
      c.rotate(TAU/12);
      c.fillStyle=linear(-10,-236,80,0,'#747579','#25262e','#131416');
      c.beginPath();c.moveTo(0,-249);c.lineTo(125,-216);c.lineTo(8,0);c.lineTo(-72,-49);c.closePath();c.fill();
    }
    c.restore();
    const rr=70+85*a;
    dot(0,0,rr+8,'#070812');dot(0,0,rr,radial(-rr*.42,-rr*.45,rr*1.6,'#84c7cc','#25434e','#0a0b16','#331f40','#090b15'));
    oval(0,0,rr*.77,rr*.77,'#f6e8ec62',4,PI,PI*1.52);
    dot(-rr*.45,-rr*.42,rr*.14,'#fffee995');
    dot(0,-456,12,hot);
    line(0,-430,0,-372,hot,7);
  } else if(s.mode==='wave'){
    for(let j=0;j<68;j++){
      const z=j/67;
      c.beginPath();
      for(let x=-488;x<=488;x+=4){
        const v=x/490, env=(1-v*v)**2;
        const y=(z-.5)*438+env*(sin(v*5+clock*1.73+z*5)*101+cos(v*8-clock*1.3+z*5)*57);
        if(x===-488)c.moveTo(x,y);else c.lineTo(x,y)
      }
      c.lineWidth=j%11?2:4;c.strokeStyle=j%11?dim:hot;c.globalAlpha=.35+.6*z;c.stroke();
    }
  } else if(s.mode==='tiles'||s.mode==='bars'){
    const bars=s.mode==='bars',rows=s.rows,step=rows.length===4?190:214;
    const max=bars?Math.max(...rows.map(r=>r[1])):1;
    for(const [i,[label,value]] of rows.entries()){
      const y=(i-(rows.length-1)*.5)*step;
      const focus=i===s.select;
      const q=arrive((t-i*.095)/.78);
      if(bars){
        text(label,-446,y-41,608,57,ink,600);
        text(String(value),446,y-41,250,64,focus?hot:ink,700,'right');
        rect(-446,y+16,892,40,plate);rect(-446,y+16,892*q*value/max,40,focus?hot:dim);
      } else {
        c.save();c.translate(44*(1-q),y);c.rotate((i%2?1:-1)*.016*(1-q));
        rect(-453,-80,900,170,focus?hot:plate);
        rect(-453,-80,9,170,focus?ink:dim);
        text(label,-407,-28,800,57,focus?bg:ink,700);
        text(value,-405,36,800,40,focus?bg:dim,500);
        c.restore()
      }
    }
  } else if(s.mode==='race'){
    const k=limit(t/2.4);
    [k,smooth(k),arrive(k)].forEach((v,i)=>{
      const y=(i-1)*245;
      text(['Linear','Ease in / out','Ease out'][i],-420,y-70,670,50,ink);
      line(-420,y,420,y,dim,3);
      for(let j=0;j<=10;j++)dot(-420+84*j,y,5,dim);
      dot(-420+840*v,y,32,i===1?hot:ink);
    });
  } else if(s.mode==='type'){
    const word=s.word||String(s.i+1).padStart(2,'0');
    const k=arrive(t/.7);
    for(let i=-1;i<=1;i++){
      c.globalAlpha=i?.16:1;text(String(word),0,i*(212+42*k),938,210,i?dim:hot,800,'center');
    }
  } else if(s.mode==='poster'){
    const im=images[s.file];check(im,'Missing approved local image '+s.file);
    const k=Math.min(905/im.width,780/im.height);
    c.drawImage(im,-im.width*k/2,-im.height*k/2,im.width*k,im.height*k);
  }
  c.restore();
}

function lines(c,str,max,size,font){
  c.font='500 '+size+'px '+font;
  const a=[''];
  for(const w of str.trim().split(/\s+/)){
    let i=a.length-1,v=a[i]?a[i]+' '+w:w;
    if(a[i]&&c.measureText(v).width>max)a.push(w);else a[i]=v;
  }
  return a;
}
// High crossing. The environment, snow and carriage each have independent clocks.
const crossingOptions={light:['blue','sunset'],weather:['snow','clear'],wind:['breeze','gust'],rig:['track','locked']};
function crossingPose(s,u,t,W,H){
  // A convex track in image space. The hanger pivots on the roller at the cable tangent.
  const span=W*(W>H?.305:.215),k=Math.min(W,H)/1080;
  const x=span*(2*u-1),y=H*.32-x*.123+x*x*.000115;
  const travel=s.rig==='track'?smooth(u):0;
  const gust=s.wind==='gust'?1:.18;
  return {span,k,x,y,tangent:Math.atan(-.123+.00023*x),roll:gust*(.085*sin(2.18*t)+.02*sin(4.36*t)),
   pan:s.rig==='track'?-.52*x:0,zoom:1+.25*travel,scale:k*(.78+.39*u)};
}
function crossing(c,P,p,s,u,t,W,H){
  const {rect,dot,oval,line,linear,radial}=P, A=crossingPose(s,u,t,W,H);
  const warm=s.light==='sunset',cold='#0a1b33',pine='#08182c',snow='#ffebcc';
  const poly=(color,...pts)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill()};
  const {x,y,pan,zoom}=A, sky=warm?['#373f76','#ca6b6e','#ffc477','#ffdd9d']:['#09132f','#23476b','#4b8da2','#9ae1d9'];
  rect(0,0,W,H,linear(0,0,0,H*.61,...sky));
  const stars=rng(p.seed),clouds=rng(p.seed+167),houses=rng(p.seed+44);
  for(let j=0;j<84;j++){
    let X=stars()*W,Y=stars()*H*.48;
    c.globalAlpha=(warm?.1:.55)*(.7+.28*sin(t*1.7+j));
    dot(X,Y,.55+stars()*1.65,'#fce8bf')
  }
  c.globalAlpha=1;
  const mx=W*.742+pan*.05,my=H*.145,mc=warm?'#ffd493':'#c0e4e8';
  dot(mx,my,283,radial(mx,my,283,mc+'55',mc+'00'));
  dot(mx,my,66,mc);
  for(let j=0;j<22;j++){
    const X=clouds()*W+pan*.14+6*t,Y=H*(.1+clouds()*.41);
    oval(X,Y,60+clouds()*160,2+clouds()*7,warm?'#ffd09638':'#bee7e51d')
  }
  // Ridgelines share the same seed in every treatment. Catch light on the left faces.
  function ridge(n,base,h,col,light){
    const r=rng(p.seed+55*n), pts=[],faces=[];
    for(let j=-7;j<=7;j++){
      let X=W/2+j*245+pan*n*.12;
      let Y=H*base-h*(.16+r()*.74)+34*sin(j*.9+n);
      let valley=[X-123,Y+h*(.45+r()*.32)];
      pts.push(valley,[X-61,Y+53],[X-29,Y+42],[X,Y],[X+32,Y+24],[X+47,Y+24]);
      faces.push([[X,Y],[X-29,Y+42],[X-61,Y+53],valley,[X-29,Y+94],[X-49,Y+119],[X-2,Y+58],[X-13,Y+59]])
    }
    poly(col,...pts,[W+800,H],[-800,H]);if(light)for(let q of faces)poly(light,...q)
  }
  ridge(1,.54,205,warm?'#a25161':'#426187',warm?'#ffbb8d':'#9ab6cb');
  ridge(2,.675,277,warm?'#623553':'#263e62',warm?'#b26978':'#637e9a');
  ridge(3,.745,158,warm?'#382743':'#142c4d',null);
  const shore=H*.742;
  rect(0,shore,W,H-shore,linear(0,shore,0,H,warm?'#ba6466':'#427088','#10223e','#0b152b'));
  for(let j=0;j<72;j++){
    const X=houses()*W+pan*.22,Y=shore+houses()*(H-shore);
    line(X,Y,X+houses()*100+12*sin(t+j),Y,'#fff5df26',1+2*houses())
  }
  for(let j=0;j<39;j++){
    let X=W/2+(houses()-.5)*(W+280)+pan*.32,Y=shore-10-houses()**2*48;
    const a=5+houses()*10;
    rect(X-a,Y,2*a,shore-Y,'#112038');poly(cold,[X-a-3,Y],[X,Y-a],[X+a+3,Y]);
    if(j%3!==0){
      rect(X-.52*a,Y+3,3,5,'#ffa152');rect(X+.3*a,Y+3,3,5,snow);
      for(let l=0;l<7;l++){const R=X+3*sin(t+l*4+j),S=shore+6+l*7;line(R-3-l,S,R+3+l,S,'#ffca7780',2.9-l*.25)}
    }
  }
  // Track and moving cabin in the same coordinate system.
  c.save();c.translate(W/2+pan*zoom,H*.46);c.scale(zoom,zoom);c.translate(0,-H*.46);
  for(let d of [-11,0]){
    c.beginPath();for(let i=-15;i<=15;i++){
      const X=i*105,Y=H*.32-X*.123+X*X*.000115+d;
      if(i===-15)c.moveTo(X,Y);else c.lineTo(X,Y)
    }
    c.strokeStyle=pine;c.lineWidth=d?3:5;c.stroke()
  }
  c.translate(x,y);
  c.save();c.rotate(A.tangent);rect(-44,-2,88,12,cold);
  for(let j of [-31,31]){dot(j,-4,10,pine);dot(j,-4,4,'#63829a')}
  c.restore();
  c.rotate(A.roll);c.scale(A.scale,A.scale);
  line(0,3,-36,92,pine,14);line(-36,92,-36,132,pine,14);line(-35,89,1,128,cold,8);
  line(-5,6,-40,92,'#7e8c93',2);dot(-36,90,8,'#d79149');dot(-36,90,4,pine);
  // Lower lip, split fascia, stepped roof and glazed windows.
  poly(pine,[-168,139],[-110,116],[117,116],[170,142],[158,324],[92,350],[-119,345],[-165,312]);
  poly('#a12b31',[-164,154],[82,165],[77,337],[-155,316]);
  poly('#681d32',[83,165],[165,148],[153,314],[77,337]);
  poly('#f15032',[-162,254],[79,262],[77,321],[-156,304]);
  poly('#b12b27',[79,262],[161,248],[154,300],[77,321]);
  const gold=linear(0,154,0,263,'#ff9647','#ffdf99','#ffc55e');
  for(let i=0;i<4;i++){
    let a=-153+58*i,b=154+2.8*i;
    poly(gold,[a,b+12],[a+49,b+14],[a+49,b+91],[a+4,b+90]);
    poly('#fff4bb69',[a+5,b+12],[a+18,b+13],[a+36,b+90],[a+24,b+90])
  }
  poly('#ffab52',[93,174],[156,159],[151,235],[90,250]);
  line(127,165,122,243,cold,5);
  for(let [X,Y] of [[-125,218],[-71,223],[42,220],[111,213]]){
    dot(X,Y,11,cold);oval(X,Y+20,15,12,cold);line(X-4,Y+7,X+3,Y+15,cold,11)
  }
  line(-160,247,80,256,pine,9);line(80,256,160,241,pine,9);
  line(-161,265,78,275,snow,4);line(78,275,158,258,'#e5a050',4);
  line(-157,309,77,326,'#712235',3);line(-44,157,-40,322,pine,4);
  poly('#23354b',[-175,132],[-103,111],[117,111],[174,133],[173,148],[82,167],[-174,152]);
  poly(warm?'#ffcf9a':'#d5e3e6',[-177,132],[-104,108],[117,108],[174,131],[82,149]);
  line(-175,132,82,148,'#f0edf1',6);
  for(let X of [100,138]){let Y=X===100?295:285;dot(X,Y,40,radial(X,Y,40,'#ffca51aa','#ffb34000'));dot(X,Y,8,'#fff3c3')}
  c.restore();
  // Frame with two parallax layers. The centre stays open.
  for(let layer=0;layer<2;layer++){
    const tr=rng(p.seed+26+layer);
    for(let i=-17;i<18;i++){
      let X=W/2+i*91+pan*(1.1+.54*layer),d=Math.abs(X/W-.5);
      const top=H*(.94+layer*.12-d*d*.68)-tr()*111;
      let col=layer?pine:'#12253c',w=51+tr()*41;
      rect(X-4,top+17,8,H,col);
      for(let n=1;n<=5;n++){
        const Y=top+(n-1)*61,half=w*n*.29;
        poly(col,[X,Y],[X-half,Y+128],[X,Y+110],[X+half,Y+128])
      }
    }
  }
  if(s.weather==='snow'){
    const flake=rng(p.seed+50),wrap=(x,w)=>x-w*Math.floor(x/w);
    for(let j=0;j<225;j++){
      const z=.35+flake()**3,drift=s.wind==='gust'?121:25;
      const X=wrap(flake()*W+z*(drift*t+pan*1.1)+11*sin(j+t*1.6),W);
      const Y=wrap(flake()*H+t*128*z,H);
      dot(X,Y,2.8*z,j%4?'#ecfaff8a':'#fff5ddba')
    }
  }
}

// Story stages. Each beat is seekable, including wind, paw contact and trailing sparks.
const beats={
  post:['harbour','chart','dive','bloom','eye','deliver','reveal','reply'],
  alpine:['fall','wake','chase','vault','lost','touch','rise','return'],
  courier:['drive','route','time','brake','call','park']
};
function stage(c,P){
  const poly=(col,...pts)=>{
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);
    c.closePath();c.fillStyle=col;c.fill()
  };
  // Each segment is an endpoint or a cubic with both control points.
  function path(col,start,...segs){
    c.beginPath();c.moveTo(...start);
    for(const a of segs)a.length===2?c.lineTo(...a):c.bezierCurveTo(...a);
    c.fillStyle=col;c.fill()
  }
  function curve(col,w,x,y,...rest){
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(...rest);
    c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  function place(x,y,z,a,fn){c.save();c.translate(x,y);c.rotate(a);c.scale(z,z);fn();c.restore()}
  function glow(x,y,r,color){P.dot(x,y,r,P.radial(x,y,r,color+'ae',color+'32',color+'00'))}
  function kite(x,y,r,col,wide=.72){poly(col,x,y-r,x+r*.17,y-r*.16,x+r*wide,y,x+r*.17,y+r*.15,x,y+r,x-r*.17,y+r*.15,x-r*wide,y,x-r*.17,y-r*.16)}
  return {poly,path,curve,place,glow,kite}
}
// Whale Mail. A shared world with independently staged landscape and portrait shots.
// All movement is sampled directly from the project clock, including the bubble trails.
function post(c,P,p,s,u,t,clock,W,H){
  const {rect,line,oval,dot,linear,radial}=P,{poly,curve,path,place,glow,kite}=stage(c,P);
  const K=s.beat,T=clock,V=H>W*1.1,F=W>H,ink='#10213d',sea='#054365',cream='#fff0cb',amber='#ffbf48',peach='#ff6146',mint='#82f4df',cold='#55d7c7';
  const S=(a,b)=>smooth((u-a)/(b-a)),drift=sin(T*2.2),bob=H*.013*drift;
  const run=(x,w)=>((x%w)+w)%w;
  const close=(x,t0,r=.052)=>smooth((Math.abs(x-t0)-.009)/r);
  const hull=s.hull||'#fb462d',route=s.route||[[.15,.33],[.29,.66],[.61,.35],[.82,.59]];
  c.lineCap='round';c.lineJoin='round';
  function heart(x,y,r,color){
    place(x,y,r,0,()=>path(color,[0,.98],[-.12,.85,-1,.29,-1,-.33],[-1,-.91,-.38,-1.14,0,-.54],[.41,-1.16,1,-.88,1,-.33],[1,.26,.32,.6,0,.98]))
  }
  function envelope(x,y,z,a){
    place(x,y,z,a,()=>{
      rect(-64,-41,128,86,'#15253e49');rect(-65,-44,130,84,cream);
      poly('#ffd084',-65,40,0,-10,65,40);poly('#ec984e',-65,-44,65,-44,0,9);
      poly('#fff9e1',-65,-44,65,-44,0,4);line(-61,-40,-53,-40,hull,4);line(-47,-40,-39,-40,hull,4);
      dot(0,4,17,'#9d2942');dot(0,2,16,hull);heart(0,2,9,cream);
    })
  }
  function bubble(x,y,r,alpha=1){
    c.save();c.globalAlpha*=alpha;dot(x,y,r,'#a8f6ff17');
    oval(x,y,r,r,'#a1f5ecad',Math.max(1,r*.082),.64,5.2);oval(x,y,r*.74,r*.74,'#f2ffffce',r*.17,3.78,4.74);
    dot(x+r*.42,y+r*.5,r*.16,'#a5fff16b');c.restore()
  }
  function body(x,y,z,angle,lid=1,gaze=0,carry=true,lit=false){
    place(x,y,z,angle,()=>{
      if(lit){
        c.save();c.globalCompositeOperation='screen';
        poly(linear(228,0,860,0,'#ffe7a580','#91ead825','#7dfff100'),208,-15,880,-222,880,225,208,22);c.restore()
      }
      for(let i=0;i<4;i++){
        const a=14*T+i*PI/2;
        oval(-264+8*cos(a),53*sin(a),12,6+40*Math.abs(sin(a)),sin(a)>.1?amber:'#e67e32')
      }
      rect(-260,-16,100,32,ink);rect(-258,-13,67,13,'#44648a');oval(-265,0,14,23,amber);
      for(let d of [-1,1]){c.save();c.scale(1,d);
        path('#b53434',[-116,39],[-205,82,-251,145,-206,146],[-165,145,-132,105,-84,77]);
        path('#ff9740',[-117,39],[-196,77,-249,139,-205,138],[-179,135,-127,80,-117,39]);c.restore()}
      place(-36,-111,1,.045*sin(3*T),()=>{
        rect(-14,-74,28,60,ink);rect(-9,-67,17,51,amber);
        rect(-22,-94,57,43,ink);oval(-19,-72,14,21,ink);
        oval(32,-72,13,23,'#da8934');oval(37,-73,10,20,'#ffed8a');glow(40,-73,43,'#ffe05d');
        rect(-51,-25,102,39,ink);oval(0,-26,51,12,amber);rect(-55,-13,110,7,amber);
      });
      oval(0,0,220,135,'#491d3c');
      oval(0,-4,217,131,linear(0,-134,0,130,'#ffc144',hull,hull,'#a41f41','#742642'));
      path(ink,[-189,56],[-116,159,108,168,188,58],[101,100,-107,106,-189,56]);
      curve('#ffbf50',7,-195,52,-112,89,101,105,193,54);
      curve('#fff4be',7,-156,-83,-119,-108,-80,-119,-40,-121);
      for(let i=0;i<11;i++){let xx=(i-5)*30;dot(xx,102-xx*xx*.00132,3.4,'#fdb84f')}
      path('#94233f',[-93,41],[-241,36,-207,110,-138,86],[-94,67,-82,56,-93,41]);
      path('#ffae43',[-91,36],[-236,27,-210,97,-143,78],[-107,65,-82,46,-91,36]);
      for(let j=0;j<3;j++){oval(-173+j*16,-16,5,21,'#882641');line(-170+j*16,-30,-170+j*16,-8,'#c22c37',3)}
      if(carry)envelope(-78,-21,.76,-.055);
      rect(194,-35,27,70,ink);oval(220,0,13,36,amber);oval(226,0,11,26,'#fff5c5');
      glow(231,0,lit?97:45,'#ffca57');
      const eyeX=73;
      for(let [x0,y0,r,col] of [[0,2,101,'#882336'],[0,-8,100,ink],[0,-9,93,linear(0,-105,0,100,'#fff395','#ffc447','#c16323','#fff4aa')],[0,-9,73,ink],[0,-9,67,linear(0,-75,0,62,'#127287','#50dcd6','#88ffcf')]])dot(eyeX+x0,y0,r,col);
      for(let i=0;i<10;i++){let a=i*TAU/10;dot(eyeX+83*cos(a),-9+83*sin(a),4.3,'#97422c');dot(eyeX+83*cos(a),-10+83*sin(a),2.7,'#fff3b1')}
      c.save();c.translate(eyeX,-9);c.beginPath();c.ellipse(0,0,66,66,0,0,TAU);c.clip();
      dot(11+gaze*7,4+gaze*16,51,ink);dot(0,-20+gaze*14,14,'#fffcea');dot(23,-4+gaze*14,6,mint);
      oval(-21,-25,31,29,'#c3f3ff24');
      curve('#fff7cfac',4,-48,-25,-42,-45,-24,-53,-10,-54);
      if(lid<1){rect(-72,-71,144,72-72*lid,'#3a7481');rect(-72,72*lid,144,73,'#154157');line(-69,-71*lid,69,-71*lid,ink,6)}
      c.restore()
    })
  }
  function tower(x,y,z){
    place(x,y,z,0,()=>{
      poly('#162745',-146,6,-95,-42,-44,-52,2,-51,74,-30,121,6);
      poly('#cc5b48',-39,-45,-22,-183,21,-183,39,-45);
      poly(cream,-32,-91,-26,-137,26,-137,32,-91);
      poly('#151c3e56',0,-183,21,-183,39,-45,3,-45);
      rect(-9,-78,19,34,ink);rect(-32,-194,64,15,ink);rect(-17,-228,34,34,'#ffeb88');
      poly(ink,-31,-227,0,-254,31,-227);line(0,-252,0,-277,ink,5);
      glow(0,-210,81,'#ffedac');dot(0,-210,9,'#fffbd6');
      for(let k of [-1,1])line(19*k,-227,k*19,-191,ink,5)
    })
  }
  function shore(y,final){
    rect(0,0,W,H,linear(0,0,0,y,'#313265','#9f5376','#ff8665','#ffb663','#ffe8a5'));
    const sunX=W*(final?.37:.7)-u*44,sunY=y-(V?210:147);
    glow(sunX,sunY,562,'#ffc366');dot(sunX,sunY,V?182:199,'#ffe5a3');
    const R=rng(p.seed+5);
    for(let i=0;i<38;i++){let x=run(R()*W+24*t,W+300)-150,yy=R()*y;oval(x,yy,25+R()*206,R()*11+2,'#ffe7aa3e')}
    for(let i=0;i<2;i++){
      let base=i?'#633a6066':'#b9596080';c.beginPath();c.moveTo(0,y+2);
      for(let j=0;j<25;j++){let x=j*W/24;c.lineTo(x,y-(30+R()*90)*(1+.68*cos(TAU*j/24+i)))}
      c.lineTo(W,y+10);c.lineTo(0,y+10);c.fillStyle=base;c.fill()
    }
    const x=(final?.825:.165)*W-26*u;
    tower(x,y,V?1.07:.95);
    for(let j=0;j<6;j++){
      const q=j*173;
      place(run(W*.15+q+54*t,W+130)-62,y-280-68*cos(j*5)-32*j,.65+.32*sin(j),-.16,()=>{
        for(let k of [-1,1])curve('#672e4c',4,0,0,k*10,-12,k*22,-19,k*36,-11+14*sin(4*T+j))
      })
    }
    rect(0,y,W,H,linear(0,y,0,y+H*.45,'#168c9d','#095d7b','#0a254d'));
    for(let j=0;j<85;j++){
      let d=R(),xx=sunX+(R()-.5)*(100+490*d);oval(xx+sin(5*T+j)*26,y+4+d*H*.31,8+R()*93,1+R()*5,'#fbd48c5c')
    }
  }
  function waves(y,h,col,edge,freq){
    c.beginPath();c.moveTo(-22,H+100);
    for(let i=-22;i<=W+32;i+=12)c.lineTo(i,y+h*(sin(i*.014+freq*T)+.5*cos(i*.032+2.96*T)));
    c.lineTo(W+32,H+100);c.closePath();c.fillStyle=col;c.fill();c.lineWidth=7;c.strokeStyle=edge;c.stroke()
  }
  function water(){
    const r=rng(p.seed+9);
    rect(0,0,W,H,linear(0,0,0,H,K==='eye'?'#105a72':'#17aeb2','#0d678b','#103363','#081338'));
    for(let j=0;j<12;j++){
      const x=r()*W*1.5+50*sin(T*.3+j),d=20+r()*140;
      poly(linear(0,0,0,H,'#94ffe93b','#68ffeb0d','#8cddff00'),x,0,x+d,0,x+d-H*.25,H,x-H*.51,H)
    }
    for(let j=0;j<132;j++){
      let x=run(r()*W*1.2-40*(1+r())*T,W*1.2)-30,y=run(r()*H-T*(10+42*r()),H+12);
      dot(x,y,1+2.7*r(),'#b9ffff59')
    }
  }
  function reef(layer,travel){
    const r=rng(p.seed+layer*45),color=['#0b496488','#0c2c50','#050f2a'][layer],step=205+layer*57;
    for(let j=-1;j<14;j++){
      const x=run(j*step-travel*(1+layer*2),step*15)-250;
      const y=H*([.68,.866,.994][layer])-r()*H*(.22-.07*layer),width=step*(.65+r()*.58);
      poly(color,x-width,H+10,x-width*.61,y+45,x+8,y,x+width*.72,y+68,x+width,H+10);
      if(layer===0)continue;
      for(let d=-2;d<3;d++){
        const h=(56+r()*196)*(1+layer*.07)*(V?1.46:1),a=sin(1.4*T+j+d)*46+d*35,b=x+d*29;
        const co=layer===1?'#0a3654':'#081833';
        const w=r()*19+5;
        const sway=24*sin(T*.95+d+j);
        path(co,[b-w,H+5],[b-w,y+15],[b+54+sway-w,y-h*.43,b-63-w,y-h*.61,b+a,y-h],[b-25+w,y-h*.64,b+60+w+sway,y-h*.45,b+w,y+14],[b+w,H+5]);
        if(d===1||d===-2)for(let n=0;n<4;n++){
          const ny=y-h*(.07+n*.13),nx=b+w+11+12*sin(n+j),g=(n%2?1:-1);
          place(nx,ny,.74+r()*.54,g*.85,()=>oval(0,-15,7,25,layer===1?'#146080':'#0c2444'))
        }
      }
    }
  }
  function jelly(x,y,z,i){
    place(x,y,z,.09*sin(T+i),()=>{
      glow(0,0,206,i%2?'#16f7f2':'#ff70a5');
      const m=sin(3*T+i);
      for(let j=-3;j<=3;j++){
        let w=24*sin(3*T+j+i);
        curve(j%2?'#ffb1d694':'#9dfff9b5',j%2?5:3,j*21,12,j*12+w,62,j*29-w,126,j*17+w,182+40*sin(j*7+i)+14*m)
      }
      c.scale(1+.08*m,1-.09*m);
      const top=i%2?'#91ffed':'#ffc6b2';
      path(linear(0,-76,0,27,top,i%2?'#21e1d69c':'#f855ada8','#f1f9ffb7'),[-101,18],[-91,-122,91,-122,101,18],[58,36,-55,37,-101,18]);
      for(let j=-3;j<=3;j++)curve('#ffffff68',2,0,-86,j*22,-71,j*21,-54,j*32,22);
      oval(0,19,99,15,top,3);
      for(let j=-3;j<=3;j++)dot(j*26,20+cos(j)*6,6,cream)
    })
  }
  function shoal(x,y,scale,n){
    const rand=rng(688);
    for(let i=0;i<n;i++){
      let dx=rand(),dy=rand()-.5,sy=sin(T*3+i);
      place(x+dx*738*scale,y+dy*Math.sin(dx*PI)*326*scale+18*sy,scale*(rand()*.9+.42),-.17+.18*sy,()=>{
        const k=i%6?mint:amber;
        poly(k,20,0,37,-12+sy*6,37,12+sy*6);oval(0,0,23,8,k);dot(-14,-1,2.6,ink)
      })
    }
  }
  function wake(x,y,z,a){
    const r=rng(965);
    place(x,y,z,a,()=>{
      for(let j=0;j<28;j++){
        const k=run(r()+T*(.65+.42*r()),1);
        bubble(-266-k*552,-k*k*221+(r()-.5)*(39+195*k),4+r()*18,sin(k*PI))
      }
    })
  }
  function whale(x,y,z,a,open=1,love=0){
    place(x,y,z,a,()=>{
      const flap=sin(T*2.32),tail=-120-82*flap;
      path('#052440',[862,tail+16],[820,tail-129,845,tail-179,955,tail-218],[915,tail-150,934,tail-88,901,tail-39],[997,tail-131,1055,tail-65,1116,tail-38],[1006,tail-52,978,tail+40,862,tail+16]);
      path('#4bafe1',[901,tail-39],[998,tail-131,1061,tail-63,1116,tail-38],[994,tail-74,955,tail+19,883,tail+11]);
      path(linear(0,-245,0,205,'#83ede3','#268abb','#184888','#222761','#0b2340'),[0,24],
        [-12,-130,103,-219,314,-206],[540,-202,649,-11,890,tail-49],
        [903,tail-4,914,tail+36,871,tail+56],[715,134,257,334,43,115],[18,85,0,65,0,24]);
      path(linear(0,7,150,197,'#ffe5be','#a4ebdd','#3e92bd'),[3,36],[126,50,200,95,318,79],[540,128,711,56,871,tail+48],[687,145,220,331,39,111],[16,81,4,52,3,36]);
      for(let i=0;i<10;i++){
        const q=i/10,x1=22+q*328,x2=86+q*277;
        curve('#26758e89',3,x1,47+37*sin(q*1.7),x1+13,94+68*q,x2-22,124+64*q,x2,142+51*sin(q*2.5))
      }
      curve('#092447',6,6,37,133,53,211,102,311,72);
      curve('#a9fff1',5,37,-95,99,-198,247,-211,337,-201);
      const r=rng(35);
      for(let n=0;n<33;n++)dot(95+r()*371,-133+r()*71,1.4+r()*5,'#8dd3de80');
      place(374,49,1,.18+.15*flap,()=>{
        path('#12285a',[0,0],[78,16,135,142,332,113],[270,228,89,196,0,46]);
        path('#2871a7',[0,0],[98,-6,151,126,332,113],[153,161,49,99,0,8]);
        curve('#80d6d6',3,10,0,98,2,139,117,319,113)
      });
      for(let j=0;j<3;j++)oval(133+12*j,-10+j*2,3.4,6,'#fc9989ac');
      place(211,-11,1,0,()=>{
        if(open>.04){
          c.save();c.scale(1,.03+.97*open);dot(0,0,51,'#1a3770');dot(0,0,44,'#0a1a3c');dot(0,1,39,linear(0,-40,0,40,'#ac532e','#ffdf8b'));
          dot(-6,0,32,'#090e2b');dot(-15,-15,9,'#fffdec');dot(-2,-5,3.6,mint);
          if(love>.01)heart(0,1,22*love,'#ff775d');
          c.restore()
        }
        if(open<.95)curve('#0b183b',8,-49,0,-22,29-77*open,24,29-77*open,50,-3);
        curve('#143979',6,-26,-59-10*open,-6,-71-10*open,19,-77,38,-62)
      })
    })
  }
  function map(){
    const thin='#477574',gold='#f5b742',paper='#ffe9bd';
    rect(0,0,W,H,'#f8dfae');
    const r=rng(p.seed+1);
    function point(d){
      const k=1-d,a=k*k*k,b=3*d*k*k,e=3*d*d*k,f=d*d*d;
      return [0,1].map((v)=>(v?H:W)*(a*route[0][v]+b*route[1][v]+e*route[2][v]+f*route[3][v])+
        (v?.077*H:-.038*W)*sin(d*TAU)*sin(d*PI))
    }
    const w=S(.055,.89),[cx,cy]=point(w),zoom=1.06+.33*(1-sin(w*PI));
    // The camera, drawn route and courier all use one world-space curve.
    c.save();c.translate(W/2,H/2);c.scale(zoom,zoom);c.translate(-W/2-(cx-W/2)*.43,-H/2-(cy-H/2)*.5);
    rect(-W,-H,3*W,3*H,linear(0,0,W,H,'#a3d8b9','#c3e1c9','#85cabd'));
    for(let j=-12;j*30<1.4*H;j++){
      let y=j*30;
      for(let x=-342;x<W+411;x+=132)curve('#155d723a',1.8,x,y,x+60,y-12,x+91,y+12,x+132,y)
    }
    for(let j=-2;j<14;j++){line(j*W/9,-H,j*W/9,2*H,'#235f613d',2);line(-W,j*H/9,2*W,j*H/9,'#235f613d',2)}
    function island(x,y,z,angle){
      place(x,y,z,angle,()=>{
        let dots=[];
        for(let k=0;k<86;k++){
          let a=k*TAU/86,m=1+.11*cos(4*a)+.13*sin(5*a)+.078*sin(9*a)+r()*.039;
          dots.push([257*cos(a)*m,131*sin(a)*m])
        }
        for(let [k,col] of [[1.29,'#679b91'],[1.267,'#acd9be'],[1.18,'#639a90'],[1.158,'#acd9be'],[1.08,thin],[1.056,'#d6dfb5'],[1.01,ink],[.985,paper]]){
          c.beginPath();dots.forEach(([xx,yy],i)=>i?c.lineTo(xx*k,yy*k):c.moveTo(xx*k,yy*k));c.closePath();c.fillStyle=col;c.fill()
        }
        c.save();c.clip();for(let j=-400;j<440;j+=16)line(j-80,184,j+80,-184,'#aa623347',2);c.restore();
        for(let j=-3;j<=3;j++){
          const b=j*45,Y=41*cos(j);poly('#7f8263',b-42,Y+22,b,Y-35,b+42,Y+22);poly('#404c44',b,Y-35,b+42,Y+22,b+14,Y+9)
        }
      })
    }
    island(.036*W,H*.136,1.24,.42);island(.865*W,.013*H,1.47,-.24);island(.471*W,1.045*H,1.64,-.2);
    island(.03*W,.796*H,.49,.39);
    const [A,B]=point(0),[X,Y]=point(1);
    place(W*.73,H*.81,V?.75:.62,.26,()=>{
      for(const h of [87,102,107])oval(0,0,h,h,thin,3);
      for(let j=0;j<16;j++)place(0,0,1,j*TAU/16,()=>{
        const hh=j%4===0?136:j%2===0?75:45;
        poly(ink,-15,0,0,-hh,0,0);poly(cream,15,0,0,-hh,0,0);
      });dot(0,0,13,hull)
    });
    tower(A,B,.54);dot(A,B,13,ink);dot(A,B,7,cream);
    place(X-14,Y-77,.26,-.12,()=>{whale(-480,0,1,0);});
    for(let k=0;k<2;k++){
      const stop=k?w:1;
      for(let j=0;j<stop*94;j++){
        if(!k&&j%3===2)continue;
        const [x,y]=point(j/94),[a,b]=point(Math.min(stop,(j+1)/94));
        line(x,y,a,b,k?'#c5362a':thin,k?9:4)
      }
    }
    if(u>.78)oval(X,Y-44,158,124,'#bc4228',6,0,Math.max(.002,S(.78,.975))*TAU);
    c.restore();
    envelope(W/2+(cx-W/2)*.57*zoom,H/2+(cy-H/2)*.5*zoom,1+.06*sin(t*16),-.15+.18*sin(12*t));
  }
  if(K==='chart'){map();return}
  if(K==='harbour'){
    const a=S(.04,.73),level=.65*H;
    shore(level,false);
    const z=(F?1.54:1.43)+(1-a)*(F?2.26:.94),x=W*(.475+.055*a+(V?.08:.19)*S(.69,1));
    waves(level+18,15,'#05758b','#88ead2',2);
    body(x,level-60+bob*1.2-94*sin(PI*S(.62,1)),z,.069*drift-.14*sin(PI*S(.65,.91))+.32*S(.9,1),close(u,.287),sin(6*u));
    waves(level+136+80*(1-a),19,linear(0,level,0,H,'#11849a','#082149'),'#64dcca',3);
    return
  }
  if(K==='reply'){
    const rise=S(.01,.45),y=H*.665;
    shore(y,true);
    waves(y+17,11,'#197b92','#b3f1df',3);
    const z=F?1.078:.829,x=W*(V?.309:.32),wy=y+(1-rise)*H*.34+5+bob;
    whale(x,wy,z,.022*drift,close(u,.766),0);
    const srcX=x+260*z,srcY=wy-194*z;
    if(u>.28){
      const r=rng(486);
      for(let i=0;i<113;i++){
        const v=limit((u-.28-r()*.225)*2.7),side=i%2?1:-1,dx=side*(180+r()*119),h=(V?515:230)*(.48+r()*.64);
        const xx=srcX+dx*v*v,yy=srcY-v*h*2.76+v*v*h*2.86;
        if(v>0&&v<1)oval(xx,yy,(2+r()*12)*sin(PI*v),5+r()*19,i%3?mint:cream)
      }
      for(let j=0;j<2;j++){
        let a=S(.345+j*.09,.77+j*.09),r=(j?45:89)*Math.min(1,a*3)*(1+.063*sin(13*T));
        if(r>0)heart(srcX+(j?101:-48)*a,srcY-(V?626:292)*a+j*51+8*sin(j+T*3),r,j?'#ff9470':hull)
      }
    }
    body(W*(V?.14:.161),y+91-111*S(.23,.63)+24*sin(T*5),V?.51:.91,-.23+.13*drift,close(u,.71),-1,false);
    waves(y+106,15,linear(0,y,0,H,'#0f8398','#0c294e'),'#75e2d7',3);
    waves(y+216,21,'#093a60','#148496',1.8);return
  }
  water();
  if(K==='dive'||K==='bloom'){
    const d=K==='dive';
    const x=W*(d?.354+.215*S(.1,.95):.27+.4*S(.005,1)), y=H*(d?.23+.36*S(.025,.83):.53-.104*sin(PI*u))+bob;
    const a=d?.22+.66*sin(PI*S(0,.97)):-.11+.14*sin(T*2),z=d?1.31-.44*S(.16,.67):(F?1.22:1.05);
    reef(0,u*346);reef(1,u*275);
    if(d){
      let v=H*.23-H*.38*S(0,.4);
      rect(0,0,W,v,'#feb870');waves(v,21,'#7ff9ed12','#f7f0ba',3);
      shoal(W*(1-1.55*u),H*.265,.79,32)
    }else{
      for(let j=0;j<9;j++)jelly(run(W*1.65+j*W*.222-u*W*.69,W*1.62)-W*.22,(.16+.29*(j%3))*H-65*u+41*sin(T+j),.42+(j%4)*.11,j);
    }
    wake(x,y,z,a);body(x,y,z,a,close(u,.33),cos(t*3),true,true);
    if(!d){
      shoal(W*(1.2-u*1.94),H*.777,1.15,36);
      jelly(W*(1.34-1.72*u),H*(.692-.072*u)+44*drift,1.7,4);
    }
    reef(2,u*266);return
  }
  if(K==='eye'){
    const lid=S(.42,.512)*(1-.64*sin(PI*S(.58,.69))),m=F?3.82:2.72;
    const xx=W*.743+27*drift,yy=H*.48;
    whale(xx-211*m,yy+11*m,m,0,lid);
    const x=W*.168,y=H*.535+bob;
    for(let j=0;j<3;j++){
      let v=limit((u-.077-j*.103)/.392);
      if(v>0&&v<1){c.save();c.globalAlpha=1-v;oval(x+125,y,v*W*.45,v*W*.45,mint,5);c.restore()}
    }
    body(x-72*S(.438,.54)+40*S(.57,.77),y-65*sin(PI*S(.44,.72)),V?.48:.68,-.16+.13*drift,close(u,.475),-.44,true,true);return
  }
  if(K==='deliver'){
    const a=S(.22,.78),z=F?2.16:1.72,x=W*(V?.49:.465),y=H*.499+bob;
    const m=V?.69:1.12,from=W*.215+29*drift,fy=H*.577+23*cos(t*2.6),toX=x+104*z,toY=y-41*z;
    whale(x,y,z,.01*drift,close(u,.113),smooth((u-.74)/.11));
    body(from,fy,m,-.112+.079*drift,close(u,.792),-.5,false,true);
    const r=sin(PI*a);
    const ex=mix(from-78*m,toX,a),ey=mix(fy-15*m,toY,a)-r*H*(V?.17:.21);
    if(u>.68)glow(ex,ey,277*S(.68,.82),'#ffd570');
    envelope(ex,ey,m*.76+S(.22,.52)*(V?.78:1.1),-.12+sin(10*a)*.234);
    for(let j=0;j<9;j++){
      const v=S(.736+j*.008,.985);
      if(v>0&&v<1)kite(ex+cos(j*2.4)*v*176,ey+sin(j*2.4)*v*176,sin(v*PI)*22,cream)
    }
    return
  }
  // The scale reveal. The crescent that looked like a reef swims away.
  const z=F?1.1:.674,xx=W*(.418-.178*S(0,1)),yy=H*(.47-.152*S(.25,1));
  reef(0,120*u);whale(xx,yy,z,.073+.23*S(.22,.85),close(u,.49),1-S(0,.27));
  const v=S(.18,.87),x=W*(.19-.066*v),y=H*(.62-.245*v);
  wake(x,y,V?.382:.58,-.35);body(x,y,V?.382:.58,-.34*v,close(u,.33),-.7,false,true);
  shoal(W*(1.01-1.52*u),.72*H,1.02,29);reef(2,65*u)
}

function alpine(c,P,p,s,u,t,clock,W,H){
  const {rect,dot,oval,line,linear,radial}=P,{poly,path,curve,place,glow,kite}=stage(c,P);
  const wide=W>H,seed=p.seed,ink='#101830',milk='#fff5d9',rust='#912736',z=wide?1:.78;
  const b=s.beat,phase=u*TAU,mod=(a,n)=>a-Math.floor(a/n)*n;
  c.lineCap='round';c.lineJoin='round';
  function flare(x,y,r,k=1){
    if(k<=0)return;
    c.save();c.globalAlpha=limit(k);
    glow(x,y,r*6,'#ff8c2f');glow(x,y,r*2.5,'#ffd46b');
    oval(x,y,r*4,r*.09,'#ffda8380');
    place(x,y,r,.13*sin(8*t),()=>{
      kite(0,0,1.35,'#ffb645',.87);kite(0,0,1.09,'#fffce1',.84);dot(0,0,.31,'#fff')
    });
    c.restore()
  }
  function meteor(pos,a,r,d=.34){
    const rand=rng(seed+3);
    for(let i=0;i<68;i++){
      const tail=i/68,pt=pos(a-d*tail),q=1-tail;
      const xp=pt[0]+(rand()-.5)*tail*r*3,yp=pt[1]+(rand()-.5)*tail*r*3;
      c.globalAlpha=q*q;
      dot(pt[0],pt[1],r*.36*q+.5,'#ffb547');
      kite(xp,yp,(.06+.35*rand())*r*(.64+.36*cos(i+11*t)),i%2?'#ffd086':'#fff9d5')
    }
    c.globalAlpha=1;flare(...pos(a),r)
  }
  function weather(wind=0,n=110){
    const R=rng(seed+31);
    for(let i=0;i<n;i++){
      const d=.15+R()**3;
      const x=mod(R()*(W+30)+(20*clock-wind*.88)*d+27*sin(i+1.2*t),W+30)-15;
      const y=mod(R()*(H+30)+clock*135*d,H+30)-15;
      if(i%9===0)kite(x,y,7*d,'#fffbe4aa');
      else dot(x,y,3*d,i%4?'#e0fffd95':'#fff8fdcc')
    }
  }
  function night(off,aurora=0){
    rect(0,0,W,H,linear(0,0,0,H*.84,'#080e2e','#153367','#327799','#b6f6de'));
    glow(W*.64,H*.65,W*.56,'#52ead5');
    const rand=rng(seed+1);
    for(let i=0;i<230;i++){
      let x=mod(rand()*W-off*.018,W),y=rand()*H*.68;
      c.globalAlpha=.64+.34*sin(t*3+i*3);
      if(i%12)dot(x,y,.55+rand()*1.7,'#d2fbff');else kite(x,y,3+rand()*5,milk)
    }
    c.globalAlpha=1;
    if(aurora){
      for(let n=0;n<2;n++){
        const k=n?'#8df6df':'#53fec2';
        for(let j=-2;j<=170;j++){
          let a=j/164,xx=W*a,yy=H*(.33+.16*n+.125*sin(a*6+clock*.6)+.05*cos(a*13+clock*.68+n));
          c.globalAlpha=aurora*(.58+.22*sin(j*.6+t)+.12*cos(1.3*j+t));
          const d=H*(.34+.08*sin(a*9+t));
          const next=a+1.06/164,yn=H*(.33+.16*n+.125*sin(next*6+clock*.6)+.05*cos(next*13+clock*.68+n));
          poly(linear(xx,yy-d,xx,yy,k+'00',k+'38',k+'b2'),xx,yy,W*next,yn,W*next+H*.08,yn-H*.5,xx+H*.08,yy-H*.5)
        }
      }
      c.globalAlpha=1
    }
    for(let j=0;j<2;j++){
      const R=rng(seed+9*j);
      for(let i=-3;i<12;i++){
        const x=i*310-mod(off*(.05+j*.06),310),y=H*(.61+j*.085)-R()*H*.2;
        const hi=H*.45;
        poly(j?'#224774':'#467fa1',x-500,y+hi,x-85,y+62,x-64,y+64,x,y,x+65,y+74,x+107,y+84,x+435,y+hi);
        poly(j?'#72b5cb':'#9fd5d8',x,y,x+65,y+74,x+107,y+84,x+156,y+138,x+45,y+89,x+39,y+108,x-16,y+33);
        poly('#d7f2ef99',x,y,x-29,y+58,x-9,y+22,x+3,y+26)
      }
    }
  }
  function tree(x,y,h,col,frost){
    rect(x-.013*h,y-h*.82,.026*h,h*.87,col);
    for(let i=0;i<6;i++){
      let yy=y-h+i*h*.127,ww=h*(.066+.023*i),hh=h*(.24+.009*i);
      poly(col,x,yy,x-ww*.52,yy+hh*.62,x-ww*.42,yy+hh*.6,x-ww,yy+hh,x-ww*.22,yy+hh*.83,x,yy+hh*.86,x+ww,yy+hh,x+ww*.56,yy+hh*.63,x+ww*.62,yy+hh*.66);
      if(frost)poly(frost,x,yy,x-ww*.55,yy+hh*.63,x-ww*.23,yy+hh*.51,x-ww*.15,yy+hh*.6,x,yy+hh*.35,x+ww*.31,yy+hh*.51)
    }
  }
  function wood(off,ground=H*.8,dark=false){
    night(off);
    for(let j=0;j<3;j++){
      const w=118+87*j,travel=off*[.16,.32,.67][j],col=['#30638a','#173965','#0a2144'][j];
      rect(0,ground-H*(.15-j*.07),W,H*.4,col);
      for(let i=-2;i<W/w+3;i++){
        const R=rng(seed+921*j+71317*(i+Math.floor(travel/w)));
        const x=i*w-mod(travel,w)+w*(R()-.5)*.42,y=ground-H*(.13-j*.07);
        tree(x,y,H*(.19+j*.13+R()*(.29+j*.12)),col,j===0?null:j===1?'#5289aa':'#345882')
      }
    }
    rect(0,ground-40,W,H,linear(0,ground-40,0,H,dark?'#83ccdf':'#c3f5f6','#699fcd','#275486'));
    for(let i=0;i<14;i++){
      let x=mod(283*i-off,W+480)-240;
      oval(x,ground-31+5*sin(i),244,29,'#bbecf2')
    }
    for(let j=0;j<62;j++){
      const x=mod(233*j-off,W+180)-90,yy=ground-22+(H-ground+30)*mod(j*.618,1);
      oval(x,yy,17+j%13*5,1+j%3,j%3?'#376aad4c':'#f0ffffa4')
    }
  }
  function closeTrees(off){
    for(let j=0;j<3;j++){
      const x=mod(2130*j-1.57*off,6390)-330;
      tree(x,H*1.29,H*1.65,'#07112b',null)
    }
  }
  // Profile rig. Ears swivel independently of the head, eyes track the light.
  function head(x,y,scale,turn,open,ear,lit,look=0){
    place(x,y,scale,turn,()=>{
      place(15,-44,1,.1+ear*.45,()=>{
        path('#ad2c31',[-26,3],[-23,-31,2,-68,17,-74],[21,-61,27,-10,18,8]);
        poly(ink,3,-62,17,-76,20,-43)
      });
      path(linear(0,-72,24,44,'#ff9d3a','#fc5a1f','#c93223'),[-69,17],[-63,-51,-30,-78,14,-62],[48,-54,44,-19,66,-8],[105,4],[112,13],[87,28,51,48,15,53],[-47,73],[-36,56],[-75,65],[-64,47],[-90,47],[-75,31]);
      path(linear(0,6,15,65,'#fff7d8','#ffc98c','#c66953'),[-75,4],[-46,2,-18,-9,15,11],[40,24,79,15,107,10],[113,15],[86,37,43,55,9,54],[-47,73],[-36,56],[-75,65],[-64,47],[-90,47],[-72,34],[-95,26],[-64,21]);
      place(-35,-38,1,-.09-ear*.78+.04*sin(clock*4),()=>{
        path('#e24824',[-29,32],[-51,-5,-43,-65,-37,-89],[-11,-81,24,-32,24,-1]);
        path('#252035',[-30,19],[-39,-4,-42,-51,-37,-89],[-15,-68,4,-34,9,-10],[-15,-27]);
        path('#d26048',[-29,17],[-30,-6,-36,-36,-32,-55],[-17,-44,1,-8,3,-5],[-12,-13],[-5,0],[-22,-5]);
        poly('#ffe69d',-39,-82,-37,-89,-20,-71)
      });
      const eye=limit(open),ex=24,ey=-12;
      if(eye>.05){
        oval(ex,ey,13,17*eye,ink);
        oval(ex+3,ey+3*eye,9,12*eye,'#fd9728');
        oval(ex+4+look*2,ey-1*eye,7.5,12*eye,'#151229');
        dot(ex+6,ey-6*eye,3.7*eye,'white');dot(ex-1,ey+5,1.6*eye,'#ffd995');
        if(lit>.05)kite(ex+8,ey-3,6*lit*eye,'#ffefac')
      }
      curve(ink,3.7,8,ey-8*eye,17,ey+10-30*eye,31,ey+8-30*eye,36,ey-5*eye);
      curve('#8a2c29',3,7,-35,12,-38,21,-40,27,-36);
      curve('#843645',2,105,16,87,29,74,29,69,26);
      for(let i=0;i<3;i++)dot(59+i*6,18-(i%2)*4,1.55,'#ac6557');
      path(ink,[96,5],[101,-1,116,1,117,8],[114,20,105,22,102,19]);
      oval(109,6,4,1.6,'#a2b2d0');
      curve('#ffd875',1.9,2,-65,53,-63,39,-10,98,2);
      if(lit>0){c.globalAlpha=limit(lit);glow(110,3,112,'#ffaf42');c.globalAlpha=1}
    })
  }
  function tail(x,y,a,flex){
    place(x,y,1,a,()=>{
      path(linear(0,-57,0,41,'#ffad47','#ff5726','#922632'),[12,-14],[-60,-84,-111,-16+flex,-188,-27+flex],[-157,13+flex,-88,81,9,22]);
      path('#ffe5b6',[-188,-27+flex],[-155,-21+flex,-129,-30+flex*.9,-104,-31+flex*.7],[-123,-12+flex*.55],[-98,-12+flex*.6],[-122,6+flex*.65],[-106,14+flex*.57],[-121,17+flex*.55],[-145,11+flex,-171,-5+flex,-188,-27+flex])
    })
  }
  function running(x,y,k,step,leap){
    const stretch=leap||(.5+.5*cos(step)),a=step*.5;
    place(x,y-18*stretch*k,k,-.07*sin(step)-.11*leap,()=>{
      function paw(front,near){
        const shift=step+(near?-.38:.47),q=leap||cos(shift);
        const base=front?43:-64,out=(front?1:-1);
        const dx=base+out*62*q,dy=82-32*Math.max(q,0)-21*Math.max(0,sin(shift)*out);
        const knee=base+out*(29*q-10);
        const col=near?'#e34423':'#8e2b30';
        curve(col,24,base,-7,base-7,22,knee-3,21,knee,44-13*q);
        line(knee,44-13*q,dx,dy,ink,12);
        curve(ink,10,dx,dy,dx+4,dy+4,dx+9,dy-1,dx+13,dy+3)
      }
      tail(-80,2,.13+.15*sin(a),14*cos(a));
      paw(0,0);paw(1,0);
      path(linear(0,-56,0,22,'#ffb346','#fb541f','#bf2f27'),[-96,8],[-92,-69+stretch*28,-20,-58,39,-46],[75,-59],[90,-12,62,33,31,35],[-6,38,-50,7,-72,22]);
      path('#ffe6ba',[33,-17],[74,-33],[77,-6,55,36,22,34],[34,22],[14,24]);
      paw(0,1);paw(1,1);
      head(80,-49+4*sin(step),.69,-.06+.04*cos(a),1,.7,0)
    })
  }
  if(b==='fall'){
    crossing(c,P,p,{light:'blue',weather:'snow',wind:'gust',rig:'track'},u,t,W,H);
    const a=limit((u-.13)/.91);
    meteor(q=>[W*(.045+.97*q),H*(.087+.28*q+.56*q*q)],a,15+21*a,.27);
  }
  if(b==='wake'){
    const q=smooth((u-.17)*3.8),blink=1-smooth((u-.71)*20)+smooth((u-.78)*19);
    wood(115*u,H*.81);
    const k=z*(2.93+.34*u),x=W*(wide?.47:.55),y=H*.81-103*k+22-22*q;
    place(x,y,k,0,()=>{
      oval(-91,53,146,87,linear(0,-47,0,90,'#ffaf3f','#d43125','#892634'));
      head(0,0,1,.25-.41*q+.023*sin(t*4),q*blink,1-q+.15*sin(11*t)*q,.81-.49*u,1);
      tail(9,92,-.035+q*.13,4*sin(2*t))
    });
    const a=limit(u*2.6);
    if(a<1)meteor(q=>[W*(-.22+1.66*q),H*(.4-.16*sin(PI*q))],a,46,.24);
    weather(0,84)
  }
  if(b==='chase'||b==='vault'){
    const jump=b==='vault',q=smooth((u-.06)/.83),air=jump?sin(PI*q):0;
    const off=jump?1080+u*1810:335+u*4550,ground=H*(jump?.77:.73);
    if(jump){
      night(off);
      const mx=W*(.68-.35*u),my=H*.33;
      glow(mx,my,H*.34,'#a6e8e5');dot(mx,my,H*.17,'#c7f3e7');
      for(let j=0;j<26;j++)tree(j*117-205-u*510,ground,H*(.13+.14*mod(j*.618,1)),'#153450',null);
      rect(0,ground-16,W,H*.4,linear(0,ground,0,H,'#c4f4fa','#4786ae','#183964'));
      for(let i=0;i<76;i++){
        const xx=mod(113*i-u*1478,W+220)-110,yy=ground+(H-ground)*mod(i*.618,1);
        oval(xx,yy,16+(i%13)*6,2,i%2?'#25649c63':'#e6ffff99')
      }
    } else wood(off,ground);
    const x=W*(jump?.21+.52*q:.34+.12*u+.023*sin(phase)),k=z*(jump?1.7:1.46+.64*u);
    if(jump){
      const nx=W*(1.35-1.74*u),ny=ground-H*.102;
      path('#234568',[nx-213,ground+8],[nx-180,ny-74,nx+21,ny-47,nx+88,ny-7],[nx+181,ground]);
      path('#dcfaff',[nx-201,ground-18],[nx-171,ny-75,nx+33,ny-80,nx+112,ny+15],[nx+32,ny],[nx+12,ny+16],[nx-84,ny+9]);
      for(let i=0;i<17;i++)kite(nx+i*16-132,ny-62-18*sin(i*7.1+t*4),2+6*air,'#fff1cd')
    }
    const y=ground-k*69-H*.33*air;
    oval(x-38,ground+8,197*k*(1-air*.49),15*k,'#2c608377');
    const stride=jump?TAU*(2.2*u):TAU*8*u;
    if(air<.4){
      const R=rng(seed);
      for(let i=0;i<65;i++){
        const age=mod(R()+t*1.55,1);
        dot(x-k*(66+age*(130+R()*270)),ground+9-sin(age*PI)*142*R(),(1-age)*(R()*12+.5),'#f6ffffa8')
      }
    }
    if(jump){
      c.save();c.translate(0,2*ground);c.scale(1,-.99);c.globalAlpha=.15;
      running(x,y,k,stride,air);c.restore()
    }
    running(x,y,k,stride,air);
    const pos=a=>jump?[W*(.49+.54*a),H*(.55-.33*sin(a*PI))]:[W*(.74+.08*sin(8*a)),H*(.51+.096*sin(a*14))];
    meteor(pos,u,27+.4*k,.22);weather(off,135);
    if(!jump)closeTrees(off)
  }
  if(b==='lost'||b==='touch'){
    const touch=b==='touch',off=180+u*78,ground=H*(touch?.67:.72);
    wood(off,ground);
    const x=W*(touch?.68:.61),y=ground-30;
    let lit=1;
    if(!touch){
      const q=limit(u*1.5),h=H*.41*Math.abs(cos(PI*2.5*q))*(1-q)**1.45;
      const xx=x-W*.52*(1-q)**1.45;
      lit=1-smooth((u-.42)/.5)*.8;
      oval(xx,y+46,87,11,'#29517e7f');
      flare(xx,y-h,41*lit+6);
      if(q>.24)running(W*(-.34+.62*arrive((u-.24)/.95)),ground-86,1.17,TAU*4*(1-(1-u)**2),0);
      for(let i=0;i<33;i++)kite(xx+128*sin(i*9),y-55-60*sin(t*3+i),3*lit,'#ffd88d')
    }else{
      const n=smooth((u-.23)/.32)-smooth((u-.57)/.24),hit=smooth((u-.535)*27);
      const scale=(wide?4.30:3.22)*(.96+.08*u);
      const eye=1-smooth((u-.43)*9)+smooth((u-.66)*13);
      const a=.068+n*.17-.27*hit;
      const lift=hit*H*.34*smooth((u-.56)*2.3);
      let nose=x-14-(1-n)*W*.112;
      const ny=y+8-(1-n)*H*.133;
      const hx=nose-scale*(111*cos(a)-11*sin(a)),hy=ny-scale*(111*sin(a)+11*cos(a));
      path(linear(0,hy,0,H,'#ee4d25','#b82a2d'),[0,H],[0,hy-140],[hx,hy-168,hx+192,hy+270,hx-128,H]);
      head(hx,hy,scale,a,eye,.08+.16*sin(10*t),.21+.58*hit,1);
      oval(x,y+46,138+hit*60,23,radial(x,y+46,186,'#ffcd66','#ffc16600'));
      flare(x+7*sin(t*5),y-lift,16+3*sin(t*12)+hit*48);
      for(let j=0;j<61;j++){
        const age=limit((u-.54)*2.05),d=(1-(1-age)**2)*(180+((j*37)%392));
        kite(x+cos(j*2.4)*d,y+sin(2.4*j)*d-lift*.53,24*sin(PI*age)**.5*(.2+mod(j*.17,1)),'#fff2a9')
      }
    }
    weather(off,72)
  }
  if(b==='rise'||b==='return'){
    const rise=b==='rise',q=rise?smooth(u):1,pan=rise?110*u:110+85*u;
    night(pan,rise?smooth((u-.22)*1.65):1);
    const base=H*(.71+q*.1);
    rect(0,base-52,W,H,linear(0,base-52,0,H,'#194376','#0a1c40'));
    for(let j=-2;j<=W/66+2;j++)tree(j*66-pan*.4,base,74+74*mod(j*.726,1),'#122c51',null);
    path(linear(0,base-38,0,H,'#cffcff','#5998bd','#122452'),[-1,H],[-1,base+23],[W*.37,base-75,W*.68,base-47,W+1,base+70],[W+1,H]);
    if(rise)meteor(a=>[W*(.63+.18*sin(a*8)-a*.29),H*(.79-.71*a+.021*sin(a*20))],u,41-16*u,.29);
    else{
      const skyFox=[[-354,-104],[-221,-42],[-109,-70],[46,-46],[116,-114],[123,-189],[183,-135],[230,-133],[248,-86],[329,-43],[278,7],[169,36],[155,175],[104,165],[75,62],[-67,51],[-164,138],[-226,116],[-161,18],[-262,9],[-354,-104]];
      const k=(wide?1.57:1.12)*(1-.11*u);
      place(W*.505,H*.346+12*sin(3*t),k,-.09,()=>{
        for(let i=0;i<skyFox.length;i++){
          const [x,y]=skyFox[i],a=limit(u*2.54*skyFox.length-i);
          if(!a)continue;
          if(i){
            const [xx,yy]=skyFox[i-1];
            line(xx,yy,mix(xx,x,a),mix(yy,y,a),'#fff2c3cf',2)
          }
          flare(x,y,(i===9?18:6+1.6*sin(i+clock*4))*a);
        }
        if(u>.41)kite(216,-78,7,'#fff')
      })
    }
    tree(-53,base+106,H*.92,'#081a32','#326480');tree(W+51,base+139,H*.82,'#07152a','#234668');
    place(W*(rise?.43:.51),base-28,(rise?1.74-1.01*q:1.26-.25*u)*z,0,()=>{
      oval(-25,6,163,15,'#32759866');
      tail(-22,-13,.015+.061*sin(clock*3),10*sin(3*t));
      path(linear(0,-122,0,0,'#ff7625','#bd3829','#692239'),[-59,0],[-87,-26,-51,-91,-35,-135],[36,-135],[35,-78,72,-25,52,0]);
      place(0,-155,1,.08*sin(clock*3)-.08,()=>{
        poly('#e75520',-50,-3,-58,-63,-13,-31,21,-30,59,-60,52,-5,66,16,52,16,63,28,26,44,-18,45,-64,30,-54,20,-73,19);
        poly(ink,-58,-63,-39,-50,-56,-42);poly(ink,59,-60,56,-40,39,-45);
        curve('#ffbe53',3,-56,-59,-22,-18,27,-22,56,-56)
      })
    });
    weather(pan,78)
  }
}
// An illustrated spot. Circular match cuts connect van, service radius, dial and telephone.
function courier(c,P,p,s,u,t,clock,W,H){
  const {rect,dot,oval,line,linear,radial,text}=P,{poly,path,curve,place,glow,kite}=stage(c,P);
  const wide=W>H,tall=H>1500,b=s.beat,ink='#142d39',sea='#148783',red='#ef4224',tan='#f2b76a',paper='#fff4d6';
  const mod=(x,m)=>x-Math.floor(x/m)*m;
  const k=wide?1.08:tall?1:.82,mx=wide?W*.686:W*.5,my=wide?H*.49:H*(tall?.593:.64);
  c.lineJoin='round';c.lineCap='round';
  function type(col=ink,a=0){
    const fade=arrive((u+.015)*4.4),x=wide?W*.065:W*.091,y=wide?H*(['drive','park'].includes(b)?.153:.35):H*(tall?.174:.145);
    const count=s.title.length,w=W*(wide?.446:.82),size=wide?(['drive','park'].includes(b)?124:131):tall?166:94;
    c.save();c.translate(x,y);c.rotate(a);
    s.title.forEach((str,i)=>{
      const y=i*size*.982,entry=arrive((u+.052-.07*i)*5.2);
      c.save();c.beginPath();c.rect(-5,y-size*.57,w+16,size*1.12);c.clip();
      text(str,0,y+size*1.16*(1-entry),w,size,col,900);
      c.restore()
    });
    const yy=(count-1)*size*.982+size*.64;
    if(b==='drive'||b==='park'){
      const dist=(b==='park'?.73:.34)*w*fade;
      curve(b==='park'?tan:red,15,0,yy,dist*.4,yy-11,dist*.81,yy-18,dist,yy-8)
    }
    c.restore()
  }
  function wheel(x,y,spin,r=60){
    place(x,y,r/60,spin,()=>{
      dot(0,0,60,ink);dot(0,0,44,'#345464');dot(0,0,38,paper);dot(0,0,20,'#d4a975');dot(0,0,11,ink);
      for(let i=0;i<5;i++)dot(27*cos(i*TAU/5),27*sin(i*TAU/5),4,ink)
    })
  }
  function van(x,y,scale,spin,tilt=0,bounce=0){
    place(x,y,scale,0,()=>{
      oval(0,72,364,24,'#0b192966');
      const shadow='#b92822';
      place(0,bounce,1,tilt,()=>{
        // Tool rack and ladders
        for(const xx of [-186,-10,98])rect(xx,-235,12,43,ink);
        for(let xx=-218;xx<158;xx+=40)rect(xx,-252,8,24,ink);
        rect(-243,-253,433,8,ink);rect(-243,-233,433,9,ink);
        path(shadow,[-298,28],[-298,-150],[-288,-201,-271,-209,-220,-210],[100,-210],[169,-209,180,-196,241,-80],[291,-49],[308,-40,304,21,296,31],[244,34],[-284,36]);
        path(linear(0,-144,0,14,'#ff7e2b','#fb4721','#db291c'),[-303,1],[-298,-151],[-273,-201,-240,-206,-211,-206],[131,-206],[179,-192,205,-151,239,-78],[288,-56],[306,-42,302,-11,300,2]);
        path(paper,[-300,-81],[-298,-171],[-297,-210,-251,-214,-194,-214],[121,-214],[172,-213,181,-196,244,-80]);
        path(ink,[96,-91],[96,-186],[133,-186],[173,-186,184,-150,216,-91]);
        poly('#58afae',111,-174,146,-174,161,-164,199,-100,112,-100);
        poly('#acf0d8',135,-174,149,-174,115,-119,115,-137);
        poly('#f5c486',133,-106,141,-122,153,-125,174,-109,174,-96,130,-96);
        dot(152,-135,17,ink);rect(133,-146,42,6,ink);
        line(200,-85,212,-110,ink,7);oval(211,-110,8,15,ink);
        line(79,-187,79,8,'#a63822',3);rect(104,-63,36,7,ink);
        // A rising sun on the side panel
        dot(-97,-104,76,red);dot(-97,-104,66,paper);dot(-97,-106,37,'#ff9d19');
        for(let j=0;j<6;j++)line(-97-46*cos(j*PI/5),-106-46*sin(j*PI/5),-97-55*cos(j*PI/5),-106-55*sin(j*PI/5),red,5);
        for(let j=0;j<3;j++)line(-147+j*9,-99+j*14,-47-j*9,-99+j*14,ink,7);
        rect(-304,-58,14,29,'#9b2531');rect(275,-48,29,21,'#ffda70');
        rect(267,6,52,20,paper);rect(-317,6,54,20,paper);
        for(const xx of [-192,188]){oval(xx,15,75,75,ink,16,PI,TAU);oval(xx,15,76,76,paper,6,PI,TAU)}
      });
      wheel(-192,14,spin);wheel(188,14,spin)
    })
  }
  function coast(travel,evening){
    const y=H*(wide?.795:tall?.692:.766);
    rect(0,0,W,H,linear(0,0,0,y,...(evening?['#103345','#78566b','#df704a','#ffc46d']:['#ffe2a2','#ffedc9','#fff6dc'])));
    const sunx=W*.768-travel*.019;
    dot(sunx,H*.39,W*.163,evening?'#ffcc65':'#ffad37');
    for(let j=0;j<8;j++){
      const xx=mod(W*.56+87*j+travel*.094,W+160)-50,yy=H*(tall?.371:wide?.27:.416)+sin(j*5)*39+48*cos(j*.8);
      const dy=19*sin(clock*7+j);
      curve(ink,4,xx-22,yy-dy,xx-12,yy-dy,xx-4,yy-5,xx,yy);
      curve(ink,4,xx,yy,xx+8,yy-6,xx+17,yy-dy,xx+24,yy-dy)
    }
    for(let i=-1;i<6;i++){
      const xx=i*508-mod(travel*.15,508);
      oval(xx,y-99,465,226+95*cos(i+Math.floor(travel*.15/508)),evening?'#653f56':'#63b2a0')
    }
    rect(0,y-249,W,285,evening?'#984b4d':'#40ada9');
    for(let i=0;i<78;i++){
      const xx=mod(477*i-travel*.21,W+95)-46;
      rect(xx,y-241+mod(i*33.62,203),12+33*(1+sin(i+t)),3,'#fff1c970')
    }
    for(let i=-2;i<W/225+2;i++){
      const j=i+Math.floor(travel*.51/225),x=i*225-mod(travel*.51,225),h=(wide?97:173)+122*mod(j*.617,1);
      if(mod(j,6)>3)continue;
      const col=evening?['#713446','#8f4848','#995053']:['#ffd480','#f68347','#fff2be'];
      rect(x,y-h,223,h,col[mod(j,3)]);
      rect(x+165,y-h,60,h,evening?'#4c3450':'#cf6043');
      poly(evening?'#3a3048':'#ad3928',x-9,y-h,x+62,y-h-66,x+152,y-h-66,x+235,y-h);
      rect(x+111,y-h-79,22,56,evening?'#5b3244':'#af3f28');
      for(let r=0;r<h-52;r+=81)for(let l=0;l<3;l++){
        rect(x+22+l*46,y-h+21+r,24,48,evening&&mod(j+l,2)?'#ffcd64':ink);
        rect(x+16+l*46,y-h+63+r,36,6,tan)
      }
    }
    rect(0,y,W,H-y,ink);rect(0,y,W,10,paper);
    for(let i=0;i<W/242+2;i++)rect(i*242-mod(travel,242),y+69,133,10,paper);
    rect(0,y+150,W,H,evening?'#101d32':'#096c70');
    for(let j=0;j<16;j++)rect(0,y+170+j*32,W,1,'#fff1c933');
    return y
  }
  if(b==='drive'||b==='park'){
    const park=b==='park',travel=park?680*arrive(u*.92):u*1780;
    const x=W*((wide?.65:.46)+(park?.10*(arrive(u)-.5):-.42+.48*arrive(u*.92)));
    const y=coast(travel,park),scale=wide?1.33:tall?1.38:1.12;
    van(x,y-62*scale,scale,travel/(60*scale),-.014*cos(17*t),4*sin(13*t));
    type(park?paper:ink,-.047);
    if(park){
      text(s.note,W*.5,y+(wide?125:tall?204:127),W*.89,wide?45:49,paper,700,'center')
    }else{
      for(let i=0;i<11;i++)rect(x-466-161*mod(u*6+i*.36,1),y-301+i*25,62,4,paper)
    }
  }
  if(b==='route'){
    rect(0,0,W,H,paper);
    place(mx,my,k*(.96-.095*smooth(u)),-.31+.17*u,()=>{
      for(let i=-14;i<=14;i++)for(let j=-11;j<=11;j++){
        const x=i*166,y=j*147;
        const r=mod(i*13.6+j*17.79,1);
        rect(x+13,y+13,138,117,r>.9?'#a6d0b0':r>.3?'#f3d898':'#efd298');
        rect(x+34,y+33,97,75,'#ffefbd99')
      }
      curve('#5dbab3',145,-450,-1800,-700,300,410,-510,150,1550);
      for(const y of [-150,0])line(-160,y,329,y,paper,37);
      const q=arrive(u*.9),route=[[-333,284],[-333,0],[166,0],[166,-293],[340,-293]];
      let ax=-333,ay=284;
      for(let i=0;i<4;i++){
        const [x,y]=route[i],[a,b]=route[i+1],r=limit(q*4-i);
        if(r>0){ax=mix(x,a,r);ay=mix(y,b,r);line(x,y,ax,ay,ink,24);line(x,y,ax,ay,red,13)}
      }
      dot(-333,284,28,ink);dot(-333,284,14,paper);dot(ax,ay,28,red);
      const g=arrive((u-.32)*4);
      if(g)place(340,-293,g,0,()=>{
        poly(red,-61,-65,0,8,61,-65);dot(0,-94,68,red);dot(0,-94,34,paper)
      })
    });
    const wash=wide?linear(0,0,W*.68,0,paper,paper+'eb',paper+'00'):linear(0,0,0,H*.44,paper,paper+'fd',paper+'00');
    rect(0,0,W,H,wash);type(ink,-.04)
  }
  if(b==='time'){
    rect(0,0,W,H,sea);
    for(let j=-6;j<26;j++)line(j*105+25*t,0,j*105-580+25*t,H,'#106d6d',3);
    const q=limit((u-.09)*1.26),ang=-PI/2+TAU*q;
    place(mx,my,k*(.91+.12*u),-.1+.13*u,()=>{
      dot(0,25,418,'#0a5a61');dot(0,0,416,ink);dot(0,0,390,paper);
      oval(0,0,303,303,tan,63,0,TAU);oval(0,0,303,303,red,63,-PI/2,ang);
      for(let i=0;i<60;i++)place(0,0,1,i*TAU/60,()=>rect(-4,-371,i%5?5:11,i%5?13:30,ink));
      place(0,0,1,ang,()=>{poly(ink,-42,-13,304,0,-42,16);dot(-66,0,31,ink)});
      dot(0,0,43,ink);dot(0,0,25,red);
      if(u>.65)place(0,22,1.45-.45*arrive((u-.65)*11),-.16,()=>{
        rect(-319,-91,638,182,ink);rect(-311,-84,622,168,red);text('BOOKED',0,5,577,129,paper,900,'center')
      })
    });
    type(paper,-.035)
  }
  if(b==='brake'){
    const q=arrive(u*1.33);
    rect(0,0,W,H,'#ffb02c');
    for(let i=0;i<39;i++)rect(mod(215*i-q*2440,W+410)-320,i*H/39,330,7,'#ffcf66');
    const y=H*.74,x=W*(.26+.32*q);
    rect(0,y,W,H,ink);
    van(x-188*k*4.2,y-k*300,4.2*k,q*8,.06*sin(10*u)*sin(PI*u),-2);
    for(let i=0;i<32;i++){
      let age=mod(.63*i+u*1.5,1),r=94*age*sin(PI*u);
      dot(x-150-age*W*.54,y-14-age*(93+i*11),r,paper)
    }
    if(u>.29)place(W*.455,H*.32,1.16-.16*arrive((u-.29)*8),-.13,()=>{
      const ww=wide?942:796,hh=wide?414:371;
      poly(ink,-ww*.55,-hh*.48,ww*.49,-hh*.54,ww*.55,hh*.49,-ww*.49,hh*.52);
      text(s.title[0],0,0,W*.8,wide?375:329,paper,900,'center')
    })
  }
  if(b==='call'){
    rect(0,0,W,H,paper);
    place(mx,my,k*(.97+.15*u),.12*sin(t*25)*(1-smooth(u*2)),()=>{
      for(let i=0;i<3;i++){
        const a=mod(t*.74+i/3,1);
        if(u<.6)oval(0,0,316+175*a,316+175*a,'#eec581',18*(1-a))
      }
      dot(0,0,319,ink);dot(0,-16,311,sea);dot(0,-16,279,'#fbd887');
      // Receiver settles on its cradle.
      place(0,-18-74*Math.abs(sin(17*t))*(1-smooth(u*2)),.9,-.39+.39*smooth(2*u),()=>{
        path(red,[-288,20],[-271,-188,270,-188,288,20],[272,96],[145,78],[123,-12],[73,-45,-73,-45,-123,-12],[-145,78],[-272,96]);
        line(-268,95,-145,77,ink,27);line(268,95,145,77,ink,27);
        curve(paper,8,-223,-44,-159,-114,127,-125,211,-60)
      });
      if(u>.43)place(0,199,1.27-.27*arrive((u-.43)*10),-.095,()=>{
        rect(-262,-83,524,166,ink);text('ON HOLD',0,4,460,99,paper,900,'center')
      })
    });
    type(ink,-.04)
  }
}
// Sound design uses noise, envelopes and transient resonances. Events scale with the shot.
function soundStage(p,s,pcm,sr){
  const start=Math.round(s.start*sr/p.fps),end=Math.round(s.end*sr/p.fps);
  const random=rng(p.seed+start+173),snow=s.mode==='alpine';
  const noise=()=>random()*2-1;
  let a=0,b=0,ph=0;
  for(let i=start;i<end;i++){
    const t=(i-start)/sr;
    a+=.031*(noise()-a);b+=.006*(a-b);
    const env=Math.min(1,(i-start)/2900,(end-i)/5200);
    ph+=TAU*(47+16*sin(1.33*t)+28*t/s.sec)/sr;
    const motor=['drive','park','brake','dive','bloom','harbour','reveal'].includes(s.beat)?.035*(sin(ph)+.55*sin(2*ph)+.28*sin(5*ph)):0;
    pcm[i]+=env*(motor+(.17+.05*cos(5*t))*a+.24*b);
  }
  function event(at,kind,gain,dur){
    const pos=start+Math.round((end-start)*at),n=Math.floor(sr*dur);
    let color=0,low=0,theta=0;
    for(let j=0;j<n&&j+pos<pcm.length;j++){
      const q=j/n,t=j/sr,air=noise(),h=Math.sin(PI*q);
      color+=.24*(air-color);low+=.042*(color-low);
      const hit=(1-Math.exp(-800*t))*Math.exp(-8*q);
      let v=0;
      if(kind==='ping')v=(sin(4097*t)+.21*sin(6141*t))*hit;
      if(kind==='water'){theta+=.036*(1+q*1.4+.27*sin(14*t));v=(.46*sin(theta)+.08*color)*h*h}
      if(kind==='bubble')v=sin((1820+3800*q)*t)*hit;
      if(kind==='glass')v=(sin(8717*t)+.34*sin(13621*t)+.22*sin(23273*t)+.14*air)*hit;
      if(kind==='wing')v=h*h*(low+.11*color);
      if(kind==='paw')v=(.54*sin((615-325*q)*t)+.86*color+.15*air)*hit;
      if(kind==='bell')v=(.51*sin(4413*t)+.19*sin(6691*t)+.24*color)*hit;
      if(kind==='stop'){theta+=(.133-.088*q+.008*sin(t*39));v=h*h*(.33*sin(theta)+color)}
      pcm[j+pos]+=gain*v
    }
  }
  const glass=(at,g=.13)=>event(at,'glass',g,.68),paw=(at,g=.34)=>event(at,'paw',g,.32),sweep=(at,g=.6,len=.56)=>event(at,'wing',g,len);
  switch(s.beat){
    case 'harbour':sweep(0,.8,1.85);paw(.277,.14);sweep(.68,.75,.77);break;
    case 'chart':paw(.02,.36);sweep(.07,.7,1.92);paw(.85,.46);break;
    case 'dive':case 'bloom':
      sweep(.03,.95,1.33);
      for(let j=0;j<12;j++)event(noise()*.42+.5,'bubble',.03+noise()*.017,.12+noise()*.04);break;
    case 'eye':for(let i=0;i<3;i++)event(.077+.103*i,'ping',.124-.03*i,.55);event(.41,'water',.19,.88);break;
    case 'deliver':paw(.215,.21);sweep(.238,.7,1.31);glass(.741,.175);break;
    case 'reveal':event(.04,'water',.27,1.79);sweep(.11,.62,1.96);break;
    case 'reply':sweep(.072,.83,1.44);sweep(.28,.81,1.44);for(let j=0;j<18;j++)event(.32+j*.021,'bubble',.036,.18);glass(.61,.127);break;
    case 'fall':glass(.135);sweep(.37,.63,1.4);break;
    case 'wake':sweep(0,.63,.9);paw(.26,.11);glass(.29,.067);break;
    case 'chase':for(let i=0;i<8;i++){paw((i+.36)/8,.24);paw((i+.6)/8,.16)}break;
    case 'vault':paw(.06);sweep(.14,.55,1.21);paw(.88,.45);break;
    case 'lost':for(const x of [.133,.4,.66]){paw(x,.18);glass(x,.16-.15*x)}break;
    case 'touch':sweep(.23,.3,.65);glass(.54,.22);paw(.54,.28);sweep(.54,.56,1.38);break;
    case 'rise':sweep(.01,.55,1.8);glass(.82);break;
    case 'return':for(let i=0;i<17;i++)glass(i/53,.041+random()*.048);sweep(.3,.32,2.75);break;
    case 'drive':sweep(.04,.83,1.02);event(.76,'bell',.18,.6);break;
    case 'route':sweep(.01,.54,.79);paw(.33);event(.39,'bell',.28,.32);break;
    case 'time':for(let i=0;i<11;i++)paw(i*.054,.12);paw(.65,.57);break;
    case 'brake':event(0,'stop',.22,.74);paw(.29,.53);sweep(.22,.79,.6);break;
    case 'call':for(let i=0;i<4;i++)event(i*.08,'bell',.26,.36);paw(.43,.49);break;
    case 'park':sweep(.03,.7,1.21);paw(.52,.18);break
  }
}

function draw(c,p,f,shape='wide',opt={}){
  const {s,u,t,clock}=at(p,f),[W,H]=size(shape),wide=shape==='wide';
  const q=c.canvas.width/W, r=c.canvas.height/H;
  check(Math.abs(q-r)<.004,'Wrong canvas ratio');
  const pal=p.colors||swatches[s.theme];
  const [bg,ink,hot,dim,plate]=pal;
  const face=opt.font||'Arial, "Liberation Sans", "DejaVu Sans", sans-serif';
  const issues=[],P=painter(c,face,issues),{rect,line,dot,text,linear}=P;
  c.save();c.scale(q,r);rect(0,0,W,H,bg);
  if(s.mode==='atlas'||s.mode==='crossing'||beats[s.mode]){
    if(beats[s.mode])(s.mode==='post'?post:s.mode==='alpine'?alpine:courier)(c,P,p,s,u,t,clock,W,H);else
    if(s.mode==='atlas')atlas(c,P,p,s,f,W,H);else crossing(c,P,p,s,u,t,W,H);
    if(opt.guides){c.strokeStyle='#cf1268';c.lineWidth=3;c.setLineDash([12,8]);c.strokeRect(74,H*.06,W-148,H*.88)}
    c.restore();return issues;
  }
  const sky=['planet','debris','orbits'].includes(s.mode);
  if(sky){
    const stars=rng(p.seed);
    for(let i=0;i<320;i++){
      let x=stars()*W,y=stars()*H;
      c.globalAlpha=(.17+.4*stars())*(.75+.25*sin(clock+15*x));
      dot(x,y,.3+stars()*1.8,ink);
    }
    c.globalAlpha=1;
  }
  const tall=shape==='tall',square=shape==='square';
  let stage=wide?831:tall?819:square?480:596;
  if(['bars','tiles','race'].includes(s.mode))stage*=tall?1.085:wide?1:1.08;
  let cx=wide?1382:W*.484,cy=wide?537:tall?1017:square?600:750;
  c.save();c.translate(cx,cy);c.scale(stage/1000,stage/1000);
  if(s.mode==='debris'){
    c.beginPath();c.rect(-523,-465,1046,930);c.clip();
  }
  art(c,P,p,s,u,t,clock,pal,opt.images||{});c.restore();
  const left=wide?123:88, right=wide?W-123:W-(tall?151:88);
  const top=wide?98:tall?166:square?82:108;
  const meta=wide?28:tall?34:26;
  const count=s.title.length;
  let titleSize=wide?100:tall?98:square?63:72;
  if(count===3&&!wide)titleSize*=.8;
  c.font='800 '+titleSize+'px '+face;
  const widest=Math.max(...s.title.map(l=>c.measureText(l).width));
  if(widest>(wide?772:right-left)*1.55)issues.push('Shorten the headline in shot '+(s.i+1));
  const letter=Math.min(1,(wide?772:right-left)/Math.max(1,widest));
  const gap=titleSize*1.04;
  const titleY=wide?470-(count-1)*gap/2:tall?344:square?191:232;
  const textW=wide?772:right-left;
  const accent=hot;
  for(let i=0;i<count;i++){
    const x=arrive((t+.05-i*.045)/.64);
    text(s.title[i],left+22*(1-x),titleY+i*gap,textW,titleSize*letter,ink,800);
  }
  const bodySize=wide?39:tall?46:square?33:38;
  const a=lines(c,s.note,textW,bodySize,face);
  const noteY=wide?titleY+(count-1)*gap+titleSize*1.02:tall?1510:square?900:1110;
  if(a.length>3)issues.push('Use a shorter note in shot '+(s.i+1));
  a.forEach((l,i)=>text(l,left,noteY+bodySize*1.24*i,textW,bodySize,dim,500));
  const y=wide?982:tall?1696:square?1030:1276;
  if(opt.guides){
    c.save();c.strokeStyle='#fc50a7';c.lineWidth=3;c.setLineDash([12,9]);c.strokeRect(left-8,top-34,right-left+16,y-top+54);c.restore();
  }
  c.restore();
  return issues;
}
// Short original foley. No voice, music, persistent noise floor or third-party assets.
function foley(p){
  const sr=48000,pcm=new Float32Array(Math.round(p.seconds*sr));
  p.shots.forEach(s=>{
    if(!s.fx||s.fx==='none')return;
    if(beats[s.mode]){soundStage(p,s,pcm,sr);return}
    if(s.mode==='dispatch'){
      const times={hold:[.39,1.26],queue:[.16,.32],ticket:[.68,1.44],check:[.16,.32],week:[.46,.74,1.02,1.30,1.58]};
      for(const time of times[s.panel]){
        const start=Math.round(sr*(s.start/p.fps+time)),stamp=s.panel==='hold'&&time>1;
        const random=rng(start);
        let body=0;
        for(let i=0;i<(stamp?10800:4500)&&start+i<pcm.length;i++){
          body+=.29*(random()*2-1-body);
          const env=Math.exp(-i/(stamp?1990:870))*Math.min(1,i/30);
          pcm[start+i]+=env*(stamp?.65*sin(i*.017)+.32*body:.41*body+.14*sin(i*.106));
        }
      }
    }
    if(s.mode==='atlas'){
      // A soft splice, paper taps and carriage strikes, separated by at least four frames.
      const rand=rng(s.i+65);
      for(let j=0;j<Math.min(s.len-5,38);j+=4){
        const pos=Math.round((s.start+j)*sr/p.fps);
        const tap=j>=12&&j<12+(s.word||'').length*3;
        for(let k=0;k<1900&&pos+k<pcm.length;k++){
          const a=k/sr,body=Math.sin(TAU*(tap?168:760)*a);
          const gain=(tap?.12:.055)*Math.min(k/20,1)*Math.exp(-a*(tap?115:240));
          pcm[pos+k]+=gain*(body+.42*(rand()*2-1))
        }
      }
      if(s.i>0){
        let low=0;
        const pos=Math.round(s.start*sr/p.fps);
        for(let k=0;k<20000&&pos+k<pcm.length;k++){
          low+=.075*(rand()*2-1-low);
          pcm[pos+k]+=.18*low*Math.sin(PI*k/20000)**2;
        }
      }
    }
    const rand=rng(p.seed+83*s.i),tick=s.fx==='tick',brush=s.fx==='brush';
    const base=Math.round((s.start/p.fps+.045)*sr);
    const n=Math.round(sr*(brush?.27:tick?.083:.31));
    let low=0,slow=0;
    for(let i=0;i<n&&base+i<pcm.length;i++){
      const x=i/sr,a=i/n;
      low+=.27*(2*rand()-1-low);slow+=.07*(low-slow);
      const e=brush?sin(PI*a)**2:Math.min(i/42,1)*Math.exp(-7*a);
      const body=tick?.36*sin(TAU*520*x)+.14*sin(TAU*823*x):.64*sin(TAU*(126-95*x)*x);
      pcm[base+i]+=e*(brush?.34*(low-slow)*(.75+.25*sin(41*x)):body+.18*low);
    }
  });
  return pcm;
}
function wav(p){
  const a=foley(p),bytes=new Uint8Array(44+a.length*2),v=new DataView(bytes.buffer);
  const put=(i,s)=>{for(let j=0;j<s.length;j++)bytes[i+j]=s.charCodeAt(j)};
  const u=(i,n)=>v.setUint32(i,n,true),h=(i,n)=>v.setUint16(i,n,true);
  put(0,'RIFF');u(4,bytes.length-8);put(8,'WAVEfmt ');u(16,16);h(20,1);h(22,1);u(24,48000);u(28,96000);h(32,2);h(34,16);put(36,'data');u(40,a.length*2);
  for(let i=0;i<a.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,a[i]))*32767),true);
  return bytes;
}
const api={crossingOptions,crossingPose,linkageAt,flightGeometry,compile,at,draw,script,foley,wav,size,formats,modes,swatches};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Forge=api;
})(globalThis);
