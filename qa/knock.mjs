/** Getting in when the first tries fail: a restarting server is waited for,
 * a real failure says which part is down and offers to try again.
 *   node qa/knock.mjs [--shots dir] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {createSecret} from '../src/saves.js'

const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch()
const one=async(name,run)=>{
 const key=createSecret()
 await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name,pass:'secret1',key})})
 const ctx=await browser.newContext({viewport:{width:852,height:393},isMobile:true,hasTouch:true}),page=await ctx.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(([key,name])=>{
  window.LONGGE_MOBILE=true
  localStorage.setItem('longge.chimes.v3.credential',JSON.stringify(key));localStorage.setItem('longge.chimes.v3.account',JSON.stringify(name))
  // The first `refuse` connections are cut before anything is said; `mute`
  // ones never answer at all.
  const Native=WebSocket;window.tries=0;window.refuse=0;window.mute=false
  window.WebSocket=class extends Native{
   constructor(url){super(window.mute||window.tries<window.refuse?url.replace('/chime','/nowhere'):url);window.tries++}
  }
 },[key,name])
 await page.goto(host.url+'/?qa')
 const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000})
 const enter=async()=>{await has('venture');const [x,y]=await page.evaluate(()=>{const v=qaGame.ui,a=v.areas.find(a=>a.id==='venture');return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]});await page.touchscreen.tap(x,y)}
 const shot=async s=>{if(dir)await page.screenshot({path:path.join(dir,'knock-'+s+'.png')})}
 const problem=()=>page.waitForSelector('#problem',{timeout:25000}).then(()=>page.textContent('#problem'))
 await run({page,enter,shot,problem,ctx});assert.deepEqual(errors,[]);await ctx.close()
}
try{
 await Promise.all([
  one('重启后进入',async({page,enter,shot})=>{
   await page.evaluate(()=>refuse=2);await enter()
   await page.waitForFunction(()=>/正在重试/.test(qaGame.ui.loadNote));await shot('retry')
   await page.waitForFunction(()=>qaGame.ui.screen==='roster',null,{timeout:15000})
   assert.deepEqual(await page.evaluate(()=>[tries,qaGame.modal,qaGame.ui.loadNote]),[3,false,''])
  }),
  one('连接被拦截',async({page,enter,shot,problem})=>{
   await page.evaluate(()=>mute=true);await enter()
   assert.match(await problem(),/移动数据或关闭 VPN/);assert.equal(await page.evaluate(()=>tries),4);await shot('blocked')
   // Trying again from the message works once the way is clear.
   await page.evaluate(()=>mute=false);await page.tap('#accept')
   await page.waitForFunction(()=>qaGame.ui.screen==='roster',null,{timeout:15000})
  }),
  one('服务器没开',async({page,enter,problem})=>{
   await page.route(/\?ping=/,r=>r.fulfill({status:502}));await page.evaluate(()=>mute=true);await enter()
   assert.match(await problem(),/可能正在更新/)
  }),
  one('手机没网络',async({page,enter,problem,ctx})=>{
   await ctx.setOffline(true);await enter();assert.match(await problem(),/没有连上网络/)
  }),
  one('中途返回',async({page,enter})=>{
   await page.evaluate(()=>mute=true);await enter();await page.waitForFunction(()=>/正在重试/.test(qaGame.ui.loadNote))
   await page.evaluate(()=>qaGame.home());const n=await page.evaluate(()=>tries);await page.waitForTimeout(4000)
   assert.deepEqual(await page.evaluate(()=>[tries,qaGame.ui.screen,qaGame.modal]),[n,'home',false])
  })
 ])
 console.log('PASS retries on entry, blocked connection, server down, no network, leaving while retrying')
}finally{await browser.close();await host.close()}
