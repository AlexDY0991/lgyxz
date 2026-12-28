/** Real combat replay events. Render all spells in both layers, and capture
 * each signature skill in the ordinary Three.js battlefield without menus. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {Playbill} from '../src/playbill.js'
import {heroes,playable} from '../src/core.js'
function replay(key,at=.53){
 const demo=new Playbill(key),events=[]
 let frame
 while(demo.time<at){
  frame=demo.advance(1/30)
  for(const ev of frame.events)events.push({...ev,at:demo.time})
 }
 const cast=events.find(v=>v.type==='cast'&&v.key===key)
 assert(cast,key)
 return {key,frame,events,focus:demo.focus}
}
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',
  852,393,"localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{
  const a=qaGame,e=a.engine
  a.drawing=false;e.detail.hideNames=true;e.shake=false;e.targetWidth=264
  window.sample=({frame,events,focus})=>{
   const vis=e.detail;vis.reset(e.zone)
   for(const ev of events)vis.event(ev)
   for(const q of vis.spells.fx)q.age=Math.max(0,frame.t-q.at)
   vis.spells.fx=vis.spells.fx.filter(q=>q.age<q.life)
   for(const q of vis.fx)q.t=0
   vis.fx=vis.fx.filter(q=>q.type!=='number')
   return {vis,e,frame,focus}
  }
  window.capture=async data=>{
   const {vis,e,frame,focus}=sample(data)
   await e.settle(frame,focus)
   for(let i=0;i<12;i++){
    e.draw(frame,focus,.04,true)
    if(frame.units.every(u=>![1,4,8,9,10,11,12].includes(u.model)||e.actors.get(u.id)?.painted))break
    await new Promise(r=>setTimeout(r,110))
   }
   e.draw(frame,focus,.016,true)
   const c=document.createElement('canvas'),g=c.getContext('2d'),stage=document.getElementById('stage')
   c.width=852;c.height=393;g.drawImage(stage,0,0,852,393);g.drawImage(vis.canvas,0,0,852,393)
   if(e.gpu.getContext().getError())throw Error('GL error')
   return c.toDataURL('image/jpeg',.94).split(',')[1]
  }
 })
 const shots=async (id,data)=>{
  const jpg=await page.evaluate(data=>window.capture(data),data)
  fs.writeFileSync('qa/cap-battle-'+id+'.jpg',Buffer.from(jpg,'base64'))
 }
 for(const n of playable){
  const h=heroes[n-1],group=[...h.skills,h.mastery].map(sk=>replay(sk.id))
  const checks=await page.evaluate(list=>list.map(data=>{
   const {vis,e,frame}=sample(data),s=vis.spells
   const c=document.createElement('canvas');c.width=360;c.height=180
   const g=c.getContext('2d')
   const mock={me:frame.me,frame,actors:new Map(frame.units.map(u=>[u.id,u])),scale:1.25,screen:p=>[180+1.25*(p.x-441),104+1.25*(p.y-294)],W:360,H:180,view:e}
   const check=reduced=>{
    g.clearRect(0,0,360,180);mock.reduced=reduced
    for(const floor of [true,false])s.draw(mock,g,floor,0)
    return g.getImageData(0,0,360,180).data.some(v=>v>0)&&g.getTransform().isIdentity
   }
   const normal=check(false),reduced=check(true)
   s.draw(mock,g,false,15)
   return {key:data.key,normal,reduced,cleared:!s.fx.length}
  }),group)
  for(const q of checks)assert(q.normal&&q.cleared&&(!q.key.endsWith('X')||q.reduced),JSON.stringify(q))
  console.log(h.name,checks.map(q=>q.key).join(' '))
  const at={1:.68,2:.61,3:.58,4:.55,7:.59,8:.86,9:1.61,10:.94,11:.66,12:.66,13:.88}[n]
  await shots(n,replay(h.mastery.id,at))
 }
 const data=replay('H01Q')
 data.events=[]
 const f=data.frame,p=f.me
 const at={start:0,end:1,c:'#ff6042',source:f.units[1].id}
 const line={...at,shape:'line',cue:'rush',x:p.x+78,y:p.y-27,r:12,to:{x:p.x-54,y:p.y+22}}
 const fan={...at,shape:'cone',cue:'cone',x:p.x+54,y:p.y-4,a:-1.47,angle:.74,r:68}
 const meteor={...at,shape:'circle',cue:'arc',x:p.x+30,y:p.y+12,c:'#78d4fa',r:25}
 const ring={...at,shape:'ring',rift:true,c:'#d58aff',inner:32,r:98,x:p.x,y:p.y}
 for(const [id,h,t] of [['rush',line,.75],['fan',fan,.86],['meteor',meteor,.78],['rift',ring,.83]]){
  f.threats=[h];f.t=t
  await shots(id,data)
 }
 assert.deepEqual(errors,[])
 console.log('PASS 55 active and mastery skills, both layers, 11 hero and four warning samples')
}finally{await browser.close()}
