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
 const page=await ctx.newPage();page.setDefaultTimeout(25000);page.on('pageerror',e=>errors.push(e.stack));await page.goto(host.url+'/?qa')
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
}catch(e){await browser.contexts().at(-1)?.pages()[0]?.screenshot({path:`${out}/stopped.jpg`,type:'jpeg'}).catch(()=>{});console.log(errors.join('\n'));throw e
}finally{await browser.close();await host.close()}
