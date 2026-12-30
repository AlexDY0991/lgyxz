/** 星矿深井 on a real screen, offline with ?isles: arriving, in the dark, by a
 * lamp and in its fight.  node qa/depths-shot.mjs out-folder phone|desk [zh|en] */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {geared} from './runs.mjs'
import {WHOLE} from '../src/tales/list.js'
const [out='build/depths',kind='phone',lang='zh']=process.argv.slice(2),phone=kind==='phone'
fs.mkdirSync(out,{recursive:true})
const p=geared(+process.env.HERO||9,24,3,5,9);p.name=lang==='en'?'Aurelia':'晨露';p.card=Date.now()+1e9
p.tasks=[...new Set([...(p.tasks||[]),...WHOLE.map(t=>'tale.'+t.id)])]
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch(),errors=[]
try{
 const ctx=await browser.newContext(phone?{viewport:{width:852,height:393},deviceScaleFactor:Number(process.env.SHARP)||1,isMobile:true,hasTouch:true}:{viewport:{width:1440,height:810},deviceScaleFactor:Number(process.env.SHARP)||1})
 await ctx.addInitScript(`${phone?'window.LONGGE_MOBILE=true;':''}localStorage.setItem('longge.chimes.v3.lang','"${lang}"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high',hints:false}));localStorage.setItem('longge.chimes.v3.hero0',${JSON.stringify(JSON.stringify(p))})`)
 const page=await ctx.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack))
 await page.goto(host.url+'/?qa&isles&xmas=0')
 await page.waitForFunction(()=>window.qaGame?.ui&&qaGame.ui.screen!=='loading')
 await page.evaluate(()=>{qaGame.shown=true;qaGame.enter(0)})
 await page.waitForFunction(()=>qaGame.world&&qaGame.actor&&qaGame.ui.screen==='play'&&!qaGame.loading)
 const shot=async n=>{await page.screenshot({path:`${out}/${kind}-${lang}-${n}.jpg`,type:'jpeg',quality:92})}
 const go=(x,y,z=71)=>page.evaluate(([x,y,z])=>{const a=qaGame,w=a.world,p=a.actor;if(p.scene.z.id!==z)w.travel(p,z);p.route=null;p.x=x;p.y=y;p.hp=p.mhp},[x,y,z])
 const ready=async()=>{await page.waitForFunction(()=>!qaGame.loading);await page.waitForTimeout(2600);await page.evaluate(()=>{if(qaGame.ui.panel)qaGame.ui.close()})}
 // Waits for the pick of a chime mark, which stops time, and makes it.
 const calm=async()=>{await page.waitForTimeout(700);for(let i=0;i<3;i++){await page.evaluate(()=>qaGame.send({op:'mark',i:0}));await page.waitForTimeout(400)}}
 const only=(process.env.ONLY||'mouth,in,dark,lamp,fight,gallery,well').split(',')
 if(only.includes('mouth')){await go(3110,2045,40);await ready();await shot('mouth')}
 await go(300,935);await ready();if(only.includes('in'))await shot('in')
 if(only.includes('dark')){await go(655,700);await page.waitForTimeout(700);await shot('dark')}
 if(only.includes('lamp')||only.includes('fight')){
  await go(690,740);await page.evaluate(()=>qaGame.send({op:'use',id:'lamp4'}));await page.waitForTimeout(2500);await shot('lamp')
  for(let i=0;i<6;i++){
   await page.evaluate(i=>{const a=qaGame,p=a.actor;p.hp=p.mhp;const q=p.scene.mobs.filter(v=>v.drawn&&!v.dead)[0]||p.scene.mobs.filter(v=>!v.dead).sort((u,v)=>Math.hypot(u.x-p.x,u.y-p.y)-Math.hypot(v.x-p.x,v.y-p.y))[0];if(q){a.send({op:'go',id:q.id,x:q.x,y:q.y});a.send({op:'cast',i:i%3,x:q.x,y:q.y})}},i)
   await page.waitForTimeout(1300);if(i>1)await shot('fight'+i)
  }
 }
 if(only.includes('gallery')){await go(1090,190);await calm();await page.evaluate(()=>qaGame.send({op:'use',id:'lamp8'}));await page.waitForTimeout(1800);await shot('gallery')}
 if(only.includes('well')){await go(1370,690);await calm();await page.evaluate(()=>qaGame.send({op:'use',id:'lamp6'}));await page.waitForTimeout(1800);await shot('well')}
 if(only.includes('map')){await page.evaluate(()=>qaGame.ui.open?.('map'));await page.waitForTimeout(900);await shot('map')}
 console.log('fps',await page.evaluate(()=>Math.round(qaGame.fps||0)))
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close?.()}
