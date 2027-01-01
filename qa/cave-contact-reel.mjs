// Record hostile stamps from the simulation on the actual cave maps.
// The walk is blocked for inspection. No calls into the particle functions.
import {launch,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
import {scenes,pack} from './cave-samples.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const folder=process.argv[2],fps=16
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch()
try{
 const {page,errors}=await execGame(browser,host.url+'/?qa&isles&xmas=0',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false,music:false}))")
 page.setDefaultTimeout(120000)
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 for(const kind of process.env.FOE?process.env.FOE.split(','):Object.keys(scenes)){
  const dir=folder+'/'+kind
  fs.mkdirSync(dir,{recursive:true})
  await page.evaluate(async({f,kind,h,marks,events,fps})=>{
   const a=qaGame,u=a.ui
   a.drawing=false;a.tale=async()=>{};u.profile=f.data;a.frame=u.frame=f;await a.swap(f)
   const e=a.engine,v=e.detail
   e.shake=false;e.clock=3;e.strained=false
   v.reset(e.zone);v.hidden=v.hideText=v.hideNames=true;v.reduced=false;v.liveTime=null
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=852;c.height=392
   const q=f.units.find(q=>q.foe),home={x:q.x,y:q.y},walk=kind==='ballast'
   const focus={x:q.x-(walk?14:h.to?65:0),y:q.y-5}
   e.targetWidth=walk?184:({icecutter:235,mender:215,prior:279,carver:243,nightwatch:247,breach:300,inhale:346}[kind]|| (h.to?209:181))
   e.room=1.3
   f.threats=[]
   e.draw(f,focus,1/fps,true)
   await Promise.all([...e.tiles.values()].map(q=>q.promise))
   for(let i=0;i<90&&!e.actors.get(q.id)?.painted;i++){
    await new Promise(go=>setTimeout(go,250));e.clock+=3;e.draw(f,focus,1/fps,true)
   }
   const actor=e.actors.get(q.id)
   if(!actor.painted)throw Error('missing model '+kind)
   let fired=false
   window.take=i=>{
    const t=(i-14)/fps
    f.t=walk?i/fps:h.end+t
    if(walk){
     q.speed=32;q.a=-.96;q.x=home.x+19-i*1.6;q.y=home.y-8+i*.75
    }else{
     f.threats=t<0?marks:[]
     q.pose=t<0?'wind':t<.43?'slam':''
     q.phase=t<0?1+t/(h.end-h.start):t<.43?t/.43:0
     if(t>=0&&!fired){for(const o of events)e.event(o);fired=true}
     if(fired)for(const o of v.spells.fx)o.age=t
    }
    e.draw(f,focus,1/fps,true)
    if(e.gpu.getContext().getError())throw Error('WebGL')
    for(const source of [document.getElementById('stage'),v.canvas])g.drawImage(source,0,0,c.width,c.height)
    const m=actor.anchorBone?.matrixWorld.elements
    return [c.toDataURL('image/jpeg',.93).split(',')[1],e.depthSkills.light.n,
     m&&Math.round(17.5*(m[13]-.79*m[5]))]
   }
  },{...pack(kind),fps})
  let peak=0
  for(const i of process.env.QUICK&&kind!=='tally'?[11,16,18]:Array.from({length:24},(_,i)=>i)){
   const [jpg,n,y]=await page.evaluate(i=>take(i),i)
   console.log(kind,i,n,y)
   peak=Math.max(n,peak)
   fs.writeFileSync(dir+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(jpg,'base64'))
  }
  assert(peak>0,'missing geometry for '+kind)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close()}
