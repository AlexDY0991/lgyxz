/** Exercise active turns in the offline renderer with a desktop viewport. */
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {take,takes} from './foe-takes.mjs'

const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',1280,720,
  "window.LONGGE_MOBILE=false;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 for(const [index,expected] of [[2,'pierce'],[3,'pound'],[4,'breath']]){
  const {d,b,m,p,focus}=take(takes[index])
  if(index===2){
   b.clear=false
   for(let i=0;i<130&&m.cast?.name!=='追击 · 贯穿';i++)d.advance(1/30)
   assert.equal(m.cast?.name,'追击 · 贯穿')
  }
  const frame=structuredClone(d.advance((m.cast.end-b.t)*.61))
  b.fracture(p,m)
  const broken=d.advance(.2)
  const result=await page.evaluate(async({frame,broken,focus,id})=>{
   const a=qaGame,e=a.engine,v=e.detail
   e.targetWidth=352;e.quality='high';e.strained=v.reduced=false
   await e.setZone(a.demo.world.scene(frame.zone).z,focus)
   await e.settle(frame,focus)
   v.hidden=v.hideNames=true
   const states=[]
   for(const mode of ['high','low','reduced','broken']){
    e.quality=mode==='low'?'low':'high'
    v.reduced=mode==='reduced'
    e.draw(mode==='broken'?broken:frame,focus,.05,true)
    const actor=e.actors.get(id)
    states.push([actor.attackForm,!!v.risk,e.gpu.getContext().getError()])
   }
   return states
  },{frame,broken,focus,id:m.id})
  assert.deepEqual(result,[[expected,true,0],[expected,true,0],[expected,true,0],['',false,0]])
  console.log('PASS',expected,'high, low, reduced, interruption')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
