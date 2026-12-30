/** TAKE=pincers,tide ... selects independent clips.
 * Review only: pause the simulation and supply a visual phase on a copy. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {Playbill} from '../src/playbill.js'
import {studies} from '../src/bounty.js'
import {beasts} from '../src/encounters.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2],keys=process.env.TAKE?.split(',')||Object.keys(studies)
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',800,368,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,music:false,quality:'high'}))")
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 const frame=structuredClone(new Playbill('H01R').advance(.05))
 frame.units=[];frame.events=[];frame.threats=[];frame.boss=null
 const center={x:449,y:299}
 await page.evaluate(async({frame,center})=>{
  const a=qaGame,e=a.engine,v=e.detail
  a.drawing=false;e.shake=false;e.strained=false;e.targetWidth=224
  v.hideText=v.hideNames=v.hidden=true
  await e.setZone(a.demo.world.scene(7).z,center)
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=800;c.height=368
  window.clip=async f=>{
   if(f.units[0].study.p===0)await e.settle(f,center)
   e.draw(f,center,.05,true)
   for(const layer of [document.getElementById('stage'),v.canvas])g.drawImage(layer,0,0,800,368)
   if(e.gpu.getContext().getError())throw Error('WebGL')
   return c.toDataURL('image/jpeg',.96).split(',')[1]
  }
 },{frame,center})
 for(const id of keys){
  const [,kind]=studies[id],[name,model,scale]=beasts[kind],ring=id==='tide'
  const foe={id:900+keys.indexOf(id),model,name,scale,foe:true,elite:true,x:ring?449:420,y:ring?300:296,
   a:1.26,hp:100,mhp:100,speed:0,study:{id,p:0}}
  const path=out+'/'+id
  fs.mkdirSync(path,{recursive:true})
  frame.units=[foe]
  for(let i=0;i<27;i++){
   if(process.env.QUICK&&![0,9,15,18,23,26].includes(i))continue
   foe.study.p=i/26
   const pic=await page.evaluate(f=>clip(f),frame)
   fs.writeFileSync(path+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(pic,'base64'))
  }
  console.log('PASS',id)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
