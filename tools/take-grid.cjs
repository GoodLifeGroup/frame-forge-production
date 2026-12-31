'use strict';
const fs=require('node:fs'),path=require('node:path');
const base=require('../films/crossing.json'),T=require('../takes-core.js');
function grid(){
 const axes=Object.keys(T.specs);
 let projects=[base];
 for(const axis of axes)projects=projects.concat(projects.map(p=>T.variant(p,axis)));
 return Object.fromEntries(projects.map(p=>[axes.map(k=>p.shots[0][k]).join('-'),p]))
}
if(require.main===module){
 const root=path.resolve(__dirname,'..','out');
 fs.mkdirSync(root,{recursive:true});
 const dir=path.resolve(root,'crossing-takes');
 fs.mkdirSync(dir);
 for(const [k,p] of Object.entries(grid()))fs.writeFileSync(path.resolve(dir,k+'.json'),JSON.stringify(p,null,2)+'\n',{flag:'wx'});
 console.log('Projects saved in',dir)
}
module.exports=grid;
