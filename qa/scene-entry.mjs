// Test a cold transfer without relying on public server timing. Hold the
// ground response until every town sprite has had a chance to start.
import assert from 'node:assert/strict'
import {startHost} from '../server.mjs'
import {execGame,launch,enterOnline} from './browser.mjs'
import {zones} from '../src/world.js'
import {NPCS} from '../src/npcs.js'

const h=await startHost({port:0,file:':memory:'})
const browser=await launch()
try{
 const c=await execGame(browser,h.url+'/?qa',980,560)
 const {page}=c
 await enterOnline(c,'场景回归','试镜',1)
 await page.waitForFunction(()=>qaGame.ui.screen==='play')
 const arts=zones[8].points.filter(b=>NPCS[b.id]).map(b=>NPCS[b.id].art),expected=arts.length
 const count=()=>c.requests.filter(url=>arts.some(a=>url.includes('/'+a+'.webp'))).length
 assert.equal(count(),0)
 assert.ok(!c.requests.some(url=>url.includes('waycamp.webp')))
 let release
 const hold=new Promise(r=>{release=r})
 await page.route('**/public/land08.webp*',async route=>{await hold;await route.continue()})
 try{
  await page.evaluate(()=>{
   const e=qaGame.engine,draw=e.draw
   e.draw=function(...args){
    draw.apply(this,args)
    if(args[0].zone===8&&window.firstTown===undefined){
     window.firstTown=[...this.fixtures.folk.values()].filter(g=>g.figure.material.map.image?.width).length
    }
   }
   qaGame.send({op:'travel',zone:8})
  })
  await page.waitForFunction(arts=>performance.getEntriesByType('resource').filter(r=>arts.some(a=>r.name.includes('/'+a+'.webp'))).length===arts.length,arts,{timeout:5000})
  assert.equal(count(),expected)
 }finally{release()}
 await page.waitForFunction(()=>globalThis.firstTown!==undefined)
 assert.equal(await page.evaluate(()=>firstTown),expected)
 assert.equal(c.requests.filter(url=>url.includes('/land08.webp')).length,1)
 const ok=await page.evaluate(()=>{
  const e=qaGame.engine,f=qaGame.frame,p=f.me
  const cases=[{type:'hit',heavy:true},{type:'hit',crit:true},{type:'hit'},{type:'death',big:true}]
  return cases.every((event,i)=>{
   e.event({...event,x:p.x,y:p.y,source:p.id,c:'#ffffff',who:-1,a:0})
   const before=e.clock,frame={...f,t:f.t+(i+1)/60}
   e.draw(frame,p,1/60)
   return e.detail.frame===frame&&e.clock-before>.016
  })
 })
 assert.ok(ok,'a hit must not replay the previous world snapshot')
 assert.deepEqual(c.errors,[])
 console.log('PASS',expected,'townsfolk on first draw, one map request, continuous hit and death frames')
}finally{await browser.close();await h.close()}
