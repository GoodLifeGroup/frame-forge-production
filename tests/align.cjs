const A=require('../tools/align.cjs'),E=require('../engine.js'),assert=require('node:assert/strict');
const src=require('../films/mail.json'),words=require('../examples/anchor-words.json'),req=require('../examples/anchors.json');
const x=A(src,words,req),y=A(src,words.map(([word,start,end])=>({word,start,end})),req);
assert.deepEqual(x,y);
assert.deepEqual(x.project,src);
assert.equal(x.report.frames,720);
assert.equal(x.report.anchors[4].start,417);
assert.equal(A({...src,voiceLeadFrames:4},words,req).report.anchors[4].start,421);
let rejects=0;
for(const variation of [{occurrence:9},{occurrence:1},{frames:999},{phrase:'missing phrase'},{edge:'middle'}]){
 const bad=structuredClone(req);Object.assign(bad.cuts[4],variation);
 assert.throws(()=>A(src,words,bad));rejects++
}
assert.throws(()=>A(src,[...words].reverse(),req));
assert.throws(()=>A(src,words,{...req,duration:1}));
for(const [idx,val] of [[0,{hull:'00'}],[1,{route:[[1,0]]}],[1,{beat:'unknown'}]]){
 const bad=structuredClone(src);Object.assign(bad.shots[idx],val);assert.throws(()=>E.compile(bad))
}
const p=E.compile(src);assert.equal(E.foley(p).length,1152000);
console.log(JSON.stringify({status:'PASS',wordFormats:2,anchors:x.report.anchors.length,invalidInputs:rejects+5,frames:p.frames}));
