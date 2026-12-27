/** Exercise the actual held meshes and skill renderer, without editing a save. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {playable} from '../src/core.js'
const browser=await launch()
try{
 const setup="localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',music:false,sound:false}));"+
  "localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(geared(2,20,4,10))+"))"
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',984,436,setup)
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.evaluate(()=>qaGame.enter(0))
 await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.detail.hideNames=true})
 for(const h of playable){
  const result=await page.evaluate(async h=>{
   const a=qaGame,e=a.engine,f=a.world.snapshot(a.actor),p=f.me
   const lineup=[0,10,11].map((livery,i)=>({...p,id:210+i,model:h,kind:h,livery,x:p.x+(i-1)*39,a:-.48,speed:0,glow:0}))
   f.units=lineup;f.me=lineup[1]
   const focus={x:p.x,y:p.y,near:{x:p.x,y:p.y-3,zoom:3.22}}
   await e.settle(f,focus)
   const draw=()=>e.draw(f,focus,.08,true)
   for(let i=0;i<24;i++){
    draw()
    if(lineup.every(q=>e.actors.get(q.id)?.painted===[1,4,8,9,10,11,12].includes(h)))break
    await new Promise(r=>setTimeout(r,100))
   }
   const actors=lineup.map(q=>e.actors.get(q.id))
   const parts=actors.map(a=>a.space.children.find(o=>o.geometry?.getAttribute('kitPart')))
   const names=parts.map(o=>o.skeleton.bones.map(b=>b.name).join(','))
   // Color uniforms cannot change the topology or the coordinates.
   const shape=parts.map(o=>{
    const g=o.geometry,p=g.getAttribute('position'),mask=g.getAttribute('kitPart')
    let sum=0
    for(let k=0;k<p.count;k++)if(mask.getX(k)===1)sum+=Math.abs(p.getX(k))+Math.abs(p.getY(k))+Math.abs(p.getZ(k))
    return Math.round(sum*100)
   })
   const jpg=()=>document.getElementById('stage').toDataURL('image/jpeg',.94).split(',')[1]
   const still=jpg()
   for(const u of lineup){u.pose=[2,9].includes(h)?'shot':'attack';u.phase=.26}
   draw()
   const valid=parts.every(o=>o.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
   return {shape,valid,same:new Set(names).size===1,loaded:actors.every(q=>q.painted===[1,4,8,9,10,11,12].includes(h)),still,active:h===2?jpg():null,error:e.gpu.getContext().getError()}
  },h)
  console.log('weapon profiles',h,result.shape)
  assert(result.valid&&result.loaded&&result.same);assert.equal(result.error,0)
  assert.equal(new Set(result.shape).size,3)
  fs.writeFileSync('qa/cap-profiles-'+h+'.jpg',Buffer.from(result.still,'base64'))
  if(result.active)fs.writeFileSync('qa/cap-draw-'+h+'.jpg',Buffer.from(result.active,'base64'))
 }
 const hits=await page.evaluate(ids=>{
  const e=qaGame.engine,vis=e.detail,spells=vis.spells
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192
  const g=canvas.getContext('2d'),me=vis.me.id
  const frame=(hero,reduced,angle)=>{
   g.clearRect(0,0,192,192);spells.clear();spells.serial=0
   const hit={type:'hit',x:0,y:0,r:15,hero,source:me,crit:true,heavy:true,a:angle}
   spells.add(hit);spells.fx[0].age=.11
   spells.draw({me:vis.me,frame:{threats:[]},W:192,H:192,scale:1.45,screen:()=>[96,104],view:{quality:'high'},reduced},g,false,0)
   return canvas.toDataURL()
  }
  return ids.map(id=>[frame(id,false,0)!==frame(id,false,1.6),frame(id,true,0)===frame(id,true,1.6)])
 },playable)
 assert(hits.every(pair=>pair.every(Boolean)),JSON.stringify(hits))
 assert.deepEqual(errors,[])
 console.log('PASS 33 in-world weapon profiles, shared rig, active poses, directional strikes and reduced motion')
}finally{await browser.close()}
