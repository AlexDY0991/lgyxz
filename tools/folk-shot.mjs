/** Looks at one of the solid townsfolk (src/townsfolk.js) from several sides.
 *   node tools/folk-shot.mjs npc1 out.jpg "[[0,.62],[3.14,.6],[-2,.6,{moving:true,t:3.3}]]"
 * Every view is [turn, camera pitch, {h,y,look,moving,t}]. */
import {build} from 'esbuild'
import fs from 'node:fs';import path from 'node:path';import {launch} from '../qa/browser.mjs'
const root=path.resolve(import.meta.dirname,'..'),[,,art,out,views,size='[420,560]']=process.argv
const code=(await build({absWorkingDir:root,entryPoints:['tools/folk-stage.js'],bundle:true,format:'iife',write:false})).outputFiles[0].text
const n='folk'+art.slice(3),b=await launch(),p=await b.newPage();p.on('pageerror',e=>console.log(e.message));p.on('console',m=>/error/i.test(m.type())&&console.log(m.text().slice(0,600)))
await p.addScriptTag({content:'FILES='+JSON.stringify({[n]:'data:image/webp;base64,'+fs.readFileSync(root+'/public/'+n+'.webp').toString('base64')})});await p.addScriptTag({content:code})
console.log(art,'triangles',await p.evaluate(([a,v,s])=>show(a,v,s),[art,eval(views),eval(size)]))
fs.writeFileSync(out,Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.92))).split(',')[1],'base64'));await b.close()
