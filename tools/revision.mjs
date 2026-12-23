/** Stable hashes for the runtime sources and the full review snapshot. */
import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
export const digest=data=>createHash('sha256').update(data).digest('hex')
export function fingerprint(files){
 return digest(files.map(f=>f.sha+'  '+f.name).sort().join('\n')+'\n')
}
export function runtimeInputs(root){
 const list=[]
 function read(name){
  const p=join(root,name)
  if(fs.lstatSync(p).isSymbolicLink())throw Error('Unexpected symlink '+name)
  if(fs.statSync(p).isDirectory()){
   for(const file of fs.readdirSync(p).sort())if(!file.startsWith('.'))read(name+'/'+file)
  }else if(/\.(js|mjs|json|css|html|webp)$/.test(name))list.push({name,sha:digest(fs.readFileSync(p))})
 }
 for(const path of ['src','index.html','server.mjs','build.mjs','sky','package.json','package-lock.json','public','tools/revision.mjs'])read(path)
 return fingerprint(list)
}
export const built=['game.js','index.html','room.mjs','龙哥英雄传-直接游玩.html']
export function buildStamp(root){
 return {input:runtimeInputs(root),files:Object.fromEntries(built.map(name=>[name,digest(fs.readFileSync(join(root,'build',name)))]))}
}
