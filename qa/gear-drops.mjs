/** Isolated local scene. Feed real receipts to the client, then hold one
 * rare drop at known times and check the composited HUD and hit target. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {geared} from './runs.mjs'
import '../src/lands.js'
import {zones} from '../src/world.js'
const browser=await launch()
try{
 for(const mobile of [true,false]){
  const profile=geared(1,20,4,10)
  profile.pos={zone:1,x:zones[1].spawn[0],y:zones[1].spawn[1]}
  profile.gather=8
  const setup='window.LONGGE_MOBILE='+mobile+';'+Object.entries({lang:mobile?'zh':'en',hero0:profile,config:{sound:false,motion:true,quality:'high'}})
   .map(([k,v])=>'localStorage.setItem("longge.chimes.v3.'+k+'",JSON.stringify('+JSON.stringify(v)+'))').join(';')
  const {ctx,page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',mobile?852:1420,mobile?393:820,setup)
  page.setDefaultTimeout(60000)
  await page.waitForFunction(()=>qaGame.ui.screen==='home')
  await page.evaluate(()=>qaGame.enter(0))
  await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
  const result=await page.evaluate(async()=>{
   const a=qaGame,e=a.engine,w=a.world,u=a.ui,p=a.actor,g=p.scene,dist=w.distribution
   a.drawing=false;e.shake=false
   u.notes=[];w.flush()
   const start=p.data.stone
   for(let i=0;i<2;i++){
    const d=dist.material(g,{x:p.x,y:p.y},p,'stone',3)
    d.start=g.t-2
    w.frame+=12-w.frame%12;dist.tick()
    a.receive(w.snapshot(p));w.flush()
   }
   const {x,y}=p,f=a.frame
   const item={...p.data.bag.find(t=>t.slot===0),rank:4}
   const drop={id:'loot:demo',x:x+45,y:y-4,origin:{x,y},left:288,item}
   f.drops=[drop];f.rolls=[]
   const pics={},labels=[],now=u.time+.6
   u.startTime=now-8
   for(const [key,age,danger,motion] of [['land',.63,false,true],['rest',2,false,true],['warn',.63,true,true],['still',.63,false,false]]){
    f.threats=danger?[{shape:'circle',x:drop.x-16,y:drop.y,c:'#ff6042',cue:'disc',r:51,start:f.t-.7,end:f.t+.32}]:[]
    drop.start=f.t-age
    a.settings.motion=motion;e.detail.reduced=!motion
    e.draw(f,{x,y},.016,true)
    u.draw(now)
    if(key==='land'){
     await Promise.all(Object.values(u.media.loading))
     e.draw(f,{x,y},0,true)
     u.draw(now)
    }
    const button=u.areas.find(q=>q.id===drop.id)
    if(!button)throw Error('missing pickup target')
    labels.push([button.x,button.y,button.w,button.h])
    const c=document.createElement('canvas'),g=c.getContext('2d')
    c.width=innerWidth;c.height=innerHeight
    for(const source of [document.getElementById('stage'),e.detail.canvas,u.canvas])g.drawImage(source,0,0,c.width,c.height)
    pics[key]=c.toDataURL('image/jpeg',.95).split(',')[1]
   }
   return {pics,labels,stone:p.data.stone-start,receipts:u.notes.filter(n=>n.materials).map(n=>n.text),gl:e.gpu.getContext().getError()}
  })
  const {pics,labels,...report}=result
  assert.deepEqual(report,{stone:6,receipts:['材料 ×6'],gl:0})
  for(const rect of labels)assert.deepEqual(rect,labels[0])
  assert.notEqual(pics.land,pics.rest)
  for(const [key,jpg] of Object.entries(pics))fs.writeFileSync('qa/cap-gear-'+(mobile?'phone':'desktop')+'-'+key+'.jpg',Buffer.from(jpg,'base64'))
  assert.deepEqual(errors,[])
  console.log('PASS',mobile?'phone zh':'desktop en',report)
  await ctx.close()
 }
}finally{await browser.close()}
