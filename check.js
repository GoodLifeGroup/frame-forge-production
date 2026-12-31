'use strict';
const el=id=>document.getElementById(id);
function offer(id,b,name){
  el(id).hidden=false;
  el(id).onclick=()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  };
}
const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
el('go').onclick=async()=>{
  el('go').disabled=true;el('get').hidden=true;el('movie').hidden=true;
  const report={status:'FAIL',time:new Date().toISOString(),samples:0,jpeg:0,skipped:[],issues:[]};
  const canvas=el('test'),c=canvas.getContext('2d',{willReadFrequently:true});
  const snapshot=()=>c.getImageData(0,0,canvas.width,canvas.height).data;
  try{
    for(const film of Object.values(REELS)){
      const p=Forge.compile(film);
      if(p.shots.some(s=>s.mode==='poster')){report.skipped.push(p.name);continue}
      for(const shape of Object.keys(Forge.formats)){
        [canvas.width,canvas.height]=Forge.size(shape,2/3);
        el('status').textContent='Checking '+p.name+' / '+shape;await pause();
        for(const s of p.shots){
          const test=f=>{
            const issues=Forge.draw(c,p,f,shape);
            if(issues.length)report.issues.push({project:p.name,shape,f,issues});
            report.samples++;
          };
          test(s.start);
          const a=snapshot();let variation=false;
          for(let i=4;i<a.length;i+=76)if(Math.abs(a[i]-a[0])+Math.abs(a[i+1]-a[1])+Math.abs(a[i+2]-a[2])>40){variation=true;break}
          if(!variation)throw Error('Flat image at '+s.start);
          test(s.start+Math.floor(s.len/2));test(s.end-1);
          Forge.draw(c,p,s.start,shape);const b=snapshot();
          if(a.some((v,i)=>v!==b[i]))throw Error('Seek mismatch at '+s.start);
        }
      }
    }
    const project=Forge.compile({name:'Test',series:'Local',fps:24,theme:'iris',seed:7,shots:[
      {mode:'wave',sec:2,title:['Two seconds'],note:'A pulse and a sweep.',tag:'Playback test',fx:'thud'}]});
    canvas.width=640;canvas.height=360;
    const frames=[];
    for(let i=0;i<project.frames;i++){
      Forge.draw(c,project,i,'wide');
      const b=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
      if(!b||b.type!=='image/jpeg')throw Error('Browser JPEG unavailable');
      frames.push(new Uint8Array(await b.arrayBuffer()));report.jpeg++;
    }
    const result=new Blob(makeAVI(640,360,24,frames,Forge.wav(project).subarray(44)),{type:'video/x-msvideo'});
    report.aviBytes=result.size;
    offer('movie',result,'playback-test.avi');
    report.status=report.issues.length||report.skipped.length||!report.samples?'REVIEW':'SAMPLES_PASS';
  }catch(e){report.error=e.message}
  finally{
    el('go').disabled=false;el('status').textContent=report.status;
    el('report').textContent=JSON.stringify(report,null,2);
    offer('get',new Blob([el('report').textContent],{type:'application/json'}),'local-check.json');
  }
};
