/** Ankle reach with the loaded GLBs and the game's own armour skeleton.
 * The reduced reference samples the same mixer time without the new layer. */
import './longge.mjs'
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {playable} from '../src/core.js'
import assert from 'node:assert/strict'

const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:480,height:270}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const port=Number(process.env.QA_BUILD_PORT)
 const file='龙哥·试装.html'
 await page.goto((port?'http://127.0.0.1:'+port+'/'+file:pathToFileURL('build/'+file).href)+'#qa')
 await page.waitForFunction(()=>window.stage?.actor,null,{timeout:90000})
 for(const id of playable){
  const result=await page.evaluate(id=>{
   const a=stage.makeActor(id),b=stage.makeActor(id)
   const point=(u,k)=>u.space.getObjectByName(k).getWorldPosition(u.space.position.clone())
   let max=0,drop=0,brake=0
   for(const rate of [20,60]){
    const dt=1/rate
    for(let i=0;i<rate*.6;i++)for(const u of [a,b])u.pose(0,62,i*dt,dt)
    for(let i=0;i<rate*1.5;i++){
     const t=i*dt,action=t<.5?'':'attack3',phase=Math.max(0,t-.5)
     for(const u of [a,b])u.pose(0,0,t,dt,action,phase,0,null,0,[],u===b)
     for(const k of ['footL','footR'])max=Math.max(max,point(a,k).distanceTo(point(b,k)))
     const diff=point(b,'hips').y-point(a,'hips').y
     if(action)drop=Math.max(drop,diff)
     else brake=Math.max(brake,diff)
    }
   }
   a.dispose();b.dispose()
   return {id,painted:a.painted,max,drop,brake}
  },id)
  console.log(result.id,result.painted,result.max,result.drop,result.brake)
  assert(result.max<.00001&&result.brake>.055)
  if([1,11,12].includes(id))assert(result.drop>.065)
 }
 assert.deepEqual(errors,[])
 console.log('PASS',playable.length,'stage actors')
}finally{await browser.close()}
