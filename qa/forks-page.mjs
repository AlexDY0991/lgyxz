/** 招式与天赋 on the screen, on a real server: shut for a beginner, chosen and
 * changed with a tap, remembered by each way, shown in the skill book.
 * With `all`, every hero's cards as well: no text cut off.
 *   node qa/forks-page.mjs out-folder phone|desk zh|en [all] */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {startHost} from '../server.mjs'
import {Records,digest} from '../src/records.js'
import {createSecret} from '../src/saves.js'
import {launch} from './browser.mjs'
import {geared} from './runs.mjs'
import {touch,required} from '../src/loot.js'
const [out='build/forks',kind='phone',lang='zh',all='']=process.argv.slice(2),phone=kind==='phone',errors=[]
fs.mkdirSync(out,{recursive:true})
const file=path.join(fs.mkdtempSync(path.join(tmpdir(),'forks-')),'t.sqlite'),host=await startHost({port:0,host:'127.0.0.1',file}),browser=await launch()
try{
 const key=createSecret(),post=await fetch(host.url+'/account',{method:'POST',headers:{'content-type':'application/json',origin:host.url},body:JSON.stringify({op:'register',name:'blade1',pass:'pass123456',key})});assert.ok((await post.json()).ok!==false)
 const db=new Records(file),p=geared(12,11,1,0);p.name='Aurelia';touch(p);db.create(digest(key),0,p);db.close()
 const sharp=Number(process.env.SHARP)||1
 const ctx=await browser.newContext(phone?{viewport:{width:852,height:393},isMobile:true,hasTouch:true,deviceScaleFactor:sharp}:{viewport:{width:1366,height:768},deviceScaleFactor:sharp})
 await ctx.addInitScript(`${phone?'window.LONGGE_MOBILE=true;':''}if(self===top){localStorage.setItem('longge.chimes.v3.lang','"${lang}"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high',hints:false}))}`)
 const page=await ctx.newPage();page.setDefaultTimeout(25000);page.on('pageerror',e=>errors.push(e.stack));await page.goto(host.url+'/?qa')
 const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000}).catch(async()=>{throw Error('no button '+id+' among '+await page.evaluate(()=>qaGame.ui.areas.map(a=>a.id).join()))})
 const tap=async(id,wait=300)=>{await has(id)
  const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id);await (phone?page.touchscreen.tap(x,y):page.mouse.click(x,y));await page.waitForTimeout(wait)}
 const shot=async name=>page.screenshot({path:`${out}/${kind}-${lang}-${name}.jpg`,type:'jpeg',quality:90})
 await tap('venture');if(phone)await page.click('#acct-login');await page.waitForSelector('#acct-name');await page.fill('#acct-name','blade1');await page.fill('#acct-pass','pass123456');await page.click('#accept')
 await page.waitForFunction(()=>qaGame.ui.screen==='roster');await page.evaluate(()=>{qaGame.shown=true});await page.waitForTimeout(900);await page.evaluate(()=>{if(qaGame.ui.panel)qaGame.ui.close()})
 await tap('row0');if(!phone)await page.keyboard.press('Enter');await page.waitForFunction(()=>qaGame.ui.screen==='play'&&!qaGame.loading)
 const w=host.world,me=[...w.people.values()][0];w.returnHome(me,8);await page.waitForFunction(()=>qaGame.frame?.zone===8&&!qaGame.loading)
 const seen=async f=>{for(let i=0;i<60&&!f();i++)await page.waitForTimeout(80);assert.ok(f(),String(f))}
 const open=async id=>{await page.evaluate(id=>{qaGame.ui.close();qaGame.ui.open(id)},id);await page.waitForTimeout(700)}
 const grow=async lv=>{me.data.xp=required(lv);touch(me.data);await page.waitForFunction(xp=>qaGame.ui.profile.xp===xp,me.data.xp)}
 const ids=()=>page.evaluate(()=>qaGame.ui.areas.map(a=>a.id))
 // Level 11: the skill book says when; there is no door yet.
 await open('skills');await shot('1-young');assert.ok(!(await ids()).includes('toTalents'))
 await grow(26);w.card(me,w.now()+9e9);await open('skills');await shot('2-book');await tap('toTalents',900);await has('fork0-0');await shot('3-open')
 await tap('fork0-0',500);await seen(()=>me.fork[0]===1);await tap('fork0-1',500);await seen(()=>me.fork[0]===2);await tap('fork1-0',400);await tap('fork2-1',400)
 // Not open yet: a tap says so and changes nothing.
 await tap('fork3-0',400);assert.equal(me.data.forks['12.0'][3],0);await shot('4-chosen')
 await tap('forkTab1',500);await has('fork1-2');await tap('fork0-2',400);await tap('fork1-0',400);await seen(()=>me.stat.tal?.second&&me.stat.tal?.swift);await shot('5-talents')
 await open('skills');await shot('6-book')
 await grow(40);w.send(me,{op:'gear',action:{op:'style',i:1}});await seen(()=>me.style===1);assert.deepEqual(me.fork,[0,0,0,0,0]);await open('talents');await tap('forkTab0',500);await tap('fork4-0',500);await seen(()=>me.fork[4]===1);await shot('7-heavy')
 if(phone){await open('camp');await shot('8-menu')}else{await open('sheet');await shot('8-sheet')}
 if(all)for(const hero of [1,7,8,9,10,11,12,13])for(const style of [0,1]){
  await page.evaluate(([hero,style])=>{
   const v=qaGame.ui,p=structuredClone(v.profile);p.hero=hero;p.styles=p.styles.map((n,i)=>i===hero-1?style:n);p.forks={[hero+'.'+style]:[1,2,1,2,1]}
   Object.defineProperty(v,'profile',{configurable:true,get:()=>p,set(){}})
   window.cut=[];const para=Object.getPrototypeOf(Object.getPrototypeOf(v)).para||v.para
   v.para=function(...a){const n=this.lines(a[0],a[3],a[4],a[7],a[9]).length;if(n>(a[8]??20))cut.push(a[0]);return para.apply(this,a)}
   v.close();v.forkTab=0;v.open('talents')
  },[hero,style]);await page.waitForTimeout(450);await shot('hero'+hero+'-'+style)
  assert.deepEqual(await page.evaluate(()=>[...new Set(cut)]),[],'cut off');await page.evaluate(()=>{delete qaGame.ui.para})
 }
 const missed=lang==='en'?await page.evaluate(()=>[...TONGUE.missed]):[]
 assert.deepEqual(errors,[]);assert.deepEqual(missed,[]);console.log('PASS forks page',kind,lang)
}catch(e){await browser.contexts().at(-1)?.pages()[0]?.screenshot({path:`${out}/stopped.jpg`,type:'jpeg'}).catch(()=>{});console.log(errors.join('\n'));throw e
}finally{await browser.close();await host.close()}
