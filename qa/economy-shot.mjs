/** 新经济的界面在真服务器上走一遍并截图: two accounts, one puts things up in the
 * auction house, the other looks, buys, chooses a set piece, forges and trades.
 *   node qa/economy-shot.mjs out-folder phone|desk zh|en */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {startHost} from '../server.mjs'
import {Records,digest} from '../src/records.js'
import {createSecret} from '../src/saves.js'
import {Guest} from './rooms.mjs'
import {launch} from './browser.mjs'
import {geared} from './runs.mjs'
import {addItem,touch,settle} from '../src/loot.js'
import {seedRng} from '../src/core.js'
import {WHOLE} from '../src/tales/list.js'
const [out='build/economy',kind='phone',lang='zh']=process.argv.slice(2),phone=kind==='phone',errors=[],missed=[]
fs.mkdirSync(out,{recursive:true})
const file=path.join(fs.mkdtempSync(path.join(tmpdir(),'eco-')),'t.sqlite'),host=await startHost({port:0,host:'127.0.0.1',file}),browser=await launch();let guest
try{
 const keys=[createSecret(),createSecret()]
 for(const [i,name] of ['buyer1','seller1'].entries())assert.ok((await (await fetch(host.url+'/account',{method:'POST',headers:{'content-type':'application/json',origin:host.url},body:JSON.stringify({op:'register',name,pass:'pass123456',key:keys[i]})})).json()).ok)
 const db=new Records(file),rng=seedRng(7)
 for(const [i,h] of [9,11].entries()){
  const p=geared(h,34,4,3,h);p.name=['Aurelia','Garnet'][i];p.card=Date.now()+30*864e5;p.tasks=[...new Set([...(p.tasks||[]),...WHOLE.slice(0,18).map(t=>'tale.'+t.id)])]
  Object.assign(p,{gold:88000,bless:46,soul:9,stone:60,ore1:80,ore2:55,ore3:12,scrap:3});for(let n=0;n<7;n++)addItem(p,2+n%3,n%7,-1,rng,30)
  touch(p);db.create(digest(keys[i]),0,p)
 }
 db.close();guest=await new Guest(host.url,11,'Garnet',keys[1]).join();if(guest.error)throw Error(guest.error)
 const ctx=await browser.newContext(phone?{viewport:{width:852,height:393},isMobile:true,hasTouch:true,deviceScaleFactor:Number(process.env.SHARP)||1}:{viewport:{width:1366,height:768}})
 await ctx.addInitScript(`${phone?'window.LONGGE_MOBILE=true;':''}if(self===top){localStorage.setItem('longge.chimes.v3.lang','"${lang}"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high',hints:false}))}`)
 const page=await ctx.newPage();page.setDefaultTimeout(25000);page.on('pageerror',e=>errors.push(e.stack));await page.goto(host.url+'/?qa')
 const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000}).catch(async()=>{throw Error('no button '+id+' among '+await page.evaluate(()=>[qaGame.ui.panel,...qaGame.ui.areas.map(a=>a.id)].join()))})
 const tap=async id=>{await has(id);const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id);await (phone?page.touchscreen.tap(x,y):page.mouse.click(x,y));await page.waitForTimeout(350)}
 let n=0;const shot=async name=>{await page.waitForTimeout(500);await page.screenshot({path:`${out}/${kind}-${lang}-${String(++n).padStart(2,'0')}-${name}.jpg`,type:'jpeg',quality:88})}
 const open=async id=>{await page.evaluate(id=>{qaGame.ui.close();qaGame.ui.open(id)},id);await page.waitForTimeout(700)},reply=async f=>{for(let i=0;i<60&&!f();i++)await page.waitForTimeout(100);assert.ok(f(),'server never got there: '+f)}
 await tap('venture');if(phone)await page.click('#acct-login');await page.waitForSelector('#acct-name');await page.fill('#acct-name','buyer1');await page.fill('#acct-pass','pass123456');await page.click('#accept');await page.waitForSelector('#veil',{state:'hidden'})
 await page.waitForFunction(()=>qaGame.ui.screen==='roster');await page.evaluate(()=>{qaGame.shown=true});await page.waitForTimeout(900);await page.evaluate(()=>{if(qaGame.ui.panel)qaGame.ui.close()})
 await tap('row0');if(!phone)await page.keyboard.press('Enter');await page.waitForFunction(()=>qaGame.ui.screen==='play'&&!qaGame.loading)
 const w=host.world,fit=async()=>{await tap('fit')},all=[...w.people.values()],me=all.find(p=>p.hero===9),him=all.find(p=>p.hero===11);assert(me&&him);for(const p of all)p.data.card=Date.now()+30*864e5
 for(const p of all)if(p.scene.z.id!==8)w.returnHome(p,8);await page.waitForFunction(()=>qaGame.frame?.zone===8&&!qaGame.loading)
 Object.assign(him,{x:me.x+30,y:me.y})
 // The shelves: materials, two pieces.
 const spare=him.data.bag.filter(t=>!t.lock&&!t.bind&&!him.data.equip.includes(t.uid)),ask=[{mat:'bless',n:5,price:2400},{mat:'soul',n:1,price:3800},{mat:'stone',n:20,price:900},{mat:'ore2',n:30,price:1500},{mat:'scrap',n:2,price:2600},...spare.slice(0,4).map((t,i)=>({uid:t.uid,price:3200+i*1900}))]
 for(const o of ask){guest.send({op:'market',act:'sell',...o});await page.waitForTimeout(1100)}
 await open('auction');await page.waitForTimeout(1500);await shot('auction-mats')
 const buy=await page.evaluate(()=>qaGame.ui.areas.find(a=>/^buy/.test(a.id))?.id);assert(buy,'nothing to buy');const gold=me.data.gold,pack=['bless','soul','stone','ore2','scrap'].map(k=>me.data[k]).join()
 await tap(buy);await shot('auction-ask');await tap('yes');await reply(()=>me.data.gold<gold);assert.notEqual(['bless','soul','stone','ore2','scrap'].map(k=>me.data[k]).join(),pack)
 await tap('auc1');await page.waitForTimeout(1300);await fit();await page.waitForTimeout(900);await shot('auction-gear');await tap('auc2');await page.waitForTimeout(1300);await shot('auction-mine')
 // One of two.
 for(let i=0;i<9&&!me.data.picks?.length;i++)settle(me.data,2,{rng,seconds:200,week:'2026-W53'})
 touch(me.data);assert(me.data.picks.length);await page.waitForFunction(()=>qaGame.ui.profile.picks?.length);await open('picks');await shot('picks');const bag=me.data.bag.length;await tap('pick0');await reply(()=>me.data.bag.length>bag);await page.evaluate(()=>qaGame.ui.close());await shot('port')
 await open('bag');await shot('bag');for(const [i,name] of [[1,'armory1'],[3,'forge']]){const id='armory'+i;if(await page.evaluate(id=>qaGame.ui.areas.some(a=>a.id===id),id)){await tap(id);await shot(name)}}
 for(let i=0;i<4;i++)if(await page.evaluate(i=>qaGame.ui.areas.some(a=>a.id==='forgeTab'+i),i)){await tap('forgeTab'+i);await shot('forge-tab'+i)}
 for(const id of ['today','quests','sheet','merchant','ranks']){await open(id);await shot(id)}
 await page.evaluate(()=>{qaGame.ui.rankTab='ai3'});await page.waitForTimeout(300);await shot('ranks-dungeons')
 await open('tales');for(const i of [3])if(await page.evaluate(i=>qaGame.ui.areas.some(a=>a.id==='vol-'+i),i))await tap('vol-'+i);await shot('tales')
 // Hand to hand, with materials.
 await page.evaluate(()=>qaGame.ui.close());Object.assign(him,{x:me.x+30,y:me.y});guest.send({op:'trade',act:'ask',id:me.id});await page.waitForTimeout(600);await page.evaluate(id=>qaGame.send({op:'trade',act:'accept',id}),him.id);await page.waitForFunction(()=>qaGame.ui.panel==='trade');await shot('trade')
 missed.push(...lang==='en'?await page.evaluate(()=>[...TONGUE.missed]):[])
 assert.deepEqual(errors,[]);console.log('PASS economy screens',kind,lang,n+' pictures',missed.length?'没有英文：'+missed.join(' | '):'')
}catch(e){await browser.contexts().at(-1)?.pages()[0]?.screenshot({path:`${out}/stopped.jpg`,type:'jpeg'}).catch(()=>{});throw e
}finally{guest?.ws?.terminate();await browser.close();await host.close()}
