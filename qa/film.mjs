/** The prologue: ?film opens it over the home screen, a tap plays it, skip and
 * the end both give the game back. A new player sees it once on the way into the
 * world; nobody else downloads any of it unasked. */
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {playable,billing,debut} from '../src/core.js'
import {prologue} from '../src/films/prologue.js'
let end=0;for(const s of prologue.shots){assert.ok(s.at<=end+.02||prologue.captions.some(c=>c.at<end+.4&&c.at+c.len>s.at-.4),'a black screen without words before '+s.at);end=Math.max(end,s.at+s.len)}
assert.ok(Math.abs(end-prologue.length)<.05&&prologue.length<50)
// The last picture holds every friend of the first version, and 阿芯, in full, 龙骁 in the middle, 黎晓 and 温雪 beside him.
{const w=prologue.shots.at(-1).panels.map(p=>({id:p.art,box:p.slide(1,1).box})),n=w.length,mid=n>>1
 assert.equal(n,debut.length+1);assert.ok(debut.every(d=>w.some(p=>p.id==='hero'+d)));assert.equal(w[mid].id,'hero1');assert.deepEqual([w[mid-1].id,w[mid+1].id].sort(),['hero8','hero9']);assert.deepEqual(billing.slice(0,3),[1,9,8]);assert.equal(new Set(billing).size,playable.length)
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
 // A new player's first step into the world: the prologue starts by itself,
 // once; afterwards it waits behind its button on the title screen.
 page=await open('')
 const tap=async id=>{
  await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:15000})
  const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
  await page.touchscreen.tap(x,y);await page.waitForTimeout(300)
 }
 const shut=()=>page.waitForSelector('#veil',{state:'hidden'}),create=async name=>{await tap('create');await tap('enter');await page.fill('#hero-name',name);await page.tap('#accept');await shut();await page.waitForFunction(()=>qaGame.ui.screen==='roster')}
 await tap('venture');await page.tap('#acct-new');await page.fill('#acct-name','序章测试');await page.fill('#acct-pass','test123456');await page.tap('#accept');await shut()
 if(process.argv[3]){await page.waitForTimeout(500);await page.screenshot({path:process.argv[3]})}
 await tap('venture');await create('初见')
 await tap('row0');await page.locator('.cinema').waitFor({timeout:8000})
 await page.waitForFunction(()=>document.querySelector('.cinema')&&!document.querySelector('.cinema p'),null,{timeout:30000})
 assert.equal(await page.locator('.cinema .begin').count(),0,'plays without another tap')
 assert.equal(await page.evaluate(()=>qaGame.ui.screen),'roster','the world waits until the film is over')
 await page.locator('.cinema .skip').tap()
 await page.waitForFunction(()=>qaGame.ui.screen==='play',null,{timeout:45000})
 assert.deepEqual(await page.evaluate(()=>[qaGame.film,qaGame.watching,qaGame.bells.active]),['skipped',false,true])
 // Not again: not after a reload with the same character, still level 1.
 await page.reload();await tap('venture');await page.waitForFunction(()=>qaGame.ui.screen==='roster');await tap('newsOk')
 await tap('row0');await page.waitForFunction(()=>qaGame.ui.screen==='play',null,{timeout:45000});assert.equal(await page.locator('.cinema').count(),0)
 // On another phone, someone with a second character is no newcomer either.
 assert.deepEqual(await page.evaluate(()=>{const g=qaGame,key='longge.chimes.v3.prologue',was=localStorage.getItem(key),r=g.roster;localStorage.removeItem(key)
  const row=(lv,n)=>{g.roster=Array(n).fill({lv});return g.fresh({lv})},all=[row(1,1),row(2,1),row(1,2)];localStorage.setItem(key,was);g.roster=r;return all}),[true,false,false])
 await page.reload();await tap('prologue');await page.locator('.cinema .skip').tap();await page.waitForFunction(()=>qaGame.film==='skipped'&&!qaGame.watching);assert.equal(await page.evaluate(()=>qaGame.ui.screen),'home')
 // If the paintings cannot be downloaded, the game simply goes on.
 await page.route('**/public/deep*',r=>r.abort());await tap('prologue');await page.waitForFunction(()=>qaGame.film==='failed'&&!qaGame.watching,null,{timeout:20000});assert.equal(await page.locator('.cinema').count(),0)
 await page.context().close()
 assert.deepEqual(errors,[]);console.log('PASS prologue: opens, plays, skips, and stays out of the way')
}finally{await browser.close();await host.close()}
