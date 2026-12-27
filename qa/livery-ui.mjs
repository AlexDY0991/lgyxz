/** After build. Real model, touch at phone size and mouse on desktop. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {geared} from './runs.mjs'
const browser=await launch()
try{
 for(const phone of [true,false])for(const lang of ['zh','en']){
  const tag=(phone?'phone':'desktop')+'-'+lang
  if(process.argv[2]&&!tag.includes(process.argv[2]))continue
  const old=geared(1,20,2,4)
  const setup=(phone?'window.LONGGE_MOBILE=true;':'')+
   "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',saver:true,sound:false}));"+
   "localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));"+
   "localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(old)+"))"
  const c=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',phone?852:1420,phone?393:820,setup)
  const {ctx,page,test,errors,data}=c
  page.setDefaultTimeout(60000)
  const cd=await ctx.newCDPSession(page)
  if(phone){
   await cd.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
  }
  const area=async id=>{
   const point=await page.waitForFunction(id=>{
    const u=qaGame.ui,a=u.areas.find(a=>a.id===id)
    return a&&[(a.x+a.w/2)*u.scale,(a.y+a.h/2)*u.scale]
   },id)
   const xy=await point.jsonValue()
   if(phone){
    await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xy[0],y:xy[1]}]})
    await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }
   else await page.mouse.click(...xy)
  }
  const panel=p=>page.waitForFunction(p=>qaGame.ui.panel===p&&qaGame.ui.areas.length,p)
  const value=()=>page.evaluate(()=>qaGame.actor.data.livery||0)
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
   await area('outfit');await panel('outfit');await page.waitForFunction(()=>qaGame.ui.fitting)
   await test('livery-original-'+tag)
   console.log('original',tag)
   await area('look0-1');await area('look1-1');await area('look2-1')
   await test('livery-cape-'+tag)
   const cape=await page.evaluate(()=>qaGame.engine.sample.canvas.toDataURL())
   await area('look2-2')
   await page.waitForFunction(()=>qaGame.engine.sample.key.startsWith('22:true:'))
   assert(await page.evaluate(prev=>qaGame.engine.sample.canvas.toDataURL()!==prev,cape))
   await area('look2-1')
   await area('view0')
   await test('livery-tide-'+tag)
   assert.equal(await value(),0)
   await area('close');await panel('bag')
   await area('outfit');await panel('outfit');await page.waitForFunction(()=>qaGame.ui.fitting)
   assert.deepEqual(await page.evaluate(()=>qaGame.ui.fitting.parts),[0,0,0])
   await area('look0-2');await area('look1-2');await area('look2-3');await area('view0')
   await test('livery-sun-'+tag)
   await area('applyLook');await applied(35)
   assert.equal(await value(),35)
   assert.equal((await data()).livery,35)
   assert.equal(await gear(),before)
   await area('resetLook');await page.waitForFunction(()=>qaGame.ui.fitting.parts.every(i=>!i))
   assert.equal(await value(),35)
   await area('applyLook');await applied(0)
   assert.equal(await value(),0);assert.equal(await gear(),before)
   assert.equal(await page.evaluate(()=>qaGame.engine.gpu.getContext().getError()),0)
   if(tag==='desktop-zh'){
    // Stage two local characters side by side, using the world camera and
    // renderer. The WebSocket party test covers the separate transport path.
    const {looks,jpg,err}=await page.evaluate(()=>{
     const a=qaGame,e=a.engine,w=a.world,p=a.actor
     a.drawing=false;a.ui.close()
     const q=w.join({...structuredClone(p.data),name:'试装二'})
     p.a=Math.PI+.18;q.a=Math.PI-.18;q.x=p.x+36;q.y=p.y
     for(const [u,value] of [[p,13],[q,35]])w.send(u,{op:'gear',action:{op:'livery',value}})
     const frame=w.snapshot(p)
     e.detail.hideNames=true
     e.draw(frame,{x:p.x+18,y:p.y,near:{x:p.x+18,y:p.y,zoom:3.2}},.016,true)
     const jpg=document.getElementById('stage').toDataURL('image/jpeg',.95).split(',')[1]
     return {looks:[p,q].map(u=>e.actors.get(u.id)?.livery),jpg,err:e.gpu.getContext().getError()}
    })
    assert.deepEqual(looks,[13,35]);assert.equal(err,0)
    fs.writeFileSync('qa/cap-livery-field.jpg',Buffer.from(jpg,'base64'))
   }
   assert.deepEqual(errors,[])
   console.log('PASS try on, cancel, apply, gameplay model and reset',tag)
  }catch(e){
   console.log(await page.evaluate(()=>[qaGame.ui.screen,qaGame.ui.panel,qaGame.ui.areas.map(a=>a.id),qaGame.actor?.data.livery]))
   throw e
  }finally{await ctx.close()}
 }
}finally{await browser.close()}
