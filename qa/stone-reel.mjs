/** Fixed drops on the practice stage. Real drop timestamps and pickups,
 * training targets dressed as a wolf and an elite. HUD off except ground. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {Playbill} from '../src/playbill.js'
import {beasts} from '../src/encounters.js'
const out=process.argv[2],fps=20,w=852,h=392
const bundle=(await build({stdin:{resolveDir:'.',contents:"export {ground} from './src/ui/drops.js';export {Bells} from './src/sound.js';export {StoneDrops} from './src/stone-drop.js';export {contactSound} from './src/strike-response.js'"},globalName:'review',bundle:true,write:false})).outputFiles[0].text
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',w,h,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,music:false,quality:'high'}))")
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.addScriptTag({content:bundle})
 for(const [kind,foe] of [['bless','hound'],['soul','iron'],['auto','soldier'],['walk','soldier']]){
  if(process.env.TAKE&&kind!==process.env.TAKE)continue
  const b=new Playbill('H01P'),p=b.actor,s=p.scene,d=b.world.distribution
  const [name,model,scale]=beasts[foe],dest=out+'/'+kind
  fs.mkdirSync(dest,{recursive:true})
  p.data.gather=kind==='auto'?8:0
  const origin={x:s.mobs[0].x,y:s.mobs[0].y+(kind==='auto'?8:0)}
  // Walk in front of both models at a known depth. Hold AI and casting
  // still so the cut, actor occlusion and manual receipts remain legible.
  const start=p.x,walk=kind==='walk'
  const frames=Array.from({length:walk?84:70},(_,i)=>{
   if(walk){
    s.t=i/fps
    if(i===3||i===21)d.material(s,{x:start+(i===3?29:60),y:p.y-17},p,i===3?'bless':'soul')
    p.x=start+Math.max(0,Math.min(81,(i-30)*2.45))
    p.a=i<65?Math.PI/2:-2.3;p.speed=i>30&&i<64?49:0
    if(i===53||i===71)assert(d.pickup(s,p,[...s.drops.values()][0]))
    const f=structuredClone(b.advance(0))
    f.units=f.units.filter(q=>!q.foe)
    return f
   }
   if(i===18)for(const mat of kind==='auto'?['bless','soul','stone']:[kind])d.material(s,origin,p,mat)
   if(i===54&&kind!=='auto')assert(d.pickup(s,p,[...s.drops.values()][0]))
   const f=structuredClone(b.advance(1/fps))
   for(const target of f.units.filter(q=>q.foe))Object.assign(target,{name,model,scale,dummy:false,dead:i>=18})
   if(i>29)f.units=f.units.filter(q=>!q.foe)
   return f
  })
  console.log(kind,frames.flatMap((f,i)=>f.events.filter(e=>e.type==='loot').map(()=>i)),frames[19].drops.map(d=>[d.x,d.y]))
  assert(!frames.at(-1).drops.length)
  const sound=await page.evaluate(async({frames,model,fps})=>{
   const b=new review.Bells(),ctx=new OfflineAudioContext(1,frames.length*2400,48000)
   const real=window.AudioContext
   window.AudioContext=class{constructor(){return ctx}}
   b.enable(true);b.tracks={cast(){}};window.AudioContext=real
   const stones=new review.StoneDrops()
   const actions=frames.map((f,i)=>ctx.suspend(i/fps).then(()=>{
    stones.step(f,f.events,b,i*1000/fps,true)
    for(const e of f.events){
     if(stones.handled.has(e)||!['cast','slash','hit','loot','ward'].includes(e.type))continue
     const a=Math.max(.02,1-Math.hypot(e.x-f.me.x,e.y-f.me.y)/240)
     b.cue(e.type,a,e,e.source===f.me.id)
     if(e.type==='hit'&&e.source===f.me.id)review.contactSound(b,e,model,a)
    }
    return ctx.resume()
   }))
   const rendered=ctx.startRendering()
   await Promise.all(actions)
   const channel=(await rendered).getChannelData(0),pcm=new Int16Array(channel.length)
   for(let i=0;i<channel.length;i++)pcm[i]=Math.round(channel[i]*32767)
   let raw=''
   const bytes=new Uint8Array(pcm.buffer)
   for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
   return btoa(raw)
  },{frames,model,fps})
  fs.writeFileSync(dest+'/sound.pcm',Buffer.from(sound,'base64'))
  await page.evaluate(async({frames,w,h,fps,walk})=>{
   const a=qaGame,u=a.ui,f=frames[0]
   a.drawing=false;a.tale=async()=>{};a.frame=u.frame=f;u.profile=f.data
   await a.swap(f)
   const e=a.engine,v=e.detail
   const focus={x:f.me.x+(walk?42:13),y:f.me.y-6}
   e.targetWidth=walk?163:188;e.clock=3;e.shake=true;e.strained=false
   e.tremor=0;e.push.x=e.push.y=0;e.pushAt=e.shakeAt=0;e.kicks.clear()
   e.stones.reset()
   v.reset(e.zone);v.hideNames=v.hideText=v.hidden=true;v.reduced=false
   await e.settle(f,focus)
   e.draw(f,focus,.05,true)
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=w;c.height=h
   window.sample=i=>{
    const f=frames[i]
    e.stones.step(f,f.events,a.bells,i*1000/fps,true)
    for(const event of f.events)if(!e.stones.handled.has(event))e.event(event)
    e.draw(f,focus,1/fps,false)
    const count=e.crystals.pools.flat().filter(o=>o.root.visible).length
    if(count!==e.stones.live.size)throw Error('wrong number of visible stones '+i)
    u.frame=f;u.g.clearRect(0,0,u.W,u.H);u.areas=[]
    review.ground(u,f)
    for(const source of [document.getElementById('stage'),v.canvas,u.canvas])g.drawImage(source,0,0,w,h)
    if(e.gpu.getContext().getError())throw Error('WebGL')
    return c.toDataURL('image/jpeg',.97).split(',')[1]
   }
  },{frames,w,h,fps,walk})
  for(let i=0;i<frames.length;i++){
   if(process.env.QUICK&&![10,17,21,25,28,42,56].includes(i))continue
   const data=await page.evaluate(i=>sample(i),i)
   fs.writeFileSync(dest+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
