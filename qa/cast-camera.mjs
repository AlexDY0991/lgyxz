/** Real combat snapshots on the normal gameplay renderer, no demo camera.
 * Optional output directory stores 15 fps, including uninterrupted HUD. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {Playbill} from '../src/playbill.js'

const out=process.argv[2]
if(out)fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 for(const key of ['H01R','H10X']){
  const setup="window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',zoom:300,music:false,sound:false}))"
  const {page,ctx,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',864,432,setup)
  await page.waitForFunction(()=>qaGame.ui.screen==='home')
  const b=new Playbill(key),frames=Array.from({length:24},()=>structuredClone(b.advance(1/15)))
  const cast=frames.findIndex(f=>f.events.some(e=>e.key===key&&e.type==='cast'))
  assert(cast>0)
  await page.evaluate(async frames=>{
   const a=qaGame,u=a.ui,f=frames[0]
   a.drawing=false;a.tale=async()=>{}
   a.frame=u.frame=f;u.profile=f.data
   await a.swap(f)
   const e=a.engine,c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=864;c.height=432
   u.startTime=-100
   window.sample=(n,mode,save)=>{
    const f=structuredClone(frames[n]),p=f.me
    if(mode==='reset'||mode==='reduced')a.castView={}
    if(mode==='input')document.dispatchEvent(new PointerEvent('pointerdown'))
    if(mode==='warning')f.threats=[{id:91,source:0,start:f.t,end:f.t+1,c:'#ff5544',shape:'circle',x:p.x,y:p.y,r:41}]
    a.settings.motion=mode!=='reduced'
    a.frame=u.frame=f;a.queue=f.events
    a.clock+=1/15
    a.paint(20000+n*1000/15,1/15)
    u.draw(a.clock)
    if(!u.inGame||a.demo||!u.areas.some(r=>r.id==='touch-bag'))throw Error('Lost gameplay HUD')
    for(const q of f.units.filter(q=>q.player)){
     const [x,y]=e.screen(q.x,q.y),at=e.toMap(x,y)
     if(x<0||x>e.W||y<0||y>e.H||Math.hypot(at.x-q.x,at.y-q.y)>1e-6)throw Error('Projection mismatch')
    }
    if(mode==='after'){
     const target=f.units.find(q=>q.player&&q.id!==p.id)||f.units.find(q=>q.foe&&!q.dead)
     const [x,y]=e.screen(target.x,target.y-9)
     a.pointer={x,y,seen:true}
     a.locate()
     if(a.hover?.id!==target.id)throw Error('Picking missed the displayed target')
     a.pointer.seen=false
    }
    if(save)for(const id of ['stage','weather','ui'])g.drawImage(document.getElementById(id),0,0,c.width,c.height)
    return {scale:e.scale,err:e.gpu.getContext().getError(),jpg:save&&c.toDataURL('image/jpeg',.95).split(',')[1]}
   }
   window.sample(0)
   await Promise.all(Object.values(u.media.loading))
  },frames)
  const sample=async(n,mode)=>{
   const {jpg,scale,err}=await page.evaluate(args=>window.sample(...args),[n,mode,!!out&&!mode])
   assert.equal(err,0)
   if(jpg)fs.writeFileSync(out+'/'+key+'-'+String(n).padStart(2,'0')+'.jpg',Buffer.from(jpg,'base64'))
   return scale
  }
  const sizes=[]
  for(let i=0;i<frames.length;i++)sizes.push(await sample(i))
  assert(Math.abs(Math.max(...sizes)/sizes[0]-(key==='H01R'?1.32:1.23))<1e-5)
  assert.equal(sizes.at(-1),sizes[0])
  for(const mode of ['input','warning','reduced']){
   await sample(cast,'reset')
   assert(await sample(cast+2,'peak')>sizes[0])
   assert.equal(await sample(cast+3,mode),sizes[0])
   assert.equal(await sample(cast+4,'after'),sizes[0])
  }
  assert.equal(await sample(cast,'reduced'),sizes[0])
  assert.deepEqual(errors,[])
  console.log('PASS',key,'world projection, HUD, restore, warning, pointer, reduced motion')
  await ctx.close()
 }
}finally{await browser.close()}
