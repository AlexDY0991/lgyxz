/** The caves on a real screen, offline with ?isles.
 *   node qa/depths-shot.mjs out-folder phone|desk zh|en 71:450:640 74:760:568 …
 * Each place is map:x:y on the 1500 × 1000 painting; /lamp4 after it uses that
 * point, /tide shows low water, /fight casts for a moment, /map opens the map. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {geared} from './runs.mjs'
import {zones} from '../src/world.js'
import '../src/lands.js'
import {WHOLE} from '../src/tales/list.js'
const [out='build/depths',kind='phone',lang='zh',...places]=process.argv.slice(2),phone=kind==='phone',sharp=Number(process.env.SHARP)||1
if(!places.length)places.push('71:476:660/lamp1')
fs.mkdirSync(out,{recursive:true})
const p=geared(+process.env.HERO||9,+process.env.LEVEL||40,3,5,9);p.name=lang==='en'?'Aurelia':'晨露';p.card=Date.now()+1e9
p.tasks=[...new Set([...(p.tasks||[]),...WHOLE.map(t=>'tale.'+t.id)])]
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch(),errors=[]
try{
 const ctx=await browser.newContext(phone?{viewport:{width:852,height:393},deviceScaleFactor:sharp,isMobile:true,hasTouch:true}:{viewport:{width:1440,height:810},deviceScaleFactor:sharp})
 await ctx.addInitScript(`${phone?'window.LONGGE_MOBILE=true;':''}localStorage.setItem('longge.chimes.v3.lang','"${lang}"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high',hints:false}));localStorage.setItem('longge.chimes.v3.hero0',${JSON.stringify(JSON.stringify(p))})`)
 const page=await ctx.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack))
 await page.goto(host.url+'/?qa&isles&xmas=0')
 await page.waitForFunction(()=>window.qaGame?.ui&&qaGame.ui.screen!=='loading')
 await page.evaluate(()=>{qaGame.shown=true;qaGame.enter(0)})
 await page.waitForFunction(()=>qaGame.world&&qaGame.actor&&qaGame.ui.screen==='play'&&!qaGame.loading)
 for(const place of places){
  const [where,act='']=place.split('/'),[z,x,y]=where.split(':').map(Number),k=zones[z].under?1.8:1
  await page.evaluate(([x,y,z])=>{const a=qaGame,w=a.world,p=a.actor;if(p.scene.z.id!==z)w.travel(p,z);const q=p.scene.grid.nearest(x,y);p.route=null;p.x=q.x;p.y=q.y;p.mhp=p.hp=1e6},[x*k,y*k,z])
  await page.waitForFunction(()=>!qaGame.loading);await page.waitForTimeout(3200)
  await page.evaluate(()=>{if(qaGame.ui.panel)qaGame.ui.close();if(qaGame.actor.scene.marks||qaGame.frame.marks?.offer)qaGame.send({op:'mark',i:0})});await page.waitForTimeout(700)
  if(act==='tide'){await page.evaluate(()=>{const g=qaGame.actor.scene;g.t+=200;while((g.t+95)%185<121)g.t+=1});await page.waitForTimeout(1200)}
  else if(act==='fight')for(let i=0;i<4;i++){await page.evaluate(i=>{const a=qaGame,p=a.actor;p.hp=p.mhp=1e6;const q=p.scene.mobs.filter(v=>!v.dead).sort((u,v)=>Math.hypot(u.x-p.x,u.y-p.y)-Math.hypot(v.x-p.x,v.y-p.y))[0];if(q){a.send({op:'go',id:q.id,x:q.x,y:q.y});a.send({op:'cast',i:i%3,x:q.x,y:q.y})}},i);await page.waitForTimeout(900)}
  else if(act==='map'){await page.evaluate(()=>qaGame.ui.open('map'));await page.waitForTimeout(900)}
  else if(act){await page.evaluate(id=>qaGame.send({op:'use',id}),act);await page.waitForTimeout(2600)}
  await page.screenshot({path:`${out}/${kind}-${lang}-${place.replace(/\W/g,'_')}.jpg`,type:'jpeg',quality:92})
  console.log(place,'fps',await page.evaluate(()=>Math.round(qaGame.fps||0)))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close?.()}
