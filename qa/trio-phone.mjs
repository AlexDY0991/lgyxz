/** Three against three on a phone, over a real server: the page, matching as a
 * party of two while a third waits alone, bots for the empty places, the match
 * with its rounds, a fall, the table at the end and the next match; then the
 * same bar on a computer screen, offline.
 *   node qa/trio-phone.mjs [--shots dir] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {Guest,until} from './rooms.mjs'

const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
const errors=[]
const helpers=page=>{
 page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:12000})
 const spot=id=>page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale,a.w*v.scale,a.h*v.scale]},id)
 return {has,spot,say:(fn,arg,ms=20000)=>page.waitForFunction(fn,arg,{timeout:ms}),
  shot:async name=>{if(dir){await page.waitForTimeout(250);await page.screenshot({path:path.join(dir,name+'.png')})}}}
}
/** On a computer, offline: a practice match against three hard bots. */
async function desk(){
 const ctx=await browser.newContext({viewport:{width:1280,height:760},deviceScaleFactor:dir?2:1}),page=await ctx.newPage(),{has,spot,say,shot}=helpers(page)
 await page.addInitScript(()=>{globalThis.LONGGE_OFFLINE=true})
 const tap=async id=>{await has(id);const [x,y]=await spot(id);await page.mouse.click(x,y);await page.waitForTimeout(200)}
 await page.goto(host.url+'/?qa');await tap('venture');await tap('create');await tap('pick3');await tap('enter')
 await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name','阿青');await page.click('#accept');await tap('row0').catch(()=>{})
 await say(()=>qaGame.ui.inGame&&qaGame.engine.zone);await page.waitForTimeout(500)
 await page.evaluate(()=>qaGame.ui.open('arena'));await has('trioBots1');await page.waitForTimeout(700);await shot('desk-page')
 assert.equal(await page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='trioQueue'&&!a.off&&a.cb)),false,'no matching without a server')
 await tap('trioBots1');await say(()=>qaGame.frame.duel?.phase==='fight'&&qaGame.engine.zone?.id===31&&!qaGame.loading,null,30000)
 await page.waitForTimeout(2500);await shot('desk-fight')
 // Offline the world runs with the picture, slowly on a machine without a
 // graphics card: play on by game time. A round lasts 90 seconds at most.
 const on=async(phases,sec)=>assert.ok(await page.evaluate(([phases,sec])=>{const w=qaGame.world,d=qaGame.actor.duel,end=d.scene.t+sec;while(!phases.includes(d.phase)&&d.scene.t<end)w.tick();return phases.includes(d.phase)},[phases,sec]),phases+' within '+sec+' s')
 await on(['rest','over'],91);await page.waitForTimeout(400);await shot('desk-rest')
 await on(['over'],200);await has('trioAgain');await page.waitForTimeout(900);await shot('desk-table')
 await tap('trioAgain');await say(()=>qaGame.frame.duel?.round===1&&qaGame.frame.duel.phase!=='over')
 await ctx.close()
}
async function phone(){
 const mate=await new Guest(host.url,4,'青禾').join(),lone=await new Guest(host.url,2,'远山').join()
 const ctx=await browser.newContext({viewport:{width:852,height:393},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true})
 const page=await ctx.newPage(),{has,spot,say,shot}=helpers(page)
 const tap=async id=>{
  await has(id);const [x,y,w,h]=await spot(id)
  assert.ok(Math.min(w,h)>=27,id+' is a small target '+[w|0,h|0])
  await page.touchscreen.tap(x,y);await page.waitForTimeout(140)
 }
 const parts=[];page.on('request',r=>{if(/part-/.test(r.url()))parts.push(r.url())})
 await page.goto(host.url+'/?qa')
 await tap('venture');await page.tap('#acct-new')
 await page.fill('#acct-name','银铃号');await page.fill('#acct-pass','secret1');await page.tap('#accept')
 await page.waitForSelector('#veil',{state:'hidden'})
 await tap('venture');await tap('create');await tap('pick11');await tap('enter')
 await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name','银铃');await page.tap('#accept');await tap('row0')
 await say(()=>qaGame.ui.inGame&&qaGame.engine.zone)
 const id=await page.evaluate(()=>qaGame.frame.id),before=parts.length

 // The page: opens on 三对三, loads its own part only now.
 await tap('touch-camp');await tap('arena');await has('trioQueue');assert.equal(parts.length,before+1);await shot('trio-page')
 await tap('arenaTab0');await has('arenaQueue');await tap('arenaTab1')
 // A party of two goes together; only its leader can start.
 await page.evaluate(()=>qaGame.send({op:'party',act:'invite',name:'青禾'}))
 await until(()=>mate.frame.invites?.length,'invited');mate.party('accept',{party:mate.frame.invites[0].party})
 await say(()=>qaGame.frame.party&&qaGame.frame.peers.length===2);await shot('trio-party')
 mate.send({op:'duel',kind:'trio',act:'queue'});await until(()=>mate.noted(/由队长开始/),'only the leader starts')
 await tap('trioQueue');await say(()=>qaGame.frame.trio?.found===2);assert.equal(mate.frame.trio.with,2)
 lone.send({op:'duel',kind:'trio',act:'queue'});await say(()=>qaGame.frame.trio?.found===3);await shot('trio-wait')
 await page.evaluate(()=>qaGame.ui.close());await has('arenaWait');await shot('trio-pill')
 // Twenty seconds later bots take the other three places.
 await say(()=>qaGame.frame.duel?.trio&&qaGame.frame.zone===31&&qaGame.engine.zone?.id===31&&!qaGame.loading,null,40000)
 const seats=await page.evaluate(()=>{const f=qaGame.frame;return f.duel.teams.map(s=>s.map(id=>{const u=f.units.find(u=>u.id===id);return {id,bot:!!u.bot,foe:!!u.foe,name:u.name}}))})
 assert.deepEqual(seats.map(s=>s.length),[3,3]);assert.ok(seats[0].some(u=>u.id===id)&&seats[0].some(u=>u.id===mate.id)&&seats[1].some(u=>u.id===lone.id))
 assert.ok(seats[0].every(u=>!u.foe)&&seats[1].every(u=>u.foe));assert.equal(seats.flat().filter(u=>u.bot).length,3)
 assert.ok(seats.flat().filter(u=>u.bot).every(u=>u.name.startsWith('机器人')))
 await shot('trio-ready')
 await say(()=>qaGame.frame.duel?.phase==='fight');await page.waitForTimeout(2500);await shot('trio-fight')
 await page.waitForTimeout(3000);await shot('trio-fight2')
 // A foe's head picks the target; a friend's head picks who is helped.
 await tap('trio'+seats[1].find(u=>u.id===lone.id).id).catch(()=>{})
 // Nobody plays this side well: one falls, watches, and loses the round.
 await say(()=>qaGame.frame.me.dead,null,95000);await page.waitForTimeout(500);await shot('trio-fallen')
 await say(()=>qaGame.frame.duel?.phase==='rest'||qaGame.frame.duel?.phase==='over',null,95000);await page.waitForTimeout(300);await shot('trio-rest')
 await say(()=>qaGame.frame.duel?.phase==='fight'&&qaGame.frame.duel.round===2,null,20000)
 assert.ok(await page.evaluate(()=>!qaGame.frame.me.dead&&qaGame.frame.me.hp>qaGame.frame.me.mhp*.7))
 await say(()=>qaGame.frame.duel?.phase==='over',null,290000);await has('trioAgain');await page.waitForTimeout(900);await shot('trio-table')
 assert.equal(await page.evaluate(()=>qaGame.ui.duelEnd.rows.flat().length),6)
 await tap('trioHome');await say(()=>!qaGame.frame.duel&&qaGame.frame.zone===1&&!qaGame.loading)
 assert.ok(await page.evaluate(()=>!qaGame.frame.me.dead&&qaGame.frame.me.lv===1))
 // Leaving in the middle: home at once, a bot stays behind.
 await page.evaluate(()=>qaGame.send({op:'party',act:'leave'}))
 await page.waitForTimeout(500);await tap('touch-camp');await tap('arena');await tap('trioBots0')
 await say(()=>qaGame.frame.duel?.phase==='fight'&&qaGame.engine.zone?.id===31&&!qaGame.loading,null,30000);await page.waitForTimeout(400)
 await tap('yield');await shot('trio-leave');await tap('yes');await say(()=>!qaGame.frame.duel&&qaGame.frame.zone===1)
 await ctx.close()
}
try{
 await Promise.all([phone(),desk()])
 assert.deepEqual(errors,[])
 console.log('Three against three on a phone and a computer PASS')
}finally{await browser.close();await host.close()}
