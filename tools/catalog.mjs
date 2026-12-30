/** Generate a local, read-only review index with clickable source locations.
 * Positive allowlist prevents save data and user credentials entering the index.
 */
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {fingerprint} from './revision.mjs'
import '../src/lands.js'
import {zones,routes} from '../src/world.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const pages=['README.md','index.html','src','sky','build.mjs','server.mjs','package.json','package-lock.json','tools','qa','docs','art','public','build','licenses','启动游戏.command','局域网开房.command','.gitignore']
const files=[]
function add(key){
 if(/(?:^|\/)(?:\.env|credentials?|secrets?|tokens?|saves?|state)(?:\.|\/|$)/i.test(key)&&key!=='src/saves.js')return
 if(!fs.existsSync(key)||fs.lstatSync(key).isSymbolicLink())return
 if(fs.statSync(key).isDirectory()){
  for(const k of fs.readdirSync(key).sort())if(!k.startsWith('.')&&!['node_modules','state','__pycache__'].includes(k))add(key+'/'+k)
  return
 }
 if(key.startsWith('qa/')&&!/\.(mjs|js)$/.test(key))return
 if(key.startsWith('tools/')&&!/\.(?:mjs|js|html|sh)$/.test(key))return
 if(!/\.(?:html|js|mjs|py|txt|md|json|pdf|xlsx|png|jpg|webp|command|gitignore|css|sh|yml|svg)$/.test(key))return
 const contents=fs.readFileSync(key)
 const image=/\.(webp|jpg|png)$/i.test(key)
 const src=!image&&!key.startsWith('build/')&&!/\.(pdf|xlsx)$/.test(key)&&contents.length<600000
 files.push({name:key,size:contents.length,sha:createHash('sha256').update(contents).digest('hex'),src:src?contents.toString():undefined,image})
}
for(let k of pages)add(k)
const maps=Object.values(zones).map(z=>({title:z.place+' · '+z.name,region:z.region,id:z.id,points:z.points.map(q=>q.name),groups:z.packs.length}))
const out='审查入口.html',version=JSON.parse(fs.readFileSync('package.json')).version
const revision=fingerprint(files)
let encoded=JSON.stringify({version,files,maps,revision}).replaceAll('<','\\u003c')
const html=fs.readFileSync('tools/review.html','utf8').replace('<!-- REVIEW_DATA -->',()=>'<script type="application/json" id="records">'+encoded+'</script>')
fs.writeFileSync(out,html)
const line=files.map(g=>g.sha+'  '+g.name)
line.push(createHash('sha256').update(html).digest('hex')+'  '+out)
fs.writeFileSync('SHA256SUMS.txt',line.sort().join('\n')+'\n')
console.log('Index built with',files.length,'entries,',files.filter(f=>f.src).length,'embedded text files.')
