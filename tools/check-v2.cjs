'use strict';
const E=require('../engine.js'),D=require('./desk.cjs');
const geometry=(E,p,shape,log=false)=>{
  const [w,h]=E.size(shape), issues=new Set(),critical=new Set(),n={sampled:0};
  for(let f=0;f<p.frames;f++){
    let {s}=E.at(p,f);if(s.mode!=='atlas')continue;
    let {A,B,curve,v,wide,tall,square,local}=E.flightGeometry(s,p.shots[s.i-1],f,w,h);
    let plane=curve(v),zones=[]
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    if(wide)zones.push(['headline',432,490,350,349],['word',430,890,255,51]);
    else zones.push(['headline',w*.49,tall?317:square?148:186,(w-166)/2+12,(tall?330:square?210:257)/2+15],['word',w*.72,tall?566:square?317:390,(s.word||'').length*(tall?67:50)/2+10,tall?46:35],['note',w*.49,tall?1600:square?916:1142,470,tall?136:square?94:107]);
    for(const [i,pt] of [A,B].entries())zones.push([i?'Paris':'London',clamp(pt[0]+(i?-252:-124),wide?930:145,w-145),pt[1]+(i?0:195),120,35])
    let d=wide||tall?95:74;
    zones.push(['plane',...plane,d,d]);
    for(let i=0;i<zones.length;i++){
      let [name,x,y,X,Y]=zones[i];if(x-X<0||x+X>w||y-Y<0||y+Y>h)critical.add(name+' out in '+shape)
      for(let j=0;j<i;j++){
        let [other,a,b,U,V]=zones[j],dx=Math.round(X+U-Math.abs(x-a)),dy=Math.round(Y+V-Math.abs(y-b));
        if(dx>0&&dy>0){issues.add(name+' v '+other+' #'+s.i);if(log&&!(f%40))console.log([shape,f,name,other,dx,dy])}
      }
    }
    n.sampled++;
  }
  return {...n,issues:[...issues],critical:[...critical]}
};
function checks(reels,t,proj,words,meta){
  let passed=0,rejected=0,samples=0;
  function must(q,m){if(!q)throw Error(m);passed++}
  function bad(fn,m){try{fn()}catch(e){rejected++;return}throw Error('Accepted '+m)}
  const h=D.kit(proj,{},words),r=E.compile(h['retimed.json']),q=h['word-frames.json'];
  must(q[2].token==='go'&&q[2].n===2&&q[2].frame===58,'Repeated tokens');
  must(r.shots[1].start===52&&r.frames===127&&r.voiceLeadFrames===4,'Cut / tail');
  must(h['aligned.srt']==='1\n00:00:00,133 --> 00:00:01,300\nGo once.\n\n2\n00:00:01,933 --> 00:00:02,933\nGo twice.\n','Caption timings');
  must(h['timeline.json'][0].endExclusive===52&&h['timeline.json'][1].start===52,'Timeline');
  must(h['asset-review.json'].every(s=>s.approved===false&&!s.source),'Unreviewed media');
  bad(()=>D.wordClock(proj,words.slice(1)),'missing word');
  bad(()=>D.wordClock(proj,words.concat({word:'tail',start:3,end:4})),'extra word');
  bad(()=>D.wordClock(proj,[{word:'Stop',start:0,end:.3},...words.slice(1)]),'wrong transcript');
  bad(()=>D.wordClock(proj,[{word:'Go',start:0,end:.5},...words.slice(1)]),'overlap');
  bad(()=>D.wordClock(proj,[{word:'Go\n',start:0,end:.3},...words.slice(1)]),'newline');
  bad(()=>D.wordClock(proj,[]),'empty audio');
  bad(()=>E.compile({...proj,voiceLeadFrames:60}),'out-of-range lead');
  bad(()=>E.compile({...proj,shots:[{...reels.channel.shots[0],camera:[100,0,4]}]}),'map out of coverage');
  bad(()=>E.compile({...proj,shots:[{...reels.channel.shots[0],via:[1.2,3]}]}),'invalid progress');
  const p=E.compile(reels.channel);
  const long={...p,seconds:30};
  const chapters=[{start:0,label:'Set'},{start:10,label:'Move'},{start:20,label:'Hold'}];
  must(D.chapterList(long,chapters).join('|')==='00:00 Set|00:10 Move|00:20 Hold','Chapters');
  must(!D.chapterList(p,chapters).length,'Short last chapter');
  must(!D.chapterList(long,[...chapters].reverse()).length,'Bad chapter order');
  must(!D.chapterList(long,chapters.slice(0,2)).length,'Only two chapters');
  must(!D.publish(p,meta).video,'Sample must be held');
  // Syntactic fixtures. No URL here is fetched or included in a release.
  const ready={...meta,reviewed:true,actualSeconds:p.seconds,thumbnailUrl:'https://www.youtube.com/fixture.jpg',embedUrl:'https://www.youtube.com/fixture',uploadDate:'2025-06-18T10:00:00Z'};
  must(D.publish(p,ready).video.duration==='PT27.5S','Valid metadata');
  for(const delta of [{reviewed:false},{actualSeconds:24},{thumbnailUrl:'https://example.org/x'},{embedUrl:''},{description:''},{uploadDate:'2025-02-30T01:00:00Z'}])
     must(!D.publish(p,{...ready,...delta}).video,'Withhold '+Object.keys(delta)[0]);
  for(const film of [reels.channel,t.postcard])for(const shape of Object.keys(E.formats)){
    const a=geometry(E,E.compile(film),shape);
    must(!a.critical.length&&!a.issues.length,shape+' '+JSON.stringify(a));samples+=a.sampled;
  }
  for(const film of [...Object.values(t),...Object.values(reels)]){
    const plan=D.kit(film,{}),timeline=plan['timeline.json'];
    must(timeline.length===film.shots.length&&timeline.at(-1).endExclusive===E.compile(film).frames,'Desk output');
  }
  let worst=0,stroke=[Infinity,-Infinity];
  for(let i=0;i<3600;i++){
    const t=i/1200,{x,y,pin,l,r}=E.linkageAt(t);
    stroke=[Math.min(stroke[0],pin),Math.max(stroke[1],pin)];
    worst=Math.max(worst,Math.abs(Math.hypot(pin-x,y)-l),Math.abs(Math.hypot(x+215,y)-r),Math.abs(E.linkageAt(t+3).pin-pin));
  }
  must(worst<1e-8&&Math.abs(stroke[1]-stroke[0]-284)<1e-8,'Closed mechanical linkage');
  bad(()=>E.linkageAt(0,58,20),'Short connecting rod');
  return {assertions:passed,expectedThrows:rejected,geometrySamples:samples,linkageSamples:3600,stroke:stroke[1]-stroke[0],maxError:worst}
}
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const read=n=>JSON.parse(fs.readFileSync(path.resolve(__dirname,'..',n),'utf8'));
  const t=Object.fromEntries(fs.readdirSync(path.resolve(__dirname,'../templates')).filter(n=>n.endsWith('.json')).map(n=>[n.slice(0,-5),read('templates/'+n)]));
  require('../catalog.js');
  console.log('Templates',require('../test.cjs').audit(t));
  console.log(checks(globalThis.REELS,t,read('examples/clock/project.json'),read('examples/clock/words.json'),read('tools/publication.json')));
}
module.exports={checks,geometry};
