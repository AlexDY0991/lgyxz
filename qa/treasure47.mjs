// Run after building the offline game. Use real mouse events and the game's controls.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {addItem,touch} from '../src/loot.js'
import {seedRng} from '../src/core.js'
const [out='build/treasure',device='pc',lang='zh']=process.argv.slice(2),phone=device==='phone',frames=process.env.REEL
mkdirSync(out,{recursive:true})
if(frames)mkdirSync(frames,{recursive:true})
const browser=await launch()
let page,frame=0
try{
 const p=geared(12,20,4,6,5),rng=seedRng(27)
 Object.assign(p,{name:lang==='zh'?'裴燃':'Blaze',gold:17380,bless:14,soul:5,stone:9,ore1:18,pos:{zone:8,x:450,y:350}})
 const [blade]=[0,2,1,4,3,5,6].map((s,i)=>addItem(p,i<2?4:2+i%3,s,-1,rng,15))
 touch(p)
 const setup="window.LONGGE_MOBILE="+phone+";"+Object.entries({hero0:p,lang,config:{quality:'low',sound:false,hints:false}}).map(([k,v])=>'localStorage.setItem("longge.chimes.v3.'+k+'",JSON.stringify('+JSON.stringify(v)+'))').join(';')
 const c=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',phone?Number(process.env.WIDTH)||852:1440,phone?393:810,setup)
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
 if(!phone) {
  await page.mouse.move(...await point(target))
  await snap('hover')
 }
 await click(target)
 await ready('inspectGear')
 await ready('inspectCurrent')
 await snap('card')
 await click('gearImpact')
 await snap('impact')
 assert.equal(await page.evaluate(()=>qaGame.ui.armory.breakdown),blade.uid)
 await click('gearImpact')
 for(const id of ['inspectCurrent','inspectGear']){
  await click(id)
  await ready('backGear')
  assert.equal(await page.evaluate(()=>qaGame.ui.gearFocus.item.uid),id==='inspectGear'?blade.uid:p.equip[0])
  if(id==='inspectGear')await snap('inspect')
  await click('backGear')
  await ready('inspectGear')
 }
 assert.equal(await page.evaluate(()=>qaGame.actor.data.equip[0]),p.equip[0])
 await click('equip')
 await page.waitForFunction(id=>qaGame.actor.data.equip[0]===id,blade.uid)
 await click('showStats')
 await page.mouse.move(24,47)
 await snap('equipped')
 // Freeze only the age of two sample drops for repeatable frames on slow GPUs.
 await page.evaluate(([gold,purple])=>{
  const a=qaGame,v=a.ui,p=a.actor
  v.close();v.notes=[];v.startTime=-10;a.engine.draw=()=>{}
  const draw=v.draw.bind(v)
  a.settings.motion=true
  const loot=[purple,gold].map((item,i)=>({
   id:'fixture'+i,origin:{x:p.x,y:p.y-25},x:p.x+(i?62:-87),y:p.y-32,item,left:270
  }))
  v.draw=function(t){
   const f=v.frame
   v.frame={...f,drops:loot.map(d=>({...d,start:f.t-v.dropAge}))}
   draw(t)
   v.frame=f
  }
  v.dropAge=.63
 },[blade,p.bag.find(t=>t.rank===3)])
 await wait(650)
 await ready('fixture1')
 await snap('drop')
 await page.evaluate(()=>qaGame.ui.dropAge=2)
 await snap('rest')
 await page.evaluate(()=>{qaGame.settings.motion=false;qaGame.ui.dropAge=.63})
 await snap('quiet')
 assert.deepEqual(c.errors,[])
 console.log('PASS',device,lang,'comparison, both lenses, equip, drop and reduced motion')
}finally{await browser.close()}
