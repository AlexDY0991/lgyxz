// Run after the full build. Both distribution forms should work without a font CDN.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startHost} from '../server.mjs'
import {heroes,dungeons} from '../src/core.js'
import {zones} from '../src/world.js'
import {brush,labelFace,titleFace} from '../src/ui/type.js'

for(const {name} of [...heroes,...dungeons,...Object.values(zones)])assert.equal(titleFace(name),brush,name)
assert.equal(titleFace('云冠港鹭'),labelFace)
const offline=readFileSync('build/龙哥英雄传-直接游玩.html')
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
try{
 const html=await (await fetch(host.url+'/')).text()
 const credit=readFileSync('public/fonts/brush.txt','utf8').split('\n')[0]
 assert(html.includes(credit)&&offline.includes(credit))
 const font=html.match(/\/public\/fonts\/brush\.woff2\?v=[0-9a-f]{16}/)?.[0]
 assert.ok(font)
 for(const url of [font,...['moonHarbor','giltCorner','sealBlade','sealLife','sealSpell'].map(s=>'/public/'+s+'.webp')]){
  const mime=url===font?'font/woff2':'image/webp'
  const resp=await fetch(host.url+url)
  assert.equal(resp.status,200,url)
  assert.equal(resp.headers.get('content-type'),mime)
  if(url===font)assert.match(resp.headers.get('cache-control'),/immutable/)
  const data=readFileSync(url.split('?')[0].slice(1))
  assert(data.equals(Buffer.from(await resp.arrayBuffer())),url)
  assert(offline.includes('data:'+mime+';base64,'+data.toString('base64')),url)
 }
 console.log('PASS web and offline font, license, five textures and heading fallback')
}finally{await host.close()}
