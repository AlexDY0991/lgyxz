/** Bring the opening to the wolf fight, then exercise the small-screen
 * signature prompt at three phone sizes. No saved account. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [dir='build/knack-phone',file='build/龙哥英雄传-直接游玩.html']=process.argv.slice(2)
const browser=await launch()
fs.mkdirSync(dir,{recursive:true})
const code=(await build({entryPoints:['qa/tale-hand.mjs'],globalName:'pilot',bundle:true,write:false,format:'iife'})).outputFiles[0].text
try{
 for(const lang of ['zh','en']){
  const {page,ctx,errors}=await execGame(browser,pathToFileURL(file).href+'?qa',852,393,
   `window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.lang','"${lang}"');localStorage.setItem('longge.chimes.v3.config','{"muted":true,"quality":"high"}')`)
  await page.addScriptTag({content:code})
  await page.evaluate(async()=>{qaGame.drawing=false;await qaGame.story('opening',{hero:1,name:'龙骁'})})
  await page.waitForFunction(()=>qaGame.episode&&!qaGame.loading,null,{timeout:90000})
  await page.evaluate(async()=>{
   const a=qaGame,e=a.episode
   // Up to the first fight outside the port, half a second in, whatever is said before it.
   for(let n=0,fight=0;n<9000&&fight<16;n++){
    pilot.hand(e,n);e.tick()
    fight=e.g.z.id!==8&&!e.talking&&!e.quiet&&!e.ending&&e.g.mobs.some(m=>m.aggro&&!m.dead)?fight+1:0
    if(fight===16||a.frame.zone!==e.g.z.id||n%10===0){
     const f=e.snapshot(e.actor,true)
     a.queue=[];f.events=[];a.receive(f)
     for(let i=0;a.loading&&i<800;i++)await new Promise(r=>setTimeout(r,50))
    }
    e.flush()
   }
   await a.engine.settle(a.frame,e.eye||a.frame.me)
   await document.fonts.ready
   a.clock=e.time;a.playTime=e.time
   // The mobile overlay and portraits are loaded on the first HUD draw.
   for(let i=0;i<60;i++){
    a.ui.draw(a.clock)
    if(a.ui.areas.some(q=>q.id==="knack"))break
    await new Promise(r=>setTimeout(r,50))
   }
   await new Promise(r=>setTimeout(r,450))
  })
  for(const [width,height] of [[852,393],[932,430],[667,375]]){
   await page.setViewportSize({width,height})
   const result=await page.evaluate(async lang=>{
    const a=qaGame,u=a.ui
    if(!!window.TONGUE!==(lang==='en'))throw Error('wrong language')
    a.resize()
    await a.engine.settle(a.frame,a.episode.eye||a.frame.me)
    u.knackSeen={1:1};u.knackAt=undefined;u.knackFrom=a.clock-1
    a.paint(performance.now()+120,.04,true)
    const c=document.createElement('canvas'),g=c.getContext('2d')
    c.width=innerWidth;c.height=innerHeight
    const snap=()=>{
     u.draw(a.clock)
     for(const id of ['stage','weather','ui'])g.drawImage(document.getElementById(id),0,0,c.width,c.height)
     return c.toDataURL('image/jpeg',.97).split(',')[1]
    }
    const small=snap(),find=id=>u.areas.find(q=>q.id===id)
    const hint=find('knackHint')
    if(!hint)return {small,reason:[a.frame.zone,u.notes.length,u.knackFrom,u.time,!!u.card]}
    if(hint.y<u.H*.7||hint.y+hint.h>u.H||u.slotAt.some(([x,y,r])=>x-r<hint.x+hint.w&&y+r>hint.y))throw Error('control occluded')
    const tap=q=>{
     if(!q||u.hit(q.x+q.w/2,q.y+q.h/2)?.id!==q.id)throw Error('cannot reach '+q?.id)
     q.cb()
    }
    if(hint.h>96)throw Error('more than a line or two')
    // A tap puts it away; the dial brings it back; left alone it goes by itself.
    tap(hint);u.draw(a.clock)
    if(find('knackHint'))throw Error('did not dismiss')
    tap(find('knack'));a.clock+=.5;const full=snap()
    if(!find('knackHint'))throw Error('cannot reopen')
    a.clock+=6;u.draw(a.clock)
    if(find('knackHint'))throw Error('did not leave by itself')
    return {small,full}
   },lang)
   for(const name of ['small','full'])if(result[name])fs.writeFileSync(dir+'/'+lang+'-'+width+'-'+name+'.jpg',Buffer.from(result[name],'base64'))
   assert.ok(result.full,JSON.stringify(result.reason))
   console.log('PASS',lang,width,height)
  }
  assert.deepEqual(errors,[])
  await ctx.close()
 }
}finally{await browser.close()}
