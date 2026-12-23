/** The prologue: ?film opens it over the home screen, a tap plays it, skip and
 * the end both give the game back; without ?film nothing of it is fetched. */
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {playable,billing} from '../src/core.js'
import {prologue} from '../src/films/prologue.js'
let end=0;for(const s of prologue.shots){assert.ok(s.at<=end+.02||prologue.captions.some(c=>c.at<end+.4&&c.at+c.len>s.at-.4),'a black screen without words before '+s.at);end=Math.max(end,s.at+s.len)}
assert.ok(Math.abs(end-prologue.length)<.05&&prologue.length<50)
// The last picture holds every friend in full, 龙哥 in the middle, 茉莉 and 大柒 beside him.
{const w=prologue.shots.at(-1).panels.map(p=>({id:p.art,box:p.slide(1,1).box})),n=w.length,mid=n>>1
 assert.equal(n,playable.length);assert.equal(w[mid].id,'hero1');assert.deepEqual([w[mid-1].id,w[mid+1].id].sort(),['hero8','hero9']);assert.deepEqual(billing.slice(0,3),[1,9,8]);assert.equal(new Set(billing).size,playable.length)
 for(const p of w)assert.ok(p.box[0]>=0&&p.box[1]<=1&&p.box[1]-p.box[0]>.07,p.id);assert.ok(Math.abs((w[mid].box[0]+w[mid].box[1])/2-.5)<.01)}
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch()
try{
 const errors=[],fetched=[],open=async q=>{
  const ctx=await browser.newContext({viewport:{width:852,height:393},isMobile:true,hasTouch:true}),page=await ctx.newPage()
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>fetched.push(new URL(r.url()).pathname))
  await page.goto(host.url+'/?qa'+q);await page.waitForFunction(()=>window.qaGame?.ui.areas.some(a=>a.id==='venture'),null,{timeout:20000});return page
 }
 let page=await open('');assert.equal(await page.locator('.cinema').count(),0);assert.ok(!fetched.some(f=>f.includes('/deep')||f.includes('/film/')||f.includes('film1')));await page.context().close()
 page=await open('&film');await page.locator('.cinema .begin').waitFor({timeout:30000});await page.locator('.cinema .begin').tap()
 await page.waitForTimeout(3500)
 const lit=await page.evaluate(()=>{const c=document.querySelectorAll('.film-layer')[0],g=c.getContext('webgl2');return [c.width,g.getError()]})
 assert.ok(lit[0]>300&&lit[1]===0);if(process.argv[2])await page.screenshot({path:process.argv[2]})
 assert.ok(await page.evaluate(()=>+getComputedStyle(document.querySelector('.cinema .skip')).opacity)>=.5,'the way out is always in sight')
 await page.locator('.cinema').tap({position:{x:200,y:200}});await page.locator('.cinema .skip').tap()
 await page.waitForFunction(()=>qaGame.film==='skipped');assert.equal(await page.locator('.cinema').count(),0)
 const [x,y]=await page.evaluate(()=>{const v=qaGame.ui,a=v.areas.find(a=>a.id==='venture');return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]})
 await page.touchscreen.tap(x,y);await page.waitForFunction(()=>!document.querySelector('#veil').hidden,null,{timeout:8000})
 // Every moving shot has its file, served as video, and a painting to fall back on.
 for(const c of prologue.shots.filter(s=>s.clip)){
  assert.ok(c.art&&fetched.includes('/public/film/'+c.clip+'.mp4'),c.clip)
  const r=await fetch(host.url+'/public/film/'+c.clip+'.mp4');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'video/mp4');assert.ok((await r.arrayBuffer()).byteLength<2.6e6)
 }
 assert.deepEqual(errors,[]);console.log('PASS prologue: opens, plays, skips, and stays out of the way')
}finally{await browser.close();await host.close()}
