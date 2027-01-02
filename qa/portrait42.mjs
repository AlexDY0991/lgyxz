// Run after building the offline game. Use real mouse events and the game's controls.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {addItem,touch} from '../src/loot.js'
import {seedRng} from '../src/core.js'
const [out='build/equipment',device='pc',lang='zh']=process.argv.slice(2),phone=device==='phone',frames=process.env.REEL
mkdirSync(out,{recursive:true})
if(frames)mkdirSync(frames,{recursive:true})
const browser=await launch()
let page,frame=0
try{
 const mage=!!process.env.FOLIO_MAGE,p=geared(mage?8:12,20,4,6,5),rng=seedRng(27)
 Object.assign(p,{name:lang==='zh'?mage?'温雪':'裴燃':'Blaze',gold:17380,bless:14,soul:5,stone:9,ore1:18,pos:{zone:8,x:450,y:350}})
 const [blade,coat]=[0,2,1,4,3,5,6].map((s,i)=>addItem(p,i<2?4:2+i%3,s,-1,rng,15))
 touch(p)
 const setup="window.LONGGE_MOBILE="+phone+";"+Object.entries({hero0:p,lang,config:{quality:'low',sound:false,hints:false}}).map(([k,v])=>'localStorage.setItem("longge.chimes.v3.'+k+'",JSON.stringify('+JSON.stringify(v)+'))').join(';')
 const c=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',phone?852:1440,phone?393:810,setup)
 page=c.page;page.setDefaultTimeout(60000)
 const wait=ms=>page.waitForTimeout(ms)
 const ready=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:8000})
 const point=async id=>{
  await ready(id)
  return page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
 }
 const click=async(id,button='left')=>{await page.mouse.click(...await point(id),{button});await wait(220)}
 const snap=async(name,n=14)=>{
  await wait(300)
  await page.evaluate(()=>Promise.all(Object.values(qaGame.ui.media.loading)))
  await wait(180)
  const buf=await page.screenshot({type:'jpeg',quality:95,path:out+'/'+device+'-'+lang+'-'+name+'.jpg'})
  if(frames)for(let i=0;i<n;i++)writeFileSync(frames+'/'+String(frame++).padStart(4,'0')+'.jpg',buf)
 }
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.evaluate(()=>qaGame.enter(0))
 await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)
 await page.evaluate(()=>{const a=qaGame;a.ui.close();a.ui.notes=[];const e=a.engine,draw=e.draw.bind(e);let size=[innerWidth,innerHeight].join();e.draw=(...args)=>{const next=[innerWidth,innerHeight].join();if(next!==size||!a.ui.panel){size=next;draw(...args)}}})
 await page.keyboard.press('b');await ready('sortPack')
 await page.mouse.move(30,48)
 await snap('bag',21)
 const check=async()=>assert(!await page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='asModel')))
 await check()
 const target='item'+blade.uid
 if(!phone){
  const edge=await page.evaluate(()=>qaGame.ui.bounds.x/qaGame.ui.W)
  assert(edge>.52)
  await page.mouse.move(...await point(target))
  await snap('hover')
  assert.equal(await page.evaluate(()=>qaGame.ui.armory.uid),undefined)
  await click(target)
  await ready('inspectGear')
  await snap('card',11)
  await click('showStats')
  await click(target,'right')
  await page.waitForFunction(id=>qaGame.actor.data.equip[0]===id,blade.uid)
  await page.mouse.move(30,50);await snap('worn',10)
  await click(target,'right')
  await page.waitForFunction(()=>!qaGame.actor.data.equip[0])
  await click('worn0')
  await ready('inspectGear')
  assert.equal(await page.evaluate(()=>qaGame.ui.armory.uid),p.equip[0])
  assert(!await page.evaluate(()=>qaGame.actor.data.equip[0]))
  await click('showStats')
  await click('item'+p.equip[0],'right')
  await page.waitForFunction(id=>qaGame.actor.data.equip[0]===id,p.equip[0])
  if(frames){
   const from=await point('item'+coat.uid),to=await point('item'+p.equip[2])
   await page.mouse.move(...from);await page.mouse.down()
   for(let n=1;n<=13;n++){
    const t=n/13
    await page.mouse.move(from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1]))
    await wait(50)
    await page.screenshot({type:'jpeg',quality:93,path:frames+'/'+String(frame++).padStart(4,'0')+'.jpg'})
   }
   await page.mouse.up()
   await page.waitForFunction(id=>qaGame.actor.data.equip[2]===id,coat.uid)
   await page.mouse.move(30,50);await snap('change')
  }
  await page.keyboard.press('c')
  await ready('statarm');await ready('sortPack')
  await page.mouse.move(615,390)
  await snap('paired')
  await page.keyboard.press('b')
  await page.waitForFunction(()=>!qaGame.ui.areas.some(a=>a.id==='sortPack'))
 }else await click('armory0')
 await ready('statarm');await check()
 await snap('hero')
 if(lang==='zh'){
  await page.evaluate(()=>document.fonts.ready.then(()=>true))
  assert(await page.evaluate(()=>[...document.fonts].some(f=>f.family==='BellBrush'&&f.status==='loaded')))
  assert(await page.evaluate(()=>qaGame.ui.media.get('moonHarbor')?.naturalWidth===1200))
 }
 assert.equal(await page.evaluate(()=>qaGame.ui.areas.filter(a=>a.id.startsWith('stat')).length),20)
 if(!phone){
  await page.mouse.move(...await point('statarm'))
  await snap('hoverStat',10)
  assert(!await page.evaluate(()=>qaGame.ui.armory.stat))
 }
 assert(!await page.evaluate(()=>qaGame.ui.areas.some(a=>a.piece||['sortPack','outfit','equip'].includes(a.id))))
 await click('statarm');await snap('defense',10)
 await click('statten')
 assert.equal(await page.evaluate(()=>qaGame.ui.armory.stat),'ten')
 await snap('advanced',0)
 await click('detailsBag');await ready('sortPack')
 if(!phone){
  await ready('statarm')
  await page.mouse.move(...await point(target))
  await snap('swap',18)
  assert.equal(await page.evaluate(()=>qaGame.actor.data.equip[0]),p.equip[0])
  await click(target,'right')
  await page.waitForFunction(()=>Object.keys(qaGame.ui.armory.changes||{}).length>0)
  await page.mouse.move(590,370)
  await snap('delta',13)
  await click('item'+p.equip[0],'right')
  await page.waitForFunction(id=>qaGame.actor.data.equip[0]===id,p.equip[0])
  await page.keyboard.press('c')
  await page.waitForFunction(()=>!qaGame.ui.areas.some(a=>a.id==='statarm'))
 }
 await click('outfit');await ready('look0')
 await snap('collection',0)
 await click('mode1');await click('look1');await snap('imprint',0)
 assert(!await page.evaluate(()=>qaGame.engine.sample||qaGame.ui.areas.some(a=>['view0','view1','compare'].includes(a.id))))
 assert.equal(await page.evaluate(()=>qaGame.actor.data.equip[0]),p.equip[0])
 assert.equal(await page.evaluate(()=>qaGame.actor.data.bag.length),p.bag.length)
 await click('close')
 if(!phone){
  await page.setViewportSize({width:1280,height:720});await wait(600)
  await click('armory1')
  await ready('sortPack');await page.mouse.move(...await point('item'+coat.uid))
  await snap('small',0)
  await page.keyboard.press('c');await ready('statarm')
  await page.mouse.move(...await point('statres'))
  await snap('compact',0)
  await click('closeSheet');await ready('sortPack')
  await page.setViewportSize({width:2048,height:900});await wait(550);await page.mouse.move(100,100)
  await snap('wide',0)
 }
 if(phone){
  await click('armory1')
  await click(target)
  await snap('card',0)
  await click('equip')
  await page.waitForFunction(id=>qaGame.actor.data.equip[0]===id,blade.uid)
  await click('showStats')
  await snap('worn',0)
  await click('close')
  await page.waitForFunction(()=>!qaGame.ui.panel)
  await snap('map',0)
 }
 // Inspecting another player with overlapping item IDs must stay read-only.
 await page.evaluate(()=>{
  const v=qaGame.ui
  v.close();v.peek={...structuredClone(qaGame.actor.data),name:'Guest'}
  v.open('sheet')
 })
 await click(phone?'worn2':'look2')
 await page.waitForFunction(phone=>phone?qaGame.ui.armory.uid===qaGame.ui.peek.equip[2]:qaGame.ui.lookSlot===2,phone)
 assert(!await page.evaluate(()=>qaGame.ui.areas.some(a=>a.piece||['equip','outfit','viewBag'].includes(a.id))))
 await page.keyboard.press('c')
 await ready('statarm')
 assert(await page.evaluate(()=>!qaGame.ui.peek&&qaGame.ui.armory.tab===0&&!qaGame.ui.armory.uid))
 assert.deepEqual(c.errors,[])
 console.log('PASS',device,lang,'equipment, bag, gear, collection',frame,'frames')
}catch(err){
 if(page){await page.screenshot({path:out+'/stop.jpg'}).catch(()=>{});console.log(await page.evaluate(()=>qaGame.ui.areas.map(a=>a.id)).catch(()=>[]))}
 throw err
}finally{await browser.close()}
