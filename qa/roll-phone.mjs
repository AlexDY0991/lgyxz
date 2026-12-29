/** Use the real touch HUD with a pending rare drop. Keep a frozen world
 * frame behind it so the three safe areas see the same encounter. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {Playbill} from '../src/playbill.js'
import {makeItem} from '../src/gear.js'
const out=process.argv[2]
if(out)fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',852,393,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,music:false}))")
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 const f=new Playbill('H01R').advance(.1)
 await page.evaluate(async f=>{
  const a=qaGame,u=a.ui
  a.drawing=false;a.tale=async()=>{};a.frame=u.frame=f;u.profile=f.data
  await a.swap(f)
  u.startTime=-100
  window.votes=[]
  a.send=m=>{if(m.op==='lootVote')window.votes.push(m.choice)}
 },f)
 const item={...makeItem(4,2,8,()=>.5,-1,1),uid:902}
 for(const [w,h,inset] of [[852,393,59],[667,375,0],[1024,768,0]]){
  await page.setViewportSize({width:w,height:h})
  const result=await page.evaluate(async({inset,item})=>{
   document.body.style.cssText='padding-inline:'+inset+'px'
   const a=qaGame,u=a.ui,f=a.frame
   a.resize()
   f.rolls=[{id:7,item,left:17,count:1,total:4}]
   f.lootResult={line:'远山 掷出 87 点',details:'银铃 42'}
   a.paint(performance.now(),.05,true)
   u.draw(a.clock)
   await Promise.all(Object.values(u.media.loading))
   a.paint(performance.now(),.05,true)
   u.draw(a.clock)
   const buttons=u.areas.filter(q=>['pass7','need7'].includes(q.id))
   for(const q of buttons){
    if(q.x<u.W*.55||q.x+q.w>u.W-u.safeR||q.h*u.scale<26)throw Error(q.id+' unsafe')
    for(const [x,y,r] of u.slotAt)if(q.x<x+r&&q.x+q.w>x-r&&q.y+q.h>y-r&&q.y<y+r)throw Error('skill overlap')
   }
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=innerWidth;c.height=innerHeight
   for(const id of ['stage','weather','ui'])g.drawImage(document.getElementById(id),0,0,c.width,c.height)
   const first=buttons.find(q=>q.id==='need7')
   u.nextVote=0
   return {n:buttons.length,x:(first.x+first.w/2)*u.scale,y:(first.y+first.h/2)*u.scale,jpg:c.toDataURL('image/jpeg',.95).split(',')[1]}
  },{inset,item})
  assert.equal(result.n,2)
  if(out)fs.writeFileSync(out+'/'+w+'.jpg',Buffer.from(result.jpg,'base64'))
  await page.mouse.click(result.x,result.y)
  console.log('PASS',w,h,inset)
 }
 assert.deepEqual(await page.evaluate(()=>window.votes),['need','need','need'])
 assert.deepEqual(errors,[])
}finally{await browser.close()}
