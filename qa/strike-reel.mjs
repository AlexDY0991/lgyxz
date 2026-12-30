/** Render a fixed training sequence on the game's stage. Use a different
 * visible practice opponent per scene, with Playbill's real swing and hit
 * times. Camera crops and hidden HUD here are for inspection only. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {Playbill} from '../src/playbill.js'
import {beasts} from '../src/encounters.js'
const [out,file='build/龙哥英雄传-直接游玩.html']=process.argv.slice(2)
const fps=20,w=800,h=368
const cases=process.env.RANGED?[
 ['H09P','soldier',28,201],['H08Q','mirror',27,183],['H04Q','hound',27,175],
 ['H02Q','soldier',26,210],['H07Q','iron',27,234],['H10Q','hound',27,191],['H13Q','mirror',27,177]
]:[['H12P','soldier',68,158],['H09Q','hound',26,210],['H08Q','mirror',30,200],['H01Q','iron',27,175]]
const eventsOnly=!!process.env.EVENTS
const browser=eventsOnly?null:await launch()
try{
 const {page,errors}=eventsOnly?{errors:[]}:await execGame(browser,pathToFileURL(file).href+'?qa',w,h,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,music:false,quality:'high'}))")
 page?.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(-480))})
 await page?.waitForFunction(()=>qaGame.ui.screen==='home')
 for(const [key,kind,n,width] of cases){
  if(process.env.TAKE&&!process.env.TAKE.split(',').includes(key))continue
  const b=new Playbill(key),[name,model,scale]=beasts[kind],dest=out+'/'+key
  fs.mkdirSync(dest,{recursive:true})
  const frames=Array.from({length:n},()=>{
   const f=structuredClone(b.advance(1/fps))
   // A companion can precede the first dummy. Keep the whole chain for ricochets.
   const foes=f.units.filter(u=>u.foe)
   const targets=key==='H07Q'?foes:foes.slice(0,1)
   f.units=f.units.filter(u=>u.player||targets.includes(u))
   for(const target of targets)Object.assign(target,{name,model,scale,dummy:false})
   f.events=f.events.filter(q=>q.who==null||targets.some(u=>q.who===u.id)||q.who===f.me.id)
   return f
  })
  const hits=frames.flatMap((f,i)=>f.events.some(e=>e.type==='hit')?[i]:[])
  assert.ok(hits.length)
  fs.writeFileSync(dest+'/events.json',JSON.stringify(frames.map(f=>f.events)))
  console.log(key,model,hits)
  if(eventsOnly)continue
  await page.evaluate(async({frames,width,w,h,fps})=>{
   const a=qaGame,u=a.ui,f=frames[0]
   a.drawing=false;a.tale=async()=>{};a.frame=u.frame=f;u.profile=f.data
   await a.swap(f)
   const e=a.engine,v=e.detail
   const target=f.units.find(q=>q.foe)
   const focus={x:(target.x+f.me.x)*.5,y:(target.y+f.me.y)*.5-4}
   e.targetWidth=width;e.clock=3;e.shake=true;e.strained=false
   e.tremor=0;e.push.x=e.push.y=0;e.pushAt=e.shakeAt=0;e.kicks.clear()
   v.reset(e.zone);v.hideNames=v.hideText=v.hidden=true;v.reduced=false
   await e.settle(f,focus)
   e.draw(f,focus,.05,true)
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=w;c.height=h
   window.sample=(i,take)=>{
    const f=frames[i]
    for(const event of f.events)e.event(event)
    e.draw(f,focus,1/fps,false)
    if(!take)return
    for(const id of ['stage','weather'])g.drawImage(document.getElementById(id),0,0,w,h)
    if(e.gpu.getContext().getError())throw Error('WebGL')
    return c.toDataURL('image/jpeg',.96).split(',')[1]
   }
  },{frames,width,w,h,fps})
  for(let i=0;i<n;i++){
   const take=!process.env.QUICK||hits.some(j=>[-1,0,1,2,4,7].includes(i-j))
   const pic=await page.evaluate(([i,t])=>sample(i,t),[i,take])
   if(pic)fs.writeFileSync(dest+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(pic,'base64'))
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser?.close()}
