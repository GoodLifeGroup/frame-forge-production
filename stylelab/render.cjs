#!/usr/bin/env node
'use strict';
const {createCanvas}=require('@napi-rs/canvas'), fs=require('fs'),path=require('path'), crypto=require('crypto'),{spawn,spawnSync}=require('child_process'),{once}=require('events');
const E=require('./engine.js'),root=path.resolve(__dirname,'..');
function check(ok,msg){if(!ok)throw Error(msg)}
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function plan(data){
 check(data&&typeof data==='object'&&!Array.isArray(data),'project JSON object required');
 const keys=new Set(['schema_version','style','format','fps','frames','seed','text','name','caption']);
 check(Object.keys(data).every(k=>keys.has(k)),'unknown project field');
 check(data.schema_version===1,'schema_version=1 required');
 check(typeof data.name==='string'&&data.name.length>0&&data.name.length<=80&&!/[\x00-\x1f]/.test(data.name),'invalid name');
 check(E.profiles().some(x=>x.id===data.style),'unknown style');
 check(Object.hasOwn(E.dimensions,data.format),'invalid format');
 check([24,25,30,50,60].includes(data.fps),'invalid fps');
 check(Number.isInteger(data.frames)&&data.frames>=2&&data.frames<=1800,'frames must be 2..1800');
 check(Number.isInteger(data.seed)&&data.seed>=0&&data.seed<=2147483647,'invalid seed');
 check(data.text===undefined||(typeof data.text==='string'&&data.text.length<=60&&!/[\x00-\x1f]/.test(data.text)),'invalid text');
 check(data.caption===undefined||typeof data.caption==='boolean','invalid caption');
 return {...data,caption:data.caption===true};
}
function outFolder(){const o=path.join(root,'out');fs.mkdirSync(o,{recursive:true});check(fs.realpathSync(o)===o,'unsafe out directory');return o}
function validatePreset(preset){check(['draft','hd'].includes(preset),'preset must be draft or hd')}
async function render(projects,preset,name,source){
 validatePreset(preset);check(projects.length>0&&projects.length<=100,'invalid project count');
 check(/^[a-z0-9-]{1,80}$/.test(name),'invalid output name');
 const {format,fps}=projects[0];check(projects.every(p=>p.format===format&&p.fps===fps),'all projects must share format and fps');
 const dims={draft:{wide:[960,540],tall:[540,960],square:[540,540],feed:[540,676]},hd:{wide:[1920,1080],tall:[1080,1920],square:[1080,1080],feed:[1080,1350]}}[preset];
 const [w,h]=dims[format],total=projects.reduce((a,b)=>a+b.frames,0);check(total<=18000,'render exceeds bounded length');
 const out=outFolder(),dir=fs.mkdtempSync(path.join(out,'stylelab-'+name+'-')),tmp=path.join(dir,'partial.mp4'),dest=path.join(dir,'film.mp4');
 const c=createCanvas(w,h),ctx=c.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-framerate',String(fps),'-i','pipe:0','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',tmp],{stdio:['pipe','ignore','inherit']});
 let ffError=null;ff.stdin.on('error',e=>{ffError=e});ff.on('error',e=>{ffError=e});const done=once(ff,'close');
 let count=0, ledger=[];
 try {
 for(const p of projects){const start=count;for(let frame=0;frame<p.frames;frame++){E.draw(ctx,{...p,frame});let data=ctx.getImageData(0,0,w,h).data;if(ffError)throw ffError;if(!ff.stdin.write(Buffer.from(data.buffer,data.byteOffset,data.byteLength)))await once(ff.stdin,'drain');count++}ledger.push({style:p.style,name:p.name,first_frame:start,last_frame_inclusive:count-1,seed:p.seed});console.error('Rendered '+p.style+' '+p.frames+' frames')}
 ff.stdin.end();const [code]=await done;check(code===0&&!ffError,'ffmpeg encode failed');
 const probe=spawnSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames,width,height,avg_frame_rate','-of','json',tmp],{encoding:'utf8'});check(probe.status===0,'probe failed');let v=JSON.parse(probe.stdout).streams[0];check(Number(v.nb_read_frames)===total&&v.width===w&&v.height===h&&v.avg_frame_rate===fps+'/1','encoded timing mismatch');
 const decode=spawnSync('ffmpeg',['-v','error','-xerror','-i',tmp,'-f','null','-'],{encoding:'utf8'});check(decode.status===0,'decode failed');
 fs.renameSync(tmp,dest);const receipt={status:'TECHNICAL_PASS',creative_approval:'PENDING',publication_authorized:false,engine:E.version,engine_sha256:hash(path.join(__dirname,'engine.js')),source_sha256:source?hash(source):null,format,preset,fps,frames:total,width:w,height:h,seconds:total/fps,media_sha256:hash(dest),ledger};fs.writeFileSync(path.join(dir,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({output:dest,receipt:path.join(dir,'receipt.json'),...receipt}));return dest;
 } catch(e){ff.stdin.destroy();ff.kill('SIGTERM');throw e}
}
if(require.main===module)(async()=>{const [action,file,preset='draft',...extra]=process.argv.slice(2);check(extra.length===0,'unexpected args');if(action==='plan'){const p=plan(JSON.parse(fs.readFileSync(file,'utf8')));console.log(JSON.stringify(p));return}if(action==='render'){const p=plan(JSON.parse(fs.readFileSync(file,'utf8')));await render([p],preset,p.style,file);return}if(action==='reel'){const format=file||'wide';check(Object.hasOwn(E.dimensions,format),'invalid format');const ps=E.profiles().map((p,i)=>plan({schema_version:1,style:p.id,name:p.name,format,fps:24,frames:60,seed:51+i,caption:true}));await render(ps,preset,'all-styles',null);return}throw Error('Usage: node stylelab/render.cjs plan|render PROJECT.json [draft|hd] | reel [wide|tall|square|feed] [draft|hd]')})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={plan,render};
