'use strict';
const assert=require('assert'),{createCanvas}=require('@napi-rs/canvas'),crypto=require('crypto'),fs=require('fs'),path=require('path'),E=require('./engine.js'),N=require('./render.cjs');
const profiles=E.profiles();assert.equal(profiles.length,new Set(profiles.map(p=>p.id)).size);assert.equal(profiles.length,46);assert.deepEqual(profiles.map(x=>x.id),JSON.parse(fs.readFileSync(path.join(__dirname,"../portable/styles.json"),"utf8")).profiles.map(x=>x.id));
const hash=c=>crypto.createHash('sha256').update(c.getContext('2d').getImageData(0,0,c.width,c.height).data).digest('hex');
let cases=0,unique=new Set();
for(const p of profiles)for(const [format,[w,h]] of Object.entries(E.dimensions)){
 const cv=createCanvas(Math.round(w/2),Math.round(h/2)),ctx=cv.getContext('2d'),opts={style:p.id,format,frames:60,seed:7};
 let hashes=[];for(const frame of [0,29,59]){E.draw(ctx,{...opts,frame});const b=hash(cv);E.draw(ctx,{...opts,frame});assert.equal(hash(cv),b,p.id+' nondeterministic');hashes.push(b);cases++}
 E.draw(ctx,{...opts,frame:0});assert.equal(hash(cv),hashes[0],p.id+' seek-back');assert(new Set(hashes).size>=2,p.id+' no motion');if(format==='wide')unique.add(hashes[1]);
}
assert.equal(unique.size,profiles.length,'duplicate midframe styles');
const good={schema_version:1,style:profiles[0].id,name:'Proof',format:'wide',fps:24,frames:60,seed:8};
for(const bad of [{style:'not-found'},{format:'wide;rm'},{frames:0},{frames:1801},{seed:-1},{fps:15},{text:'x'.repeat(61)},{asset:'http://example.com'},{caption:'true'}])assert.throws(()=>N.plan({...good,...bad}));
console.log(JSON.stringify({status:'PASS',profiles:profiles.length,formats:4,deterministic_frame_cases:cases,unique_wide_midframes:unique.size,adverse_inputs:9,creative_approval:'PENDING'},null,2));
