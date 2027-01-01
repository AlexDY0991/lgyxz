/** One story on a real screen, played by the simple hand of tale-hand.mjs, a
 * picture every few seconds: to look at, not a check.
 *   node qa/tale-shot.mjs out-folder story zh|en   (EVERY= seconds) */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
const [out='build/tale',id='unclaimed',lang='zh']=process.argv.slice(2),every=+process.env.EVERY||3
fs.mkdirSync(out,{recursive:true})
const code=(await build({stdin:{resolveDir:'qa',contents:"import {hand} from './tale-hand.mjs';globalThis.taleHand=hand"},bundle:true,format:'iife',write:false,charset:'utf8'})).outputFiles[0].text
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch(),errors=[]
try{
 const ctx=await browser.newContext({viewport:{width:852,height:393},isMobile:true,hasTouch:true})
 await ctx.addInitScript(`window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.lang','"${lang}"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high',hints:false}))`)
 await ctx.addInitScript(code);const page=await ctx.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(/error|warn/.test(m.type()))console.error(m.text().slice(0,300))})
 await page.goto(host.url+'/?qa&as='+(process.env.HERO||1));await page.waitForFunction(()=>window.qaGame?.ui&&qaGame.ui.screen!=='loading')
 await page.evaluate(id=>{return qaGame.story(id,{hero:+new URLSearchParams(location.search).get('as')||1,name:'龙骁'})},id)
 await page.waitForFunction(()=>qaGame.episode&&!qaGame.loading,null,{timeout:15000});await page.waitForTimeout(4000)
 // The world ticks without waiting for each picture to be painted.
 for(let i=0;i<50;i++){
  const over=await page.evaluate(async every=>{
   const a=qaGame,e=a.episode;let n=window.stepNo||0
   for(let i=0;i<every*30&&!e.ending;i++){n++;if(e.lines){if(n%45===0)e.advance()}else taleHand(e,n);e.tick();e.flush()}
   window.stepNo=n;a.receive(e.snapshot(e.actor,true));for(let i=0;a.loading&&i<200;i++)await new Promise(r=>setTimeout(r,50));return !!e.ending
  },every)
  await page.waitForTimeout(over?2500:450);await page.screenshot({path:`${out}/${id}-${lang}-${String(i).padStart(2,'0')}.jpg`,type:'jpeg',quality:80});if(over)break
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close?.()}
