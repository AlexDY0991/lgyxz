/** 月卡 on the page: sold only by the iPhone shell, with the store's price and
 * the account's own tag; the web sells nothing; the shut places lead here.
 * Pictures go to the folder given, if any. */
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'
import {geared} from './runs.mjs'
const out=process.argv[2],b=await launch(),old=geared(1,20,2,4),TAG='11111111-1111-4111-a111-111111111111'
old.trial=false;old.quest=127;old.tasks=[...(old.tasks||[]),'tale.opening','tale.bells','tale.eighth','tale.tide','tale.snow','tale.lamp']
const bad=[]
await Promise.all([['zh',1],['en',1],['zh',0]].map(async([lang,sell])=>{
 const ctx=await b.newContext({viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true})
 await ctx.addInitScript("window.LONGGE_MOBILE=true;"+(sell?"window.sent=[];window.webkit={messageHandlers:{haptic:{postMessage(){}},shop:{postMessage:async m=>{sent.push(m);return m.op==='price'?{price:'$4.99'}:m.op==='buy'?{cancelled:true}:{list:[]}}}}};":"")+"localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(old)+"))")
 const page=await ctx.newPage();page.on('pageerror',e=>bad.push(e.message))
 await page.goto(pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa');await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.evaluate(()=>qaGame.enter(0));await page.waitForFunction(()=>qaGame.ui.screen==='play'&&!qaGame.loading,null,{timeout:40000})
 const shot=async n=>{await page.waitForTimeout(900);if(out)await page.screenshot({path:out+'/card-'+lang+sell+'-'+n+'.jpg',type:'jpeg'})}
 const ids=()=>page.evaluate(()=>qaGame.ui.areas.map(a=>a.id)),has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:15000}),tap=id=>page.evaluate(id=>{qaGame.ui.areas.find(a=>a.id===id).cb()},id)
 // Offline there is no account to put it on.
 await page.evaluate(()=>qaGame.ui.open('card'));await has('cardRules');assert(!(await ids()).includes('cardBuy'))
 await page.evaluate(t=>{qaGame.cardTag=t;qaGame.ui.close();qaGame.ui.open('card')},TAG);await page.waitForTimeout(500)
 if(!sell){assert(!(await ids()).some(id=>['cardBuy','cardBack','cardManage'].includes(id)),'the web sells nothing')}
 else{
  for(const id of ['cardBuy','cardBack','cardManage','cardTerms','cardRules'])await has(id)
  await page.waitForFunction(()=>sent.some(m=>m.op==='price'));await page.waitForTimeout(300);await tap('cardBuy');await page.waitForFunction(()=>sent.some(m=>m.op==='buy'))
  assert.equal(await page.evaluate(()=>sent.find(m=>m.op==='buy').value),TAG);await tap('cardTerms');assert.equal(await page.evaluate(()=>sent.at(-1).value),'terms')
 }
 await shot('page')
 // The isles on the map, and the new dungeons, lead to the page.
 await page.evaluate(()=>{qaGame.ui.close();qaGame.ui.open('map')});await page.waitForTimeout(500)
 // With more than a dozen places the list comes a chapter at a time.
 if((await ids()).includes('chapter1')){await tap('chapter1');await page.waitForTimeout(400)}
 const row=await page.evaluate(()=>qaGame.ui.areas.filter(a=>/坠星群岛|Fallen Star/.test(a.label||'')||a.id.endsWith('40')).map(a=>a.id));assert(row.length,'the isles are on the map: '+(await ids()))
 await tap(row[0]);await has('toCard');await shot('map');await tap('toCard');await page.waitForFunction(()=>qaGame.ui.panel==='card')
 // With a card: no gate, no buy button.
 await page.evaluate(()=>{qaGame.ui.profile.card=Date.now()+20*864e5;qaGame.ui.close();qaGame.ui.open('card')});await page.waitForTimeout(500);assert(!(await ids()).includes('cardBuy'));await shot('active')
}))
await b.close()
assert.deepEqual(bad,[])
console.log('PASS 月卡页面：iPhone 开通、网页不卖、地图入口、生效后的样子')
