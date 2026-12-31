// Paired integer frames. No media loading, DOM or clock dependencies.
(function(root){
'use strict';
const E=typeof module==='object'&&module.exports?require('./engine.js'):root.Forge;
const specs=E.crossingOptions;
function validate(p){
 const movie=E.compile(p);
 if(movie.shots.some(s=>s.mode==='poster'))throw Error('External poster assets require the main studio.');
 return movie
}
function variant(source,axis){
 const target=JSON.parse(JSON.stringify(source));
 if(axis==='same')return target;
 if(!Object.hasOwn(specs,axis))throw Error('Unknown axis');
 const options=specs[axis];
 let changed=false;
 for(const shot of target.shots)if(shot.mode==='crossing'){
   if(!options.includes(shot[axis]))throw Error('Invalid crossing value');
   shot[axis]=options[1-options.indexOf(shot[axis])];changed=true
 }
 if(!changed)throw Error('Use a crossing project to change the set.');
 validate(target);return target
}
function pair(a,b,mode='clock'){
 if(!['clock','phase'].includes(mode))throw Error('Choose clock or phase');
 const A=validate(a),B=validate(b);
 const length=mode==='phase'?A.frames:Math.min(A.frames,Math.ceil(B.frames*A.fps/B.fps));
 function frame(f){
   if(!Number.isInteger(f)||f<0||f>=length)throw Error('Frame outside common timeline');
   const g=mode==='phase'?Math.round(f*(B.frames-1)/Math.max(1,A.frames-1)):Math.floor(f*B.fps/A.fps);
   return [f,g]
 }
 const samples=[0,.25,.5,.75,1].map(t=>frame(Math.round(t*(length-1))));
 return {A,B,frame,samples,length,mode}
}
function record(a,b,mode,shape,at,change,choice,note){
 const pairData=pair(a,b,mode);
 E.size(shape);
 return {schema:'astra-takes/1',change,mode,shape,current:pairData.frame(at),samples:pairData.samples,choice,note,projects:[a,b]}
}
const api={pair,record,variant,specs,validate};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Takes=api
})(globalThis);