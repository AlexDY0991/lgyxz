/** After build. Real model, touch at phone size and mouse on desktop. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {launch,execGame,canvasControls} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {addItem} from '../src/loot.js'
import {appearance,pattern} from '../src/livery.js'
import {geared} from './runs.mjs'
import {playable} from '../src/core.js'
const browser=await launch()
try{
 for(const phone of [true,false])for(const lang of ['zh','en']){
  const tag=(phone?'phone':'desktop')+'-'+lang
  if(process.argv[2]&&!tag.includes(process.argv[2]))continue
  const hero=phone?lang==='zh'?1:9:lang==='zh'?1:3
  const old=geared(hero,20,4,10),original=appearance(old)
  const spare=addItem(old,2,0,-1,()=>.34,15)
  addItem(old,2,2,-1,()=>.63,12)
  const id=pattern(spare),fixed=original-original%64+id
  const setup=(phone?'window.LONGGE_MOBILE=true;Object.defineProperty(navigator,"userAgent",{value:"iPhone"});':'')+
   "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',saver:true,sound:false}));"+
   "localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));"+
   "localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(old)+"))"
  const c=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',phone?852:1420,phone?393:820,setup)
  const {ctx,page,test,errors,data}=c
  page.setDefaultTimeout(60000)
  const {area,panel}=await canvasControls(c,phone)
  const value=()=>page.evaluate(()=>qaGame.frame.me.livery||0)
  const gear=()=>page.evaluate(()=>JSON.stringify([qaGame.actor.stat,qaGame.actor.data.equip,qaGame.actor.data.bag]))
  const applied=n=>page.waitForFunction(n=>{
   const a=qaGame
   return (a.frame.me.livery||0)===n&&a.engine.actors.get(a.frame.me.id)?.livery===n
  },n)
  try{
   await page.waitForFunction(()=>qaGame.ui.screen==='home')
   await page.evaluate(()=>qaGame.enter(0))
   await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
   await page.evaluate(()=>{
    const a=qaGame,e=a.engine,draw=e.draw.bind(e)
    // Skip redundant redraws of the paused map on the software GPU.
    // Every changed outfit must still reach a real world render.
    e.draw=(frame,...args)=>{
     if(!a.ui.paused||e.actors.get(frame.me.id)?.livery!==(frame.me.livery||0))draw(frame,...args)
    }
    a.ui.open('bag')
   })
   await panel('bag')
   const before=await gear()
   await test('bag-'+tag)
   await area('outfit');await panel('outfit');await page.waitForFunction(()=>qaGame.ui.collection)
   await test('livery-original-'+tag)
   console.log('original',tag)
   assert.equal(await value(),original)
   await area('mode1');await area('look1')
   await test('print-source-'+tag)
   const noPreview=async()=>assert(!await page.evaluate(()=>qaGame.engine.sample||qaGame.ui.areas.some(a=>['view0','view1','compare'].includes(a.id))))
   await noPreview()
   assert.equal(await gear(),before)
   assert.equal(await value(),original)
   await area('consume');await panel('confirm')
   await test('print-confirm-'+tag)
   await area('cancel');await panel('outfit');assert.equal(await gear(),before)
   await area('consume');await panel('confirm');await area('yes')
   await page.waitForFunction(()=>qaGame.actor.data.prints?.[0].length===1)
   assert.equal(await value(),original)
   const after=await gear()
   assert(!JSON.parse(after)[2].some(t=>t.uid===spare.uid))
   await test('print-collected-'+tag)
   await area('applyLook');await applied(fixed)
   assert.equal((await data()).pins[0],id)
   assert.equal(await gear(),after)
   await page.waitForFunction(()=>!qaGame.ui.panel)
   await page.evaluate(()=>qaGame.ui.open('bag'))
   await area('outfit');await panel('outfit')
   await area('part1');await test('print-coat-'+tag)
   await area('mode1');await area('look1')
   await test('print-armor-'+tag)
   await noPreview()
   assert.equal(await value(),fixed)
   assert.equal(await gear(),after)
   await area('mode0')
   await area('part0');await area('look0')
   assert.equal(await value(),fixed)
   await noPreview()
   await area('applyLook');await applied(original)
   await page.waitForFunction(()=>!qaGame.ui.panel)
   assert.equal(await gear(),after)
   assert.equal(await page.evaluate(()=>qaGame.engine.gpu.getContext().getError()),0)
   if(tag==='phone-zh'){
    // Compare actual rendered pixels. A correct snapshot can still leave
    // an invisible slot if a rig has no vertices assigned to its mask.
    const changed=await page.evaluate(heroes=>heroes.map(h=>{
     const render=id=>{
      const c=qaGame.engine.fitting(id,false,h)
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data
     }
     const base=render(0)
     return [h,...[8,8*64].map(id=>{
      const next=render(id)
      let n=0
      for(let i=0;i<base.length;i+=4)if(Math.abs(next[i]-base[i])+Math.abs(next[i+1]-base[i+1])+Math.abs(next[i+2]-base[i+2])>15)n++
      return n
     })]
    }),playable)
    console.log('Rendered changes [hero,weapon,coat]',JSON.stringify(changed))
    for(const [h,weapon,coat] of changed)assert(weapon>100&&coat>100,'empty mask for '+h)
   }
   if(tag==='desktop-zh'){
    // Stage two local characters side by side, using the world camera and
    // renderer. The WebSocket party test covers the separate transport path.
    const {looks,jpg,err}=await page.evaluate(id=>{
     const a=qaGame,e=a.engine,w=a.world,p=a.actor
     a.drawing=false;a.ui.close()
     const q=w.join({...structuredClone(p.data),name:'试装二'})
     p.a=Math.PI+.18;q.a=Math.PI-.18;q.x=p.x+36;q.y=p.y
     w.send(q,{op:'gear',action:{op:'pin',slot:0,pattern:id}})
     const frame=w.snapshot(p)
     e.detail.hideNames=true
     e.draw(frame,{x:p.x+18,y:p.y,near:{x:p.x+18,y:p.y,zoom:3.2}},.016,true)
     const jpg=document.getElementById('stage').toDataURL('image/jpeg',.95).split(',')[1]
     return {looks:[p,q].map(u=>e.actors.get(u.id)?.livery),jpg,err:e.gpu.getContext().getError()}
    },id)
    assert.deepEqual(looks,[original,fixed]);assert.equal(err,0)
    fs.writeFileSync('qa/cap-livery-field.jpg',Buffer.from(jpg,'base64'))
   }
   assert.deepEqual(errors,[])
   console.log('PASS collection, cancel, apply, gameplay model and reset',tag)
  }catch(e){
   console.log(await page.evaluate(()=>[qaGame.ui.screen,qaGame.ui.panel,qaGame.ui.areas.map(a=>a.id),qaGame.actor?.data.livery]))
   throw e
  }finally{await ctx.close()}
 }
}finally{await browser.close()}
