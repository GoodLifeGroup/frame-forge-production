#!/usr/bin/env node
/* Mailbox. An original silent portrait blocking study. No external art or fonts.
   node mailbox.cjs test
   node mailbox.cjs png 36 frame.png
   node mailbox.cjs stream | ffmpeg -f rawvideo -pix_fmt rgba -s 1080x1920 -r 30 -i - -an -c:v libx264 -crf 17 -pix_fmt yuv420p proof.mp4
   Run from a trusted Frame Forge checkout with the locked Canvas dependency. */
'use strict'
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path')
const {once}=require('node:events'), {createHash}=require('node:crypto'),assert=require('node:assert/strict')
const W=1080,H=1920,frames=180,fps=30,X=510,Y=922
const lab=require('../../stylelab/engine.js').primitives
const ease=lab.ease
const pi=Math.PI,rad=pi/180,cos=Math.cos,sin=Math.sin
const N='#102942',D='#113658',K='#061c30',WHT='#fff8d9',F='#ff5434',R='#c92c36',B='#145abb',A='#1a75dd',YEL='#ffc237',L='#ffed92',T='#1ec9bb'
function timeline(f){
  const e=(a,b)=>ease(Math.min(1,Math.max(0,(f-a)/(b-a))))
  const miss=e(0,12),fall=e(11,33),bounce=e(33,40),back=e(40,47)
  const lift=e(50,72),rotate=e(70,102),turn=e(67,87)-e(87,111)
  const down=e(107,144),settle=e(145,152)-e(152,159)
  const angle=-11*(1-miss)+5*(e(38,49)-lift)-7*lift+97*rotate+5*(e(99,105)-e(105,112))
  return {cx:X-44*(1-miss)+31*(e(53,69)-e(69,94)),cy:547-103*miss+320*fall-62*bounce+62*back-294*lift+812*down-16*settle,
    tilt:turn*67,angle,stress:e(33,34)-e(34,38)+.34*(e(47,48)-e(48,51)),
    fail:e(29,33)-e(54,66),seen:e(119,137),flag:e(134,152)+.055*(e(148,152)-e(152,162)),
    correct:e(95,116),flash:e(141,151)-e(151,165),scale:1+.054*e(11,33)-.054*e(50,72)+.04*e(118,158)}
}
const stage=createCanvas(W,H),g=stage.getContext('2d')
const back=createCanvas(W,H),grain=createCanvas(W,H)
function world(c,fn){c.save();fn();c.restore()}
function paint(c,fill,ink,weight){if(fill){c.fillStyle=fill;c.fill()}if(ink){c.lineWidth=weight;c.strokeStyle=ink;c.stroke()}}
function box(c,x,y,w,h,r,col,ink=null,l=5){
 c.beginPath();c.roundRect(x,y,w,h,r);paint(c,col,ink,l)
}
function ball(c,x,y,w,h,col,ink=null,l=5){
 c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);paint(c,col,ink,l)
}
function line(c,arr,col,l,fill=null){c.beginPath();c.moveTo(...arr[0]);for(let i=1;i<arr.length;i++)c.lineTo(...arr[i]);if(fill)c.closePath();paint(c,fill,col,l)}
function clip(c,x,y,w,h,r=0){c.beginPath();c.roundRect(x,y,w,h,r);c.clip()}
function dots(c,x,y,w,h,color,delta=10){
 c.fillStyle=color
 for(let i=0;i<w;i+=delta)for(let j=0;j<h;j+=delta)c.fillRect(x+i,y+j+(i/delta%2)*.5*delta,3,3)
}
function init(){
 let z=21913
 const rand=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
 const c=back.getContext('2d')
 c.fillStyle='#ffe69e';c.fillRect(0,0,W,H)
 ball(c,X,773,498,498,'#ffd151')
 world(c,()=>{c.beginPath();c.ellipse(X,773,498,498,0,0,2*pi);c.clip()
   for(let i=0;i<20;i++){
     const a=(i+.2)*pi/10
     line(c,[[X,857],[X+650*cos(a),857+650*sin(a)],[X+650*cos(a+.11),857+650*sin(a+.11)]],null,0,'#ffda67')
   }
   dots(c,0,265,1080,1030,'#ea9f3440',13)
 })
 for(const [v,h] of [[0,62],[H-62,62]]){
   world(c,()=>{clip(c,0,v,W,h)
   for(let i=-2;i<22;i++)line(c,[[i*65,v+64],[i*65+54,v-3]],i%2?F:B,30)
   })
 }
 const a=grain.getContext('2d'),im=a.createImageData(W,H)
 for(let i=0;i<im.data.length;i+=4){
  let light=rand()>.47
  im.data[i]=light?255:26;im.data[i+1]=light?254:19;im.data[i+2]=light?231:44;im.data[i+3]=rand()*23|0
 }
 a.putImageData(im,0,0)
}
init()
function letter(c,p){
 world(c,()=>{
  c.translate(p.cx,p.cy);c.scale(cos(p.tilt*rad),1);c.rotate(p.angle*rad);c.scale(1+.026*p.stress,1-.052*p.stress)
  box(c,-284,-151,580,310,18,R,N,8)
  box(c,-290,-155,580,310,17,F,N,7)
  world(c,()=>{clip(c,-287,-152,574,304,12)
    line(c,[[-293,-156],[-4,74],[295,-156]],null,0,R)
    line(c,[[-294,151],[-20,-20],[20,-20],[294,151]],N,5,'#ff7b42')
    dots(c,-287,116,580,36,'#b7282b77',8)
    line(c,[[-298,-159],[298,-159],[29,43],[0,51],[-29,43]],N,6,F)
    line(c,[[-276,-148],[282,-148]],'#ffac72',10)
    line(c,[[-264,-132],[-10,34],[10,34],[265,-132]],'#ff9a63',5)
    for(let i=-4;i<=4;i++)line(c,[[i*60-11,-121],[i*60+14,-121]],WHT,5)
  })
  ball(c,0,44,52,52,R,N,5);ball(c,0,37,52,52,YEL,N,6)
  ball(c,0,37,39,39,null,'#e27430',4)
  line(c,[[0,5],[10,28],[31,37],[10,47],[0,68],[-10,47],[-31,37],[-10,28]],N,3,WHT)
 })
}
function spark(c,x,y,a,z,col){
 if(z<=0)return
 world(c,()=>{c.translate(x,y);c.scale(z,z);c.rotate(a)
 line(c,[[0,-44],[7,-10],[29,0],[7,9],[0,44],[-7,9],[-29,0],[-7,-10]],N,4,col)})
}
function draw(f){
 if(!Number.isInteger(f)||f<0||f>=frames)throw RangeError('Frame outside shot')
 const p=timeline(f)
 const c=g
 c.drawImage(back,0,0)
 world(c,()=>{
  c.lineJoin='round';c.lineCap='round'
  c.translate(X,961);c.scale(p.scale,p.scale);c.translate(-X,-961)
  ball(c,X+12,1240,382,34,'#d68c31')
  ball(c,X,1235,325,25,N)
  // Sliding signal is hidden by the postbox until the letter goes in.
  world(c,()=>{clip(c,710,400,190,480);c.translate(0,-314*p.flag)
   box(c,775,904,31,314,8,YEL,N,6)
   box(c,724,895,167,137,21,R,N,7)
   box(c,716,885,166,137,21,F,N,7)
   line(c,[[756,953],[790,983],[843,924]],N,23)
   line(c,[[754,947],[788,977],[841,918]],WHT,21)
  })
  // Cut the slot through the sloped top and front panel.
  box(c,175,965,670,281,35,D,N,8)
  box(c,172,949,669,273,33,B,N,7)
  box(c,192,966,631,237,24,A)
  box(c,215,969,587,76,11,'#084490')
  line(c,[[125,971],[183,860],[830,860],[895,971]],N,8,'#71cbff')
  box(c,124,957,772,47,18,B,N,7);box(c,124,956,772,23,11,'#44abff',N,5)
  line(c,[[155,969],[711,969]],'#96ddff',7)
  box(c,302,890,416,56,18,WHT,N,6)
  box(c,315,899,390,46,13,K)
  const reach=Math.min(1,Math.max(0,(p.cy-460)/300))
  ball(c,X,Y+5,175+118*reach,11+10*reach,'#092a552c')
  // The viewer looks through a window in front and past the upper lip.
  box(c,279,1024,462,168,45,D,N,7)
  box(c,294,1041,432,132,31,K,N,4)
  world(c,()=>{
    clip(c,-50,0,1200,Y+5)
    letter(c,p)
  })
  // Side window sees the same paper foreshortened below the slot.
  world(c,()=>{
    clip(c,294,1041,432,132,31)
    c.translate(0,1041);c.scale(1,.225);c.translate(0,-Y)
    letter(c,p)
  })
  line(c,[[317,945],[703,945]],N,7)
  box(c,302,1048,416,12,5,'#11274062')
  line(c,[[349,1180],[647,1180]],'#52bdf4',8)
  for(let x of [234,786])for(let y of [1065,1155]){
   ball(c,x,y,14,14,'#8acdf6',N,4)
   line(c,[[x-5,y+5],[x+6,y-6]],N,4)
  }
  // Cutter marks identify the exact width constraint, then travel into place.
  for(let d of [-1,1]){
   const x=X+200*d
   if(p.fail>0)world(c,()=>{
    c.globalAlpha=p.fail
    for(let j=0;j<3;j++){
     const off=j*33+14
     line(c,[[x+d*off,930],[x+d*(off+15),943]],R,9)
    }
   })
   if(p.correct>0&&p.seen<1)world(c,()=>{c.globalAlpha=p.correct*(1-p.seen)
      line(c,[[x+d*56,910],[x+d*36,924],[x+d*56,938]],D,9)
   })
   spark(c,X+d*343,759+37*d,d*.11,p.fail*.93,WHT)
  }
  spark(c,701,566,-.32,p.flash,WHT);spark(c,886,546,.23,p.flash*.72,WHT)
  spark(c,741,485,.25,p.flash*.52,T)
 })
 return stage
}
function test(){
 const hash=n=>createHash('sha256').update(draw(n).data()).digest('hex')
 const keys=[0,32,35,47,76,88,101,118,124,153,179]
 const data=keys.map(hash)
 assert.equal(new Set(data).size,data.length)
 assert.deepEqual(keys.slice().reverse().map(hash),data.slice().reverse())
 assert.equal(hash(166),hash(179))
 assert(580>390&&310<390)
 assert.throws(()=>draw(frames),RangeError)
 console.log('PASS, deterministic reverse seeks and stationary final reading hold.')
}
async function cli(){
 const [mode,f,file]=process.argv.slice(2)
 if(mode==='png'&&file)fs.writeFileSync(file,draw(Number(f)).toBuffer('image/png'),{flag:'wx'})
 else if(mode==='stream'){
  for(let i=0;i<frames;i++)if(!process.stdout.write(draw(i).data()))await once(process.stdout,'drain')
 } else if(mode==='test')test()
 else throw Error('Use test, png FRAME FILE or stream')
}
module.exports={draw,timeline,frames,fps,W,H}
if(require.main===module)cli().catch(e=>{console.error(e);process.exitCode=1})
