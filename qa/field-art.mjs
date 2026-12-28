/** Run after build. Optional directory for fixed-camera inspection. A second
 * argument accepts 'web' or a previous build's offline HTML for comparison. */
import {launch,execGame} from './browser.mjs'
import {nav} from '../src/world.js'
import {startHost} from '../server.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [out,source]=process.argv.slice(2),web=source==='web',prior=source&&!web
const host=web?await startHost({file:':memory:',host:'127.0.0.1',port:0}):null
const browser=await launch()
if(out)fs.mkdirSync(out,{recursive:true})
try{
 const url=web?host.url+'/':pathToFileURL(source||'build/龙哥英雄传-直接游玩.html').href
 const {page,errors}=await execGame(browser,url+'?qa#demo=H01R',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false}))")
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 const spots=[
  [1,'road',1700,2190],[1,'behind',1210,2240],[1,'front',1210,2338],
  [1,'bridge',1462,926],[1,'camp',1962,2086],[8,'arch',111,100],[8,'wall',443,362]
 ]
 for(const [zone,key,x,y] of spots){
  assert(nav(zone).open(x,y),key)
  const {jpg,...report}=await page.evaluate(async({zone,key,x,y})=>{
   const a=qaGame,e=a.engine,v=e.detail,z=a.demo.world.scene(zone).z
   const focus={x,y:y-5},f=a.demo.advance(0)
   if(e.zone.id!==zone)await e.setZone(z,focus)
   e.targetWidth=key==='road'?215:186
   v.hidden=true;v.hideNames=true;v.reset(z)
   f.zone=zone;f.me={...f.me,model:1,kind:1,id:201,x,y,glow:0,livery:0,pose:'',phase:0,a:-.56,speed:0}
   f.units=[f.me];f.points=[];f.threats=[];f.fields=[];f.events=[]
   await e.settle(f,focus)
   for(let i=0;i<160&&e.big;i++){
    e.pan(x,y,0,0,0,true)
    if(!e.loading)break
    await new Promise(r=>setTimeout(r,45))
   }
   e.clock=2;e.draw(f,focus,.016,true)
   const stage=document.getElementById('stage')
   const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
   c.width=852;c.height=392
   const pixels=()=>{g.drawImage(stage,0,0,852,392);return g.getImageData(0,0,852,392).data}
   const first=pixels()
   g.drawImage(v.canvas,0,0,852,392)
   const jpg=c.toDataURL('image/jpeg',.95).split(',')[1]
   const cards=e.covers.cards
   for(const o of cards)o.visible=false
   e.gpu.render(e.scene,e.cam)
   const second=pixels()
   let reveal=0
   if(e.covers.follow&&(key==='behind'||key==='camp'||key==='front')){
    for(const o of cards)o.visible=true
    e.covers.follow(null)
    e.gpu.render(e.scene,e.cam)
    const solid=pixels()
    for(let i=0;i<first.length;i+=4)if(Math.abs(first[i]-solid[i])+Math.abs(first[i+1]-solid[i+1])+Math.abs(first[i+2]-solid[i+2])>35)reveal++
   }
   for(const o of cards)o.visible=true
   let changed=0
   for(let i=0;i<first.length;i+=4)if(Math.abs(first[i]-second[i])+Math.abs(first[i+1]-second[i+1])+Math.abs(first[i+2]-second[i+2])>35)changed++
   const tile=e.tiles.get('land30_'+Math.floor(x/900)+'_'+Math.floor(y/600))
   return {jpg,changed,reveal,cards:cards.length,width:tile?.tex?.image.width||0,held:e.tiles.size,gl:e.gpu.getContext().getError()}
  },{zone,x,y,key})
  console.log(key,report)
  if(out)fs.writeFileSync(out+'/'+key+'.jpg',Buffer.from(jpg,'base64'))
  assert.equal(report.gl,0)
  assert(report.held<=6)
  if(!prior){
   assert.equal(report.width,zone===1?(web?2200:1440):0)
   assert.equal(report.cards,zone===1?9:4)
   if(key==='front'||key==='road')assert(report.changed<20,key)
   else assert(report.changed>80,key)
   if(key==='behind'||key==='camp')assert(report.reveal>300,key)
   else assert.equal(report.reveal,0,key)
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host?.close()}
