import fs from 'node:fs'
import path from 'node:path'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const folder=path.resolve('build')
fs.mkdirSync(folder,{recursive:true})
const cfg={bundle:true,logLevel:'info',legalComments:'inline',charset:'utf8'}
await build({...cfg,entryPoints:['src/main.js'],format:'iife',platform:'browser',target:['chrome110','safari17','firefox115'],minify:true,outfile:'build/game.js'})
const licenses=['cinzel','notoserifsc'].map(name=>fs.readFileSync('public/fonts/'+name+'.txt','utf8')).join('\n')
const template=fs.readFileSync('index.html','utf8').replace('</body>',()=>'<template id="font-licenses">'+licenses.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>')
fs.writeFileSync('build/index.html',template.replace('<!-- GAME_SOURCE -->','<script src="/game.js"></script>'))
if(!process.argv.includes('--web-only')&&fs.existsSync('server.mjs')){
 await build({...cfg,entryPoints:['server.mjs'],platform:'node',target:'node22.13',format:'esm',outfile:'build/room.mjs',
  banner:{js:"import {createRequire as makeRequire} from 'node:module';const require=makeRequire(import.meta.url);"},external:['bufferutil','utf-8-validate']})
}
if(!process.argv.includes('--fast')){
 const names=fs.readdirSync('public').filter(f=>/^[a-zA-Z0-9]+\.webp$/.test(f)).sort()
 const files=Object.fromEntries(names.map(n=>[n.slice(0,-5),'data:image/webp;base64,'+fs.readFileSync('public/'+n).toString('base64')]))
for(const n of fs.existsSync('public/models')?fs.readdirSync('public/models').filter(f=>/^[a-zA-Z0-9]+\.glb$/.test(f)):[])files['model:'+n.slice(0,-4)]='data:model/gltf-binary;base64,'+fs.readFileSync('public/models/'+n).toString('base64')
 const code=fs.readFileSync('build/game.js','utf8').replace(/<\/script/gi,'<\\/script')
 const body='<script>globalThis.CHIME_FILES='+JSON.stringify(files)+'</script><script>'+code+'</script>'
 const bundled=template.replace(/\/public\/fonts\/(cinzel|serif)\.woff2/g,(_,name)=>'data:font/woff2;base64,'+fs.readFileSync('public/fonts/'+name+'.woff2').toString('base64'))
 fs.writeFileSync('build/龙哥英雄传-直接游玩.html',bundled.replace('<!-- GAME_SOURCE -->',()=>body))
 console.log('离线版本已嵌入 '+names.length+' 份本地绘制资源')
}
if(!process.argv.includes('--fast')&&!process.argv.includes('--web-only')&&fs.existsSync('server.mjs')){
 const {buildStamp}=await import('./tools/revision.mjs')
 fs.writeFileSync('build/revision.json',JSON.stringify(buildStamp(process.cwd()),null,2)+'\n')
}
