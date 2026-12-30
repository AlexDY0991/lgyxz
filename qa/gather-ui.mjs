/** After build. Real model, touch at phone size and mouse on desktop. */
import '../src/lands.js'
import {zones} from '../src/world.js'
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
  old.gather=16
  old.pos={zone:8,x:zones[8].spawn[0],y:zones[8].spawn[1]}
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
  try{
   await page.waitForFunction(()=>qaGame.ui.screen==='home')
   await page.evaluate(()=>qaGame.enter(0))
   await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
   await page.evaluate(()=>{
    const a=qaGame,e=a.engine,draw=e.draw.bind(e)
    e.draw=(frame,...args)=>{
     if(!a.ui.paused)draw(frame,...args)
    }
    a.ui.open('bag')
   })
   await panel('bag');await area('pickup');await panel('pickup')
   assert(await page.evaluate(()=>!qaGame.ui.areas.some(a=>a.id.startsWith('wisp'))&&!qaGame.engine.lightPet))
   await area('quality3');await area('mat1')
   await test('gather-'+tag)
   assert.equal((await data()).gather,undefined)
   await area('savePick')
   await page.waitForFunction(()=>qaGame.actor.data.gather===11&&!('wisp' in qaGame.frame.me))
   assert.equal((await data()).gather,11)
   console.log('gather',tag)
   await page.evaluate(()=>{qaGame.ui.close();qaGame.ui.open('skills')})
   await panel('skills');await area('borrow');await panel('practice')
   await area('signature')
   await test('rewind-'+tag)
   await area('bind')
   await page.waitForFunction(()=>qaGame.frame.me.book[2]==='T01')
   assert.equal((await data()).books[0][2],'H01E')
   await page.evaluate(()=>qaGame.ui.open('skills'))
   await area('endLoan')
   await page.waitForFunction(()=>qaGame.frame.me.book[2]==='H01E')
   if(tag==='phone-zh'){
    const shot=await page.evaluate(()=>{
     const a=qaGame,e=a.engine,p=a.actor
     const canvas=document.createElement('canvas')
     canvas.width=852;canvas.height=393
     e.detail.hideNames=true
     e.draw(a.frame,{x:p.x,y:p.y,near:{x:p.x+6,y:p.y,zoom:3.2}},.05,true)
     canvas.getContext('2d').drawImage(document.getElementById('stage'),0,0,852,393)
     return canvas.toDataURL('image/jpeg',.95).split(',')[1]
    })
    fs.writeFileSync('qa/cap-gather-field.jpg',Buffer.from(shot,'base64'))
   }
   await page.evaluate(()=>qaGame.ui.open('bag'))
   await area('pickup');await area('disablePick');await area('savePick')
   await page.waitForFunction(()=>!qaGame.actor.data.gather&&!qaGame.engine.lightPet)
   assert.equal(await page.evaluate(()=>qaGame.engine.gpu.getContext().getError()),0)
   assert.deepEqual(errors,[])
   console.log('PASS preference, no pet controls or model, skill pair, return and reset',tag)
  }catch(e){
   console.log(await page.evaluate(()=>[qaGame.ui.screen,qaGame.ui.panel,qaGame.ui.areas.map(a=>a.id),qaGame.actor?.data.gather]))
   throw e
  }finally{await ctx.close()}
 }
}finally{await browser.close()}
