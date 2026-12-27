/** Signing in and entering must stay quick: the character list quietly gets the
 * map, the body and the shaders ready, so 进入 has next to nothing left to
 * build. Counts work, not seconds, so a slow machine gives the same answer.
 * node qa/entry.mjs [hero] */
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {launch,execGame,enterOnline} from './browser.mjs'
import {addItem,touch} from '../src/loot.js'
import {pattern} from '../src/livery.js'
import {Guest} from './rooms.mjs'

const me=+process.argv[2]||1
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch(),friends=[]
const count=()=>{
 window.links=0
 const P=WebGL2RenderingContext.prototype,link=P.linkProgram
 P.linkProgram=function(p){links++;return link.call(this,p)}
}
try{
 const c=await execGame(browser,host.url+'/?qa',852,393,count),errors=[]
 await enterOnline(c,'快进','试手',1,me)
 const play=p=>p.waitForFunction(()=>qaGame.ui.screen==='play'&&!qaGame.loading,null,{timeout:45000})
 await play(c.page)
 const harbour=async(p,zone)=>{await p.evaluate(z=>{qaGame.vault.put('prologue',1);qaGame.send({op:'travel',zone:z})},zone);await p.waitForFunction(z=>qaGame.frame?.zone===z&&!qaGame.loading&&qaGame.ui.screen==='play',zone,{timeout:45000})}
 await harbour(c.page,8);await c.page.close()
 // Friends in other bodies stand where the hero comes in.
 for(const h of [8,9,11]){const g=new Guest(host.url,h,'友人'+h);await g.join();g.send({op:'travel',zone:8});friends.push(g)}
 const list=async block=>{
  const page=await c.ctx.newPage(),asked=[]
  page.on('pageerror',e=>errors.push(e.stack));page.on('request',r=>asked.push(r.url()))
  if(block)await block(page)
  await page.goto(host.url+'/?qa')
  await page.waitForFunction(()=>window.qaGame?.ui.areas.some(a=>a.id==='venture'));await page.waitForTimeout(250)
  await page.keyboard.press('Enter');await page.waitForFunction(()=>qaGame.ui.screen==='roster')
  return {page,asked}
 }
 // The notice opens a moment after the list, once per page. Close it first:
 // a key pressed just as it opens would go to the notice, not to 进入.
 const enter=async (page,notice=true)=>{
  if(notice){
   await page.waitForFunction(()=>qaGame.ui.panel==='news'&&qaGame.ui.areas.some(a=>a.id==='newsOk'))
   await page.keyboard.press('Enter');await page.waitForFunction(()=>!qaGame.ui.panel)
  }
  await page.keyboard.press('Enter')
 }
 // 1. Rest a moment on the list, then enter.
 {
  const {page,asked}=await list()
  await page.waitForFunction(h=>qaGame.engine?.staged==='8.'+h,me,{timeout:30000})
  assert.equal(await page.evaluate(()=>qaGame.ui.screen),'roster','the list stays in front')
  const before=await page.evaluate(()=>links),maps=()=>asked.filter(u=>/\/map08\.|\/land08\./.test(u)).length,had=maps()
  assert.ok(before>=8,'nothing was made ready: '+before)
  await enter(page);await play(page);await page.waitForTimeout(700)
  const after=await page.evaluate(()=>links)
  console.log('shaders ready before',before,'built on entering',after-before)
  assert.ok(after-before<=6,'too much is built on entering: '+(after-before))
  assert.equal(maps(),had,'the map is fetched once')
  const seen=await page.evaluate(()=>({zone:qaGame.engine.zone.id,me:qaGame.engine.actors.has(qaGame.frame.me.id),all:qaGame.engine.scene.children.every(o=>o.visible||!o.isLight),spare:!!qaGame.engine.understudy,players:qaGame.frame.units.filter(u=>u.player).length,x:Math.abs(qaGame.engine.cx-qaGame.frame.me.x),low:qaGame.engine.gpu.getViewport({set(...a){this.a=a;return this},copy(v){this.a=[v.x,v.y,v.z,v.w];return this},multiplyScalar(){return this},floor(){return this}})?.a}))
  assert.equal(seen.zone,8);assert.ok(seen.me,'the hero is on stage');assert.ok(!seen.spare,'the waiting body was used');assert.equal(seen.players,4)
  assert.ok(seen.x<60,'the view stands with the hero');assert.ok(seen.low[2]>300,'the picture fills the screen again')
  await page.close()
 }
 // 2. No rest at all: enter while the list is only just there.
 {
  const {page}=await list();await enter(page);await play(page)
  assert.equal(await page.evaluate(()=>qaGame.engine.zone.id),8);await page.close()
 }
 // 3. The quiet part fails (a bad connection): entering still works by itself.
 {
  let cut=0
  const {page}=await list(p=>p.route(/\/(map|land)08\.webp/,r=>cut++?r.continue():r.abort()))
  await page.waitForTimeout(1500);assert.equal(cut>0,true)
  await enter(page);await play(page)
  assert.equal(await page.evaluate(()=>qaGame.engine.zone.id),8)
  // 4. Out to the list and in again from another map.
  if(me===1){
   const d=host.world.people.get(await page.evaluate(()=>qaGame.frame.me.id)).data
   const spare=addItem(d,1,0,-1,()=>.74,1)
   touch(d);assert.equal(pattern(spare),1)
   await page.evaluate(uid=>qaGame.send({op:'gear',action:{op:'imprint',uid,pattern:1,slot:0,consume:true}}),spare.uid)
   await page.waitForFunction(()=>qaGame.ui.profile.prints?.[0].includes(1))
   await page.evaluate(()=>qaGame.send({op:'gear',action:{op:'pin',slot:0,pattern:1}}))
   await page.waitForFunction(()=>qaGame.frame.me.livery===1)
  }
  await harbour(page,1)
  await page.evaluate(()=>qaGame.toRoster());await page.waitForFunction(()=>qaGame.ui.screen==='roster')
  await page.waitForFunction(h=>qaGame.engine?.staged==='1.'+h,me,{timeout:30000})
  await enter(page,false);await play(page)
  assert.deepEqual(await page.evaluate(()=>[qaGame.engine.zone.id,qaGame.engine.actors.has(qaGame.frame.me.id)]),[1,true])
  if(me===1)assert.deepEqual(await page.evaluate(()=>{
   const e=qaGame.engine
   return [e.actors.get(qaGame.frame.me.id)?.livery,!!e.understudy]
  }),[1,false],'returning hero wears the saved look without a second body at spawn')
  await page.close()
 }
 assert.deepEqual(errors,[])
 console.log('entry ok')
}finally{
 for(const g of friends)g.ws.close()
 await browser.close();await host.close?.()
}
setTimeout(()=>process.exit(process.exitCode||0),50)
