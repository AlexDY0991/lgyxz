/** The golden visitor and the treasure map on a real screen, offline.
 *   node qa/wilds-shot.mjs out-folder phone|desk zh|en   (ZONE= the field) */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {geared} from './runs.mjs'
import '../src/lands.js'
import {siteOf} from '../src/quests.js'
import {WHOLE} from '../src/tales/list.js'
const [out='build/depths',kind='phone',lang='zh']=process.argv.slice(2),phone=kind==='phone',sharp=Number(process.env.SHARP)||1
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
 const shot=n=>page.screenshot({path:`${out}/${kind}-${lang}-${n}.jpg`,type:'jpeg',quality:92})
 const go=(z,at)=>page.evaluate(([z,at])=>{const w=qaGame.world,p=qaGame.actor;if(p.scene.z.id!==z)w.travel(p,z);const o=at||p.scene.guest,q=p.scene.grid.nearest(o.x+70,o.y+20);p.route=null;p.x=q.x;p.y=q.y;p.mhp=p.hp=1e6},[z,at])
 const calm=()=>page.evaluate(()=>{if(qaGame.ui.panel)qaGame.ui.close();qaGame.actor.hp=1e6})
 // The golden visitor, in its own hour.
 await page.evaluate(()=>{const w=qaGame.world,from=Math.floor(Date.now()/864e5)*864e5+19*36e5+6e4,t=Date.now();w.roads=true;w.now=()=>from+Date.now()-t})
 await go(+process.env.ZONE||52,{x:900,y:900});await page.waitForFunction(()=>!qaGame.loading&&qaGame.actor.scene.guest);await page.waitForTimeout(2500);await calm();await shot('guest-call')
 await go(+process.env.ZONE||52);await page.waitForTimeout(1800);await calm();await shot('guest')
 await page.evaluate(()=>qaGame.ui.open('map'));await page.waitForTimeout(1200);await shot('guest-map');await page.evaluate(()=>qaGame.ui.close())
 await page.evaluate(()=>{const g=qaGame.actor.scene,e=g.mobs.find(m=>m.group==='guest');e.hp=e.mhp*.6});await page.waitForTimeout(700);await shot('guest-flees')
 // A chart: four scraps, then the cross.
 await page.evaluate(()=>{qaGame.actor.data.trial=false;qaGame.world.travel(qaGame.actor,8);qaGame.actor.lastHit=-9;qaGame.actor.data.scrap=4;qaGame.send({op:'gear',action:{op:'chart'}})});await page.waitForTimeout(900)
 const s=siteOf(await page.evaluate(()=>qaGame.actor.data.chart)||'');assert(s,'a chart was pieced together')
 console.log('chart',s.name,s.zone);await go(s.zone,s);await page.waitForFunction(()=>!qaGame.loading);await page.waitForTimeout(3000);await calm();await shot('dig')
 await page.evaluate(()=>{const p=qaGame.actor,w=p.scene.ways.find(w=>w.job&&w.kind==='dig');p.x=w.x+12;p.y=w.y+14;p.hp=1e6});await page.waitForTimeout(1500);await shot('dig-near')
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close?.()}
