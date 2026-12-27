/** After build. Real model, touch at phone size and mouse on desktop. */
import assert from 'node:assert/strict'
import {launch,execGame,canvasControls} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {geared} from './runs.mjs'
const browser=await launch()
try{
 for(const phone of [true,false])for(const lang of ['zh','en']){
  const tag=(phone?'phone':'desktop')+'-'+lang
  if(process.argv[2]&&!tag.includes(process.argv[2]))continue
  const old=geared(1,20,4,10)
  const setup=(phone?'window.LONGGE_MOBILE=true;Object.defineProperty(navigator,"userAgent",{value:"iPhone"});':'')+
   "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',saver:true,sound:false}));"+
   "localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));"+
   "localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(old)+"))"
  const c=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',phone?852:1420,phone?393:820,setup)
  const {ctx,page,test,errors}=c
  page.setDefaultTimeout(60000)
  const {area,panel}=await canvasControls(c,phone)
  try{
   await page.waitForFunction(()=>qaGame.ui.screen==='home')
   await page.evaluate(()=>qaGame.enter(0))
   await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
   const fonts=await page.evaluate(()=>{
    const v=qaGame.ui
    v.open('camp')
    return [400,600].map(w=>v.canvasFont(16,'"PingFang SC","Microsoft YaHei",system-ui,sans-serif',w))
   })
   if(phone){assert.match(fonts[0],/^400 /);assert.match(fonts[1],/^500 /)}
   await area('rift');await panel('rift')
   await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='night70'))
   await test('rift-entry-'+tag)
   await area('night70')
   await page.waitForFunction(()=>qaGame.frame.trial?.offer?.length===3)
   await test('rift-skills-'+tag)
   await area('boon2')
   await page.waitForFunction(()=>qaGame.frame.me.book[2]==='T01'&&qaGame.frame.trial.phase==='fight')
   await page.waitForFunction(()=>qaGame.frame.trial.pulse==='circle')
   await test('rift-fight-'+tag,90)
   await page.evaluate(()=>qaGame.ui.open('skills'))
   await panel('skills');await test(null)
   assert(await page.evaluate(()=>qaGame.ui.sheet.locked&&qaGame.ui.sheet.ids[2]==='T01'))
   await page.evaluate(()=>qaGame.ui.open('map'))
   await panel('map');await test(null)
   await page.evaluate(()=>{qaGame.ui.close();qaGame.send({op:'return'})})
   await page.waitForFunction(()=>qaGame.frame.zone!==70&&qaGame.frame.me.book[2]!=='T01')
   assert.deepEqual(errors,[])
   console.log('PASS camp, entry, path, combat, map and return',tag)
  }catch(e){
   console.log(await page.evaluate(()=>[qaGame.ui.screen,qaGame.ui.panel,qaGame.ui.areas.map(a=>a.id),qaGame.frame?.trial]))
   throw e
  }finally{await ctx.close()}
 }
}finally{await browser.close()}
