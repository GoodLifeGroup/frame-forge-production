/* Small, local, constant-frame-rate AVI writer. All frames are keyframes.
   Browser JPEG + interleaved signed little-endian 48 kHz mono PCM. */
(function(root){
'use strict';
const txt=s=>Uint8Array.from([...s].map(c=>c.charCodeAt(0)));
function join(...parts){
  let off=0,out=new Uint8Array(parts.reduce((n,b)=>n+b.length,0));
  for(const b of parts){out.set(b,off);off+=b.length}
  return out;
}
function numbers(width,arr){
  const a=new Uint8Array(width*arr.length),v=new DataView(a.buffer);
  arr.forEach((n,i)=>width===4?v.setUint32(i*4,n,true):v.setUint16(i*2,n,true));
  return a;
}
const d=(...ns)=>numbers(4,ns),h=(...ns)=>numbers(2,ns);
const block=(id,data)=>join(txt(id),d(data.length),data,new Uint8Array(data.length%2));
const list=(id,...parts)=>block('LIST',join(txt(id),...parts));
function avi(w,height,fps,frames,pcm){
  if(!frames.length||48000%fps||pcm.length!==frames.length*96000/fps)throw Error('Audio / video length mismatch');
  const count=frames.length,step=96000/fps;
  let max=0;
  for(const b of frames){
    if(b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)throw Error('Expected JPEG');
    max=Math.max(max,b.length);
  }
  const avih=block('avih',d(Math.round(1e6/fps),max*fps+96000,0,0x110,count,0,2,Math.max(max,step),w,height,0,0,0,0));
  const vs=block('strh',join(txt('vidsMJPG'),d(0,0,0,1,fps,0,count,max,0xffffffff,0),h(0,0,w,height)));
  const vf=block('strf',join(d(40,w,height),h(1,24),txt('MJPG'),d(w*height*3,0,0,0,0)));
  const as=block('strh',join(txt('auds'),d(0,0,0,0,2,96000,0,pcm.length/2,step,0xffffffff,2),h(0,0,0,0)));
  const af=block('strf',join(h(1,1),d(48000,96000),h(2,16)));
  const header=list('hdrl',avih,list('strl',vs,vf),list('strl',as,af));
  const media=[],idx=[];
  let offset=4;
  function append(id,b){
    idx.push(join(txt(id),d(16,offset,b.length)));
    media.push(txt(id),d(b.length),b);
    if(b.length%2)media.push(new Uint8Array(1));
    offset+=8+b.length+b.length%2;
  }
  frames.forEach((f,i)=>{append('00dc',f);append('01wb',pcm.subarray(i*step,(i+1)*step))});
  if(offset>500e6)throw Error('Large reel. Use the command line.');
  const index=block('idx1',join(...idx));
  return [txt('RIFF'),d(4+header.length+8+offset+index.length),txt('AVI '),header,txt('LIST'),d(offset),txt('movi'),...media,index];
}
if(typeof module==='object'&&module.exports)module.exports=avi;else root.makeAVI=avi;
})(globalThis);
