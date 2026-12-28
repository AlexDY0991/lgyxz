/** End-to-end first entry: a new character, the film, the first chapter, the
 * world; then a later chapter opened from the world, finished and paid. The
 * story runs on a copy, so nothing in it may reach the real character. */
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
import {createSecret} from '../src/saves.js'
import {required} from '../src/loot.js'
import {talePay} from '../src/quests.js'
import {taleOf} from '../src/tales/list.js'

const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch()
const key=createSecret(),name='听潮测试'
try{
 for(const online of [true,false]){
  if(process.argv[2]&&(online?'online':'local')!==process.argv[2])continue
  if(online){
   const r=await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name,pass:'secret1',key})})
   assert.ok((await r.json()).ok)
  }
  const init="localStorage.setItem('longge.chimes.v3.config',JSON.stringify({muted:true,quality:'low',saver:true}))"
  const url=online?host.url+'/':pathToFileURL('build/龙哥英雄传-直接游玩.html').href
  const {page,ctx,errors,data}=await execGame(browser,url+'?qa',852,393,init)
  page.setDefaultTimeout(60000)
  const screen=s=>page.waitForFunction(s=>qaGame.ui.screen===s,s)
  const world=()=>page.waitForFunction(()=>qaGame.ui.inGame&&!qaGame.loading&&!qaGame.episode&&!qaGame.demo&&qaGame.frame?.me)
  const area=async id=>{
   const pt=await page.waitForFunction(id=>{const u=qaGame.ui,a=u.areas.find(a=>a.id===id);return a&&[(a.x+a.w/2)*u.scale,(a.y+a.h/2)*u.scale]},id)
   await page.mouse.click(...await pt.jsonValue())
  }
  const story=id=>page.waitForFunction(id=>qaGame.episode?.id===id&&!qaGame.loading,id)
  // Everything up to the last card, without drawing each frame of it.
  const finish=()=>page.evaluate(()=>{const e=qaGame.episode,g=e.actor
   for(let n=0;n<30*600&&!e.ending;n++){
    if(e.lines)e.advance();else if(g.dealt)e.send(g,{op:'mark',i:0})
    else if(!e.quiet){for(const v of e.g.mobs)if(!v.dead&&v.hp>0&&v.foe)e.g.kill(v,g);if(e.goalNow?.x)Object.assign(g,{x:e.goalNow.x,y:e.goalNow.y});for(const b of e.g.points)if(b.touch&&Math.hypot(b.x-g.x,b.y-g.y)<38)e.send(g,{op:'use',id:b.id})}
    e.tick();e.flush()
   }
   return !!e.ending})
  const profile=()=>page.evaluate(()=>qaGame.ui.profile)
  await screen('home')
  if(online){await page.evaluate(([name,key])=>qaGame.setAccount(name,key),[name,key]);await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='account'))}
  await area('venture');await screen('roster');await area('create')
  await screen('choose');await page.evaluate(()=>{qaGame.ui.select=11});await page.waitForTimeout(250)
  await area('enter');await page.fill('#hero-name','花钟');await page.click('#accept')
  await screen('roster')
  const before=await data()
  await area('row0')
  if(online){
   // Skipping the film does not skip the chapter.
   await page.waitForSelector('.cinema');await page.waitForTimeout(600);await page.locator('.cinema .skip').click()
   await page.waitForFunction(()=>qaGame.film==='skipped')
  }
  await story('opening')
  assert.equal(await page.locator('.cinema').count(),0)
  assert.equal(host.world.people.size,0,'nobody is in the world yet')
  assert.deepEqual(await page.evaluate(()=>[qaGame.episode.actor.hero,qaGame.episode.actor.name]),[11,'花钟'])
  assert.deepEqual(await data(),before)
  if(online){assert.ok(await finish());await area('storyDone')}
  else{await area('storySkip');await area('yes')}
  await world()
  // Finished: a level and the first keepsake. Skipped: as the character was.
  if(online){
   await page.waitForFunction(()=>qaGame.ui.profile.tasks.includes('tale.opening'))
   const p=await profile(),pay=talePay(taleOf('opening'));assert.equal(p.keep,'flint');assert.ok(p.xp>=pay.xp&&p.gold>=pay.gold)
   assert.equal(host.world.people.size,1)
  }else{const p=await profile();assert.ok(!p.tasks.includes('tale.opening')&&!p.keep);assert.deepEqual((await data()).bag,before.bag)}
  assert.equal(await data('firstChime'),11)
  assert.deepEqual(await page.evaluate(()=>[qaGame.frame.zone,qaGame.ui.profile.hero,qaGame.ui.profile.trial]),[1,11,false])
  if(online){
   // From the world into 顾山茶's own chapter and back to the same character.
   const me=[...host.world.people.values()].find(p=>p.name==='花钟');me.data.xp=Math.max(me.data.xp,required(9))
   await page.waitForFunction(x=>qaGame.ui.profile.xp>=x,required(9))
   const was=await profile()
   await page.evaluate(()=>qaGame.ui.open('tales'));await area('tale-camellia');await area('yes')
   await story('camellia');assert.equal(host.world.people.size,0)
   assert.ok(await finish());await area('storyDone');await world()
   await page.waitForFunction(()=>qaGame.ui.profile.tasks.includes('tale.camellia'))
   const now=await profile(),pay=talePay(taleOf('camellia'))
   assert.ok(now.gold-was.gold>=pay.gold&&now.xp-was.xp>=pay.xp);assert.deepEqual([now.name,now.hero],['花钟',11])
   assert.equal(host.world.people.size,1)
  }
  // The second time there is neither film nor chapter.
  await page.evaluate(()=>qaGame.toRoster());await screen('roster')
  if(await page.evaluate(()=>qaGame.ui.panel==='news'))await area('newsOk')
  await area('row0');await world()
  assert.equal(await page.locator('.cinema').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS first launch, first chapter, reward and second entry',online?'online':'local')
  if(online)await page.evaluate(()=>qaGame.home())
  await ctx.close()
 }
}finally{await browser.close();await host.close()}
