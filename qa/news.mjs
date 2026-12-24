/** 公告: the file is sound, an event leaves on its day, the board opens once
 * when an account signs in, can be put away for the day and reopened by hand,
 * and never interrupts somebody making a first character.
 * node qa/news.mjs [folder for pictures] */
import {strict as assert} from 'node:assert'
import {readFileSync,existsSync} from 'node:fs'
import {chromium} from 'playwright'
import {startHost} from '../server.mjs'
import {current,today} from '../src/ui/news.js'

const {items}=JSON.parse(readFileSync('public/news.json','utf8')),day=/^\d{4}-\d\d-\d\d$/
assert.equal(new Set(items.map(n=>n.id)).size,items.length)
for(const n of items){
 assert(n.id&&n.title&&n.text&&['活动','更新'].includes(n.kind),n.id)
 for(const d of [n.from,n.until])assert(!d||day.test(d),n.id+' '+d)
 if(n.image)assert(existsSync('public/'+n.image+'.webp'),n.image)
}
assert.equal(today(Date.parse('2026-12-30T23:59:00+08:00')),'2026-12-30');assert.equal(today(Date.parse('2026-12-31T00:00:00+08:00')),'2026-12-31')
const has=d=>current(items,d).some(n=>n.id==='winter2026')
assert.deepEqual(['2026-12-22','2026-12-23','2026-12-30','2026-12-31'].map(has),[false,true,true,false])
assert.deepEqual(current(null),[])

const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await chromium.launch({executablePath:process.env.BROWSER_BIN||undefined,args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const errors=[],out=process.argv[2]
 const open=async(ctx)=>{
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message))
  await page.goto(host.url+'/?qa');await page.waitForFunction(()=>window.qaGame?.ui.areas.some(a=>a.id==='venture'),null,{timeout:20000});return page
 }
 const run=async(name,opts)=>{
  const ctx=await browser.newContext(opts);let page=await open(ctx)
  const at=id=>page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
  const tap=async id=>{await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:15000});await page.mouse.click(...await at(id));await page.waitForTimeout(250)}
  const panel=()=>page.evaluate(()=>qaGame.ui.panel),shut=()=>page.waitForSelector('#veil',{state:'hidden',timeout:12000}).catch(async e=>{throw new Error(name+' '+await page.textContent('#dialog')+' '+e.message)})
  await tap('venture');if(opts.isMobile)await page.click('#acct-new');await page.fill('#acct-name',name);await page.fill('#acct-pass','test123456');await page.click(opts.isMobile?'#accept':'#acct-new');await shut()
  await tap('venture');await tap('create');await tap('enter');await page.fill('#hero-name',name.slice(-2)+'甲');await page.click('#accept');await shut();await page.waitForTimeout(500)
  assert.equal(await panel(),'','a first character is not interrupted')
  // The next visit.
  await page.close();page=await open(ctx);await tap('venture')
  await page.waitForFunction(()=>qaGame.ui.panel==='news',null,{timeout:8000})
  // Every notice in the list ends above the tick box, and a finger can hit it.
  const low=await page.evaluate(()=>{const v=qaGame.ui,rows=v.areas.filter(a=>/^news\d$/.test(a.id)),foot=v.areas.find(a=>a.id==='newsQuiet').y
   return {n:rows.length,over:rows.filter(a=>a.y+a.h>foot).length,h:Math.min(...rows.map(a=>a.h*v.scale))}})
  assert.ok(low.n===Math.min(5,await page.evaluate(()=>qaGame.ui.newsList.length))&&!low.over&&low.h>40,name+' notice list '+JSON.stringify(low))
  if(out){await page.waitForTimeout(900);await page.screenshot({path:out+'/news-'+name+'.png'});if(await page.evaluate(()=>qaGame.ui.newsList.length>1)){await tap('news1');await page.screenshot({path:out+'/news-'+name+'2.png'})}}
  await tap('newsOk');assert.equal(await panel(),'')
  // Back and forth in one visit: once is enough.
  await page.evaluate(()=>qaGame.home());await tap('venture');await page.waitForFunction(()=>qaGame.ui.screen==='roster');await page.waitForTimeout(600);assert.equal(await panel(),'')
  await tap('news');await page.waitForFunction(()=>qaGame.ui.panel==='news');await tap('newsQuiet');await tap('newsOk')
  await page.close();page=await open(ctx)
  if(out)await page.screenshot({path:out+'/news-'+name+'3.png'})
  await tap('venture');await page.waitForFunction(()=>qaGame.ui.screen==='roster');await page.waitForTimeout(700);assert.equal(await panel(),'','put away for the day')
  if(out)await page.screenshot({path:out+'/news-'+name+'4.png'})
  // Something new was added, or the day turned: it speaks up again.
  await page.evaluate(()=>localStorage.setItem('longge.news',localStorage.getItem('longge.news').slice(0,10)+' old'));await page.reload();await page.waitForFunction(()=>window.qaGame?.ui.areas.some(a=>a.id==='venture'))
  await tap('venture');await page.waitForFunction(()=>qaGame.ui.panel==='news',null,{timeout:8000})
  await ctx.close()
 }
 await Promise.all([run('公告手机',{viewport:{width:852,height:393},deviceScaleFactor:out?2:1,isMobile:true,hasTouch:true}),run('公告电脑',{viewport:{width:1280,height:760}})])
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close?.()}
console.log('PASS news: file, dates, once per sign-in, put away, reopened, first character left alone')
