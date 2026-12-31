'use strict';
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),path=require('path'),E=require('./engine.js');
const root=path.join(__dirname,'..'),out=path.join(root,'out','stylelab-proof-sheets');fs.mkdirSync(out,{recursive:true});
for(const format of ['wide','tall']){let list=E.profiles(),cols=format==='wide'?3:4,n=format==='wide'?12:12,tw=format==='wide'?320:180,th=format==='wide'?180:320;
 for(let start=0;start<list.length;start+=n){
 let subset=list.slice(start,start+n),rows=Math.ceil(subset.length/cols),sheet=createCanvas(cols*(tw+12)+12,rows*(th+38)+12);let c=sheet.getContext('2d');c.fillStyle='#f3f0e8';c.fillRect(0,0,sheet.width,sheet.height);
 subset.forEach((p,i)=>{let canvas=createCanvas(tw,th),ctx=canvas.getContext('2d');E.draw(ctx,{style:p.id,format,frames:60,frame:40,seed:51+start+i});let x=12+i%cols*(tw+12),y=12+Math.floor(i/cols)*(th+38);c.drawImage(canvas,x,y);c.fillStyle='#273c40';c.font='bold 13px sans-serif';c.fillText(p.name,x,y+th+18)});
 fs.writeFileSync(path.join(out,format+'-'+(start/n+1)+'.png'),sheet.toBuffer('image/png'));
 }
}
console.log(out)
