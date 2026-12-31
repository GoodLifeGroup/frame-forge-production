'use strict';
const {plan}=require('./assemble.cjs'),{evaluate}=require('./pilot.cjs');
const job=require('../examples/assembly.json'),run=require('../examples/pilot.json');
function check(){
  const must=(x,m)=>{if(!x)throw Error(m)};
  const p=plan(job);let rejects=0;
  must(p.frames===295&&p.markers[2].start===195&&p.w===1920&&p.graph.includes('concat=n=3'),'Edit list');
  for(const d of [{file:'../clip.mp4'},{approved:false},{stop:4},{first:-1},{fit:'stretch'},{rights:''}])
    try{plan({...job,clips:[{...job.clips[0],...d}]})}catch{rejects++}
  must(rejects===6,'Rejection tests');
  const other=plan({...job,format:'tall',clips:[{...job.clips[0],fit:'cover'}]});
  must(other.h===1920&&other.graph.includes('crop=1080:1920'),'Vertical crop');
  const report=evaluate(run);
  must(report.state==='HOLD'&&report.minutesSaved===70&&report.blocked[0].includes('humanReview'),'HOLD');
  const pass=JSON.parse(JSON.stringify(run));
  pass.cases[1].candidate.humanReview=true;
  must(evaluate(pass).state==='ELIGIBLE FOR REVIEW','Trial pass');
  pass.cases[1].candidate.cash=1;
  must(evaluate(pass).state==='HOLD','Spend cap');
  for(const d of [{minPairs:4},{requiredSaving:.3}])must(evaluate({...pass,...d,costCap:1}).state==='HOLD','Threshold');
  for(const cases of [[],[run.cases[0],run.cases[0]],[{id:'open'}]])try{evaluate({...run,cases})}catch{rejects++}
  must(rejects===9,'Missing pilot measurements');
  return {assemblyFrames:p.frames,expectedThrows:rejects,syntheticPilot:report.state}
}
if(require.main===module)console.log(check());
module.exports={check};
