/** A phone and other players on the same map: tap someone, use every action on
 * their card, answer the banners, then the friends and party screens.
 *   node qa/people.mjs [--shots dir] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {Guest,until} from './rooms.mjs'

const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
const register=async(name,key)=>assert.ok((await (await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name,pass:'secret1',key})})).json()).ok)
const guest=async(hero,name,account)=>{
 const g=new Guest(host.url,hero,name)
 if(account)await register(account,g.key)
 return g.join()
}
try{
 const b=await guest(2,'远山','远山号'),c=await guest(4,'青禾','青禾号'),d=await guest(7,'路人')
 const ctx=await browser.newContext({viewport:{width:852,height:393},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true})
 const page=await ctx.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(host.url+'/?qa')
 const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000})
 const spot=id=>page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale,a.w*v.scale,a.h*v.scale]},id)
 const tap=async id=>{
  await has(id);const [x,y,w,h]=await spot(id)
  assert.ok(Math.min(w,h)>=27,id+' is a small target '+[w|0,h|0])
  await page.touchscreen.tap(x,y);await page.waitForTimeout(140)
 }
 const shot=async name=>{if(dir){await page.waitForTimeout(350);await page.screenshot({path:path.join(dir,name+'.png')})}}
 const hero=(id,up=0)=>page.evaluate(([id,up])=>{
  const g=qaGame,e=g.engine,u=g.frame.units.find(u=>u.id===id)
  return [(u.x-e.x)*e.scale,(u.y-up-e.y)*e.scale]
 },[id,up])
 const touch=async(id,up)=>{await page.touchscreen.tap(...await hero(id,up));await page.waitForTimeout(140)}
 await tap('venture');await page.tap('#acct-new')
 await page.fill('#acct-name','银铃号');await page.fill('#acct-pass','secret1');await page.tap('#accept')
 await page.waitForSelector('#veil',{state:'hidden'})
 await tap('venture');await tap('create');await tap('pick13');await tap('enter')
 await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name','银铃');await page.tap('#accept');await tap('row0')
 await page.waitForFunction(()=>qaGame.ui.inGame&&qaGame.engine.zone)
 const me=await page.evaluate(()=>({id:qaGame.frame.id,x:qaGame.frame.me.x,y:qaGame.frame.me.y}))
 // Stand the others beside the phone's hero.
 const walk=(g,x,y)=>g.send({op:'go',x:me.x+x,y:me.y+y})
 walk(b,42,-4);walk(c,-46,6);walk(d,14,-52)
 await until(()=>[b,c,d].every(g=>g.frame.me.speed<1&&Math.hypot(g.frame.me.x-me.x,g.frame.me.y-me.y)>25),'others beside the phone',9000)
 await page.waitForTimeout(500)

 // The body, the head and the name all open the card; it carries the facts.
 for(const up of [2,15,34]){
  await touch(b.id,up);await has('who-card')
  assert.equal(await page.evaluate(()=>qaGame.ui.card.id),b.id)
  await tap('who-close');assert.equal(await page.evaluate(()=>qaGame.ui.card),null)
 }
 await touch(b.id,15)
 await page.waitForFunction(()=>qaGame.ui.card?.info?.lv===1&&qaGame.ui.card.info.friend==='none')
 assert.equal(await page.evaluate(()=>qaGame.ui.card.info.account),'')
 await shot('card')
 // A touch on open ground closes the card and does not walk.
 await page.touchscreen.tap(430,330);await page.waitForTimeout(300)
 assert.equal(await page.evaluate(()=>qaGame.ui.card),null)
 assert.ok(await page.evaluate(y=>Math.abs(qaGame.frame.me.y-y)<2,me.y))

 // Inspect, trade, friend request and invitation, each from the card.
 await touch(b.id,15);await tap('inspect')
 await page.waitForFunction(()=>qaGame.ui.panel==='sheet'&&qaGame.ui.peek?.name==='远山');await tap('close')
 await touch(b.id,15);await tap('askTrade')
 await until(()=>b.frame.asks?.some(a=>a.from===me.id),'trade request arrives')
 b.send({op:'trade',act:'accept',id:me.id});await page.waitForFunction(()=>qaGame.ui.panel==='trade');await tap('tradeCancel')
 await page.waitForFunction(()=>!qaGame.ui.panel)
 await touch(b.id,15);await page.waitForFunction(()=>qaGame.ui.card?.info);await tap('whoAdd')
 await until(()=>b.got.some(m=>m.type==='friendRequest'&&m.role==='银铃'),'friend request arrives')
 b.send({op:'friendAccept',name:'银铃号'})
 await page.waitForFunction(()=>qaGame.friendData?.friends.length===1);await tap('who-close')
 await touch(b.id,15);await tap('whoChat')
 await page.waitForFunction(()=>document.querySelector('#dm-who b')?.textContent==='远山 ⧉')
 await page.fill('#dm-text','一起去打鹿王吗？');await page.tap('#accept')
 await until(()=>b.got.some(m=>m.type==='whisper'&&!m.mine&&m.text.includes('鹿王')),'whisper arrives')
 b.send({op:'whisper',name:'银铃号',text:'好，我开盾先上，你跟在后面。'})
 await page.waitForFunction(()=>document.querySelectorAll('#dm-log>div').length===2)
 await shot('friends')
 // Someone without an account, someone new nearby, and a request to answer.
 await page.tap('#around');await page.waitForFunction(()=>document.querySelectorAll('#friend-list .friend').length===3);await shot('nearby')
 await page.tap('.friend:has-text("路人") [data-op=nearAdd]')
 await page.waitForFunction(()=>document.getElementById('modal-msg').textContent.includes('还没有注册'))
 c.send({op:'friendAdd',name:'银铃'})
 await page.waitForFunction(()=>qaGame.friendData.incoming.length===1)
 await page.tap('#requests');await shot('requests');await page.tap('[data-op=friendAccept]')
 await page.waitForFunction(()=>qaGame.friendData.friends.length===2)
 // With the phone keyboard up, the text field and its buttons stay on screen.
 for(const [field,button] of [['#dm-text','#accept'],['#friend-name','#friend-send']]){
  await page.focus(field)
  await page.evaluate(()=>{document.body.style.setProperty('--vh','150px');document.body.classList.add('key-open')})
  for(const s of [field,button,'#close-modal']){
   const r=await page.locator(s).boundingBox();assert.ok(r&&r.y>=0&&r.y+r.height<=150&&r.x>=0&&r.x+r.width<=852,s)
  }
  await page.evaluate(()=>{document.body.style.setProperty('--vh','393px');document.body.classList.remove('key-open')})
 }
 await page.tap('#close-modal')

 // Party: invite from the list, seats fill, the leader answers a request.
 await tap('touch-party');await shot('party-empty');await tap('inviteName')
 await page.waitForSelector('.invite [data-op=ask]');await shot('invite')
 await page.tap('.friend:has-text("远山") [data-op=ask]');await page.tap('#close-modal')
 await until(()=>b.frame.invites?.length,'invitation arrives');b.party('accept',{party:b.frame.invites[0].party})
 await page.waitForFunction(()=>qaGame.frame.peers.length===2)
 c.party('apply',{id:b.id});await page.waitForFunction(()=>qaGame.frame.applies.length===1)
 await shot('party-apply');await tap('applyYes')
 await page.waitForFunction(()=>qaGame.frame.peers.length===3&&!qaGame.frame.applies.length)
 await tap('friend'+b.id);await has('kick');await page.waitForFunction(()=>qaGame.ui.partyInfo?.friend==='friend');await has('whoChat')
 await shot('party')
 await tap('recruit');await until(()=>d.got.some(m=>m.type==='chat'&&/招募队友/.test(m.text)),'recruiting call reaches everyone')
 await tap('leaveParty');await has('yes');await shot('confirm');await tap('yes');await page.waitForFunction(()=>!qaGame.frame.party);await tap('close')

 // Invited on the map: a banner answers it without opening any screen.
 d.party('invite',{id:me.id});await has('inviteYes');await shot('banner');await tap('inviteYes')
 await page.waitForFunction(()=>qaGame.frame.party&&qaGame.frame.peers.length===2)
 // The chat leads to people too, wherever they are.
 c.send({op:'chat',text:'有人一起吗'});await page.waitForFunction(()=>qaGame.chatLog.some(m=>m.from==='青禾'))
 await tap('touch-chat');await page.tap('#chatlog b[data-id="'+c.id+'"]')
 await page.waitForFunction(id=>qaGame.ui.card?.id===id&&qaGame.ui.card.info?.friend==='friend',c.id)
 assert.deepEqual(errors,[])
 console.log('PASS player card, trade, friends, whispers, nearby, party seats, requests, banners and chat names')
}finally{await browser.close();await host.close()}
