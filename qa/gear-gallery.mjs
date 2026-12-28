/** Capture real fitting-room stills for the same patterns in two builds. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {playable,heroes} from '../src/core.js'
import {rigs} from '../src/bodies.js'
const [out,build='build/龙哥英雄传-直接游玩.html']=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(build).href+'?qa#demo=H01R',852,392,"window.LONGGE_MOBILE=true")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(async ids=>{
  const a=qaGame,e=a.engine
  a.drawing=false;e.shake=false
  const f=a.demo.advance(0)
  f.units=ids.map((model,i)=>({...f.me,id:i+201,x:430,y:300,model,kind:model}))
  await e.settle(f,{x:430,y:300})
 },playable)
 for(const hero of playable){
  if(process.env.TAKE&&!process.env.TAKE.split(",").includes(String(hero)))continue
  if(rigs[hero]?.live)await page.waitForFunction(h=>{const e=qaGame.engine;e.fitting(0,false,h);return e.sample.key.includes(':true:'+h)},hero)
  const pics=await page.evaluate(h=>{
   const e=qaGame.engine,c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=c.height=576
   return [0,8,9,10,11,32,33].map(id=>{
    const grad=g.createRadialGradient(288,255,20,288,255,370)
    grad.addColorStop(0,'#324558');grad.addColorStop(1,'#0b121c')
    g.fillStyle=grad;g.fillRect(0,0,576,576)
    g.drawImage(e.fitting(id*65,false,h),0,0)
    if(e.gpu.getContext().getError())throw Error('GL '+h)
    return [id,c.toDataURL('image/jpeg',.96).split(',')[1]]
   })
  },hero)
  for(const [id,jpg] of pics)fs.writeFileSync(out+'/'+hero+'-'+id+'.jpg',Buffer.from(jpg,'base64'))
  console.log(heroes[hero-1].name,pics.length)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
