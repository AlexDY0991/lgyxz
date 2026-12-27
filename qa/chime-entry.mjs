/** End-to-end first entry. Only a real level-one hero goes into the world. */
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
import {Game} from '../src/game.js'
import {createProfile} from '../src/loot.js'
import {createSecret} from '../src/saves.js'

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
  const {page,ctx,errors,test,data}=await execGame(browser,url+'?qa',852,393,init)
  page.setDefaultTimeout(90000)
  const screen=s=>page.waitForFunction(s=>qaGame.ui.screen===s,s)
  const game=()=>page.waitForFunction(()=>qaGame.ui.inGame&&!qaGame.loading&&!qaGame.demo)
  const area=async id=>{
   const pt=await page.waitForFunction(id=>{
    const u=qaGame.ui,a=u.areas.find(a=>a.id===id)
    return a&&[(a.x+a.w/2)*u.scale,(a.y+a.h/2)*u.scale]
   },id)
   await page.mouse.click(...await pt.jsonValue())
  }
  await screen('home')
  if(online)await page.evaluate(([name,key])=>qaGame.setAccount(name,key),[name,key])
  await area('venture');await screen('roster');await area('create')
  await screen('choose');await page.evaluate(()=>{qaGame.ui.select=11});await page.waitForTimeout(250)
  await area('enter');await page.fill('#hero-name','花钟');await page.click('#accept')
  await screen('roster')
  const before=await data()
  await area('row0')
  if(online){
   await page.waitForSelector('.cinema')
   console.log('Watching full opening')
   await page.waitForFunction(()=>qaGame.film==='seen',null,{timeout:120000})
  }
  await page.waitForFunction(()=>qaGame.demo?.phase==='cast'&&!qaGame.loading)
  console.log('First entry',online?'online':'local')
  assert.equal(host.world.people.size,0)
  assert.deepEqual(await page.evaluate(()=>[qaGame.demo.hero,qaGame.frame.me.lv,!!qaGame.actor,!!qaGame.inWorld]),[11,20,false,false])
  assert.deepEqual(await data(),before)
  if(online){
   // The replay suite exercises full rendering. Here we test the lobby
   // transition and real commands without rendering every intermediate frame.
   await test('chime-first',250)
   await page.evaluate(()=>{qaGame.engine.draw=()=>{}})
   for(const [key,phase] of [['q','dodge'],['Space','rescue'],['f','done']]){
    await page.keyboard.press(key)
    await page.waitForFunction(s=>qaGame.demo?.phase===s&&!qaGame.frame.chime,phase)
   }
   assert.equal(host.world.people.size,0)
   await page.keyboard.press('Enter')
  }else await area('chimeSkip')
  await game()
  // Match a fresh character with no tutorial. The spawn itself discovers
  // 旧驿道 a few ticks after entry, awarding XP and gold once.
  const w=new Game({online}),control=w.join(createProfile(11,false,'花钟'))
  for(let i=0;i<30;i++)w.tick()
  assert.deepEqual([control.data.xp,control.data.gold,control.data.seen],[84,5,['site:post']])
  const check=async()=>{
   await page.waitForFunction(()=>qaGame.ui.profile?.seen.includes('site:post'))
   assert.deepEqual(await page.evaluate(()=>[qaGame.frame.me.lv,qaGame.frame.zone,qaGame.ui.profile.hero,qaGame.ui.profile.trial]),[1,1,11,false])
   const actual=await page.evaluate(()=>qaGame.ui.profile)
   for(const k of ['bag','equip','up','pts','xp','gold','seen','wins','best','counts','tasks','books','potions'])
    assert.deepEqual(actual[k],control.data[k],k)
   assert.equal(host.world.people.size,online?1:0)
  }
  await check()
  if(!online)assert.deepEqual((await data()).bag,before.bag)
  assert.equal(await data('firstChime'),11)
  await page.evaluate(()=>qaGame.toRoster())
  await screen('roster')
  if(await page.evaluate(()=>qaGame.ui.panel==='news'))await area('newsOk')
  await area('row0');await game();await check()
  assert.equal(await page.locator('.cinema').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS first launch, isolated loadout and second entry',online?'online':'local')
  if(online)await page.evaluate(()=>qaGame.home())
  await ctx.close()
 }
}finally{await browser.close();await host.close()}
