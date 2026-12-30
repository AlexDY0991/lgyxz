/** Fixed role and settlement fixtures. Run on the offline build or pass a
 * previous single-file build as the second argument for comparison. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame,canvasControls} from './browser.mjs'
import {geared} from './runs.mjs'
import {addItem} from '../src/loot.js'
import {dungeonIds} from '../src/core.js'
import '../src/lands.js'
import {openDungeons} from '../src/world.js'
const [out='build/qa-interface',old]=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 for(const [device,width,height,lang,inset] of [['phone',852,393,'zh',47],['compact',667,375,'en',32],['desktop',1420,820,'en',0],['pc',1366,768,'zh',0]]){
  if(process.env.TAKE&&!process.env.TAKE.split(',').includes(device))continue
  const mobile=!!inset,p=geared(1,20,4,10)
  for(let n=0;n<9;n++)addItem(p,n%5,n%7,-1,()=>.63,15)
  const rel=addItem(p,4,2,0,()=>.51,20)
  p.equip[3]=addItem(p,4,3,0,()=>.51,20).uid
  p.bless=25
  p.pos={zone:8,x:450,y:350};p.name='Longge'
  const init='window.LONGGE_MOBILE='+mobile+';'+(mobile?'Object.defineProperty(navigator,"userAgent",{value:"iPhone"});':'')+
   Object.entries({lang,hero0:p,config:{sound:false,saver:true,quality:'low'}}).map(([k,v])=>'localStorage.setItem("longge.chimes.v3.'+k+'",JSON.stringify('+JSON.stringify(v)+'))').join(';')
  const c=await execGame(browser,pathToFileURL(old||'build/龙哥英雄传-直接游玩.html').href+'?qa',width,height,init)
  const {page,errors,ctx}=c
  page.setDefaultTimeout(75000)
  const {area,panel}=await canvasControls(c,mobile)
  await page.waitForFunction(()=>qaGame.ui.screen==='home')
  await page.evaluate(()=>qaGame.enter(0))
  await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
  await page.evaluate(inset=>{
   const a=qaGame,u=a.ui,e=a.engine
   if(inset){
    document.body.style.paddingLeft=document.body.style.paddingRight=inset+'px'
    document.body.style.paddingBottom='20px'
    a.resize()
   }
   u.startTime=-100;u.notes=[]
   a.frame.me.shield=450
   const draw=e.draw.bind(e)
   e.draw=(f,...rest)=>{if(!u.paused)draw(f,...rest)}
  },inset)
  const shot=async id=>{
   await page.waitForTimeout(460)
   await page.evaluate(async()=>{await Promise.all(Object.values(qaGame.ui.media.loading))})
   await page.waitForTimeout(130)
   await page.screenshot({path:out+'/'+device+'-'+id+'.jpg',type:'jpeg',quality:95})
   const state=await page.evaluate(()=>{
    const a=qaGame,u=a.ui,b=u.bounds,s=u.scale
    return {edge:b&&Math.min(b.x,u.W-b.x-b.w)*s,font:u.canvasFont(26,undefined,600),gl:a.engine.gpu.getContext().getError()}
   })
   assert.equal(state.gl,0)
   if(!old&&mobile&&id!=='hud'){assert(state.edge>=inset-.6,device+id+JSON.stringify(state));assert(!state.font.startsWith('600 '))}
  }
  await shot('hud')
  await page.evaluate(()=>{const u=qaGame.ui;u.open('party');u.partyAt='M1'})
  await panel('party');await shot('raid')
  if(!old||mobile){
   await area('moreLoot')
   if(old)await page.waitForFunction(()=>qaGame.ui.moreLoot)
   else await panel('lootBook')
   await shot('drops')
   if(!old){
    const mode=async (id,m)=>{
     await area(id)
     await page.waitForFunction(m=>qaGame.ui.bookLoot.mode===m,m)
    }
    await mode('showSet','set');await shot('collection')
    await mode('itemView',null)
    await mode('compare','compare');await shot('compare')
    await area('pick-sets1')
    await page.waitForFunction(()=>qaGame.ui.bookLoot.index===1)
    await shot('other')
    await mode('itemView',null)
    await shot('second')
    await area('pick-loose0')
    await page.waitForFunction(()=>qaGame.ui.bookLoot.group==='loose')
    await shot('sword')
    await mode('compare','compare')
    await mode('pick-mats0',null)
    await page.waitForFunction(()=>qaGame.ui.bookLoot.group==='mats')
    await shot('stone')
    await area('rates')
    await page.waitForFunction(()=>qaGame.ui.bookLoot.rates)
    await shot('rates')
    await area('rateItem3')
    await page.waitForFunction(()=>{const b=qaGame.ui.bookLoot;return !b.rates&&b.group==='mats'&&b.index===1})
   }
   await area('dunDrops')
   if(old)await page.waitForFunction(()=>!qaGame.ui.moreLoot)
   else{
    await panel('party')
    await area('preview1');await panel('lootBook')
    assert.equal(await page.evaluate(()=>qaGame.ui.bookLoot.index),1)
    await area('close');await panel('party')
    // The list grows as levels open and turns pages: find the dragon by its place in it.
    const dun='dun'+openDungeons().indexOf(dungeonIds.indexOf('M2'))
    if(!await page.evaluate(id=>qaGame.ui.areas.some(a=>a.id===id),dun))await area('dunNext')
    await area(dun)
    await page.waitForFunction(()=>qaGame.ui.partyAt==='M2')
    await area('preview0');await panel('lootBook')
    await shot('throne')
    await area('dunDrops');await panel('party')
   }
  }
  const inspect=async (id,name,close='backGear')=>{
   await area(id);await panel('gearView')
   await shot(name)
   await area(close)
  }
  const wallet=()=>page.evaluate(()=>{const p=qaGame.ui.profile;return JSON.stringify([p.gold,p.bless,p.soul,p.bag,p.equip])})
  for(const id of old?['bag','skills','victory']:['bag','merchant','skills','victory']){
   await page.evaluate(({id,rel})=>{
    const a=qaGame,u=a.ui
    u.close()
    if(id==='victory'){
     const f=a.frame
     f.rewards={idx:2,cuts:{n:213,best:64},seconds:251,entrants:3,prize:u.profile.bag[0],picks:[rel,rel],stone:4,bless:5,soul:1,gem:{count:1},gold:240,mobXp:1260,xp:3600}
     f.drops=[{rolling:false,id:891,start:f.t,origin:{x:f.me.x,y:f.me.y},item:f.rewards.prize,x:f.me.x+20,y:f.me.y}];f.rolls=[]
     a.winAt=0
    }
    u.open(id)
   },{id,rel})
   await panel(id);await shot(id)
   if(!old&&id==='bag'){
    const before=await wallet()
    await area('item'+rel.uid)
    await shot('selected')
    await inspect('inspectGear','bagDetail')
    await panel(id)
    assert.equal(await wallet(),before)
   }
   if(id==='merchant'){
    const before=await wallet()
    if(mobile)await area('tier1')
    await shot('shop')
    await area('previewGear10');await panel('gearView')
    await shot('previewA');await area('style1')
    await page.waitForFunction(()=>qaGame.ui.gearFocus.pattern===1)
    await shot('previewB');await area('close');await panel(id)
    assert.equal(await wallet(),before)
   }
   if(id==='skills'){
    await area('slot1')
    await page.waitForFunction(()=>qaGame.ui.sheet.i===1)
   }
   if(id==='victory'){
    if(!old){
     const before=await wallet()
     await inspect('pickLook0','reward');await panel(id)
     await inspect('inspectLoot0','weapon','close');await panel(id)
     assert.equal(await wallet(),before)
    }
    await area('loot');await page.waitForFunction(()=>!qaGame.ui.panel)
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS',device,lang,'HUD, bag, skills, victory, controls')
  await ctx.close()
 }
}finally{await browser.close()}
