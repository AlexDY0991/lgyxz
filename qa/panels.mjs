/** Phone screens at the sizes people hold: the full-screen map and the bag.
 *   node qa/panels.mjs [--shots dir] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {makeItem} from '../src/gear.js'

const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
const profile=geared(13,12,2,3)
Object.assign(profile,{name:'银铃',gold:2600,bless:12})
for(let i=0;i<20;i++)profile.bag.push({...makeItem(i%5,i%7,i%3?8:1,()=>(i*7%10)/10,-1,13),uid:++profile.serial,page:0,lock:i===3})
const setup="window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(profile)+"))"
const browser=await launch()
const phone=async(name,width,height,safe)=>{
 const c=await execGame(browser,pathToFileURL(path.resolve('build/龙哥英雄传-直接游玩.html')).href+'?qa',width,height,setup+(safe?";addEventListener('DOMContentLoaded',()=>document.body.style.setProperty('padding','0 "+safe+"px','important'))":'')),{page}=c
 const session=await c.ctx.newCDPSession(page)
 await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
 const finger=async(type,...points)=>{await session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([id,x,y])=>({id,x,y}))});await page.waitForTimeout(60)}
 const tapAt=async(x,y)=>{await finger('Start',[1,x,y]);await finger('End');await page.waitForTimeout(90)}
 const tap=async id=>{
  await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:6000})
  const [x,y,w,h]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale,a.w*v.scale,a.h*v.scale]},id)
  assert.ok(x>safe&&x<width-safe&&y>0&&y<height,id+' is off screen '+[x|0,y|0])
  assert.ok(Math.min(w,h)>=27,id+' is a small target '+[w|0,h|0])
  await tapAt(x,y)
 }
 const shot=async s=>{if(dir){await page.waitForTimeout(500);await page.screenshot({path:path.join(dir,name+'-'+s+'.png')})}}
 await tap('venture');await tap('row0');await page.waitForFunction(()=>qaGame.ui.inGame)
 await page.waitForTimeout(500)
 return {...c,finger,tap,tapAt,shot,chart:()=>page.evaluate(()=>{const c=qaGame.ui.chart;return {x:c.x,y:c.y,k:c.k,pick:c.pick?.kind,zone:c.zone}})}
}
const one=async(name,width,height,safe)=>{
 const c=await phone(name,width,height,safe),{page,tap,finger,tapAt,shot,chart}=c
 const mx=width*.45,my=height*.6
 await tap('minimap');await shot('map')
 const a=await chart()
 await finger('Start',[1,mx,my]);await finger('Move',[1,mx+60,my-10]);await finger('Move',[1,mx+90,my-60]);await finger('End')
 const b=await chart()
 assert.ok(b.x<a.x-30&&!b.pick,'one finger drags without picking')
 await finger('Start',[1,mx-30,my]);await finger('Start',[1,mx-30,my],[2,mx+30,my])
 await finger('Move',[1,mx-70,my],[2,mx+70,my]);await finger('End')
 const z=await chart();assert.ok(z.k>b.k*1.4&&!z.pick,'two fingers zoom without picking')
 for(let i=0;i<6;i++)await tap('zoomOut')
 await shot('map-far');await tap('locate')
 await tapAt(mx,my);assert.ok((await chart()).pick,'a tap picks')
 await tap('quick1');await shot('map-pick')
 const from=await page.evaluate(()=>[qaGame.frame.me.x,qaGame.frame.me.y])
 await tap('goPick');await page.waitForFunction(()=>qaGame.ui.inGame)
 await page.waitForFunction(([x,y])=>Math.hypot(qaGame.frame.me.x-x,qaGame.frame.me.y-y)>12,from,{timeout:8000})
 await tap('minimap');await tap('regionP2');await shot('map-other');assert.equal((await chart()).zone,5)
 await tap('regionS1');await tap('depart');assert.equal(await page.evaluate(()=>qaGame.ui.panel),'party')
 await tap('close');if(await page.evaluate(()=>qaGame.ui.panel))await tap('close')
 // Bag: pick a better piece, see what changes, wear everything at once.
 await tap('touch-bag');await shot('bag')
 const better=await page.evaluate(()=>{const p=qaGame.ui.profile;return p.bag.find(t=>!p.equip.includes(t.uid)&&t.rank===4&&t.slot===4)?.uid})
 await tap('item'+better);await shot('compare')
 const before=await page.evaluate(()=>qaGame.ui.profile.equip.slice())
 await tap('wearBest');await page.waitForFunction(old=>qaGame.ui.profile.equip.some((u,i)=>u!==old[i]),before)
 assert.ok(await page.evaluate(()=>qaGame.ui.profile.equip.every(Boolean)))
 await page.waitForFunction(()=>!qaGame.ui.areas.some(a=>a.id==='wearBest'));await shot('best')
 await tap('armory0');await shot('hero');await tap('armory3');await shot('forge');await tap('armory2');await shot('bank')
 await tap('close');assert.equal(c.errors.length,0,String(c.errors))
 await c.ctx.close()
}
try{
 // A phone with a notch, a small one and a tablet.
 await Promise.all([['notch',852,393,59],['small',667,375,0],['pad',1024,768,0]].map(s=>one(...s)))
 console.log('PASS map drag, pinch, pick and travel; bag compare and wear best; notch, small phone, tablet')
}finally{await browser.close()}
