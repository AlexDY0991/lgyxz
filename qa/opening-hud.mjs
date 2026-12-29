import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [dir='build/opening-hud',file='build/龙哥英雄传-直接游玩.html']=process.argv.slice(2)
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
  // Sample the real touch layer at each new goal. The world ticks at its
  // usual step, without waiting for a GPU paint on intermediate ticks.
  const goals=[]
  while(true){
   const title=await page.evaluate(async()=>{
    const a=qaGame,e=a.episode
    for(let i=0;i<30*900&&!e.ending;i++){
     pilot.hand(e,window.stepNo=(window.stepNo||0)+1);e.tick();e.flush()
     const title=e.goalNow?.title
     if(!title||title===window.goalSeen||e.quiet||e.lines)continue
     window.goalSeen=title
     const f=e.snapshot(e.actor,true)
     f.events=[];a.receive(f)
     for(let i=0;a.loading&&i<800;i++)await new Promise(r=>setTimeout(r,50))
     if(a.loading||!a.ui.inGame)throw Error('loading '+title)
     a.clock=a.playTime=e.time
     a.ui.draw(a.clock)
     await Promise.all(Object.values(a.ui.media.loading))
     return title
    }
    return null
   })
   if(!title)break
   goals.push(title)
   for(const [width,height] of [[852,393],[932,430],[667,375]]){
    await page.setViewportSize({width,height})
    const shot=await page.evaluate(()=>{
     const a=qaGame,u=a.ui
     a.resize();u.draw(a.clock)
     return u.canvas.toDataURL('image/png').split(',')[1]
    })
    fs.writeFileSync(dir+'/'+lang+'-'+width+'-'+goals.length+'.png',Buffer.from(shot,'base64'))
   }
  }
  console.log(lang,goals)
  assert.ok(goals.includes('去桥头帮忙')&&goals.includes('回家'))
  assert.deepEqual(errors,[])
  await ctx.close()
 }
}finally{await browser.close()}
