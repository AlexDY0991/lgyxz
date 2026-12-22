import './longge.mjs'
import {launch} from './browser.mjs'
import {playable} from '../src/core.js'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:940,height:700}}),errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.goto(pathToFileURL(resolve('build/龙哥·试装.html')).href+'#qa')
 await page.waitForFunction(()=>globalThis.stage)
 const ids=await page.locator('header > select option').evaluateAll(opts=>opts.map(o=>+o.value))
 assert.deepEqual(ids,playable)
 for(const id of ids){
  await page.selectOption('header > select',String(id))
  const result=await page.evaluate(()=>{
   const a=stage.actor
   const bone=k=>a.space.getObjectByName(k)
   const ankle=bone('footL'),v=a.space.position.clone()
   let low=9,high=-9,contacts=0,down=false
   for(let i=0;i<240;i++){
    a.pose(0,i<40?23:61,i/60,1/60)
    a.space.updateMatrixWorld(true)
    const h=ankle.getWorldPosition(v).y/a.size-stage.heel
    if(i>70){
     low=Math.min(low,h);high=Math.max(high,h)
     if(!down&&h<.13)contacts++
     down=h<.13
    }
   }
   for(const action of ['','attack','attack2','attack3','shot','guard','Q','R','dodge','impact','death']){
    for(let i=0;i<=30;i++){
     a.pose(3,0,4+i/60,1/60,action,i/30,action==='death')
     a.space.updateMatrixWorld(true)
     for(const b of a.mesh.skeleton.bones)if(!b.matrixWorld.elements.every(Number.isFinite))throw Error(b.name)
    }
   }
   return {low,high,contacts}
  })
  console.log(id,result)
  assert.ok(result.low>.04&&result.low<.15&&result.high>.23&&result.contacts>=3)
  for(const [i,name,t] of [[1,'run',.38],[3,'attack',[2,9].includes(id)?.37:.54]]){
   await page.evaluate(([i,t])=>stage.set(i,[2,9].includes(+document.querySelector('select').value)?1.2:-.42,.16,t),[i,t])
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   await page.screenshot({path:'build/motion-'+id+'-'+name+'.jpg',quality:92})
  }
 }
 await page.selectOption('header > select','1')
 await page.click('#pick')
 await page.waitForFunction(()=>stage.bells.tracks.line==='pick1'&&stage.bells.tracks.speech)
 await page.click('#ult')
 await page.waitForFunction(()=>stage.bells.tracks.line==='ult1'&&stage.bells.tracks.speech)
 for(const key of ['p0','p1','p2','s1','s2','m1','m2']){
  await page.selectOption('#music',key)
  await page.waitForFunction(k=>stage.bells.tracks.track===k&&stage.bells.tracks.song,key)
 }
 await page.selectOption('#music','')
 assert.ok(await page.evaluate(()=>!stage.bells.tracks.song))
 assert.deepEqual(errors,[])
 console.log('PASS',ids.length,'heroes')
}finally{await browser.close()}
