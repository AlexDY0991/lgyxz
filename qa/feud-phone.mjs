/** 野外 PK on a phone, over a real server with the wild open: the button under
 * the small map, the page with its switch, a fight with another player, the
 * red name and what falls; then the same page on a desktop.
 *   node qa/feud-phone.mjs [--shots dir] [--en] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {Guest,until} from './rooms.mjs'
import {cap,addItem} from '../src/loot.js'

const say=console.log;console.log=t=>{if(!String(t).startsWith('{"pk"'))say(t)}
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0,wild:true}),world=host.world
const browser=await launch(),en=process.argv.includes('--en')
const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
const X=1700,Y=840
/** Move a hero as the server would: the browser follows its correction. */
const put=(id,x,y,xp=cap)=>{
 const p=world.people.get(id);if(p.scene.z.id!==1)world.returnHome(p,1)
 if(p.data.xp<xp){p.data.xp=xp;p.scene.updateLevel(p,1)}
 Object.assign(p,p.scene.grid.nearest(x,y),{route:null,dash:null,calm:0});p.fix=(p.fix|0)+1;return p
}
try{
 const b=await new Guest(host.url,2,'远山').join(),c=await new Guest(host.url,4,'青禾').join()
 const open=async(phone)=>{
  const ctx=await browser.newContext(phone?{viewport:{width:852,height:393},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true}:{viewport:{width:1366,height:768}})
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  if(en)await page.addInitScript("localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('en'))")
  await page.goto(host.url+'/?qa')
  const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000}).catch(()=>{throw Error('no button '+id)})
  const tap=async id=>{
   await has(id);const [x,y,w,h]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale,a.w*v.scale,a.h*v.scale]},id)
   if(phone){assert.ok(Math.min(w,h)>=27,id+' is a small target '+[w|0,h|0]);await page.touchscreen.tap(x,y)}else await page.mouse.click(x,y)
   await page.waitForTimeout(150)
  }
  const shot=async name=>{if(dir){await page.waitForTimeout(400);await page.screenshot({path:path.join(dir,name+'.png')})}}
  return {page,errors,has,tap,shot,see:(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000})}
 }
 const {page,errors,has,tap,shot,see}=await open(true),v=en?'Bell':'银铃'
 await tap('venture');await page.tap('#acct-new');await page.fill('#acct-name','银铃号');await page.fill('#acct-pass','secret1');await page.tap('#accept')
 await page.waitForSelector('#veil',{state:'hidden'});await tap('venture');await tap('create');await tap('pick13');await tap('enter')
 await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name',v);await page.tap('#accept');await tap('row0')
 await see(()=>qaGame.ui.inGame&&qaGame.engine.zone);await page.evaluate(()=>{qaGame.told=new Proxy({},{get:()=>1,has:()=>true,ownKeys:()=>[]})})
 const me=await page.evaluate(()=>qaGame.frame.id),A=put(me,X,Y),B=put(b.id,X+46,Y+6),C=put(c.id,X-60,Y+40)
 const calm=setInterval(()=>{for(const m of A.scene.mobs)if(Math.hypot(m.x-X,m.y-Y)<400)m.gone=true;A.scene.mobs=A.scene.mobs.filter(m=>!m.gone)},40)
 // Peace: the button says so, a tap on somebody opens their card with 攻击.
 await see(()=>qaGame.frame.pk?.wild&&!qaGame.frame.pk.safe);await has('feud');await page.waitForTimeout(700);await shot('1-peace')
 const hero=id=>page.evaluate(id=>{const g=qaGame,e=g.engine,u=g.frame.units.find(u=>u.id===id);return [(u.x-e.x)*e.scale,(u.y-15-e.y)*e.scale]},id)
 await page.touchscreen.tap(...await hero(b.id));await has('who-card');await shot('2-card');await tap('whoStrike')
 await see(()=>qaGame.ui.notes.some(n=>/先打开攻击开关/.test(n.text)));assert.equal(B.brawl,undefined,'with the switch off, nothing happens, and it says why')
 // The page: rules and the switch.
 await tap('feud');await has('feudSwitch');await shot('3-page');await tap('feudSwitch');await see(()=>qaGame.frame.pk.on);await shot('4-page-on')
 await page.evaluate(()=>qaGame.ui.close());await see(id=>qaGame.frame.units.find(u=>u.id===id)?.foe,b.id);assert.ok(!b.frame.units.find(u=>u.id===me).foe)
 // The fight: the other turns into a target, the first blow makes the name orange.
 await page.evaluate(id=>{const u=qaGame.frame.units.find(u=>u.id===id);qaGame.send({op:'go',id,x:u.x,y:u.y})},b.id)
 await until(()=>B.hp<B.mhp,'the first blow',9000);await see(()=>qaGame.frame.pk.orange);await until(()=>c.frame.units.find(u=>u.id===me)?.tint===1,'orange to others');await shot('5-orange')
 // The end of it: a red name, and something on the ground.
 const lucky=world.rng;world.rng=()=>0;for(let i=0;i<3;i++)addItem(B.data,2,i,-1,()=>.4,20);for(const t of B.data.bag)t.lock=false
 B.ward=null;B.shield=0;B.hp=1;await until(()=>{B.hp=Math.min(B.hp,1);B.shield=0;return B.dead},'the last blow',9000);world.rng=lucky
 await see(()=>qaGame.frame.pk.red);await until(()=>c.frame.units.find(u=>u.id===me)?.tint===2,'red to others')
 await see(()=>qaGame.frame.drops.length>0);await shot('6-red');assert.match(b.mail.map(m=>m.text).join('|'),/击倒.*掉落/)
 assert.equal(c.frame.drops.length,0)
 await tap('feud');await page.waitForTimeout(300);await shot('7-page-red');await page.evaluate(()=>qaGame.ui.close())
 assert.deepEqual(errors,[])
 // Seen by somebody else, on a desktop.
 const e=await new Guest(host.url,1,'青石').join();assert.ok((await (await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name:'青石号',pass:'secret1',key:e.key})})).json()).ok);e.ws.close();await until(()=>!world.people.get(e.id)||world.people.get(e.id).disconnected,'left')
 const desk=await open(false);await desk.page.evaluate(()=>{qaGame.shown=true});await desk.tap('venture');await desk.page.fill('#acct-name','青石号');await desk.page.fill('#acct-pass','secret1');await desk.page.click('#accept')
 await desk.page.waitForSelector('#veil',{state:'hidden'});await desk.tap('venture');await desk.tap('newsOk');await desk.tap('row0')
 await desk.see(()=>qaGame.ui.inGame&&qaGame.engine.zone);await desk.page.evaluate(()=>{qaGame.told=new Proxy({},{get:()=>1,has:()=>true,ownKeys:()=>[]})})
 const d=put(await desk.page.evaluate(()=>qaGame.frame.id),X+20,Y+50);await desk.see(id=>qaGame.frame.units.find(u=>u.id===id)?.tint===2,me);await desk.has('feud')
 await desk.page.waitForTimeout(800);await desk.shot('8-desk');await desk.page.keyboard.press('KeyZ');await desk.has('feudSwitch');await desk.shot('9-desk-page')
 await desk.page.evaluate(()=>qaGame.ui.close());world.send(d,{op:'pk',act:'strike',id:me});await desk.see(id=>qaGame.frame.units.find(u=>u.id===id)?.foe,me)
 assert.deepEqual(desk.errors,[]);clearInterval(calm)
 console.log('PASS wild PK on a phone and a desktop: button, page, switch, orange, red, loot')
 for(const g of [b,c])g.ws.close()
}finally{await browser.close();await host.close()}
