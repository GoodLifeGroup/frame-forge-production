'use strict';
const fs=require('node:fs'),path=require('node:path'),T=require('../takes-core.js'),E=require('../engine.js');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8').replace(/\r\n/g,'\n');
function ok(x,msg){if(!x)throw Error(msg)}
function rejects(fn){try{fn()}catch{return}throw Error('Expected failure')}
const grid=require('./take-grid.cjs')(),all=Object.values(grid);
ok(all.length===16,'Variant grid');
const original=read('films/crossing.json'),a=JSON.parse(original),B=T.variant(a,'light');
ok(JSON.stringify(a)===JSON.stringify(JSON.parse(original)),'A changed');
ok(JSON.stringify(a)===JSON.stringify(T.variant(B,'light')),'Undo');
let bounds=0;
for(const movie of all)for(const shape of Object.keys(E.formats)){
 const [W,H]=E.size(shape),m=E.compile(movie);
 for(let n=0;n<m.frames;n++){
  const {u,s,t}=E.at(m,n),v=E.crossingPose(s,u,t,W,H);
  const X=W/2+(v.x+v.pan)*v.zoom,Y=H*.46+(v.y-H*.46)*v.zoom;
  for(const x of [-178,178])for(const y of [108,350]){
   const k=v.scale*v.zoom,c=Math.cos(v.roll),h=Math.sin(v.roll);
   const px=X+k*(c*x-h*y),py=Y+k*(h*x+c*y);
   ok(px>=0&&px<W&&py>=0&&py<H,'Cabin crop '+shape+' f'+n)
  }
  bounds++
 }
}
const q={...B,fps:24,shots:[{...B.shots[0],sec:4}]};
const real=T.pair(a,q),phase=T.pair(a,q,'phase');
ok(real.length===120&&real.frame(119)[1]===95,'Clock match');
ok(phase.frame(269)[1]===95,'Fraction match');
rejects(()=>T.variant(a,'no'));rejects(()=>phase.frame(-1));rejects(()=>real.frame(120));
rejects(()=>T.pair(a,q,'bad'));rejects(()=>T.validate({...a,shots:[{...a.shots[0],wind:'bad'}]}));
const review=JSON.parse(read('examples/crossing-review.json'));
ok(JSON.stringify(T.record(...review.projects,review.mode,review.shape,review.current[0],review.change,review.choice,review.note))===JSON.stringify(review),'Review mismatch');
console.log({grid:all.length,bounds})
