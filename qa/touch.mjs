/** Two simultaneous fingers on the game canvas, using browser touch dispatch. */
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {layout} from '../src/touch.js'
import {touch} from '../src/loot.js'

const browser=await launch()
try{
 const profile=geared(12,20,2,7)
 Object.assign(profile,{name:'小曹',stone:8,bless:0,soul:2,gold:9000})
 for(const [i,up] of [7,5,9].entries()){const t=profile.bag.find(t=>t.uid===profile.equip[i]);t.up=up}
 touch(profile)
 const setup="window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(profile)+"))"
 const c=await execGame(browser,pathToFileURL(resolve('build/龙哥英雄传-直接游玩.html')).href+'?qa',852,393,setup)
 const {page,wait,scale,w,h,test}=c
 const session=await c.ctx.newCDPSession(page)
 await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
 const pt=(id,x,y)=>({id,x:x*scale,y:y*scale})
 const finger=async(type,...touchPoints)=>{await session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});await wait(90)}
 const tap=async(x,y)=>{await finger('Start',pt(1,x,y));await finger('End')}
 const area=async id=>{
  await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:6000})
  const p=await page.evaluate(id=>{const a=qaGame.ui.areas.find(a=>a.id===id);return [a.x+a.w/2,a.y+a.h/2]},id)
  await tap(...p)
 }
 await area('venture');await area('row0')
 await page.waitForFunction(()=>qaGame.ui.inGame)
 await wait(700)
 const {stick,buttons}=layout({W:w,H:h,safeL:0,safeR:0})
 const state=()=>page.evaluate(()=>{const a=qaGame,p=a.actor;return {x:p.x,y:p.y,potions:p.data.potions,roll:p.roll,casts:p.data.counts.casts||0,dx:a.pad.mx,aim:!!a.manual,attack:a.holdAttack}})
 const origin=await state()
 const left=pt(1,stick.x+88,stick.y),[x,y]=buttons[0]
 await finger('Start',left)
 await finger('Start',left,pt(2,x,y))
 await finger('Move',left,pt(2,x-88,y-52))
 assert.ok((await state()).aim)
 await test('mobile-aim',120)
 await finger('End',pt(2,x-88,y-52))
 await wait(220)
 const cast=await state()
 assert.ok(cast.x>origin.x+3&&cast.casts===1&&cast.dx>0&&!cast.aim)
 await finger('End')
 assert.equal((await state()).dx,0)
 const [x1,y1]=buttons[1]
 await finger('Start',pt(2,x1,y1));await finger('Move',pt(2,x1-295,y1))
 await finger('End')
 assert.equal((await state()).casts,1)
 await finger('Start',pt(1,...buttons[7]))
 assert.ok((await state()).attack)
 await finger('Cancel')
 assert.ok(!(await state()).attack)
 await tap(...buttons[4]);assert.equal((await state()).roll,1)
 await page.evaluate(()=>{qaGame.actor.hp=100;qaGame.actor.lastHit=qaGame.actor.scene.t})
 await tap(...buttons[5]);assert.equal((await state()).potions,2)
 // Finish the out-of-combat lockout from the potion scenario before opening a paused menu.
 await page.waitForFunction(()=>!qaGame.frame.me.fighting,null,{timeout:9000})
 await area('touch-bag');await test('touch-bag')
 await area('armory0');await area('detailsBag');await area('item'+await page.evaluate(()=>qaGame.ui.profile.equip[0]));await test('touch-detail')
 await area('forge');await test('touch-forge')
 const canUpgrade=()=>page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='upgrade'))
 await area('worn1');await test('touch-lack',150);assert.ok(!await canUpgrade())
 await area('worn2');await test('touch-max',150);assert.ok(!await canUpgrade())
 await area('worn0');assert.ok(await canUpgrade())
 await page.evaluate(()=>qaGame.world.rng=()=>.999)
 await area('upgrade')
 assert.deepEqual(await page.evaluate(()=>[qaGame.actor.data.up[0],qaGame.actor.data.soul]),[6,1])
 await test('touch-fail',140)
 await page.evaluate(()=>qaGame.world.rng=Math.random)
 await area('forgeTab1');await test('touch-wash')
 await area('reroll');await area('cancel')
 assert.equal(await page.evaluate(()=>qaGame.actor.data.stone),8)
 await area('reroll');await area('yes')
 assert.equal(await page.evaluate(()=>qaGame.actor.data.stone),7)
 await area('armory2');await test('touch-vault')
 await area('armory1');await area('multi');await test('touch-bulk');await area('multi')
 await area('pack1');await area('pack0')
 await area('close')
 await page.evaluate(()=>qaGame.send({op:'return'}))
 await page.waitForFunction(()=>qaGame.frame.zone===8&&qaGame.ui.inGame)
 await page.evaluate(()=>qaGame.send({op:'use',id:'merchant'}))
 await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='stock'))
 await test('touch-buy',170)
 await area('stock')
 assert.equal((await state()).potions,3)
 await test('touch-shop')
 await area('equipmentShop');await test('touch-weapons')
 await area('buy00');await area('close')
 const last=()=>page.evaluate(()=>qaGame.actor.data.bag.at(-1).uid)
 const spare=await last()
 await area('touch-bag');await area('item'+spare)
 await area('equip');await area('equip')
 await area('store');await area('armory2')
 const stored=await page.evaluate(()=>qaGame.actor.bank.items[0].uid)
 await area('item'+stored);await test('touch-stored');await area('withdraw')
 assert.equal(await page.evaluate(()=>qaGame.actor.bank.items.length),0)
 const returned=await last()
 await area('armory1');await area('multi');await area('item'+returned)
 await area('bulkBreak');await area('cancel');await area('bulkBreak');await area('yes')
 assert.equal(await page.evaluate(()=>qaGame.actor.data.bag.length),7)
 await area('close')
 await area('sheet');await test('touch-sheet')
 await area('statTab1');await area('statten');await test('touch-attributes');await area('close')
 for(const [id,mode] of [['smith',0],['reforge',1],['vault',0]]){
  await page.evaluate(id=>qaGame.send({op:'use',id}),id)
  // Walking to the next station takes simulation time. Software-rendered
  // WebGL can spend several wall-clock seconds per second inside the town.
  const start=await page.evaluate(()=>qaGame.actor.scene.t)
  await page.waitForFunction(t=>qaGame.ui.panel==='bag'||qaGame.actor.scene.t-t>8,start,{timeout:60000})
  assert.equal(await page.evaluate(()=>qaGame.ui.panel),'bag',id)
  assert.deepEqual(await page.evaluate(()=>[qaGame.ui.armory.tab,qaGame.ui.armory.mode]),[id==='vault'?2:3,mode])
  await area('close')
 }
 assert.equal(c.errors.length,0)
 console.log('PASS multi-touch movement, aiming, cancel, attack, dodge, potion, inventory and town purchases')
}finally{await browser.close()}
