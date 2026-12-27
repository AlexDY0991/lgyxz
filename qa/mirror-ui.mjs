/** Real WebSocket room with isolated accounts and seeded levels. Run after build. */
import assert from 'node:assert/strict'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {launch,execGame} from './browser.mjs'
import {setHero} from '../src/combat.js'
import {cap,touch} from '../src/loot.js'

const browser=await launch()
try{
 for(const phone of [true,false])for(const lang of ['zh','en']){
  const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
  const tag=(phone?'phone':'desktop')+'-'+lang
  try{
   const a=new Guest(host.url,2,'试箭'),b=new Guest(host.url,11,'花盾')
   for(const g of [a,b]){
    const r=await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name:g.name,pass:'secret1',key:g.key})})
    assert((await r.json()).ok);await g.join()
    const p=host.world.people.get(g.id)
    p.data.xp=cap;touch(p.data);setHero(p,true);host.world.returnHome(p)
   }
   a.send({op:'friendAdd',name:b.name})
   await until(()=>b.got.some(m=>m.type==='friendRequest'),'request')
   b.send({op:'friendAccept',name:a.name})
   await until(()=>a.got.some(m=>m.friends?.length),'accepted')
   b.send({op:'mirror',act:'share',name:a.name})
   await until(()=>a.got.some(m=>m.friends?.[0]?.mirror),'shared')
   a.send({op:'leave'})
   await until(()=>!host.world.people.has(a.id),'left')
   const init="localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',saver:true}));"+(phone?'window.LONGGE_MOBILE=true;':'')+
    "localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'))"
   const {ctx,page,click,test}=await execGame(browser,host.url+'/?qa',phone?852:1420,phone?393:820,init)
   page.setDefaultTimeout(40000)
   const area=async id=>{
    await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id)
    const pos=await page.evaluate(id=>{const a=qaGame.ui.areas.find(a=>a.id===id);return [a.x+a.w/2,a.y+a.h/2]},id)
    await click(...pos)
   }
   await page.waitForFunction(()=>globalThis.qaGame?.ui.screen==='home')
   await page.evaluate(key=>{qaGame.shown=true;qaGame.vault.put('credential',key);qaGame.connect()},a.key)
   await page.waitForFunction(()=>qaGame.ui.screen==='roster')
   await page.evaluate(()=>qaGame.play({slot:0}))
   await page.waitForFunction(()=>qaGame.ui.inGame&&qaGame.friendData?.friends[0]?.mirror&&!qaGame.loading)
   console.log('Online',tag)
   await page.evaluate(()=>{qaGame.engine.draw=()=>{};qaGame.friends('list','花盾')})
   const share=page.locator('#dm-mirror button')
   await share.click()
   await test('mirror-consent-'+tag)
   await share.click()
   await page.waitForSelector('#dm-mirror [data-revoke]')
   await share.click()
   await page.waitForSelector('#dm-mirror button:not([data-revoke])')
   await page.evaluate(()=>{qaGame.closeModal();const u=qaGame.ui;u.close();u.partyAt='M1';u.open('party')})
   await area('ai')
   await test('roles-'+tag)
   await area('mirror0')
   await page.waitForFunction(()=>qaGame.ui.aiPick?.ids[0])
   await test('mirror-pick-'+tag)
   await area('ai2')
   await page.waitForFunction(()=>qaGame.frame.zone===24&&!qaGame.loading)
   assert.deepEqual(await page.evaluate(()=>qaGame.frame.peers.filter(q=>q.bot).map(q=>q.hero).sort((a,b)=>a-b)),[4,11])
   await test(null);await ctx.close()
   console.log('PASS role match, grant, revoke and mirror raid',tag)
  }finally{await host.close()}
 }
}finally{await browser.close()}
