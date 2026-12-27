/** Silent, fixed-step capture. Run after build with an output directory,
 * then encode the numbered JPEGs with ffmpeg -framerate 15. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {Game} from '../src/game.js'
import {step,dir,seedRng} from '../src/core.js'
import {geared} from './runs.mjs'

const out=process.argv[2]
assert(out,'output directory required')
fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',768,360,
  "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{
  const a=qaGame,e=a.engine,v=e.detail
  a.drawing=false;e.shake=false;e.targetWidth=199;v.hideNames=true
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=768;c.height=360
  window.renderTake=async({frame,focus,title,first})=>{
   if(first){
    if(e.zone.id!==frame.zone)await e.setZone(a.demo.world.scene(frame.zone).z,focus)
    e.targetWidth=focus.width
    v.reset(e.zone)
    await e.settle(frame,focus)
    for(let i=0;i<4;i++)e.draw(frame,focus,.04,true)
   }
   for(const q of frame.events)e.event(q)
   e.draw(frame,focus,1/15,true)
   g.drawImage(document.getElementById('stage'),0,0,768,360);g.drawImage(v.canvas,0,0,768,360)
   const shade=g.createLinearGradient(0,274,0,360)
   shade.addColorStop(0,'#07081100');shade.addColorStop(1,'#070811dc')
   g.fillStyle=shade;g.fillRect(0,274,768,86)
   g.fillStyle='#ffc77c';g.fillRect(24,310,2,26)
   g.font='500 20px "Noto Sans CJK SC",sans-serif';g.fillStyle='#fff1d6'
   g.fillText(title,38,331)
   return c.toDataURL('image/jpeg',.94).split(',')[1]
  }
 })
 let num=0
 for(const [key,title,count,width] of [
  ['lane','近战   ·   两翼包抄',42,191],['kite','远程   ·   后撤再射击',39,185],
  ['elite','精英   ·   扇浪接贯穿',84,181],['tide','守钟巨像   ·   十字浪',33,282],
  ['sun','蚀日古龙   ·   龙息追焰',33,286]
 ]){
  if(process.env.TAKE&&process.env.TAKE!==key){num+=count;continue}
  const w=new Game({online:true,rng:seedRng(13)}),p=w.join(geared(1,20,4,10))
  w.begin([p],key==='tide'?3:7,false)
  const g=p.scene,[x,y]=g.z.center
  g.mobs=[];g.pending=[];g.fxQueue=[]
  const boss=key==='tide'||key==='sun'
  Object.assign(p,boss?step({x,y},-1.18,68):{x:x-32,y})
  if(boss){
   g.summon(p);g.boss.hp=g.boss.mhp*.48
   g.boss.step=1;g.boss.attackAt=.32;g.fxQueue=[]
  }else if(key==='lane'){
   for(const a of [-.19,0,.19])g.spawn('soldier',step(p,1.55+a,66),'test')
  }else g.spawn(key==='kite'?'bee':'wing',step(p,1.66,key==='kite'?23:48),'test')
  for(const m of g.mobs){
   m.aggro=p.id;m.a=dir(m,p)
   if(key==='elite')m.attackAt=.22
  }
  p.a=dir(p,g.mobs[0])
  const focus={x:x-(boss?24:0),y:y-(boss?6:0),width}
  const seen=new Set()
  for(let i=0;i<count;i++){
   for(let j=0;j<2;j++){
    g.t+=1/30;g.drainActions()
    for(const m of g.mobs)g.tickMob(m,1/30)
    g.separate()
   }
   const frame=w.snapshot(p,false)
   for(const m of g.mobs)if(m.cast)seen.add(m.cast.name)
   const data=await page.evaluate(args=>renderTake(args),{frame,focus,title,first:!i})
   fs.writeFileSync(out+'/'+String(num++).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
   w.flush()
  }
  assert.equal(seen.size,key==='elite'?2:1)
  console.log('PASS',key,num,...seen)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
