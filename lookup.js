'use strict';
// Search is restricted to the files granted to this one tool. No remote lookups.
function lookupFiles(files,tool,args){
  if(tool.kind!=='search')return Object.fromEntries(tool.files.map(name=>[name,files[name]]));
  const words=text=>(text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).map(w=>w==='autumn'?'fall':w);
  const query=typeof args.query==='string'?words(args.query):[];
  if(!query.length)return {error:'Supply a search term.'};
  const hits=tool.files.filter(name=>{
    const content=files[name];
    const terms=new Set(words(typeof content==='string'?content:JSON.stringify(content)));
    return query.every(word=>terms.has(word))
  });
  return Object.fromEntries(hits.map(name=>[name,files[name]]))
}
if(typeof module!=='undefined')module.exports=lookupFiles;
