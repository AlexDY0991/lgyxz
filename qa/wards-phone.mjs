/** A phone meets someone unpleasant: starred words, the card's 屏蔽 / 举报, the
 * list of blocked players, reporting a friend, the rules, closing the account.
 *   node qa/wards-phone.mjs [--shots dir] [--small] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {Guest,until} from './rooms.mjs'

const host=await startHost({file:':memory:',host:'127.0.0.1',port:0,reviewMs:150})
const browser=await launch()
const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
const [W,H]=process.argv.includes('--small')?[667,331]:[852,393]
const post=async body=>(await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json()
const guest=async(hero,name,account)=>{const g=new Guest(host.url,hero,name);assert.ok((await post({op:'register',name:account,pass:'secret1',key:g.key})).ok);return g.join()}
try{
 const b=await guest(2,'老鬼','鬼号'),c=await guest(4,'青禾','青禾号')
 const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true})
 const page=await ctx.newPage(),errors=[]
 page.setDefaultTimeout(9000)
 page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(host.url+'/?qa')
 const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000})
 const tap=async id=>{
  await has(id);const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
  await page.touchscreen.tap(x,y);await page.waitForTimeout(140)
 }
 const shot=async name=>{if(dir){await page.waitForTimeout(350);await page.screenshot({path:path.join(dir,name+'.png')})}}
 /** Every control of the open dialog is on the screen and big enough, or can be scrolled to. */
 const fits=async()=>assert.deepEqual(await page.evaluate(()=>{
  const bad=[]
  for(const e of document.querySelectorAll('#dialog button,#dialog input')){
   if(!e.offsetParent||e.closest('.social>.rows'))continue
   e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),what=e.id||e.textContent
   if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight)bad.push(what+' is off the screen')
   if(r.height<33&&e.type!=='checkbox')bad.push(what+' is low, '+Math.round(r.height))
  }
  return bad
 }),[])
 const shut=()=>page.waitForSelector('#veil',{state:'hidden'})

 // The rules can be read before signing up, and the way back keeps the name.
 await tap('venture');await page.tap('#acct-new');await page.fill('#acct-name','官方客服');await fits()
 await page.tap('#acct-rules');await page.waitForSelector('.paper .sheet');assert.match(await page.textContent('.sheet'),/社区守则[^]*不辱骂[^]*联系我们/);await fits();await shot('rules')
 await page.tap('#cancel-modal');await page.waitForSelector('#acct-pass');assert.equal(await page.inputValue('#acct-name'),'官方客服')
 await page.fill('#acct-pass','secret1');await page.tap('#accept');await page.waitForFunction(()=>/官方人员/.test(document.getElementById('modal-msg').textContent));await shot('register')
 await page.fill('#acct-name','银铃号');await page.tap('#accept');await shut()
 await tap('venture');await tap('create');await tap('pick13');await tap('enter')
 await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name','大傻逼');await page.tap('#accept');await page.waitForFunction(()=>/不合适/.test(document.getElementById('modal-msg').textContent))
 await page.fill('#hero-name','银铃');await page.tap('#accept');await tap('row0')
 await page.waitForFunction(()=>qaGame.ui.inGame&&qaGame.engine.zone)
 const me=await page.evaluate(()=>({id:qaGame.frame.id,x:qaGame.frame.me.x,y:qaGame.frame.me.y}))
 b.send({op:'go',x:me.x+42,y:me.y-4});c.send({op:'go',x:me.x-46,y:me.y+6})
 await until(()=>[b,c].every(g=>g.frame.me.speed<1&&Math.hypot(g.frame.me.x-me.x,g.frame.me.y-me.y)>25),'others beside the phone',9000)
 await page.waitForTimeout(400)
 const card=async g=>{
  const [x,y]=await page.evaluate(id=>{const g=qaGame,e=g.engine,u=g.frame.units.find(u=>u.id===id);return [(u.x-e.x)*e.scale,(u.y-15-e.y)*e.scale]},g.id)
  await page.touchscreen.tap(x,y);await page.waitForFunction(id=>qaGame.ui.card?.id===id&&qaGame.ui.card.info,g.id)
 }

 // Insults arrive starred; the card leads to the dialog.
 b.send({op:'chat',text:'你个傻逼会不会玩'});await page.waitForFunction(()=>qaGame.chatLog.some(m=>m.text==='你个**会不会玩'))
 await shot('masked');await card(b);await shot('card');await tap('whoCare')
 await page.waitForSelector('.care');await fits();await page.tap('#accept')
 await page.waitForFunction(()=>/选择举报原因/.test(document.getElementById('modal-msg').textContent))
 await page.tap('[data-why="0"]');await page.fill('#care-note','一直骂人');await shot('report');await page.tap('#accept');await shut()
 await page.waitForFunction(id=>!qaGame.chatLog.some(m=>m.id===id)&&!qaGame.bubbles.has(id),b.id);await shot('reported')
 await new Promise(r=>setTimeout(r,650));b.send({op:'chat',text:'喂'});await until(()=>c.got.some(m=>m.text==='喂'),'others hear')
 assert.ok(!await page.evaluate(()=>qaGame.chatLog.some(m=>m.text==='喂')))
 // Known as blocked on the card, and lifted from the friends page.
 await card(b);await page.waitForFunction(()=>qaGame.ui.card.info.blocked);await tap('whoCare');await page.waitForSelector('.care')
 assert.equal(await page.textContent('#cancel-modal'),'解除屏蔽');assert.equal(await page.locator('#care-block').count(),0);await page.tap('#close-modal');await shut()
 await page.evaluate(()=>qaGame.friends());await page.tap('[data-op=blocked]');await page.waitForSelector('[data-op=unblock]');await fits();await shot('blocked')
 await page.tap('[data-op=unblock]');await page.waitForFunction(()=>!qaGame.friendData.blocked.length);await page.tap('[data-op=list]')
 // A friend: the dialog says what blocking costs.
 c.send({op:'friendAdd',name:'银铃'});await page.waitForFunction(()=>qaGame.friendData.incoming.length===1)
 await page.tap('#requests');await page.tap('[data-op=friendAccept]');await page.waitForFunction(()=>qaGame.friendData.friends.length===1)
 await page.tap('[data-op=whisper]');await page.waitForSelector('#dm-acts [data-op=care]');await fits();await shot('friend')
 await page.tap('#dm-acts [data-op=care]');await page.waitForSelector('.care');assert.match(await page.textContent('.care'),/举报「青禾」[^]*私信记录会一并清除/)
 await fits();await page.tap('#cancel-modal');await shut();await page.waitForFunction(()=>!qaGame.friendData.friends.length&&qaGame.friendData.blocked[0]?.name==='青禾')

 // 注销账号, from the title.
 await page.evaluate(()=>qaGame.home());await tap('account');await fits();await shot('account')
 await page.tap('#acct-rules');await page.waitForSelector('.paper');await page.tap('#cancel-modal');await page.tap('#acct-close');await page.waitForSelector('.leave');await fits()
 await page.fill('#bye-pass','wrong-one');await page.tap('#accept');await page.waitForFunction(()=>/注销」二字/.test(document.getElementById('modal-msg').textContent))
 await page.fill('#bye-word','注销');await page.tap('#accept');await page.waitForFunction(()=>/密码不正确/.test(document.getElementById('modal-msg').textContent));await shot('farewell')
 await page.fill('#bye-pass','secret1');await page.tap('#accept');await shut()
 assert.deepEqual(await page.evaluate(()=>[qaGame.who,qaGame.vault.get('account'),qaGame.vault.get('credential')]),[null,null,null]);await shot('gone')
 assert.ok(!(await post({op:'login',name:'银铃号',pass:'secret1'})).ok)
 assert.deepEqual(errors,[])
 console.log('PASS phone '+W+'×'+H+': starred words, report, block list, friend, rules, closing the account')
}finally{await browser.close();await host.close()}
