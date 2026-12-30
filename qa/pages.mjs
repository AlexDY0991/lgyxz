/** Every phone page at three screen sizes: controls on screen, big enough for
 * a thumb and clear of each other; the menu leads where it says.
 *   node qa/pages.mjs [--shots dir] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {makeItem} from '../src/gear.js'

const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
const profile=geared(13,14,2,3),mk=(rank,slot,set=-1)=>({...makeItem(rank,slot,8,()=>.5,set,13),uid:900+slot})
Object.assign(profile,{name:'银铃',gold:2600,dust:80,stone:9,forgeStone:4})
const setup="window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(profile)+"))"
const browser=await launch()
const one=async(name,width,height,safe)=>{
 const c=await execGame(browser,pathToFileURL(path.resolve('build/龙哥英雄传-直接游玩.html')).href+'?qa',width,height,setup+(safe?";addEventListener('DOMContentLoaded',()=>document.body.style.cssText='padding-left:"+safe+"px;padding-right:"+safe+"px')":'')),{page}=c
 const tap=async id=>{
  await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:6000})
  const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
  await page.mouse.click(x,y);await page.waitForTimeout(90)
 }
 const check=async label=>{
  await page.waitForTimeout(110)
  if(dir){await page.waitForTimeout(350);await page.screenshot({path:path.join(dir,name+'-'+label+'.png')})}
  const bad=await page.evaluate(([w,h,safe])=>{
   const v=qaGame.ui,k=v.scale,list=v.areas.map(a=>({id:a.id,x:a.x*k,y:a.y*k,w:a.w*k,h:a.h*k})),out=[]
   if(list.length<2)out.push('nothing to press')
   for(const [i,a] of list.entries()){
    if(a.x<safe-1||a.y<-1||a.x+a.w>w-safe+1||a.y+a.h>h+1)out.push(a.id+' is off screen')
    if(Math.min(a.w,a.h)<26)out.push(a.id+' is small: '+Math.min(a.w,a.h).toFixed(1))
    for(const b of list.slice(i+1)){
     const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)
     if(ox>4&&oy>4)out.push(a.id+' covers '+b.id)
    }
   }
   return out
  },[width,height,safe])
  assert.deepEqual(bad,[],name+' '+label)
 }
 const open=async id=>{await page.evaluate(id=>{qaGame.ui.close();qaGame.ui.open(id)},id)}
 const panel=()=>page.evaluate(()=>qaGame.ui.panel)
 await tap('venture');await tap('row0');await page.waitForFunction(()=>qaGame.ui.inGame&&qaGame.engine)
 // Only the pages are looked at: the scene behind them need not be drawn.
 await page.evaluate(()=>{qaGame.engine.draw=()=>{}})
 // The menu and where its tiles lead.
 for(const [id,to] of [['sheet','sheet'],['bag','bag'],['skills','skills'],['smith','bag'],['map','map'],['group','party'],['arena','arena'],['quests','quests'],['help','codex'],['pref','settings']]){
  await open('camp');if(id==='sheet')await check('menu')
  await tap(id);assert.equal(await panel(),to,id)
  if(id==='smith')assert.equal(await page.evaluate(()=>qaGame.ui.armory.tab),3)
 }
 await check('settings')
 const rings=()=>page.evaluate(()=>!!qaGame.settings.ring),was=await rings()
 await tap('setring'+(was?0:1));assert.equal(await rings(),!was);await tap('setring'+(was?1:0));assert.equal(await rings(),was)
 // Every page of the handbook.
 await open('codex')
 for(let i=0;i<7;i++){await tap('codex'+i);await check('codex'+i)}
 await tap('codex3');for(let i=0;i<4;i++){if(!await page.evaluate(id=>qaGame.ui.areas.some(a=>a.id===id),'boss'+i))await tap('bossNext');await tap('boss'+i);await check('boss'+i)}
 await tap('codex5');for(let i=0;i<11;i++)await tap('rule'+i)
 // Vendors and the forge.
 await open('merchant');await check('medicine');await tap('equipmentShop');await check('shop');await tap('tier1');await check('shop2');await tap('toCard');await check('card')
 await open('shop');await check('cloth')
 // Cape colours are retired: the stall sells fireworks and nothing else.
 assert.deepEqual(await page.evaluate(()=>qaGame.ui.areas.filter(a=>/^cloth/.test(a.id)).map(a=>a.id)),[])
 assert.ok(await page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='sparks')))
 await open('skills');for(let i=0;i<3;i++){await tap('skillTab'+i);await check('skills'+i)}
 await open('bag');await tap('armory3');await check('forge');await tap('forgeTab1');await check('wash')
 // Dungeon spoils and sharing them out, laid over the live frame.
 await page.evaluate(({robe,blade,boots})=>{
  const u=qaGame.ui,draw=u.draw,send=qaGame.send;window.mock={};window.votes=[]
  qaGame.send=function(m){if(m.op==='lootVote')votes.push(m.choice);else return send.call(this,m)}
  u.draw=function(t){
   const f=this.frame
   if(mock.roll)Object.assign(f,{rolls:[{id:7,item:robe,left:17,count:1,total:4}],lootResult:{line:'远山 掷出 87 点',details:'银铃 42'}})
   f.rewards={idx:0,cuts:{n:213,best:64},rel:boots,prize:blade,first:true,seconds:372,xp:6000,gold:80,dust:4,stone:2,forgeStone:1}
   return draw.call(this,t)
  }
 },{robe:mk(3,2),blade:mk(4,0),boots:mk(4,4,1)})
 await open('victory');await check('spoils')
 await page.evaluate(()=>{qaGame.ui.close();mock.roll=1});await tap('need7')
 assert.deepEqual(await page.evaluate(()=>votes),['need'])
 if(dir)await page.screenshot({path:path.join(dir,name+'-roll.png')})
 assert.equal(c.errors.length,0,String(c.errors))
 await c.ctx.close()
}
try{
 // A phone with a notch, a small one and a tablet.
 await Promise.all([['notch',852,393,59],['small',667,375,0],['pad',1024,768,0]].map(s=>one(...s)))
 console.log('PASS phone pages: menu, handbook, vendors, skills, forge, settings, spoils and rolls on three screens')
}finally{await browser.close()}
