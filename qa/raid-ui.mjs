/** Run after npm run build. Use an isolated profile, no player saves. */
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import '../src/lands.js'
import {routes} from '../src/world.js'
const assisted=process.argv.includes('--ai'),late=process.argv.includes('--late') // the raids that never start with fewer than three
const browser=await launch()
try{
 for(const phone of [true,false])for(const lang of ['zh','en']){
  const profile=geared(1,late?40:20,4,15),tag=(phone?'phone':'desktop')+'-'+lang
  profile.pos={zone:8,x:450,y:350}
  const init="localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',saver:true}));"+(phone?'window.LONGGE_MOBILE=true;':'')+
   "localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(profile)+"))"
  const url=pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa'
  const {ctx,page,test,click,wait}=await execGame(browser,url,phone?852:1420,phone?393:820,init)
  page.setDefaultTimeout(90000)
  const area=async id=>{
   await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id)
   const pos=await page.evaluate(id=>{const a=qaGame.ui.areas.find(a=>a.id===id);return [a.x+a.w/2,a.y+a.h/2]},id)
   await click(...pos)
  }
  await area('venture');await area('row0');console.log('Entering',tag)
  if(!phone)await page.keyboard.press('Enter')
  await page.waitForFunction(()=>qaGame.ui.inGame)
  await wait(600)
  // As in qa/english.mjs, freeze 3D redraw while exercising the real UI.
  await page.evaluate(()=>{qaGame.engine.draw=()=>{}})
  if(late)await page.evaluate(()=>qaGame.world.card(qaGame.actor,Date.now()+9e9))
  for(const [id,zone] of late?['M3','M5'].map(id=>[id,routes[id][0]]):[['M1',24],['M2',26]]){
   await page.evaluate(id=>{const u=qaGame.ui;u.close();u.partyAt=id;u.open('party')},id)
   await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='drill'))
   await test('raid-ui-'+tag+'-'+id)
   const ai=late?2:assisted?(id==='M1'?1:2):0
   if(late)assert(!await page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='solo')))
   if(ai){
    await area('ai');await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='ai2'))
    await test('raid-ai-'+tag+'-'+id)
    await area('ai'+ai)
   }else await area('solo')
   await page.waitForFunction(zone=>qaGame.frame.zone===zone&&!qaGame.loading,zone)
   assert(await page.evaluate(n=>{
    const s=qaGame.actor.scene
    return s.run.solo===!n&&!s.run.training&&!qaGame.frame.locked&&s.players.length===1+n&&s.players.filter(q=>q.bot).length===n
   },ai))
   await page.evaluate(()=>qaGame.send({op:'return'}))
   await page.waitForFunction(()=>qaGame.frame.zone===8&&!qaGame.loading)
   await wait(500)
  }
  await test(null);await ctx.close()
  console.log('PASS raid entry',tag)
 }
}finally{await browser.close()}
