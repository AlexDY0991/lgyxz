/** Capture the ground layer with the live orthographic camera. The shot
 * isolates a heavy impact so the weapon flash can't hide the residue. */
import assert from 'node:assert/strict'
import {launch,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
import fs from 'node:fs'
import {nav,zones} from '../src/world.js'
const browser=await launch()
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
try{
 const {page,errors}=await execGame(browser,host.url+'/?qa#demo=H01R',852,393,
  "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 for(const [zone,kinds] of [[1,['stone']],[52,['frost']],[11,['water','stone']],[7,['cinder']]]){
  const at=zone===11?{x:330,y:415}:nav(zone).nearest(...zones[zone].spawn)
  const actor=nav(zone).nearest(at.x+31,at.y+6)
  const {jpg,actual,remaining,error}=await page.evaluate(async({zone,at,actor})=>{
   const a=qaGame,e=a.engine,v=e.detail,z=a.demo.world.scene(zone).z
   const f=a.demo.advance(0)
   await e.setZone(z,at)
   v.hideNames=true;e.targetWidth=174
   f.zone=zone;f.t=1;f.events=[];f.threats=[]
   f.me={...f.me,...actor,pose:'attack3',phase:.81,a:-1.9}
   f.units=[f.me]
   await e.settle(f,at)
   for(let i=0;i<90&&e.loading;i++)await new Promise(r=>setTimeout(r,30))
   e.draw(f,at,.016,true)
   v.event({type:'hit',...at,source:f.me.id,hero:1,heavy:true,r:25,a:-1.9})
   const actual=v.marks.map(m=>m.kind)
   for(let i=0;i<6;i++)e.draw(f,at,.05,true)
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=852;c.height=393;g.drawImage(document.getElementById('stage'),0,0,852,393);g.drawImage(v.canvas,0,0,852,393)
   const jpg=c.toDataURL('image/jpeg',.94).split(',')[1]
   e.draw(f,at,1.2,true);e.draw(f,at,.016,true)
   return {jpg,actual,remaining:v.marks.length,error:e.gpu.getContext().getError()}
  },{zone,at,actor})
  assert.deepEqual(actual,kinds);assert.equal(remaining,0);assert.equal(error,0)
  fs.writeFileSync('qa/cap-ground-'+zone+'.jpg',Buffer.from(jpg,'base64'))
  console.log('PASS',zone,actual)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close()}
