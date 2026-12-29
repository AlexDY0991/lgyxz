/** Replay confirmed R events through the gameplay camera, scene and touch HUD.
 * MOVIE=1 for numbered frames at 20 fps. QUICK=1 samples just the first
 * third of a second and safety cases. Argument 2 selects a prior build. */
import {Playbill} from '../src/playbill.js'
import {playable} from '../src/core.js'
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const [out,old]=process.argv.slice(2),movie=!!process.env.MOVIE
const ids=process.env.TAKE?.split(',').map(Number)||playable
const fps=20,w=Number(process.env.WIDTH)||852,h=392
if(out)fs.mkdirSync(out,{recursive:true})
let count=0
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(old||'build/龙哥英雄传-直接游玩.html').href+'?qa',w,h,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,music:false,quality:'high'}))")
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 for(const id of ids){
  const key='H'+String(id).padStart(2,'0')+'R',b=new Playbill(key)
  const frames=Array.from({length:36},(_,i)=>structuredClone(b.advance(i?1/fps:.25)))
  const start=frames.findIndex(f=>f.events.some(e=>e.key===key&&e.type==='cast'))
  assert(start>0)
  await page.evaluate(async({frames,start,fps,w,h,old})=>{
   const a=qaGame,u=a.ui,f=frames[0]
   a.drawing=false;a.tale=async()=>{}
   a.frame=u.frame=f;u.profile=f.data
   await a.swap(f)
   const e=a.engine,c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=w;c.height=h;u.startTime=-100;u.cuts=[];a.castView={}
   e.detail.reset(e.zone);e.kicks.clear()
   await e.settle(f,f.me)
   window.sample=(n,mode)=>{
    const f=structuredClone(frames[n]),p=f.me
    if(mode==='warning'||mode==='late')f.threats=[{id:91,source:0,start:f.t,end:f.t+1,c:'#ff5544',shape:'circle',x:p.x,y:p.y,r:41}]
    a.settings.motion=mode!=='reduced'
    a.frame=u.frame=f;a.queue=f.events;a.clock+=1/fps
    a.paint(20000+n*1000/fps,1/fps)
    // Software WebGL can take longer than the whole cast. Match UI time to the replay clock.
    for(const cut of u.cuts)cut.at=performance.now()-(n-start)*1000/fps
    u.draw(a.clock)
    if(mode==='late'&&(e.detail.apparition||!u.cuts.findLast(q=>q.mine)?.small))throw Error('Missed late warning')
    if(!old&&n===start+6){
     if(mode&&e.detail.apparition)throw Error('Unsafe apparition '+mode)
     if(!mode&&e.detail.apparition?.id!==p.kind)throw Error('Missing world art '+p.kind)
    }
    if(!u.inGame||a.demo||!u.areas.some(r=>r.id==='touch-bag'))throw Error('Lost gameplay HUD')
    if(n>=start&&n<=start+7&&!u.cuts.some(q=>q.mine))throw Error('Missing cut')
    const [x,y]=e.screen(p.x,p.y),at=e.toMap(x,y)
    if(Math.hypot(at.x-p.x,at.y-p.y)>1e-6)throw Error('Projection mismatch')
    for(const id of ['stage','weather','ui'])g.drawImage(document.getElementById(id),0,0,w,h)
    if(e.gpu.getContext().getError())throw Error('WebGL error')
    return c.toDataURL('image/jpeg',.95).split(',')[1]
   }
   window.sample(0)
   await Promise.all(Object.values(u.media.loading))
  },{frames,start,fps,w,h,old})
  const sample=async(n,mode='')=>{
   const data=await page.evaluate(args=>window.sample(...args),[n,mode])
   if(!out)return
   const write=name=>fs.writeFileSync(out+'/'+name+'.jpg',Buffer.from(data,'base64'))
   if(movie)write(String(count++).padStart(4,'0'))
   if(mode||[6,15,23].includes(n-start))write(key+'-'+(mode||n-start))
  }
  const stop=movie?frames.length:start+(process.env.QUICK?7:24)
  for(let n=0;n<stop;n++)await sample(n)
  if(!movie&&!old&&process.env.QUICK)await sample(start+7,'late')
  if(!movie)for(const mode of ['warning','reduced']){
   await page.evaluate(()=>{qaGame.ui.cuts=[];qaGame.engine.detail.spells.clear()})
   for(const n of [start,start+1,start+6])await sample(n,mode)
  }
  console.log(key,start,count)
 }
 assert.deepEqual(errors,[])
 console.log('PASS ultimate reel')
}finally{await browser.close()}
