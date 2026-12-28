/** Five heroes on one isolated Playbill stage. Two normal monster attacks
 * interrupt a cast. Only the held legendary pickup is a display fixture. */
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {launch,execGame} from './browser.mjs'
import {Playbill} from '../src/playbill.js'
import {createProfile} from '../src/loot.js'
import {step} from '../src/core.js'
import {imminent} from '../src/telegraph.js'

const [out,old]=process.argv.slice(2)
if(out)fs.mkdirSync(out,{recursive:true})
const b=new Playbill('H01R'),p=b.actor,g=p.scene,w=b.world
for(const [hero,x,y] of [[2,-52,-24],[4,-68,16],[9,19,43],[10,8,-53]]){
 const q=w.join(createProfile(hero,true))
 q.scene.leave(q);g.enter(q,{x:p.x+x,y:p.y+y});q.attackAt=1e6;q.invuln=0
 g.after(.48,()=>w.send(q,{op:'cast',i:0,x:g.mobs[0].x,y:g.mobs[0].y,manual:true}),q)
}
const frames=Array.from({length:44},(_,n)=>{
 if(n===10)for(const [kind,angle] of [['ray',1.5],['iron',2.8]]){
  const m=g.spawn(kind,step(p,angle,23),'mob')
  m.aggro=p.id;m.attackAt=0;m.kiteAt=4;g.tickMob(m,1/30)
 }
 const f=structuredClone(b.advance(1/15)),{x,y}=f.me
 assert.equal(f.units.filter(u=>u.player).length,5)
 f.drops=[{id:'loot:test',x:x-12,y:y+1,origin:{x:x-18,y},left:250,start:0,item:{...f.data.bag[0],rank:4}}]
 return f
})
assert.equal(new Set(frames.flatMap(f=>f.events.filter(e=>e.type==='cast').map(e=>e.source))).size,5)
const f=frames[16],risk=imminent(f.threats,f.me)
assert(risk&&imminent(f.threats,f.me,risk))
const browser=await launch()
try{
 const setup="window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',zoom:300,music:false,sound:false}))"
 const {page,errors}=await execGame(browser,pathToFileURL(old||'build/龙哥英雄传-直接游玩.html').href+'?qa',864,432,setup)
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.evaluate(async frames=>{
  const a=qaGame,u=a.ui,f=frames[0]
  a.drawing=false;a.tale=async()=>{}
  a.frame=u.frame=f;u.profile=f.data
  await a.swap(f)
  const e=a.engine,c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=864;c.height=432;u.startTime=-100
  window.sample=(n,reduced,save)=>{
   const f=structuredClone(frames[n]),p=f.me
   a.settings.motion=!reduced;a.frame=u.frame=f;a.queue=f.events;a.clock+=1/15
   a.paint(20000+n*1000/15,1/15);u.draw(a.clock)
   if(e.gpu.getContext().getError())throw Error('GL error')
   const label=u.areas.find(q=>q.id==='loot:test')
   if(n>=10&&(!label||!u.areas.some(q=>q.id==='iconloot:test')))throw Error('Loot missing')
   const [x,y]=e.screen(p.x,p.y).map(v=>v/u.scale)
   if(n===16){
    const q=f.units.find(q=>q.player&&q.id!==p.id),[x,y]=e.screen(q.x,q.y-9)
    a.pointer={x,y,seen:true};a.locate()
    if(a.hover?.id!==q.id)throw Error('Ally selection missed')
    a.pointer.seen=false
   }
   if(save)for(const id of ['stage','weather','ui'])g.drawImage(document.getElementById(id),0,0,c.width,c.height)
   return {scale:e.scale,clear:label&&(label.y>y+40||label.y+label.h<y-40||label.x>x+40||label.x+label.w<x-40),jpg:save&&c.toDataURL('image/jpeg',.95).split(',')[1]}
  }
  window.sample(0,false,false);await Promise.all(Object.values(u.media.loading))
 },frames)
 let base
 for(let i=0;i<=frames.length;i++){
  const reduced=i===frames.length,n=reduced?16:i
  const r=await page.evaluate(args=>window.sample(...args),[n,!!reduced,!!out])
  if(!n)base=r.scale
  if(n===9)assert(r.scale>base)
  if(n>=10){
   assert.equal(r.scale,base)
   if(!old)assert(r.clear,'Foot marker obscured at '+n)
  }
  if(out)fs.writeFileSync(out+'/'+(reduced?'reduced':String(n).padStart(2,'0'))+'.jpg',Buffer.from(r.jpg,'base64'))
 }
 assert.deepEqual(errors,[])
 console.log('PASS 5 casts, 2 overlapping strikes, restored view, ally selection and reduced motion')
}finally{await browser.close()}
