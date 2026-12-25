/** The small helps for players, over a real server on a phone, then a desktop:
 * beginner rings, 今日活动, the sound and power switches, one-tap phrases, the
 * fallen screen, and a broken page that costs only that page.
 *   node qa/ease.mjs [--shots dir] [--en] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {Guest,until} from './rooms.mjs'
import {cap,guide} from '../src/loot.js'

const log=[],say=console.log;console.log=t=>{if(String(t).startsWith('{"oops"'))log.push(JSON.parse(t));else say(t)}
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),world=host.world
const browser=await launch(),en=process.argv.includes('--en')
const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
try{
 const friend=await new Guest(host.url,2,'远山').join()
 const open=async phone=>{
  const ctx=await browser.newContext(phone?{viewport:{width:852,height:393},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true}:{viewport:{width:1366,height:768}})
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  if(en)await page.addInitScript("localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('en'))")
  await page.goto(host.url+'/?qa')
  const tap=async id=>{
   await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000}).catch(()=>{throw Error('no button '+id)})
   const [x,y,w,h]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale,a.w*v.scale,a.h*v.scale]},id)
   if(phone){assert.ok(Math.min(w,h)>=27,id+' is a small target '+[w|0,h|0]);await page.touchscreen.tap(x,y)}else await page.mouse.click(x,y)
   await page.waitForTimeout(150)
  }
  const shot=async name=>{if(dir){await page.waitForTimeout(400);await page.screenshot({path:path.join(dir,name+'.png')})}}
  return {page,errors,tap,shot,see:(fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000})}
 }
 const enter=async(o,name,account)=>{
  const {page,tap,see}=o
  await tap('venture');await page.tap?.('#acct-new').catch(()=>page.click('#acct-new'));await page.fill('#acct-name',account);await page.fill('#acct-pass','secret1');await page.click('#accept')
  await page.waitForSelector('#veil',{state:'hidden'});await tap('venture');await tap('create');await tap('enter')
  await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name',name);await page.click('#accept');await tap('row0')
  if(!o.phone)await page.keyboard.press('Enter')
  await see(()=>qaGame.ui.inGame&&qaGame.engine.zone);await page.evaluate(()=>{qaGame.told=new Proxy({},{get:()=>1,has:()=>true,ownKeys:()=>[]})})
  return world.people.get(await page.evaluate(()=>qaGame.frame.id))
 }
 const o=await open(true);o.phone=true;const {page,errors,tap,shot,see}=o,A=await enter(o,en?'Bell':'银铃','银铃号'),d=A.data
 // First steps: each ring names the button it is on, and moves along.
 const ring=()=>page.evaluate(()=>{const c=qaGame.ui.coached;return c&&qaGame.ui.time-c.at<.3?c.text:''})
 assert.equal(await ring(),'点这里放招');await shot('1-cast')
 d.counts.casts=3;await see(()=>qaGame.ui.coached?.text==='点这里翻滚');await shot('2-roll')
 d.counts.rolls=1;await see(()=>/自动走过去|连续攻击/.test(qaGame.ui.coached?.text));await shot('3-walk')
 d.tasks.push(...guide.map(g=>g.id));d.xp=cap;A.scene.updateLevel(A,1);d.v++;await see(()=>qaGame.ui.profile.tasks.length>=7&&qaGame.ui.profile.daily);await page.waitForTimeout(500);assert.equal(await ring(),'','nothing left to teach')
 // Today: from the quest page, each row leads somewhere.
 await tap('touch-camp');await tap('quests');await tap('tab-today');await see(()=>qaGame.ui.areas.filter(a=>a.id.startsWith('go-')).length>=6);await shot('4-today')
 await tap('go-arena');assert.equal(await page.evaluate(()=>qaGame.ui.panel),'arena');await page.evaluate(()=>qaGame.ui.back());await see(()=>qaGame.ui.panel==='today')
 await tap('go-fly');await see(()=>!qaGame.ui.panel||qaGame.ui.panel==='map');await until(()=>A.focus==='fly'||A.scene.goal(A).title==='飞行挑战','the flight is the goal');await page.evaluate(()=>qaGame.ui.close())
 // Music off keeps the other sounds; power saving is remembered.
 await tap('touch-camp');await tap('pref');await see(()=>qaGame.bells.tracks?.track);await tap('setmusic0');await see(()=>!qaGame.bells.tracks.track&&qaGame.bells.active);await tap('setsaver1');await shot('5-settings')
 assert.deepEqual(await page.evaluate(()=>{const s=qaGame.settings;return [s.sound,s.music,s.saver,JSON.parse(localStorage.getItem('longge.chimes.v3.config')).saver]}),[true,false,true,true])
 await tap('setmusic1');await see(()=>qaGame.bells.tracks.track);await tap('done');await page.evaluate(()=>qaGame.ui.close())
 // A tap says it to everybody.
 await tap('touch-chat');await page.waitForSelector('#chatquick button');await page.waitForTimeout(600);assert.ok(!JSON.stringify(friend.got).includes(en?'Gather up':'集合'),'opening the chat says nothing');await shot('6-phrases');await page.tap('#chatquick button:first-child')
 await until(()=>JSON.stringify(friend.got).includes(en?'Gather up':'集合'),'the phrase arrives')
 // Down: who, with what, and a button to get up.
 const g=A.scene,e=g.mobs.find(m=>m.lv);e.swing={name:'钟鸣震地 · 可打断',at:g.t};Object.assign(A,{invuln:0,shield:0,hp:1});g.hurt(A,e,9)
 await see(()=>qaGame.frame.me.fell?.how);await shot('7-fallen');await tap('revive');await see(()=>!qaGame.frame.me.dead)
 // A page that breaks closes; the game goes on and the server hears of it.
 await page.evaluate(()=>{const u=qaGame.ui;u.skillBook=()=>{u.g.save();u.g.scale(3,3);throw Error('坏掉的一页')};u.open('skills')})
 await see(()=>!qaGame.ui.panel&&qaGame.ui.notes.some(n=>/这一页出了点问题/.test(n.text)));await page.waitForTimeout(300);await shot('8-mended')
 assert.ok(await page.evaluate(()=>qaGame.drawing));assert.equal(await page.evaluate(()=>qaGame.ui.g.getTransform().a>2.5),false,'the scale is as before')
 await until(()=>log.length===1,'the server heard of it');assert.match(log[0].oops,/坏掉的一页/);assert.ok(!JSON.stringify(log[0]).includes('银铃'))
 assert.deepEqual(errors,[])
 const desk=await open(false),B=await enter(desk,en?'Rock':'青石','青石号');B.data.tasks.push(...guide.map(g=>g.id));B.data.xp=cap;B.scene.updateLevel(B,1);B.data.v++
 await desk.see(()=>qaGame.ui.profile.daily);await desk.page.keyboard.press('n');await desk.tap('tab-today');await desk.see(()=>qaGame.ui.areas.some(a=>a.id==='go-daily'));await desk.shot('9-desk-today')
 await desk.page.evaluate(()=>{qaGame.ui.close();qaGame.ui.open('settings')});await desk.page.waitForTimeout(300);await desk.shot('10-desk-settings');await desk.page.evaluate(()=>qaGame.ui.close())
 {const g=B.scene,e=g.mobs.find(m=>m.lv);e.swing={name:'钟鸣震地 · 可打断',at:g.t};Object.assign(B,{invuln:0,shield:0,hp:1});g.hurt(B,e,9)}
 await desk.see(()=>qaGame.frame.me.fell?.can);await desk.shot('11-desk-fallen');await desk.page.keyboard.press('f');await desk.see(()=>!qaGame.frame.me.dead);assert.deepEqual(desk.errors,[])
 console.log('PASS helps for players: rings, today, sound and power, phrases, fallen, a broken page')
 friend.ws.close()
}finally{await browser.close();await host.close()}
