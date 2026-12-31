'use strict';
// No packages required. This adapter checks the frame program, not a particular font rasterizer.
const E=require('./engine.js'),avi=require('./avi.js');
const fs=require('node:fs'),assert=require('node:assert/strict');
const ok=(v,m)=>{if(!v)throw Error(m)};
function model(w,h){
  let depth=0,total=0,face='600 32px sans-serif';
  const fn=(...a)=>{for(const n of a)if(typeof n==='number'&&!Number.isFinite(n))throw Error('Nonfinite draw call');total++};
  const ctx={canvas:{width:w,height:h},save(){depth++},restore(){ok(depth-->0,'Unbalanced state')},
    get font(){return face},set font(v){face=v},
    measureText(s){return {width:[...s].reduce((z,ch)=>z+("ilI .,’:|!".includes(ch)?.275:"wWmM".includes(ch)?.91:ch===ch.toUpperCase()?.67:.54),0)*parseFloat(face.split(' ')[1])}},
    depth:()=>depth,count:()=>total};
  for(const k of ['scale','translate','rotate','beginPath','moveTo','lineTo','ellipse','clip','fillRect','rect','bezierCurveTo','closePath','stroke','fill','fillText','setLineDash','strokeRect','drawImage'])ctx[k]=fn;
  for(const k of ['createLinearGradient','createRadialGradient'])ctx[k]=(...a)=>{fn(...a);return {addColorStop:fn}};
  return ctx;
}
function audit(reels){
  let frames=0,seconds=0,cuts=0;
  for(const film of Object.values(reels)){
    const p=E.compile(film);
    const images=Object.fromEntries(p.shots.filter(s=>s.mode==='poster').map(s=>[s.file,{width:1200,height:800}]));
    seconds+=p.seconds;cuts+=p.shots.length;
    for(const s of p.shots){
      ok(E.at(p,s.start).s.i===s.i&&E.at(p,s.end-1).s.i===s.i,'Cut boundary');
    }
    assert.throws(()=>E.at(p,p.frames));
    assert.throws(()=>E.compile({...film,fps:0}));
    assert.throws(()=>E.compile({...film,shots:[{...film.shots[0],sec:NaN}]}));
    assert.throws(()=>E.compile({...film,shots:[{...film.shots[0],mode:'missing'}]}));
    assert.throws(()=>E.compile({...film,shots:[{...film.shots[0],mode:'poster',file:'../a.png'}]}));
    for(const shape of Object.keys(E.formats)){
      const c=model(...E.size(shape));
      for(let f=0;f<p.frames;f++){
        const start=c.count();
        const warnings=E.draw(c,p,f,shape,{images});
        ok(!warnings.length,p.name+' / '+shape+' / '+f+' '+warnings);
        ok(!c.depth()&&c.count()>start+5,'Drawing failed');
        frames++;
      }
    }
    const audio=E.wav(p),v=new DataView(audio.buffer);
    ok(v.getUint32(40,true)===Math.round(p.seconds*96000)&&audio.length===44+Math.round(p.seconds*96000),'Bad audio length');
    let peak=0;
    for(let i=44;i<audio.length;i+=2)peak=Math.max(peak,Math.abs(v.getInt16(i,true)));
    ok((peak>0||p.shots.every(s=>!s.fx||s.fx==='none'))&&peak<32767,'Silent or clipped audio fixture');
    ok(E.script(p).trim().split('\n\n').length===p.shots.length,'Cue count');
  }
  return {reels:Object.keys(reels).length,frames,seconds,cuts};
}
function riff(){
  // Synthetic JPEG markers exercise chunk layout and padding only.
  let chunkCount=0;
  for(const fps of [24,25,30,50,60]){
    const images=Array.from({length:fps},(_,i)=>new Uint8Array(i%2?[255,216,9,255,217]:[255,216,255,217]));
    const parts=avi(640,360,fps,images,new Uint8Array(96000));
    const a=new Uint8Array(parts.reduce((n,v)=>n+v.length,0));
    let offset=0;for(const b of parts){a.set(b,offset);offset+=b.length}
    const tag=k=>String.fromCharCode(...a.slice(k,k+4)),d=k=>new DataView(a.buffer).getUint32(k,true);
    ok(tag(0)==='RIFF'&&tag(8)==='AVI '&&d(4)===a.length-8,'RIFF size');
    ok(tag(20)==='hdrl'&&tag(24)==='avih'&&d(48)===fps&&d(64)===640&&d(68)===360,'header');
    let base=20+d(16)+8;
    ok(tag(base)==='movi','movi');
    const index=base+d(base-4);
    ok(tag(index)==='idx1'&&d(index+4)===2*fps*16,'index size');
    let cur=base+4;
    for(let i=0;i<2*fps;i++){
      const k=index+8+i*16;
      ok(d(k+8)+base===cur&&tag(cur)===(i%2?'01wb':'00dc')&&tag(k)===tag(cur),'index entry');
      ok(d(k+12)===d(cur+4)&&d(cur+4)===(i%2?96000/fps:images[i>>1].length),'entry length');
      cur+=8+d(cur+4)+(d(cur+4)&1);chunkCount++;
    }
    ok(cur===index,'padding');
  }
  return chunkCount;
}
if(require.main===module){
  require('./catalog.js');
  for(const [k,v] of Object.entries(globalThis.REELS))
    assert.deepEqual(v,JSON.parse(fs.readFileSync(__dirname+'/films/'+k+'.json','utf8')),'Run node catalog.cjs');
  console.log({...audit(globalThis.REELS),riffChunks:riff()});
}
module.exports={audit,riff};
