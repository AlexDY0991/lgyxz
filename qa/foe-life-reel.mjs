/** Same staged approach for each version. No damage events or camera shake
 * obscure the rig. In-game AI and its timing are exercised separately. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {Playbill} from '../src/playbill.js'
import {beasts} from '../src/encounters.js'
import {dir,S} from '../src/core.js'

const [dest,file='build/龙哥英雄传-直接游玩.html']=process.argv.slice(2)
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(file).href+'?qa#demo=H01R',800,368,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false,music:false}))")
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 const frame=structuredClone(new Playbill('H01R').advance(.05))
 frame.units.length=2;frame.events=[];frame.threats=[]
 const [hero,foe]=frame.units
 Object.assign(hero,{x:405,y:315,a:2.06})
 await page.evaluate(()=>{
  const a=qaGame,e=a.engine,v=e.detail
  a.drawing=false;e.shake=false
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=800;c.height=368
  window.beginTake=async(frame,width)=>{
   let seed=207
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const focus={x:434,y:296}
   e.targetWidth=width;e.clock=3;e.strained=false
   await e.setZone(a.demo.world.scene(7).z,focus)
   v.hideNames=v.hideText=v.hidden=true;v.reduced=false
   await e.settle(frame,focus)
   window.recordPose=f=>{
    e.draw(f,focus,.05,true)
    for(const layer of [document.getElementById('stage'),v.canvas])g.drawImage(layer,0,0,800,368)
    if(e.gpu.getContext().getError())throw Error('WebGL')
    return c.toDataURL('image/jpeg',.96).split(',')[1]
   }
  }
 })
 for(const [id,kind] of ['hound','soldier','moss','moth'].entries()){
  if(process.env.TAKE&&!process.env.TAKE.split(',').includes(kind))continue
  const [name,model,scale]=beasts[kind]
  Object.assign(foe,{id:129+id,name,model,scale,x:467,y:282,a:.34,dummy:false,dead:false,hp:100,mhp:100,speed:0,aggressive:false})
  delete foe.gaze
  const dirOut=dest+'/'+kind
  fs.mkdirSync(dirOut,{recursive:true})
  await page.evaluate(([f,w])=>beginTake(f,w),[frame,kind==='moth'?171:154])
  for(let i=0;i<50;i++){
   const moving=i>=12&&i<26
   if(i>=7){foe.aggressive=true;foe.gaze=hero.id}
   if(moving){
    foe.speed=38;foe.a=-.43
    foe.x+=Math.sin(foe.a)*1.9;foe.y+=Math.cos(foe.a)*1.9*S
   }else if(i>=7){foe.speed=0;foe.a=dir(foe,hero)}
   if(i>=25)foe.hp=13
   if(i>=37){foe.dead=true;foe.hp=0;foe.aggressive=false;delete foe.gaze}
   const data=await page.evaluate(f=>recordPose(f),frame)
   fs.writeFileSync(dirOut+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
  }
  console.log('PASS',kind)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
