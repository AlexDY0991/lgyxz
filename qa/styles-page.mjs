/** 流派 on the screen, on a real server: the locked keys of a beginner, the
 * page, the change, what the skill book says afterwards.
 *   node qa/styles-page.mjs out-folder phone|desk zh|en [all] */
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
const [out='build/styles',kind='phone',lang='zh',all='']=process.argv.slice(2),phone=kind==='phone',errors=[]
fs.mkdirSync(out,{recursive:true})
const file=path.join(fs.mkdtempSync(path.join(tmpdir(),'styles-')),'t.sqlite'),host=await startHost({port:0,host:'127.0.0.1',file}),browser=await launch()
try{
 const key=createSecret(),post=await fetch(host.url+'/account',{method:'POST',headers:{'content-type':'application/json',origin:host.url},body:JSON.stringify({op:'register',name:'blade1',pass:'pass123456',key})});assert.ok((await post.json()).ok!==false)
 const db=new Records(file),p=geared(12,2,1,0);p.name='Aurelia';touch(p);db.create(digest(key),0,p);db.close()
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
 await page.evaluate(()=>qaGame.ui.close());await page.waitForTimeout(600);await shot('1-keys')
 // Level 2: the second way can be read, not taken.
 await open('skills');await shot('2-book');await tap('toStyles',900);await has('style1');await tap('style1');await shot('3-young');assert.ok(!await page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='styleGo')))
 const grow=async lv=>{me.data.xp=required(lv);touch(me.data);await page.waitForFunction(xp=>qaGame.ui.profile.xp===xp,me.data.xp)}
 await grow(26);await tap('style1');await shot('4-ready');await tap('styleGo',600);await seen(()=>me.style===1);await shot('5-taken')
 // Its own clothes: something of the second kit worn, then both kits changed with their gear.
 const {addItem,gearAction}=await import('../src/loot.js'),t=addItem(me.data,2,5,-1,()=>.5,20);t.required=1;t.fx=[['str',14],['cdmg',20],['brk',16]];t.ex=[];gearAction(me.data,{op:'equip',uid:t.uid});touch(me.data);assert.equal(me.data.equip[5],t.uid)
 await page.waitForTimeout(500);await tap('style0');await tap('styleSuit',600);await seen(()=>me.style===0&&me.data.equip[5]!==t.uid);await tap('style1');await shot('5-suit');await tap('styleSuit',600);await seen(()=>me.style===1&&me.data.equip[5]===t.uid)
 await tap('toBook',600);await shot('6-book');await open('sheet');await shot('7-sheet')
 if(phone){await open('camp');await shot('8-menu')}
 if(all)for(const n of [1,11,9,8,13,7,10]){
  me.data.hero=n;touch(me.data);await page.waitForFunction(n=>qaGame.ui.profile.hero===n,n);await open('styles')
  for(const i of [0,1]){await tap('style'+i,500);await shot('h'+n+'-'+i)}
 }
 const missed=lang==='en'?await page.evaluate(()=>[...TONGUE.missed]):[]
 assert.deepEqual(errors,[]);assert.deepEqual(missed,[]);console.log('PASS styles page',kind,lang)
}catch(e){await browser.contexts().at(-1)?.pages()[0]?.screenshot({path:`${out}/stopped.jpg`,type:'jpeg'}).catch(()=>{});console.log(errors.join('\n'));throw e
}finally{await browser.close();await host.close()}
