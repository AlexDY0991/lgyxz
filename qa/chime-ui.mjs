/** After build. Real 3D scene, with touch input at phone size and keyboard on desktop. */
import assert from 'node:assert/strict'
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {geared} from './runs.mjs'
const browser=await launch()
try{
 for(const phone of [true,false])for(const lang of ['zh','en']){
  const tag=(phone?'phone':'desktop')+'-'+lang
  if(process.argv[2]&&!tag.includes(process.argv[2]))continue
  const old=geared(3,20,2,4)
  const setup=(phone?'window.LONGGE_MOBILE=true;':'')+
   "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',saver:true,sound:false}));"+
   "localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));"+
   "localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(old)+"))"
  const c=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',phone?852:1420,phone?393:820,setup)
  const {ctx,page,test,errors,data}=c
  page.setDefaultTimeout(60000)
  const cd=await ctx.newCDPSession(page)
  if(phone){
   await cd.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
  }
  const area=async id=>{
   const point=await page.waitForFunction(id=>{
    const u=qaGame.ui,a=u.areas.find(a=>a.id===id)
    return a&&[(a.x+a.w/2)*u.scale,(a.y+a.h/2)*u.scale]
   },id)
   const xy=await point.jsonValue()
   if(phone){
    await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xy[0],y:xy[1]}]})
    await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }
   else await page.mouse.click(...xy)
  }
  const phase=s=>page.waitForFunction(s=>!qaGame.loading&&qaGame.demo?.phase===s&&!qaGame.frame.chime,s)
  const act=key=>phone?area('chimeAct'):page.keyboard.press(key)
  try{
   const before=await data()
   await area('firstChime');await phase('cast')
   console.log('Opening',tag)
   await test('chime-open-'+tag,350)
   await act('q');await phase('dodge')
   await test('chime-dodge-'+tag,260)
   await act('Space');await phase('rescue')
   await test('chime-rescue-'+tag,300)
   await act('f');await phase('done')
   await test('chime-win-'+tag,350)
   assert(await page.evaluate(()=>qaGame.demo.damage>0&&qaGame.demo.borrowed&&qaGame.demo.friend.usedRevive&&!qaGame.actor&&!qaGame.world))
   await area('chimeAgain');await phase('cast');await area('chimeSkip')
   await page.waitForFunction(()=>qaGame.ui.screen==='home'&&!qaGame.demo)
   assert.deepEqual(await data(),before)
   assert.deepEqual(errors,[])
   console.log('PASS replay, cast, evade, rescue, restart, skip and save isolation',tag)
  }catch(e){
   console.log(await page.evaluate(()=>[qaGame.ui.screen,qaGame.demo?.phase,qaGame.loading,qaGame.ui.areas.map(a=>a.id)]))
   await page.screenshot({path:'qa/cap-chime-error.jpg'});throw e
  }finally{await ctx.close()}
 }
}finally{await browser.close()}
