/** 点宝石、再点装备: on a real server, a stone is picked up and put on a piece.
 * Success, a miss that falls back to +6, and the second tap that a +7 asks for.
 *   node qa/anvil.mjs out-folder phone|desk zh|en */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {startHost} from '../server.mjs'
import {Records,digest} from '../src/records.js'
import {createSecret} from '../src/saves.js'
import {launch} from './browser.mjs'
import {geared} from './runs.mjs'
import {addItem,touch} from '../src/loot.js'
import {seedRng} from '../src/core.js'
const [out='build/anvil',kind='phone',lang='zh']=process.argv.slice(2),phone=kind==='phone',errors=[]
fs.mkdirSync(out,{recursive:true})
const file=path.join(fs.mkdtempSync(path.join(tmpdir(),'anvil-')),'t.sqlite'),host=await startHost({port:0,host:'127.0.0.1',file}),browser=await launch()
try{
 const key=createSecret(),post=await fetch(host.url+'/account',{method:'POST',headers:{'content-type':'application/json',origin:host.url},body:JSON.stringify({op:'register',name:'smith1',pass:'pass123456',key})});assert.ok((await post.json()).ok!==false)
 const db=new Records(file),p=geared(9,34,4,3,9),rng=seedRng(7);p.name='Aurelia';p.card=Date.now()+30*864e5
 Object.assign(p,{gold:9000,bless:20,soul:9});for(let n=0;n<6;n++)addItem(p,2+n%3,n%7,-1,rng,30)
 touch(p);db.create(digest(key),0,p);db.close()
 const ctx=await browser.newContext(phone?{viewport:{width:852,height:393},isMobile:true,hasTouch:true,deviceScaleFactor:Number(process.env.SHARP)||1}:{viewport:{width:1366,height:768}})
 await ctx.addInitScript(`${phone?'window.LONGGE_MOBILE=true;':''}if(self===top){localStorage.setItem('longge.chimes.v3.lang','"${lang}"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high',hints:false}))}`)
 const page=await ctx.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack));await page.goto(host.url+'/?qa')
 const tap=async(id,wait=250)=>{await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000}).catch(async()=>{throw Error('no button '+id+' among '+await page.evaluate(()=>qaGame.ui.areas.map(a=>a.id).join()))})
  const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id);await (phone?page.touchscreen.tap(x,y):page.mouse.click(x,y));await page.waitForTimeout(wait)}
 let n=0;const shot=async name=>page.screenshot({path:`${out}/${kind}-${lang}-${String(++n).padStart(2,'0')}-${name}.jpg`,type:'jpeg',quality:90})
 // Frozen at an age of the newest strike, so slow machines photograph the same thing.
 const at=async(age,name)=>{await page.evaluate(age=>{const v=qaGame.ui,s=v.anvil.play.at(-1);s.at=v.time-age;const d=v.draw;v.draw=function(t){s.at=t-age;return d.call(this,t)};v.frozen=()=>{v.draw=d}},age);await page.waitForTimeout(160);await shot(name);await page.evaluate(()=>qaGame.ui.frozen())}
 await tap('venture');if(phone)await page.click('#acct-login');await page.waitForSelector('#acct-name');await page.fill('#acct-name','smith1');await page.fill('#acct-pass','pass123456');await page.click('#accept')
 await page.waitForFunction(()=>qaGame.ui.screen==='roster');await page.evaluate(()=>{qaGame.shown=true});await page.waitForTimeout(900);await page.evaluate(()=>{if(qaGame.ui.panel)qaGame.ui.close()})
 await tap('row0');if(!phone)await page.keyboard.press('Enter');await page.waitForFunction(()=>qaGame.ui.screen==='play'&&!qaGame.loading)
 const w=host.world,me=[...w.people.values()][0];w.returnHome(me,8);await page.waitForFunction(()=>qaGame.frame?.zone===8&&!qaGame.loading)
 const until=async(f,why)=>{for(let i=0;i<50&&!f();i++)await page.waitForTimeout(80);assert.ok(f(),why)},rest=()=>page.waitForTimeout(2300)
 const piece=me.data.bag.find(t=>t.uid===me.data.equip[0]);let luck=0;Object.defineProperty(w,'rng',{value:()=>luck,writable:true,configurable:true})
 const set=async(up,more={})=>{piece.up=up;Object.assign(me.data,more);touch(me.data);await page.waitForFunction(([u,n])=>qaGame.ui.profile.bag.find(t=>t.uid===u)?.up===n,[piece.uid,up])}
 await page.evaluate(()=>{qaGame.ui.close();qaGame.ui.open('bag')});await page.waitForTimeout(900)
 await page.evaluate(()=>{qaGame.engine.draw=()=>{}})
 // Move actual touch points across the game canvas. No direct gear commands.
 if(process.env.SATCHEL){
  const position=id=>page.evaluate(id=>{const u=qaGame.ui,r=u.areas.find(r=>r.id===id);if(!r)throw Error('missing '+id);return {x:(r.x+r.w/2)*u.scale,y:(r.y+r.h/2)*u.scale}},id)
  const session=await ctx.newCDPSession(page)
  const frames=process.env.REEL
  if(frames)fs.mkdirSync(frames,{recursive:true})
  let frame=0
  const sample=async repeat=>{
   if(!frames)return
   const image=await page.screenshot({type:'jpeg',quality:94})
   for(let i=0;i<repeat;i++)fs.writeFileSync(path.join(frames,String(frame++).padStart(4,'0')+'.jpg'),image)
  }
  const drag=async(from,to,cancel=false,record=false)=>{
   const a=await position(from),b=typeof to==='string'?await position(to):to
   const point=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x==null?[]:[{x,y,id:22}]})
   await point('Start',a.x,a.y)
   const steps=record&&frames?14:4
   for(let i=1;i<=steps;i++){
    const t=i/steps
    await point('Move',a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)
    await page.waitForTimeout(70)
    if(record)await sample(1)
   }
   if(record){await shot(from==='stone-soul'?'risk':'drag');await sample(10)}
   await point(cancel?'Cancel':'End');await page.waitForTimeout(100)
  }
  await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='stone-bless'))
  await page.waitForTimeout(650)
  await shot('bag');await sample(22)
  await tap('armory0',450);await shot('character');await sample(16)
  await tap('armory1',300)
  const spare=me.data.bag.find(t=>!me.data.equip.includes(t.uid)&&t.slot===2)
  await tap('item'+spare.uid,450);await shot('compare');await sample(15)
  await tap('showStats')
  const from='stone-bless',target='item'+piece.uid,had=me.data.bless,old=piece.up
  await drag(from,target,true)
  assert.equal(me.data.bless,had)
  await drag('stone-soul',target)
  assert.equal(me.data.soul,9);assert.equal(piece.up,old)
  await tap('stone-soul')
  await sample(6)
  await drag(from,target,false,true)
  await until(()=>piece.up===old+1,'drag must enhance once')
  assert.equal(me.data.bless,had-1)
  await page.waitForFunction(()=>qaGame.ui.anvil.play.length)
  if(frames){
   await page.evaluate(()=>{const v=qaGame.ui,s=v.anvil.play.at(-1),draw=v.draw;v.draw=function(t){s.at=t-v.clockAge;return draw.call(this,t)};v.clockAge=0;v.resume=()=>v.draw=draw})
   for(let i=0;i<17;i++){await page.evaluate(i=>qaGame.ui.clockAge=i/12,i);await page.waitForTimeout(75);await sample(1)}
   await page.evaluate(()=>qaGame.ui.resume())
  }
  await rest();await shot('upgraded');await sample(12)
  await tap('releaseStone')
  const before=await position('stone-soul')
  const grid=await page.evaluate(()=>{const u=qaGame.ui,g=u.armory.grid;return {x:(g.x+8.5*g.s)*u.scale,y:(g.y+5.5*g.s)*u.scale}})
  await drag('stone-soul',grid)
  const after=await position('stone-soul')
  assert.ok(Math.abs(after.y-before.y)>50)
  await set(7);const count=me.data.soul
  await drag('stone-soul',target,false,true)
  assert.equal(me.data.soul,count)
  await shot('confirm');await sample(15)
  luck=.999
  await tap(target,0)
  await until(()=>piece.up===6,'failed +8 must return to +6')
  assert.equal(me.data.soul,count-1)
  await page.waitForFunction(()=>qaGame.ui.anvil.play.at(-1)?.ok===false)
  await at(1.12,'fallback')
  await rest();await tap('releaseStone')
  await tap('sortPack');await page.waitForTimeout(500)
  assert.equal(me.data.soul,count-1)
  const chest='item'+spare.uid,prev=me.data.equip[2]
  await drag(chest,'item'+prev)
  await until(()=>me.data.equip[2]===spare.uid,'equip the spare chest')
  await page.waitForTimeout(400)
  await drag(chest,grid)
  await until(()=>!me.data.equip[2],'remove the chest')
  await page.waitForTimeout(450)
  await drag('item'+prev,'worn2')
  await until(()=>me.data.equip[2]===prev,'equip the previous chest')
  await page.waitForTimeout(400)
  await tap('multi')
  await tap('pickAll')
  assert.equal(await page.evaluate(()=>qaGame.ui.armory.picks.size),6)
  await tap('multi')
  console.log('PASS drag, cancel, mismatch, server result, layout, high-risk confirmation, equip, unequip and bulk')
  assert.deepEqual(errors,[])
  process.exitCode=0
 }
 else {
 const cell=(phone?'item':'item')+piece.uid
 const reach=()=>until(()=>piece.up===want,'the piece is +'+piece.up+', not +'+want);let want
 // Nothing in the hand: a tap only looks.
 await set(3);await tap(cell);assert.equal(piece.up,3);if(phone)await tap(cell)
 const pick=k=>phone?tap('stone-'+k):tap('currency'+(k==='bless'?1:2))
 await pick('bless');await shot('hold-bless');const had=me.data.bless
 want=4;await tap(cell,0);await reach();assert.equal(me.data.bless,had-1);await page.waitForFunction(()=>qaGame.ui.anvil.play.length);await at(.14,'bless-fly');await at(.5,'bless-win');await rest()
 want=5;await tap(cell,0);await reach();assert.equal(me.data.bless,had-2,'the stone stays in the hand');await rest()
 // The wrong stone does nothing.
 await set(6);await tap(cell);await page.waitForTimeout(400);assert.equal(piece.up,6);assert.equal(me.data.bless,had-2)
 await pick('soul');await shot('hold-soul')
 want=7;await tap(cell,0);await reach();await page.waitForFunction(()=>qaGame.ui.anvil.play.at(-1)?.stone==='soul');await at(.6,'soul-gather');await at(.95,'soul-win7');await rest()
 // From +7 a miss costs a level: the first tap asks.
 const soul=me.data.soul;await tap(cell,500);assert.equal(piece.up,7);assert.equal(me.data.soul,soul);await shot('ask-again')
 luck=.999;want=6;await tap(cell,0);await reach();assert.equal(me.data.soul,soul-1);await page.waitForFunction(()=>qaGame.ui.anvil.play.at(-1)?.ok===false);await at(.86,'miss');await at(1.2,'miss-fall');await rest()
 luck=0;await set(8);await tap(cell,400);want=9;await tap(cell,0);await reach();await page.waitForFunction(()=>qaGame.ui.anvil.play.at(-1)?.up===9);await at(1,'soul-win9');await rest()
 if(phone){
  await tap('armory3');await set(6);await tap('forgeTab0');await shot('forge')
  if(!await page.evaluate(()=>qaGame.ui.anvil.held))await tap('stone-soul');want=7;await tap('anvil',0);await reach();await page.waitForFunction(()=>qaGame.ui.anvil.play.at(-1)?.was===6);await at(.98,'forge-win');await rest()
  await set(2);want=3;await tap('upgrade',0);await reach();await rest()
 }
 // Reduced motion: still says how it went, and nothing flies.
 await set(4);await page.evaluate(()=>{qaGame.settings.motion=false});if(phone)await tap('armory1');if(await page.evaluate(()=>qaGame.ui.anvil.held)!=='bless')await pick('bless');want=5;await tap(cell,0);await reach();await page.waitForTimeout(250);await shot('quiet')
 const missed=lang==='en'?await page.evaluate(()=>[...TONGUE.missed]):[]
 assert.deepEqual(errors,[]);console.log('PASS anvil',kind,lang,n+' pictures',missed.length?'没有英文：'+missed.join(' | '):'')
 }
}catch(e){await browser.contexts().at(-1)?.pages()[0]?.screenshot({path:`${out}/stopped.jpg`,type:'jpeg'}).catch(()=>{});console.log(errors.join('\n'));throw e
}finally{await browser.close();await host.close()}
