/** Rebuild the self-hosted images from the original, approved source plates.
 * Packing only. No calls to the illustration service or third party network. */
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
const root=fileURLToPath(new URL('../',import.meta.url))
const original=process.argv[2]||path.join(root,'../art')
const dest=path.join(root,'public')
const two=i=>('0'+i).slice(-2)
const im=n=>sharp(path.join(original,n+'.png'))
const emit=(q,key,quality=91)=>q.webp({quality,effort:4}).toFile(path.join(dest,key+'.webp'))
await fs.mkdir(dest,{recursive:true})
for(let i=1;i<=15;i++){
 let key='land'+two(i)
 await emit(i===15?im(key).resize(2560):im(key),key,92)
 if(i!==15)await emit(im(key).resize(940),'map'+two(i),81)
}
for(let j=0;j<4;j++){
 const p=im('atlasmat').extract({left:(j%2)*1440+25,top:Math.floor(j/2)*1440+25,width:1390,height:1390})
 await emit(p.resize(512),'surface'+j,93)
}
await emit(im('spritehud').resize(486),'sigil',95)
const keys=['pa1','pa2','pa3','pa4','pa5','pa6','pa7','dodge','fr1','fr2','fr3','fr4','potion','sap','ink','seed']
for(const [k,tag] of ['icons1','icons2','icons3','scenegear'].entries())for(let j=0;j<16;j++){
 const key=k===2?keys[j]:k===3?'g'+two(j+1):'sk'+two(k*16+j+1)
 await emit(im(tag).extract({left:j%4*512+12,top:Math.floor(j/4)*512+12,width:488,height:488}).resize(170),key)
}
const faces=[[.624,.20],[.58,.176],[.408,.267],[.56,.17],[.507,.205],[.534,.18],[.60,.218]]
for(let [j,[x,y]] of faces.entries()){
 const w=802,name=j?'hero'+(j+1):'vanguard'
 await emit(im(name).resize(760),'hero'+(j+1),90)
 await emit(im(name).extract({left:Math.min(1728-w,Math.max(0,Math.round(x*1728-w*.5))),top:Math.max(0,Math.round(y*2304-w*.5)),width:w,height:w}).resize(220),'face'+(j+1))
}
console.log('Source art packed')
await emit(im('waycamp'),'waycamp',92)
