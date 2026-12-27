import assert from 'node:assert/strict'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {createProfile} from '../src/loot.js'
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch()
try{
 const page=await browser.newPage({locale:'en-US',timezoneId:'America/New_York',viewport:{width:852,height:393}})
 await page.addInitScript(()=>{window.LONGGE_MOBILE=true})
 await page.goto(host.url+'/?qa')
 const title=()=>page.waitForFunction(()=>window.LONGGE_READY&&qaGame.ui.screen==='home')
 await title()
 assert.equal(await page.evaluate(()=>qaGame.vault.get('lang')),'en')
 await page.evaluate(d=>qaGame.vault.saveHero(0,d),createProfile(1,false,'星河'))
 await page.reload();await title()
 assert.equal(await page.evaluate(()=>document.documentElement.lang),'en')
 assert.equal(await page.evaluate(()=>TONGUE.tr('卓行')),'Zhuo Hang')
 await page.evaluate(()=>qaGame.language('zh'))
 await page.reload();await title()
 assert.equal(await page.evaluate(()=>qaGame.lang),'zh')
 await page.route('**/?qa',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text()).replace('name="longge-build" content="','name="longge-build" content="other-')})
 })
 for(const lang of ['en','zh']){
  await page.evaluate(l=>localStorage.setItem('longge.chimes.v3.lang',JSON.stringify(l)),lang)
  await page.reload()
  await page.waitForSelector('#loading[data-boot=error]')
  assert.match(await page.textContent('#loadline'),lang==='en'?/sync failed/:/同步失败/)
 }
 console.log('PASS English first launch, saved hero, restart, explicit Chinese and bilingual version errors')
}finally{await browser.close();await host.close()}
