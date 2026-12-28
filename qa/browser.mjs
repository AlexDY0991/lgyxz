/** Black-box regression on our local executable. Uses a temporary isolated
 * browser profile, never the player's tabs, credentials or sound settings. */
import { chromium } from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
const edge='/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
const open=()=>chromium.launch({headless:true,...process.env.BROWSER_BIN||fs.existsSync(edge)?{executablePath:process.env.BROWSER_BIN||edge}:{},args:['--mute-audio','--no-default-browser-check','--enable-unsafe-swiftshader','--disable-background-networking','--disable-extensions']})
/** The tests read Chinese; without this a new page would greet them in the
 * language of the machine. qa/english.mjs asks for English by itself. */
export const launch=async()=>{
 const b=await open()
 for(const k of ['newContext','newPage']){const f=b[k].bind(b);b[k]=(o={})=>f({locale:'zh-CN',...o})}
 // TONGUE=en node qa/arena.mjs: the same test with the game in English. It may
 // stop where it reads Chinese; what it met without a translation is listed.
 if(process.env.TONGUE==='en'){
  const told=new Set(),f=b.newContext.bind(b)
  b.newContext=async o=>{
   const c=await f(o)
   await c.exposeFunction('untold',list=>{for(const s of list)if(!told.has(s)){told.add(s);console.log('UNTOLD '+s)}})
   await c.addInitScript(()=>{
    if(self!==top)return
    localStorage.setItem('longge.chimes.v3.lang','"en"');let n=0
    setInterval(()=>{const m=globalThis.TONGUE?.missed;if(m&&m.size>n){untold([...m].slice(n));n=m.size}},300)
   })
   return c
  }
 }
 return b
}
export const execGame=async(browser,url,W=1420,H=820,init=null)=>{
 const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:Number(process.env.SHARP)||1})
 if(init)await ctx.addInitScript(init)
 const page=await ctx.newPage()
 const errors=[],requests=[]
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,220))}})
 page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
 page.on('request',r=>{if(!r.url().startsWith('data:'))requests.push(r.url())})
 page.on('requestfailed',r=>{console.error('Request failure',r.url().slice(0,150))})
 // Managed browsers may only open the single-file build via loopback HTTP.
 if(process.env.QA_BUILD_PORT&&url.startsWith('file:')){
  const file=new URL(url)
  await page.addInitScript(()=>{window.LONGGE_OFFLINE=true})
  url='http://127.0.0.1:'+Number(process.env.QA_BUILD_PORT)+'/'+file.pathname.split('/').pop()+file.search+file.hash
 }
 await page.goto(url)
 await page.locator('#loading').waitFor({state:'hidden',timeout:12000})
 const scale=Math.min(W/1336,H/790,1.6),w=W/scale,h=H/scale
 const wait=n=>page.waitForTimeout(n)
 const click=(x,y,b='left')=>page.mouse.click(x*scale,y*scale,{button:b})
 const test=async(name,delay=450)=>{
  await wait(delay)
  if(!await page.locator('#loading').isHidden())throw Error(await page.locator('#loadline').textContent())
  if(errors.length)throw Error(errors[0])
  if(name)await page.screenshot({path:'qa/cap-'+name+'.jpg',type:'jpeg',quality:95})
 }
 const press=async key=>{await page.keyboard.press(key);await wait(400)}
 const data=(k='hero0')=>page.evaluate(key=>JSON.parse(localStorage.getItem('longge.chimes.v3.'+key)),k)
 return {ctx,page,click,test,press,wait,errors,requests,w,h,data,scale}
}
/** On a world server's home screen: register, create a character, enter.
 * hero: its place on the creation page; body: a hero number, for any of them. */
export async function enterOnline(c,account,role,hero=1,body=0){
 const {page,press,wait}=c
 for(let i=0;i<8&&!await page.locator('#acct-name').count();i++)await press('Enter')
 await page.waitForSelector('#acct-name',{timeout:20000})
 await page.fill('#acct-name',account);await page.fill('#acct-pass','secret1')
 await page.click('#acct-new')
 await page.waitForFunction(()=>document.getElementById('veil').hidden)
 const screen=s=>page.waitForFunction(s=>globalThis.qaGame?.ui.screen===s,s,{timeout:45000})
 // Modal dismissal precedes the first frame with the signed-in menu.
 await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='account'))
 await press('Enter');await screen('roster')  // character list (page opened with ?qa)
 await press('Enter');await screen('choose')  // create
 await press(String(hero));if(body)await page.evaluate(h=>{qaGame.ui.select=h},body)
 await press('Enter')
 await page.fill('#hero-name',role)
 // A new player's prologue has its own test, qa/film.mjs.
 await page.evaluate(()=>{qaGame.shown=true})
 await press('Enter')
 await page.waitForFunction(()=>document.getElementById('veil').hidden&&qaGame.ui.screen==='roster')
 await wait(300);await press('Enter')         // enter the world
}
if(process.argv[1]?.endsWith('/browser.mjs')){
 const browser=await launch()
 try{
  const url=process.argv[2]||pathToFileURL(resolve('build/龙哥英雄传-直接游玩.html')).href
  const target=new URL(url);target.searchParams.set('qa','1')
  const {ctx,page,click,test,press,wait,errors,requests,w,h,data}=await execGame(browser,target.href)
  await test('boot')
  await press('Enter')
  await test('roster-empty')
  await press('Enter')
  await test('choose-real')
  await press('Enter')
  await page.locator('#hero-name').fill('阿龙')
  await test('name-dialog')
  await press('Enter')
  await page.waitForFunction(()=>!!localStorage.getItem('longge.chimes.v3.hero0'),{},{timeout:5000})
  await test('roster-one')
  await press('Enter')
  await page.waitForFunction(()=>qaGame.demo?.phase==='cast'&&!qaGame.loading,null,{timeout:60000})
  await press('Escape')
  await page.waitForFunction(()=>qaGame.ui.inGame,null,{timeout:60000})
  await test('first',2300)
  // Back to the character list and in again.
  await press('Escape');await test('camp-first')
  await click(w/2+154,h/2+2)
  await test('roster-back',500)
  await press('Enter');await test('',2000)
  const before=await data()
  console.log('Start',before.hero,before.pos)
  await press('g');await test('guided',1950)
  for(let k of ['q','e','r','t'])await press(k)
  await test('fought',3200)
  await press('m');await test('realmap')
  await press('Escape')
  await press('k');await test('realbook');await press('Escape')
  await press('b');await test('realbag');await press('Escape')
  await press('c');await test('realsheet');await press('Escape')
  await press('Escape');await test('realcamp')
  await click(w/2+154,h/2+185)
  await test('realhome',800)
  let after=await data()
  console.log('After',after.xp,after.pos)
  assert.notDeepEqual(before.pos,after.pos)
  await page.reload()
  await page.locator('#loading').waitFor({state:'hidden'})
  await test('',460)
  await press('Enter');await press('Enter');await test('reloaded',1670)
  assert.equal((await data()).name,'阿龙')
  assert.equal((await data()).xp,after.xp)
  assert.deepEqual((await data()).pos,after.pos)
  // Pictures inside a hero's GLB are unpacked in the page itself (blob:), not fetched.
  if(url.startsWith('file:'))assert.ok(requests.every(k=>/^(file|blob):/.test(k)),requests.join(','))
  console.log('PASS',url.split('/')[0],'requests',requests.length,'errors',errors.length)
 }finally{await browser.close()}
}

/** Tap canvas controls at their actual rendered positions. */
export async function canvasControls({ctx,page},phone){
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
  const panel=p=>page.waitForFunction(p=>qaGame.ui.panel===p&&qaGame.ui.areas.length,p)
  return {area,panel}
}
