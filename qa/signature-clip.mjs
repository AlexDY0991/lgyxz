/** Offline WebGL, real Playbill casts, fixed time steps. MOVIE=1 writes
 * numbered JPEGs at 15 fps. Optional second argument is the prior build. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {takes} from './signature-takes.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [out,old]=process.argv.slice(2),movie=!!process.env.MOVIE
fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(old||'build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 let count=0
 for(const take of takes()){
  if(process.env.TAKE&&!process.env.TAKE.split(',').includes(take.key))continue
  const pics=await page.evaluate(async({frames,focus,title,at,key,old,movie})=>{
   const a=qaGame,e=a.engine,v=e.detail,f=frames[0],z=a.demo.world.scene(f.zone).z
   e.targetWidth=focus.width;e.quality='high';e.strained=v.reduced=false
   if(e.zone!==z)await e.setZone(z,focus)
   v.reset(z);v.hidden=v.hideNames=true;e.clock=3;e.light=e.nextLight=null;e.kicks.clear()
   for(const actor of e.actors.values()){actor.dispose();actor.group.removeFromParent()}
   e.actors.clear()
   await e.settle(f,focus)
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=852;c.height=392
   const result={}
   for(const [i,frame] of frames.entries()){
    if(!movie&&i>at)break
    for(const ev of frame.events)e.event(ev)
    e.draw(frame,focus,1/15,true)
    if(!movie&&i!==at&&!(key==='rift'&&i===12)&&!(key==='counter'&&i===7))continue
    g.drawImage(document.getElementById('stage'),0,0,852,392)
    g.drawImage(v.canvas,0,0,852,392)
    const fade=g.createLinearGradient(0,304,0,392)
    fade.addColorStop(0,'#0c0f1700');fade.addColorStop(1,'#070910ee')
    g.fillStyle=fade;g.fillRect(0,304,852,88)
    g.fillStyle='#e8b469';g.fillRect(28,342,2,24)
    g.font='500 19px "Noto Sans CJK SC",sans-serif';g.fillStyle='#fff1d9'
    g.fillText(title,43,361)
    g.textAlign='right';g.fillStyle='#e8bc78';g.fillText(old?'第 18 轮':'第 19 轮',822,361);g.textAlign='left'
    result[i]=c.toDataURL('image/jpeg',.93).split(',')[1]
   }
   if(e.gpu.getContext().getError())throw Error('WebGL '+key)
   return result
  },{...take,old:!!old,movie})
  for(const [j,pic] of Object.entries(pics)){
   const i=Number(j),write=k=>fs.writeFileSync(out+'/'+k+'.jpg',Buffer.from(pic,'base64'))
   if(movie)write(String(count++).padStart(4,'0'))
   if(i===take.at)write(take.key)
   if(i===12&&take.key==='rift'||i===7&&take.key==='counter')write(take.key+'-first')
  }
  console.log(take.key,Object.keys(pics).length,count)
 }
 assert.deepEqual(errors,[])
 console.log('PASS signature reels')
}finally{await browser.close()}
