'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
function run(cmd,args){
  const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:8*1024*1024});
  if(r.status!==0||r.error)throw Error(r.error?.message||r.stderr);
  return r;
}
function verify(file,expected){
  const probe=JSON.parse(run('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',file]).stdout);
  const v=probe.streams.find(x=>x.codec_type==='video'),a=probe.streams.find(x=>x.codec_type==='audio');
  const [num,den]=v.avg_frame_rate.split('/').map(Number);
  assert.equal(num/den,expected.fps);
  assert.deepEqual([v.color_space,v.color_transfer,v.color_primaries],['bt709','bt709','bt709']);
  const bytes=fs.readFileSync(file);
  assert.ok(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'),'Missing fast start');
  assert.deepEqual([v.codec_name,v.width,v.height,v.pix_fmt,+v.nb_read_frames],['h264',expected.w,expected.h,'yuv420p',expected.frames]);
  assert.ok(Math.abs(+v.duration-expected.seconds)<1/expected.fps);
  const args=['-v','error','-xerror','-i',file,'-map','0:v:0'];
  if(expected.audio==='mute')assert.ok(!a);
  else{
    assert.ok(a&&a.codec_name==='aac'&&+a.sample_rate===48000);
    assert.ok(Math.abs(+a.duration-expected.seconds)<.09);
    args.push('-map','0:a:0');
  }
  run('ffmpeg',[...args,'-f','null','-']);
  const loudness=a?run('ffmpeg',['-hide_banner','-nostats','-i',file,'-vn','-af','ebur128=peak=true','-f','null','-']).stderr.split('Summary:').pop().split('[out#')[0].trim():null;
  const sha256=require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  return {status:'TECHNICAL_PASS',sha256,frames:+v.nb_read_frames,fps:num/den,width:v.width,height:v.height,audio:a?.codec_name||null,loudness,manual:'Watch the MP4. Review text, loudness, mix, direction, synchronization, rights and claims.'};
}
module.exports=verify;
if(require.main===module){
  const dir=process.argv[2];if(!dir)throw Error('node verify.cjs out/<render-folder>');
  const report=verify(path.join(dir,'film.mp4'),JSON.parse(fs.readFileSync(path.join(dir,'expected.json'))));
  const original=JSON.parse(fs.readFileSync(path.join(dir,'verified.json')));
  assert.equal(report.sha256,original.sha256);
  console.log(report);
}
