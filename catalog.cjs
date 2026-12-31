const fs=require('node:fs'),E=require('./engine.js');
process.chdir(__dirname);
const catalog={};
for(const file of fs.readdirSync('films').sort()){
  if(!/^[a-z0-9_-]+\.json$/.test(file))continue;
  const p=JSON.parse(fs.readFileSync('films/'+file,'utf8'));
  E.compile(p);
  catalog[file.slice(0,-5)]=p;
}
if(!Object.keys(catalog).length)throw Error('No films');
fs.writeFileSync('catalog.js','// Generated from films/*.json. Run node catalog.cjs after editing.\nglobalThis.REELS='+JSON.stringify(catalog)+';\n');
