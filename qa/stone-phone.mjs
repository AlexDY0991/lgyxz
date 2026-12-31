/** Isolated local scene. Use fixed positions to exercise the pickup button,
 * both label languages, danger cues, low quality and docking. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {geared} from './runs.mjs'
import '../src/lands.js'
import {zones} from '../src/world.js'
const browser=await launch()
try{
 for(const lang of ['zh','en']){
  if(process.env.TAKE&&lang!==process.env.TAKE)continue
  const profile=geared(1,20,4,10)
  profile.pos={zone:1,x:zones[1].spawn[0],y:zones[1].spawn[1]}
  profile.gather=0
  const setup='window.LONGGE_MOBILE=true;'+Object.entries({lang,hero0:profile,config:{sound:false,motion:true,quality:'high'}})
   .map(([k,v])=>`localStorage.setItem("longge.chimes.v3.${k}",JSON.stringify(${JSON.stringify(v)}));`).join("")
  const {ctx,page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',852,392,setup)
  page.setDefaultTimeout(90000)
  await page.waitForFunction(()=>qaGame.ui.screen==='home')
  await page.evaluate(()=>qaGame.enter(0))
  await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
  const pics=await page.evaluate(async()=>{
   const a=qaGame,e=a.engine,w=a.world,u=a.ui,p=a.actor,g=p.scene,dist=w.distribution
   a.drawing=false;e.shake=false;u.notes=[];w.flush()
   const now=performance.now()
   u.startTime=now/1000-9
   a.receive(w.snapshot(p));a.paint(now,0,true)
   const ds=['bless','soul','stone'].map((material,i)=>dist.material(g,{x:p.x,y:p.y},p,material,i===2?2:1))
   const result={}
   for(const [i,d] of ds.entries())Object.assign(d,{x:p.x+[44,94,-52][i],y:p.y+[5,5,8][i]})
   for(const [type,age] of [['burst',.39],['still',.88],['warning',1],['low',1.25],['dock',1.4]]){
    const f=w.snapshot(p)
    f.t=ds[0].start+age
    if(type==='dock')f.drops=f.drops.map((d,i)=>i?d:{...d,x:p.x,y:p.y})
    f.threats=type==='warning'?[{shape:'circle',x:p.x+45,y:p.y,c:'#ff6042',cue:'disc',r:51,start:f.t-.7,end:f.t+.32}]:[]
    a.settings.motion=type!=='low'
    e.quality=a.settings.quality=type==='low'?'low':'high'
    a.receive(f);a.paint(now+age*1000,.05,true);u.draw(now/1000+age)
    await Promise.all(Object.values(u.media.loading))
    e.draw(f,{x:p.x,y:p.y},0,true);u.draw(now/1000+age)
    for(const pool of e.crystals.pools){
     const item=pool[0],mesh=item?.stone.children[0]
     if(!item?.root.visible||item.root.parent!==e.scene||!mesh.isMesh||!mesh.material.depthTest||!mesh.castShadow)
      throw Error('missing world geometry')
     if(type==='warning'&&item.light.visible)throw Error('spill in danger zone')
     if(type==='low'&&!mesh.material.uniforms.simple.value)throw Error('low quality budget')
    }
    for(const d of ds.slice(0,2))for(const id of [d.id,'icon'+d.id]){
     const hit=u.areas.find(q=>q.id===id)
     if(!hit)throw Error('no target '+id+' '+type)
     const key=u.areas.find(q=>q.id==='touch-use')
     if(key&&id===d.id&&hit.x<key.x+key.w&&hit.x+hit.w>key.x&&hit.y<key.y+key.h&&hit.y+hit.h>key.y)
      throw Error('covered label '+id)
    }
    const c=document.createElement('canvas'),gc=c.getContext('2d')
    c.width=innerWidth*devicePixelRatio;c.height=innerHeight*devicePixelRatio
    for(const source of [document.getElementById('stage'),e.detail.canvas,u.canvas])gc.drawImage(source,0,0,c.width,c.height)
    result[type]=c.toDataURL('image/jpeg',.97).split(',')[1]
   }
   return result
  })
  if(process.argv[2])for(const [type,data] of Object.entries(pics))fs.writeFileSync(process.argv[2]+'/'+lang+'-'+type+'.jpg',Buffer.from(data,'base64'))
  assert.deepEqual(errors,[]);await ctx.close()
  console.log('PASS mobile stone labels, icons, warnings, reduced motion, feet',lang)
 }
}finally{await browser.close()}
