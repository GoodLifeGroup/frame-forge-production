'use strict';
const C=require('../inspect-core.js'),{plan}=require('./assemble.cjs');
function check(){
  let tests=0;
  function must(q){if(!q)throw Error('Study check '+(tests+1));tests++}
  const black=C.gray(Uint8Array.from([0,0,0,255])),white=C.gray(Uint8Array.from([255,255,255,255]));
  must(C.delta(black,white)===1);
  const samples=[0,0,.15,.36,0,0,.52,.6,.19,0,.13,0].map((d,i)=>({t:i/3,d}));
  const cuts=C.candidates(samples,4,.2);
  must(cuts.length===2&&cuts[0]===1&&cuts[1]===7/3);
  must(C.candidates(samples,4,.65).length===0);
  must(C.candidates([{t:.1,d:.9},{t:1,d:.51},{t:1.2,d:0},{t:1.4,d:.92},{t:2.8,d:.8}],3).join()==='1.4');
  const shots=C.shots(4,cuts);
  must(shots.length===3&&shots[0].midSec===.5&&shots.at(-1).outSec===4);
  must(C.shots(1,[])[0].length===1);
  const md=C.report(shots,{duration:4,width:80,height:40,rate:3,threshold:.2},{1:'Angle | <bad>'});
  must(md.includes('Angle')&&!md.includes('<bad>'));
  const job=C.edl(shots,'demo.mp4');
  must(job.clips.every(c=>c.approved===false)&&job.clips[1].stop===70);
  const fails=fn=>{try{fn()}catch{return true}return false};
  must(fails(()=>plan(job)));
  for(const c of job.clips){c.approved=true;c.rights='Synthetic QA fixture'}
  must(plan(job).frames===120);
  must(fails(()=>C.shots(4,[3,2])));
  must(fails(()=>C.shots(4,[4])));
  must(fails(()=>C.shots(4,[NaN])));
  must(fails(()=>C.candidates(samples,4,0)));
  must(fails(()=>C.delta([1],[])));
  return {studyAssertions:tests};
}
if(require.main===module)console.log(check());
module.exports={check};
