/* node render.cjs films/rings.json wide draft [--cache] [--voice=path.wav] [--font=path.ttf] */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events');
const E=require('./engine.js');
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const [file='films/rings.json',shape='wide',preset='hd',...flags]=process.argv.slice(2);
const option=k=>flags.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const bin=(name,args)=>{
  const r=spawnSync(name,args,{encoding:'utf8',maxBuffer:16*1024*1024});
  if(r.error||r.status!==0)throw Error(r.error?.message||r.stderr||name+' failed');
  return r.stdout
};
async function main(){
  if(flags.some(f=>!/^--(cache|mute|voice=.+|font=.+|ss=(1|1[.]5|2))$/.test(f)))throw Error('Unknown flag');
  const voice=option('voice'),fontfile=option('font'),mute=flags.includes('--mute');
  if(voice&&mute)throw Error('Choose voice or mute');
  const project=fs.readFileSync(file),p=E.compile(JSON.parse(project.toString()));
  const scales={draft:.5,hd:1,uhd:2};
  if(!Object.hasOwn(scales,preset))throw Error('draft, hd or uhd');
  const [w,h]=E.size(shape,scales[preset]);
  const ss=Number(option('ss')||1);
  const [rw,rh]=E.size(shape,scales[preset]*ss);
  const cf=bin('ffmpeg',['-version']).split('\n')[0],pf=bin('ffprobe',['-version']).split('\n')[0];
  const images=Object.create(null),deps={};
  if(fontfile){
    if(!GlobalFonts.registerFromPath(path.resolve(fontfile),'ForgeFace'))throw Error('Font load failed');
    deps.font=digest(fs.readFileSync(fontfile));
  }
  for(const s of p.shots)if(s.mode==='poster'&&!images[s.file]){
    const data=fs.readFileSync(path.join(__dirname,'assets',s.file));
    images[s.file]=await loadImage(data);deps[s.file]=digest(data);
  }
  const delay=p.voiceLeadFrames||0;
  if(voice){
    if(!/\.wav$/i.test(voice))throw Error('Supply a local WAV');
    deps.voice=digest(fs.readFileSync(voice));
    const dur=Number(bin('ffprobe',['-v','error','-protocol_whitelist','file','-show_entries','format=duration','-of','csv=p=0',path.resolve(voice)]));
    if(!Number.isFinite(dur)||dur+delay/p.fps>p.seconds+.002)throw Error('Align your WAV within the timeline first.');
  }
  const proof={ss,raster:[rw,rh],canvas:require('@napi-rs/canvas/package.json').version,transport:flags.includes('--cache')?'png':'rgba',input:digest(project),engine:digest(fs.readFileSync(path.join(__dirname,'engine.js'))),renderer:digest(fs.readFileSync(__filename)),deps,w,h,shape,preset,fps:p.fps,frames:p.frames,seconds:p.seconds,audio:voice?'voice + foley':mute?'mute':'foley',node:process.version,platform:process.platform,arch:process.arch,cf,pf};
  const key=digest(JSON.stringify(proof)).slice(0,16);
  const dir=path.join('out',path.basename(file,'.json').replace(/[^a-z0-9_-]/gi,'_')+'-'+shape+'-'+preset+'-'+key);
  fs.mkdirSync(dir,{recursive:true});
  const dest=f=>path.join(dir,f);
  console.log('Output',dir);
  const cache=flags.includes('--cache');
  if(cache)fs.mkdirSync(dest('frames'),{recursive:true});
  fs.writeFileSync(dest('effects.wav'),E.wav(p));
  fs.writeFileSync(dest('planned.srt'),E.script(p));
  const cv=createCanvas(rw,rh),c=cv.getContext('2d');
  const opts={images,font:fontfile?'ForgeFace':undefined};
  const thumb=shape==='wide'?352:216,th=Math.round(thumb*h/w);
  const frames=[...new Set(p.shots.slice(0,12).flatMap(s=>[s.start,s.start+Math.floor(s.len*.58),s.end-1]))];
  const sheet=createCanvas(thumb*3,(th+32)*Math.ceil(frames.length/3)),sc=sheet.getContext('2d');
  sc.fillStyle='#17191e';sc.fillRect(0,0,sheet.width,sheet.height);
  const args=['-y','-hide_banner','-loglevel','error',...(cache?['-f','image2pipe','-vcodec','png']:['-f','rawvideo','-pixel_format','rgba','-video_size',rw+'x'+rh]),'-framerate',String(p.fps),'-i','pipe:0'];
  if(!mute)args.push('-i',dest('effects.wav'));
  if(voice)args.push('-protocol_whitelist','file','-i',path.resolve(voice),
    '-filter_complex','[1:a]volume=0.32[fx];[2:a]aresample=48000,adelay='+Math.round(delay*48000/p.fps)+'S:all=1,apad[vo];[fx][vo]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89:level=0:latency=1[mix]');
  args.push('-map','0:v:0');
  if(!mute)args.push('-map',voice?'[mix]':'1:a:0','-c:a','aac','-b:a','192k','-ar','48000');
  const tmp=dest('partial.mp4');
  args.push('-vf','scale='+w+':'+h+':flags=lanczos+accurate_rnd:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','4','-preset',preset==='draft'?'veryfast':'medium','-crf',preset==='draft'?'21':'14','-movflags','+faststart',tmp);
  const proc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']});
  const done=once(proc,'close');
  let fault;proc.stdin.on('error',e=>fault=e);
  try {
    for(let f=0;f<p.frames;f++){
      if(fault||proc.exitCode!==null)throw fault||Error('Encoder stopped');
      let b, cached=false;const target=dest('frames/'+f+'.png');
      if(cache&&fs.existsSync(target)&&fs.existsSync(target+'.sha256')){
        b=fs.readFileSync(target);cached=digest(b)===fs.readFileSync(target+'.sha256','utf8');
      }
      if(!cached){
        const issues=E.draw(c,p,f,shape,opts);if(issues.length)throw Error('Frame '+f+' · '+issues[0]);
        b=cache?cv.toBuffer('image/png'):Buffer.from(cv.data());
        if(cache){fs.writeFileSync(target,b);fs.writeFileSync(target+'.sha256',digest(b))}
      }
      const j=frames.indexOf(f);
      if(j>=0){
        const x=j%3*thumb,y=Math.floor(j/3)*(th+32);
        sc.drawImage(cache?await loadImage(b):cv,x,y,thumb,th);
        sc.fillStyle='#fff';sc.font='14px sans-serif';sc.fillText('f'+f+'    '+(f/p.fps).toFixed(3)+'s',x+9,y+th+20);
      }
      if(!proc.stdin.write(b))await once(proc.stdin,'drain');
      if(f%p.fps===0)console.log(f+'/'+p.frames);
    }
    proc.stdin.end();
    const [status]=await done;if(status!==0||fault)throw fault||Error('ffmpeg exit '+status);
  }catch(e){proc.kill();throw e}
  fs.writeFileSync(dest('sheet.png'),sheet.toBuffer('image/png'));
  fs.writeFileSync(dest('expected.json'),JSON.stringify(proof,null,2));
  const report=require('./verify.cjs')(tmp,proof);
  fs.renameSync(tmp,dest('film.mp4'));
  fs.writeFileSync(dest('verified.json'),JSON.stringify(report,null,2));
  console.log('Decoded and checked',dest('film.mp4'),report.sha256);
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
