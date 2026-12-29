/** Build the game first (node build.mjs). Uses a temporary local world. */
import {billing} from '../src/core.js'
import './longge.mjs'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {launch,enterOnline,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
let after=null
try{
 const page=await browser.newPage({viewport:{width:1366,height:900}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.goto(pathToFileURL(resolve('build/龙哥·试装.html')).href+'#qa')
 await page.waitForFunction(()=>globalThis.stage)
 const check=await page.evaluate(()=>{
  const actor=stage.hero,mesh=actor.mesh,g=mesh.geometry,w=g.attributes.skinWeight,ix=g.attributes.skinIndex
  const v=actor.space.position.clone()
  let maxError=0
  for(let i=0;i<w.count;i++){
   const sum=v.fromBufferAttribute(w,i).toArray().reduce((a,b)=>a+b,0)+w.getW(i)
   maxError=Math.max(maxError,Math.abs(sum-1))
  }
  const coords=mesh.position.clone()
  let stretch=0
  for(const [action,speed,phase] of [['',0,0],['',80,0],['attack',0,.44],['attack2',0,.5],['attack3',0,.3],['guard',0,1],['R',0,.5],['dodge',80,.5]]){
   actor.pose(0,speed,2,.2,action,phase)
   actor.space.updateMatrixWorld(true)
   const p=Array.from({length:w.count},(_,i)=>mesh.getVertexPosition(i,v.clone()))
   // A wrist vertex bound to the belt used to draw a spike across the torso.
   const ind=g.index.array,rest=g.attributes.position
   for(let i=0;i<ind.length;i++){
    const a=ind[i],b=ind[i%3===2?i-2:i+1]
    const len=coords.fromBufferAttribute(rest,a).distanceTo(v.fromBufferAttribute(rest,b))
    stretch=Math.max(stretch,p[a].distanceTo(p[b])-len)
   }
  }
  return {maxError,stretch,indices:ix.array.every(i=>i<mesh.skeleton.bones.length),triangles:g.index.count/3}
 })
 console.log(check)
 assert.ok(check.indices&&check.maxError<.0001&&check.stretch<.18&&check.triangles>10000)
 await page.evaluate(()=>stage.set(0,-.22,.125,0))
 const shot=async name=>{await page.waitForTimeout(380);await page.screenshot({path:'build/longge-'+name+'.jpg',quality:95})}
 await page.click('nav button:nth-child(1)')
 await shot('idle')
 await page.click('#compare');await shot('original');await page.click('#compare')
 for(const [i,name,yaw,sec] of [[1,'run',1.3,.2],[2,'shield',-.4,0],[3,'sweep',.78,.6],[4,'heavy',.4,.405]]){
  await page.click('nav button:nth-child('+(i+1)+')')
  await page.waitForTimeout(350)
  await page.evaluate(v=>stage.set(...v),[i,yaw,.18,sec])
  await shot(name)
 }
 await page.click('nav button:nth-child(1)')
 await page.click('#view');await page.evaluate(()=>stage.set(0,.11,.06,0));await shot('close')
 assert.deepEqual(errors,[])
 await page.close()
 const c=await execGame(browser,host.url+'/?qa')
 await enterOnline(c,'试装账号','试装龙哥',1)
 await c.page.waitForFunction(()=>[...qaGame.engine?.actors.values()||[]].some(a=>a.type===1&&a.space.getObjectByName('mantle')))
 assert.equal(c.requests.filter(r=>r.includes('/models/drake.glb?v=')).length,1)
 // Heroes nobody on the map is playing are not downloaded.
 assert.deepEqual(c.requests.filter(r=>r.includes('/models/')&&!r.includes('longge')),[])
 await c.test(null)
 await c.page.screenshot({path:'build/longge-game.jpg',quality:95})
 // Another finished hero brings only their own file. A world of their own: a
 // hero who has just disconnected stays on the map for a while.
 const other=await startHost({file:':memory:',host:'127.0.0.1',port:0})
 after=()=>other.close()
 const plain=await execGame(browser,other.url+'/?qa')
 await enterOnline(plain,'新模型账号','新模型大柒',billing.indexOf(8)+1)
 await plain.page.waitForFunction(()=>[...qaGame.engine?.actors.values()||[]].some(a=>a.type===8&&a.painted&&a.space.getObjectByName('hairEnd')))
 await plain.test(null)
 assert.deepEqual(plain.requests.filter(r=>r.includes('/models/')).map(r=>r.match(/models\/(\w+)/)[1]),['winter'])
 console.log('PASS Longge weights, motion, equipment, model comparison and in-game HD load')
}finally{await browser.close();await host.close();await after?.()}
