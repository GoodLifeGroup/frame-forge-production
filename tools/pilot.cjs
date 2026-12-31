/* Compare two workflows on the same held-out jobs. Local decisions only. */
'use strict';
function evaluate(run){
  const seen=new Set(),blocked=[],diff=[];
  const valid=n=>Number.isFinite(n)&&n>=0;
  if(!Array.isArray(run.cases)||!run.cases.length||!Number.isInteger(run.minPairs)||run.minPairs<1||
    !valid(run.requiredSaving)||run.requiredSaving>=1||!valid(run.costCap))throw Error('Missing decision rules');
  let before=0,after=0,external=0,firstPass=0;
  for(const x of run.cases){
    if(!x||typeof x.id!=='string'||!x.id.trim()||seen.has(x.id))throw Error('Every case needs a unique identifier');
    seen.add(x.id);
    const a=x.baseline,b=x.candidate;
    if(!a||!b||![a.minutes,b.minutes,b.cash].every(valid)||!a.minutes||!b.minutes||typeof b.firstPass!=='boolean')throw Error('Missing measurements for '+x.id);
    if(x.heldOut!==true||x.sameBrief!==true)blocked.push(x.id+' needs a fresh matched case');
    for(const gate of ['facts','rights','sync','delivery','humanReview'])
      if(b[gate]!==true)blocked.push(x.id+' failed '+gate);
    if(!b.firstPass&&b.repaired!==true)blocked.push(x.id+' needs a retest');
    before+=a.minutes;after+=b.minutes;external+=b.cash;firstPass+=Number(b.firstPass);
    diff.push({id:x.id,minutesSaved:a.minutes-b.minutes})
  }
  const ratio=1-after/before,n=seen.size;
  if(n<run.minPairs)blocked.push('Sample below declared minimum');
  if(ratio<run.requiredSaving-1e-9)blocked.push('Time target missed');
  if(external>run.costCap+1e-9)blocked.push('Cost ceiling exceeded');
  return {state:blocked.length?'HOLD':'ELIGIBLE FOR REVIEW',example:run.example===true,pairs:n,firstPass,
    minutesBefore:before,minutesAfter:after,minutesSaved:before-after,savingPercent:+(100*ratio).toFixed(2),
    externalCash:external,blocked,diff}
}
if(require.main===module){
  const run=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8'));
  console.log(JSON.stringify(evaluate(run),null,2));
}
module.exports={evaluate};
