import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {packSky} from './sky/build.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const folder=path.resolve('build')
fs.mkdirSync(folder,{recursive:true})
const cfg={bundle:true,loader:{'.txt':'text'},logLevel:'info',legalComments:'inline',charset:'utf8'}
// design.json also records where each idea came from (`ref`). Players never see
// that, nor the planning notes and the first sketch of the gear tables, so the
// page leaves them out.
const notes=new Set(['ref','refslinks','models','repick','flow','passivecd','read','combo','loop','pins','anchor','budget','extra','items','slotstats','qualities','affix','upgrade','otheritems'])
const slimDesign={name:'slim-design',setup(b){
 b.onLoad({filter:/src[\\/]design\.json$/},args=>({loader:'json',contents:JSON.stringify(JSON.parse(fs.readFileSync(args.path,'utf8')),(k,v)=>notes.has(k)?undefined:v)}))
}}
const browser={...cfg,plugins:[slimDesign],entryPoints:['src/main.js'],platform:'browser',target:['chrome110','safari17','firefox115'],minify:true,write:false}
// WKWebView checks CHIME_BUILD at didFinish. Keep a classic entry script
// so the version check cannot race ES module execution in older shells.
// The 3D view, the story films, the gem page, the arena, the rankings, the
// flying field, the reporting dialogs and the English words arrive when first
// needed.
const licenses=['cinzel','notoserifsc'].map(name=>fs.readFileSync('public/fonts/'+name+'.txt','utf8')).join('\n')
const template=fs.readFileSync('index.html','utf8').replace('</body>',()=>'<template id="font-licenses">'+licenses.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>')

// The web build carries URLs only. Both link() and linkModel() already resolve
// CHIME_FILES keys so map tiles, portraits and models share the same cache policy.
const stamp=data=>createHash('sha256').update(data).digest('hex').slice(0,16)
const url=file=>'/public/'+file+'?v='+stamp(fs.readFileSync('public/'+file))
const publish=(file,data)=>{
 const temp='build/'+file+'.new-'+process.pid
 fs.writeFileSync(temp,data)
 fs.renameSync(temp,'build/'+file)
}
const manifest={}
const list=(dir,ext)=>fs.existsSync('public/'+dir)?fs.readdirSync('public/'+dir).filter(f=>/^[a-zA-Z0-9_]+$/.test(path.parse(f).name)&&path.extname(f)===ext).sort():[]
const names=list('','.webp'),models=list('models','.glb'),audio=list('audio','.mp3')
for(const file of audio)manifest['audio:'+path.parse(file).name]=url('audio/'+file)
for(const prefix of ['','sprites/']){
 for(const file of prefix?list(prefix,'.webp'):names)manifest[prefix+path.parse(file).name]=url(prefix+file)
}
for(const file of list('film','.mp4'))manifest['video:'+path.parse(file).name]=url('film/'+file)
for(const file of models)manifest['model:'+path.parse(file).name]=url('models/'+file)
const web=template.replace(/\/public\/(fonts\/(?:cinzel|serif)\.woff2)/g,(_,file)=>url(file))
// What only the films need travels with the films (part showreel), not with
// the first screen.
const filmOnly=k=>/^(deep|film|video:|audio:film)/.test(k)
// Written once per file as "name hash", by folder, and spelled out again when
// the page starts: the full table costs a slow phone two kilobytes more.
const spellOut=(entries,start)=>{
 const table={}
 for(const [key,to] of entries){
  const [,dir,name,ext,hash]=to.match(/^\/public\/(.*?)([^/]+)(\.\w+)\?v=(\w+)$/),kind=[key.slice(0,key.length-name.length),dir,ext].join()
  table[kind]=(table[kind]?table[kind]+' ':'')+name+' '+hash
 }
 return '((t,f)=>{for(const k in t){const [p,d,e]=k.split(","),a=t[k].split(" ");for(let i=0;i<a.length;i+=2)f[p+a[i]]="/public/"+d+a[i]+e+"?v="+a[i+1]}})('+JSON.stringify(table)+','+start+');'
}
const all=Object.entries(manifest),spell=spellOut(all.filter(([k])=>!filmOnly(k)),'globalThis.CHIME_FILES={}'),filmSpell=spellOut(all.filter(([k])=>filmOnly(k)),'globalThis.CHIME_FILES')
const same={CHIME_FILES:null};new Function('globalThis',spell+filmSpell)(same)
if(all.length!==Object.keys(same.CHIME_FILES).length||all.some(([k,to])=>same.CHIME_FILES[k]!==to))throw new Error('资源地址表展开后不一致')
// 飞行挑战 is a game of its own (sky/); only the flying field knows its address.
const sky=await packSky((name,data)=>publish(name,data),url)
const extras={showreel:{js:filmSpell},'ui/airfield':{js:'globalThis.CHIME_FILES.skyfield='+JSON.stringify(url('sky/field.webp'))+';'}}
const parts={}
for(const name of ['terrain','showreel','ui/jewels','ui/colosseum','ui/rankboard','ui/airfield','guard','lang/english'])parts[path.basename(name)]=(await build({...browser,entryPoints:['src/'+name+'.js'],banner:extras[name]||{},define:{SKY_PAGE:JSON.stringify(sky)},format:'esm',outdir:'build',entryNames:'part-[hash]'})).outputFiles[0]
const client=await build({...browser,format:'iife',plugins:[slimDesign,{
 name:'lazy-parts',
 setup(b){
  b.onResolve({filter:/^\.\/(lang\/)?(terrain|showreel|jewels|colosseum|rankboard|airfield|guard|english)\.js$/},args=>args.kind==='dynamic-import'?{path:'/'+path.basename(parts[path.parse(args.path).name].path),external:true}:undefined)
 }
}]})
const script=spell+'\n'+client.outputFiles[0].text
const revision=stamp(web+script)
// Publish immutable dependencies before the HTML and versioned entry point.
for(const p of Object.values(parts))publish(path.basename(p.path),p.contents)
publish('game.js','globalThis.CHIME_BUILD="'+revision+'";\n'+script)
publish('index.html',web.replace('</head>','<meta name="longge-build" content="'+revision+'"></head>')
 .replace('<!-- GAME_SOURCE -->','<script src="/game.js?v='+revision+'"></script>'))
console.log('网页版本 '+revision+' · '+Object.keys(manifest).length+' 个资源地址')
if(!process.argv.includes('--web-only')&&fs.existsSync('server.mjs')){
 await build({...cfg,entryPoints:['server.mjs'],platform:'node',target:'node22.13',format:'esm',outfile:'build/room.mjs',
  banner:{js:"import {createRequire as makeRequire} from 'node:module';const require=makeRequire(import.meta.url);"},external:['bufferutil','utf-8-validate']})
}
if(!process.argv.includes('--fast')){
 const code=(await build({...browser,format:'iife',define:{SKY_PAGE:'""'}})).outputFiles[0].text
 // Only the legacy single-map assets ship in the offline fallback. New streaming
 // tiles use underscore-delimited keys (e.g. land20_0_1) and stay on the server.
 const files={}
 for(const n of audio.filter(f=>!f.startsWith('film')))files['audio:'+path.parse(n).name]='data:audio/mpeg;base64,'+fs.readFileSync('public/audio/'+n).toString('base64')
 for(const n of names.filter(f=>!/^(deep)?land\d+_/.test(f)))files[n.slice(0,-5)]='data:image/webp;base64,'+fs.readFileSync('public/'+n).toString('base64')
 for(const n of models)files['model:'+n.slice(0,-4)]='data:model/gltf-binary;base64,'+fs.readFileSync('public/models/'+n).toString('base64')
 const body='<script>globalThis.CHIME_NEWS='+fs.readFileSync('public/news.json','utf8').replaceAll('<','\\u003c')+';globalThis.CHIME_FILES='+JSON.stringify(files)+'</script><script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>'
 const bundled=template.replace(/\/public\/fonts\/(cinzel|serif)\.woff2/g,(_,name)=>'data:font/woff2;base64,'+fs.readFileSync('public/fonts/'+name+'.woff2').toString('base64'))
 publish('龙哥英雄传-直接游玩.html',bundled.replace('<!-- GAME_SOURCE -->',()=>body))
 console.log('离线版本已嵌入 '+Object.keys(files).length+' 份资源')
}
if(!process.argv.includes('--fast')&&!process.argv.includes('--web-only')&&fs.existsSync('server.mjs')){
 const {buildStamp}=await import('./tools/revision.mjs')
 fs.writeFileSync('build/revision.json',JSON.stringify(buildStamp(process.cwd()),null,2)+'\n')
}
