'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas'),E=require('../engine.js');
const report={samples:0,checks:[],issues:[]};
for(const dir of ['films','templates']){
 for(const name of fs.readdirSync(path.resolve(__dirname,'..',dir)).filter(f=>f.endsWith('.json')).sort()){
  const file=dir+'/'+name,p=E.compile(require('../'+file));let n=0;
  for(const shape of Object.keys(E.formats)){
   const [w,h]=E.size(shape,.5),cv=createCanvas(w,h),c=cv.getContext('2d');
   for(const s of p.shots){
    for (const f of [s.start,Math.floor((s.start+s.end)/2),s.end-1]){
     const issues=E.draw(c,p,f,shape);
     if(issues.length)report.issues.push({file,f,shape,issues});
     n++;
    }
   }
  }
  report.checks.push({file,frames:p.frames,samples:n});
  report.samples+=n;
 }
}
console.log(JSON.stringify(report,null,2));
assert.deepEqual(report.issues,[]);
