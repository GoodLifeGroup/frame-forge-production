// Regression gate. The theatre frame cannot inherit a series banner, cut ordinal or progress strip.
'use strict';
const E=require('../engine.js'), assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas'),hash=require('node:crypto').createHash;
const projects=Object.fromEntries(['fit','ember','night','rings','mail'].map(k=>[k,require('../films/'+k+'.json')]));
let pairs=0,changed=0;
for (const [key,src] of Object.entries(projects)) {
 const original=E.compile(src);
 if(['fit','ember','mail'].includes(key)){
   assert.throws(()=>E.compile({...src,shots:[{...src.shots[0],beat:'misspelled'}]}));
   assert.equal(original.frames,key==='fit'?510:key==='mail'?720:750)
 }
 const control=E.compile({...src,series:'Fiction / Illustrative example',
   shots:[...src.shots.map(s=>({...s,tag:'01/06'})),src.shots.at(-1)]});
 for(const shape of ['wide','tall','square','feed']){
   const cv=createCanvas(...E.size(shape,.5)),ctx=cv.getContext('2d');
   function paint(p,f){
     assert.deepEqual(E.draw(ctx,p,f,shape),[]);
     return hash('sha256').update(cv.data()).digest('hex')
   }
   for(const s of original.shots){
     const f=s.start+Math.floor(s.len*.6);
     const a=paint(original,f);
     assert.equal(a,paint(control,f),'Leaked editor label, total length or progress on '+key);
     assert.notEqual(a,paint(original,s.end-1),'Identical staging');
     assert.equal(a,paint(original,f),'Reverse seek mismatch');
     pairs++;changed++
   }
 }
}
const a=E.compile(projects.ember),b=E.compile({...projects.ember,shots:projects.ember.shots.map(s=>({...s,fx:'none'}))});
assert.ok(E.foley(b).every(v=>!v));
const samples=E.foley(a);
assert.equal(samples.length,1200000);
assert.deepEqual(E.foley(a),samples);
console.log(JSON.stringify({status:'PASS',metadata_pairs:pairs,reverse_seeks:pairs,moving_pairs:changed,audio_samples:samples.length}));
