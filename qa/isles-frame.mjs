/** Same simulated party and damage events on both builds, independent of
 * slow rendering or a reconnect during the live store capture. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {Game} from '../src/game.js'
import {seedRng} from '../src/core.js'
import {geared} from './runs.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [out='build/isles',...files]=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const w=new Game({online:true,rng:seedRng(30)})
const team=[13,9,1].map((h,i)=>{
 const p=w.join({...geared(h,24,4,8,h),name:['Pip','Aurelia','Rowan'][i]})
 w.card(p,Date.now()+86400000)
 w.send(p,{op:'travel',zone:40});w.tick()
 return p
})
const [lead]=team,g=lead.scene
assert.equal(g.z.id,40)
w.partyOp(lead,{act:'create'})
team.forEach((p,i)=>{
 if(i){const party=w.partyOf(lead);party.members.push(p.id);p.party=party.id}
 p.scene.leave(p);g.enter(p,{x:933+i*22,y:1918+i%2*12})
})
const enemies=g.mobs.filter(q=>!q.dead&&!q.boss&&Math.abs(q.lv-24)<5)
const range=q=>Math.hypot(q.x-996,q.y-1898)
const pack=enemies.sort((a,b)=>range(a)-range(b)).slice(0,8)
pack.forEach((q,i)=>{
 q.x=998+38*Math.cos(i*2.4);q.y=1900+31*Math.sin(i*2.4);q.home={x:q.x,y:q.y}
})
let f,events=[]
for(let i=0;i<48;i++){
 if(i%6===0)for(const [j,p] of team.entries()){
  const q=pack.find(q=>!q.dead)
  if(!q)break
  const aim={x:q.x,y:q.y}
  w.send(p,{op:'go',id:q.id,...aim})
  w.send(p,{op:'cast',i:i===0?[3,2,1][j]:0,...aim})
 }
 w.tick()
 f=structuredClone(w.snapshot(lead,true));w.flush()
 events.push(...f.events.map(e=>({...e,tick:i})))
 events=events.filter(e=>i-e.tick<13)
 if(events.filter(e=>e.type==='number').length>=6)break
}
f.events=events
console.log(f.zone,f.t,events.filter(e=>e.type==='number').length,f.units.length)
assert.equal(f.zone,40)
assert.ok(events.filter(e=>e.type==='number').length>=6)
const browser=await launch()
try{
 for(const [n,file] of (files.length?files:['build/龙哥英雄传-直接游玩.html']).entries()){
  const {page,ctx,errors}=await execGame(browser,pathToFileURL(file).href+'?qa',956,440,
   `window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.lang','"en"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))`)
  await page.waitForFunction(()=>qaGame.ui.screen==='home')
  const data=await page.evaluate(async f=>{
   const a=qaGame,u=a.ui
   a.drawing=false;a.tale=async()=>{};a.frame=u.frame=f;u.profile=f.data
   await a.swap(f)
   if(!u.inGame||a.engine.zone.id!==40)throw Error('isles not ready')
   u.startTime=-100;a.engine.shake=false
   await a.engine.settle(f,f.me)
   u.draw(a.clock)
   await Promise.all(Object.values(u.media.loading))
   a.queue=f.events
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=956;c.height=440
   for(let i=0;i<3;i++){
    a.clock+=.06;a.paint(performance.now(),.06,true);u.draw(a.clock)
   }
   for(const id of ['stage','weather','ui'])g.drawImage(document.getElementById(id),0,0,c.width,c.height)
   if(a.engine.gpu.getContext().getError())throw Error('WebGL')
   return c.toDataURL('image/jpeg',.96).split(',')[1]
  },f)
  fs.writeFileSync(out+'/isles-'+n+'.jpg',Buffer.from(data,'base64'))
  assert.deepEqual(errors,[])
  await ctx.close()
 }
}finally{await browser.close()}
