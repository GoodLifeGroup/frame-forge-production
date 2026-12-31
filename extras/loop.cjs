// Standalone code-only animated logo. No library or renderer needed.
'use strict';
function pixelFrame(f,n,w){
  const pix=new Uint8Array(w*w), TAU=2*Math.PI;
  function dot(x,y,r,c){
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++)
      if(i>=0&&j>=0&&i<w&&j<w&&(x-i)**2+(y-j)**2<r*r)pix[j*w+i]=c;
  }
  const t=f*TAU/n,O=w/2;
  for(let i=0;i<24;i++){
    const q=TAU*i/24;
    dot(O+.445*w*Math.cos(q),O+.445*w*Math.sin(q),.94,i%6?1:4);
  }
  for(let i=0;i<7;i++){
    const a=TAU*i/7;
    const z=t+3*a;
    const x=O+w*(.28*Math.cos(a)+.095*Math.cos(z));
    const y=O+w*(.28*Math.sin(a)+.095*Math.sin(z));
    const b=(.073+.02*Math.cos(z))*w;
    for(let j=0;j<160;j++)dot(x+b*Math.cos(TAU*j/160),y+b*Math.sin(TAU*j/160),.75,2);
    dot(x,y,.027*w,5);
    dot(x+b*Math.cos(t*2+a),y+b*Math.sin(t*2+a),.013*w,4);
  }
  dot(O,O,w*(.069+.016*Math.sin(2*t)),3);
  dot(O,O,w*.033,0);
  return pix;
}
function loop(w=84,n=14){
  const out=[],b=(...a)=>out.push(...a),word=i=>b(i&255,i>>8),str=s=>b(...[...s].map(c=>c.charCodeAt(0)));
  str('GIF89a');word(w);word(w);b(0xf2,0,0);
  for(const color of [0x080d19,0x4a576d,0x99afb8,0xeff8e6,0xfca45c,0x8ae0d9,0xa2d6ef,0xffffff])b(color>>16,color>>8&255,color&255);
  b(33,255,11);str('NETSCAPE2.0');b(3,1,0,0,0);
  for(let i=0;i<n;i++){
    const a=pixelFrame(i,n,w);
    b(33,249,4,4);word(Math.round(252/n));b(0,0,44);word(0);word(0);word(w);word(w);b(0,3);
    const stream=[],dict=new Map();
    let buffer=0,left=0,bits=4,next=10;
    function code(v){
      buffer|=v<<left;left+=bits;
      while(left>=8){stream.push(buffer&255);buffer>>>=8;left-=8}
    }
    code(8);let p=a[0];
    for(let j=1;j<a.length;j++){
      const key=p*8+a[j];
      if(dict.has(key))p=dict.get(key);
      else{
        code(p);
        if(next===(1<<bits)&&bits<12)bits++;
        if(next<4096)dict.set(key,next++);
        else{code(8);dict.clear();bits=4;next=10}
        p=a[j];
      }
    }
    code(p);if(next===(1<<bits)&&bits<12)bits++;code(9);if(left)stream.push(buffer);
    for(let j=0;j<stream.length;j+=255)b(Math.min(255,stream.length-j),...stream.slice(j,j+255));
    b(0)
  }
  b(59);return Uint8Array.from(out)
}
if(require.main===module)require('node:fs').writeFileSync('loop.gif',loop());
module.exports={loop,pixelFrame};
