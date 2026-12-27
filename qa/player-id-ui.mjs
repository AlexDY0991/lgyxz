/** One real WebSocket guest and a browser with a different writing system. */
import assert from 'node:assert/strict'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {execGame,launch,enterOnline} from './browser.mjs'
const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'}),browser=await launch()
try{
 for(const phone of [true,false]){
  const account=phone?'River':'山河',other=phone?'阿龙号':'River2',role=phone?'星河':'Sky99'
  const b=new Guest(host.url,2,role)
  const reg=await fetch(host.url+'/account',{method:'POST',body:JSON.stringify({op:'register',name:other,pass:'secret1',key:b.key}),headers:{'Content-Type':'application/json'}})
  assert((await reg.json()).ok);await b.join()
  const playerId=b.got.find(m=>m.type==='friends').playerId
  const c=await execGame(browser,host.url+'/?qa',phone?852:1280,phone?393:760,
   (phone?'window.LONGGE_MOBILE=true;':'')+
   "localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+(phone?'en':'zh')+"'));"+
   "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,saver:true,quality:'low'}))")
  const {page,ctx}=c
  page.setDefaultTimeout(45000)
  await ctx.grantPermissions(['clipboard-read','clipboard-write'])
  if(phone){
   const tap=async id=>{
    const point=await page.waitForFunction(id=>{
     const u=qaGame.ui,a=u.areas.find(a=>a.id===id)
     if(a)return [(a.x+a.w/2)*u.scale,(a.y+a.h/2)*u.scale]
    },id)
    await page.mouse.click(...await point.jsonValue())
   }
   await tap('venture');await page.click('#acct-new')
   await page.fill('#acct-name',account);await page.fill('#acct-pass','secret1');await page.click('#accept')
   await page.waitForSelector('#veil',{state:'hidden'})
   await tap('venture');await tap('create');await tap('pick2');await tap('enter')
   await page.evaluate(()=>{qaGame.shown=true})
   await page.fill('#hero-name',account+'6');await page.click('#accept');await tap('row0')
  }else await enterOnline(c,account,account+'6')
  await page.waitForFunction(()=>qaGame.inWorld&&!qaGame.loading&&qaGame.friendData)
  await page.evaluate(()=>{qaGame.drawing=false;qaGame.friends()})
  const mine=await page.textContent('#player-number')
  assert.match(mine,/^#[1-9]\d{7}$/)
  const copied=async text=>page.waitForFunction(async t=>await navigator.clipboard.readText()===t,text)
  await page.click('#copy-id');await copied(mine)
  await page.fill('#friend-name',playerId);await page.click('#friend-send')
  await until(()=>b.got.some(m=>m.type==='friendRequest'&&m.from===account),'request by number')
  b.send({op:'friendAccept',name:account})
  await page.click('#my-friends')
  await page.click('[data-op=whisper]')
  await page.click('#copy-role');await copied(role)
  assert((await page.textContent('#copy-role')).includes(role))
  assert.equal(await page.textContent('#copy-id'),phone?'Copy':'复制')
  await page.waitForTimeout(300)
  await page.evaluate(()=>qaGame.say(''))
  await c.test('id-'+(phone?'phone-en':'desktop-zh'))
  assert.deepEqual(c.errors,[])
  console.log('PASS number, request, accept, original name and clipboard',phone?'phone-en':'desktop-zh')
  await ctx.close();b.cut()
 }
}finally{await browser.close();await host.close()}
