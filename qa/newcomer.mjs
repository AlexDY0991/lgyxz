/** Walks the first minutes the way a new player does, on a phone, against a
 * real server: sign up, make a hero, the prologue, chapter one, the port. A
 * simple hand plays; a picture is taken whenever the screen says something new.
 *   LANGUAGE=en node qa/newcomer.mjs out-folder [hero] [seconds] */
import {build} from 'esbuild'
import fs from 'node:fs'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
const out=process.argv[2]||'build/newcomer',hero=Number(process.argv[3])||1,seconds=Number(process.argv[4])||50,en=process.env.LANGUAGE!=='zh'
fs.mkdirSync(out,{recursive:true})
const hands=(await build({entryPoints:['qa/tale-hand.mjs'],bundle:true,format:'iife',globalName:'QA_HAND',write:false,logLevel:'silent'})).outputFiles[0].text
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch(),errors=[]
try{
 const ctx=await browser.newContext({viewport:process.env.VIEW?{width:956,height:440}:{width:852,height:393},deviceScaleFactor:Number(process.env.SHARP)||1.5,isMobile:true,hasTouch:true,locale:en?'en-US':'zh-CN'})
 await ctx.addInitScript(`window.LONGGE_MOBILE=true;if(self===top){localStorage.setItem('longge.chimes.v3.lang','"${en?'en':'zh'}"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'${process.env.QUALITY||'low'}'}))}`)
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message))
 await page.goto(host.url+'/?qa')
 let n=0;const began=Date.now(),shot=async name=>{const png=process.env.VIEW,f=String(++n).padStart(2,'0')+'-'+name+(png?'.png':'.jpg');await page.screenshot({path:out+'/'+f,...png?{}:{type:'jpeg',quality:88}});console.log(((Date.now()-began)/1000).toFixed(0)+'s',f)}
 const tap=async id=>{await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:20000});const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id);await page.touchscreen.tap(x,y);await page.waitForTimeout(450)}
 const shut=()=>page.waitForSelector('#veil',{state:'hidden'})
 await page.waitForFunction(()=>window.qaGame?.ui.areas.some(a=>a.id==='venture'));await page.waitForTimeout(800);await shot('title')
 await tap('venture');await page.tap('#acct-new');await page.waitForTimeout(300);await shot('signup')
 await page.fill('#acct-name','newcomer');await page.fill('#acct-pass','test123456');await page.tap('#accept');await shut();await page.waitForTimeout(500)
 await shot('after-signup');await tap('venture');await shot('roster');await tap('create');await page.waitForTimeout(700);await shot('choose')
 if(hero>1)await tap('pick'+hero);await tap('enter');await page.fill('#hero-name',en?'Rowan':'阿远');await shot('name');await page.tap('#accept');await shut();await page.waitForTimeout(500);await tap('row0')
 const film=page.locator('.cinema');if(await film.waitFor({timeout:6000}).then(()=>1,()=>0)){await page.waitForTimeout(2500);await shot('film');await page.locator('.cinema .skip').tap()}
 await page.waitForFunction(()=>qaGame.ui.screen==='play',null,{timeout:40000})
 await page.evaluate(hands+';globalThis.QA_HAND=QA_HAND')
 await page.evaluate(()=>{let n=0,seen='';window.fresh=0;setInterval(()=>{const e=qaGame.episode;n++
  if(e&&!qaGame.loading){try{QA_HAND.hand(e,n)}catch(x){window.handed=String(x)}}
  else{const f=qaGame.frame,me=f?.me;if(me&&!qaGame.loading&&n%16===0){const v=f.units.filter(u=>u.foe&&!u.dead).sort((a,b)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(b.x-me.x,b.y-me.y))[0]
   if(v&&Math.hypot(v.x-me.x,v.y-me.y)<150){qaGame.send({op:'go',id:v.id,x:v.x,y:v.y});qaGame.send({op:'cast',i:(n>>4)%4,x:v.x,y:v.y})}
   else if(f.objective?.x)qaGame.send({op:'go',x:f.objective.x,y:f.objective.y})}}
  const now=[e?.info?.id,e?.goalNow?.title||qaGame.frame?.objective?.title,qaGame.ui.panel,qaGame.frame?.zone,e?.lines?'talk':'',qaGame.loading?'load':''].join('|');if(now!==seen){seen=now;window.fresh++;window.nowAt=now}},33)})
 let last=0,gap=Date.now()
 while(Date.now()-began<seconds*1000){
  await page.waitForTimeout(350)
  const [f,now]=await page.evaluate(()=>[window.fresh,window.nowAt])
  if(process.env.TALK&&/talk/.test(now||'')){await page.evaluate(()=>{const e=qaGame.episode;QA_HAND.hand=()=>{}});for(let i=0;i<Number(process.env.TALK);i++){await page.waitForTimeout(4200);await shot('talk');await page.evaluate(()=>qaGame.episode.advance())}break}
  if(f!==last&&Date.now()-gap>1200||Date.now()-gap>6000){last=f;gap=Date.now();await page.waitForTimeout(500);console.log('   ',now);await shot('play')}
 }
 console.log('level',await page.evaluate(()=>qaGame.frame?.me?.stat?.lv??qaGame.ui.profile?.xp),await page.evaluate(()=>[window.handed,[...(globalThis.TONGUE?.missed||[])]]))
}finally{await browser.close();await host.close()}
console.log(errors.length?errors:'no page errors')
