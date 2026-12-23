/** Duels on a phone, over a real server: spar from another player's card while
 * a third stands by, then the arena page, matchmaking and a match to its end.
 *   node qa/arena.mjs [--shots dir] */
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
 const say=fn=>page.waitForFunction(fn,null,{timeout:15000})
 for(const g of [b,c,d])g.send({op:'travel',zone:8})
 await page.evaluate(()=>qaGame.send({op:'travel',zone:8}))
 await say(()=>qaGame.frame.zone===8&&qaGame.engine.zone?.id===8)
 const me=await page.evaluate(()=>({id:qaGame.frame.id}))
 const walk=(g,x,y)=>g.send({op:'go',x,y})
 await page.evaluate(()=>qaGame.send({op:'go',x:400,y:365}));walk(b,446,362);walk(c,360,345);walk(d,410,400)
 await page.waitForTimeout(3500)

 // 切磋 from the card. The other side sees the request, accepts, and both fight.
 await page.touchscreen.tap(...await hero(b.id,15));await has('who-card');await shot('duel-card')
 await tap('whoSpar');await until(()=>b.frame.duelAsks?.length,'request arrives')
 b.send({op:'duel',act:'accept',id:me.id})
 await say(()=>qaGame.frame.duel?.phase==='ready');await page.waitForTimeout(500);await shot('duel-count')
 await say(()=>qaGame.frame.duel?.phase==='fight')
 assert.ok(await page.evaluate(id=>qaGame.frame.units.find(u=>u.id===id).foe,b.id));assert.ok(!c.frame.units.find(u=>u.id===b.id).foe)
 // Fight with the thumb controls: hold attack, throw skills.
 const press=await page.evaluate(()=>{const u=qaGame.ui,w=u.W-u.safeR-28-99,h=u.H-150;return {hit:[w*u.scale,h*u.scale],q:[(w-189)*u.scale,(h+48)*u.scale],w:[(w-175)*u.scale,(h-70)*u.scale]}})
 b.send({op:'go',id:me.id})
 await page.touchscreen.tap(...press.hit);await page.waitForTimeout(700)
 await page.touchscreen.tap(...press.q);await page.waitForTimeout(350);await shot('duel-fight')
 await say(()=>qaGame.frame.duel&&qaGame.frame.duel.foe.hp<qaGame.frame.duel.foe.mhp)
 // Tapping a bystander mid-fight does not cover the controls with a card.
 await page.touchscreen.tap(...await hero(c.id,15));await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>qaGame.ui.card),null)
 b.send({op:'duel',act:'yield'})
 await say(()=>qaGame.ui.duelEnd?.win===true&&!qaGame.frame.duel);await shot('duel-win')
 assert.equal(await page.evaluate(()=>qaGame.frame.me.hp===qaGame.frame.me.mhp),true)

 // Being challenged: the banner accepts; the yield button gives up after asking.
 c.send({op:'duel',act:'ask',id:me.id,kind:'spar'});await has('duelYes');await page.waitForTimeout(4600);await shot('duel-ask')
 await tap('duelYes');await say(()=>qaGame.frame.duel?.phase==='fight')
 await tap('yield');await tap('yes');await say(()=>qaGame.ui.duelEnd?.win===false);await shot('duel-lose')

 // The arena page, waiting in the queue while playing, and a match.
 await page.waitForTimeout(400);await tap('touch-camp');await shot('duel-menu');await tap('arena');await tap('arenaTab0');await has('arenaQueue');await page.waitForTimeout(200);await shot('arena-page')
 await tap('arenaQueue');await say(()=>qaGame.frame.queue>=1);await shot('arena-wait');await tap('close').catch(()=>page.evaluate(()=>qaGame.ui.close()))
 await page.evaluate(()=>qaGame.ui.close());await has('arenaWait')
 b.send({op:'duel',act:'queue'})
 await say(()=>qaGame.frame.zone===30&&qaGame.engine.zone?.id===30&&!qaGame.loading)
 await say(()=>qaGame.frame.duel?.phase==='fight');await page.waitForTimeout(900);await shot('arena-fight')
 const even=await page.evaluate(()=>({lv:qaGame.frame.me.lv,potion:qaGame.frame.me.potion,foe:qaGame.frame.duel.foe.lv}))
 assert.deepEqual(even,{lv:20,potion:0,foe:20})
 const foe=await page.evaluate(()=>qaGame.frame.duel.foe.id);assert.equal(foe,b.id)
 b.send({op:'duel',act:'yield'});await say(()=>qaGame.ui.duelEnd?.win===true);await page.waitForTimeout(300);await shot('arena-win')
 await say(()=>qaGame.frame.zone===8&&!qaGame.frame.duel);assert.equal(await page.evaluate(()=>qaGame.frame.me.lv),1)
 // A practice partner on demand.
 await page.waitForTimeout(600);await tap('touch-camp');await tap('arena');await tap('arenaCoach')
 await say(()=>qaGame.frame.duel?.phase==='fight'&&qaGame.engine.zone?.id===30);await page.waitForTimeout(5000);await shot('arena-coach')
 assert.deepEqual(errors,[])
 console.log('Duels on a phone PASS')
}finally{await browser.close();await host.close()}
