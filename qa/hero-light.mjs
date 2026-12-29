/** Local in-world lighting samples. QA arranges the poses and zoom only. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {playable} from '../src/core.js'
const groups=[[4,1,8],[9,11,12,10],[2,3,7,13]]
assert.deepEqual(groups.flat().sort((a,b)=>a-b),playable)
const browser=await launch()
try{
 const setup="localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',music:false,sound:false}));"+
  "localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(geared(1,20,2))+"))"
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',1110,492,setup)
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.evaluate(()=>qaGame.enter(0))
 await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
 await page.evaluate(()=>{qaGame.drawing=false})
 for(const group of groups){
  const data=await page.evaluate(async ids=>{
   const a=qaGame,e=a.engine,f=a.world.snapshot(a.actor),p=f.me
   const lineup=ids.map((n,i)=>({...p,model:n,kind:n,id:210+i,x:p.x+(i-(ids.length-1)/2)*42,a:.25-.2*i,glow:0}))
   f.units=lineup;f.me=lineup[1];e.detail.hideNames=true
   const focus={x:p.x,y:p.y,near:{x:p.x,y:p.y-3,zoom:ids.length===3?3.2:2.44}}
   await e.settle(f,focus)
   for(let i=0;i<18;i++){
    e.draw(f,focus,.2,true)
    if(lineup.every(q=>e.actors.get(q.id)?.painted===[1,4,7,8,9,10,11,12,13].includes(q.model)))break
    await new Promise(resolve=>setTimeout(resolve,120))
   }
   e.draw(f,focus,.02,true)
   return {jpg:document.getElementById('stage').toDataURL('image/jpeg',.95).split(',')[1],
    painted:lineup.map(q=>e.actors.get(q.id)?.painted),err:e.gpu.getContext().getError()}
  },group)
  assert.equal(data.err,0)
  assert.deepEqual(data.painted,group.map(n=>[1,4,7,8,9,10,11,12,13].includes(n)))
  fs.writeFileSync('qa/cap-light-'+group[0]+'.jpg',Buffer.from(data.jpg,'base64'))
  console.log('PASS stage lighting',group)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
