// Render full server ticks, with the gameplay lens and fixed phone viewport.
// QUICK=1 selects frames to write. KEEP=12,8 selects actors, WAY=1 selects a style.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {castView} from '../src/cast-view.js'
import {sequence,FPS} from './peiran-sequence.mjs'
import {launch,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
const out=process.argv[2],quick=process.env.QUICK
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,host.url+'/?qa#demo=H01R',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false,music:false}))")
 page.setDefaultTimeout(120000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{
  const a=qaGame,e=a.engine,v=e.detail
  a.drawing=false;e.shake=false;e.targetWidth=a.settings.zoom
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=852;c.height=392
  window.loadTake=async frames=>{
   const f=frames[0]
   v.reset(e.zone);v.hideText=v.hideNames=v.hidden=true;v.reduced=false
   e.clock=2;e.kicks.clear();e.strained=false;e.light=e.nextLight=null
   await e.settle(f,f.focus)
   for(let i=0;i<40;i++){
    e.draw(f,f.focus,.05,true)
    if(e.actors.get(f.me.id)?.painted)break
    await new Promise(r=>setTimeout(r,100))
   }
   await Promise.all([...e.tiles.values()].map(q=>q.promise))
   if(!e.actors.get(f.me.id)?.painted)throw Error('missing model')
   let active=0
   window.sample=(n,save)=>{
    const frame=frames[n]
    for(const o of frame.events)e.event(o)
    e.draw(frame,frame.focus,.05,true)
    if(e.gpu.getContext().getError())throw Error('WebGL')
    if(v.spells.fx.some(q=>q.depth&&q.type==='cast'&&q.key.endsWith('R')))active++
    if(!save)return
    for(const source of [document.getElementById('stage'),v.canvas])g.drawImage(source,0,0,c.width,c.height)
    return [active,c.toDataURL('image/jpeg',.96).split(',')[1]]
   }
  }
 })
 for(const hero of (process.env.KEEP||'1,9,8,12,11,13,7,10').split(',').map(Number)){
  for(const style of process.env.WAY?[+process.env.WAY]:[0,1]){
   const dir=out+'/'+hero+'-'+style
   fs.mkdirSync(dir,{recursive:true})
   const frames=sequence(style,3,0,{hero,count:quick?16:Number(process.env.FRAMES||30)}),state={}
   for(const [i,f] of frames.entries())f.focus={x:f.me.x,y:f.me.y,near:castView(state,f,f.events,1000*i/FPS)}
   await page.evaluate(frames=>loadTake(frames),frames)
   let count=0
   for(let i=0;i<frames.length;i++){
    const result=await page.evaluate(([i,save])=>sample(i,save),[i,!quick||[4,7,9,12,15].includes(i)])
    if(!result)continue
    const [active,data]=result
    count=active
    fs.writeFileSync(dir+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
   }
   if(process.env.CHECK_DEPTH)assert(count>0,dir)
   console.log(hero,style,count)
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close()}
