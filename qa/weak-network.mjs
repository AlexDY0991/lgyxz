/** Online startup and traffic regressions. Run after node build.mjs --fast. */
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {startHost} from '../server.mjs'
import {Guest} from './rooms.mjs'
import {launch,execGame,enterOnline} from './browser.mjs'

const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
const guest=new Guest(host.url)
try{
 const entry=readFileSync('build/game.js')
 const bytes=gzipSync(entry,{level:1}).length
 // Allow time for navigation and the first paint within the 14 s native timer.
 assert.ok(bytes<300000,'initial script too large for a 30 kB/s link: '+bytes)
 const p=await browser.newPage({viewport:{width:852,height:393},isMobile:true,hasTouch:true})
 await p.addInitScript(()=>{window.LONGGE_MOBILE=true})
 let release
 const blocked=new Promise(r=>{release=r})
 const assets=[]
 await p.route('**/public/**',async route=>{
  assets.push(route.request().url())
  await blocked
  await route.continue()
 })
 await p.goto(host.url+'/?qa',{waitUntil:'domcontentloaded'})
 try{
  await p.waitForFunction(()=>window.LONGGE_READY&&qaGame.ui.areas.some(a=>a.id==='venture'),null,{timeout:5000})
  assert.ok(assets.some(u=>u.includes('land15.webp')))
  assert.equal(await p.evaluate(()=>qaGame.local),false)
 }finally{release()}
 await p.close()
 const c=await execGame(browser,host.url+'/?qa',960,560,()=>{
  const Native=WebSocket
  window.WebSocket=class extends Native{
   constructor(...args){
    super(...args)
    this.addEventListener('message',e=>{
     if(JSON.parse(e.data).type==='welcome')setTimeout(()=>{window.joinReading=qaGame.latency},0)
    })
   }
  }
 })
 // The 3D view and its map data, the prologue a new player is about to see, and the pages
 // nobody has opened yet: outfit, gems, arena, rankings, the flying field, the reporting dialogs, the English words,
 // the game without a server, what opens with level 31 with the page of the day, the choice of bell marks, the page of stories, the board of bounties, the auction, and the page of what was met on the road, and the multi-cell inventory.
 const all=[...new Set(String(entry).match(/part-[A-Z0-9]{8}\.js/g))];assert.equal(all.length,18)
 const closed=['applyLook','gemTurn','trioQueue','rankNext','takeoff','care-note','Fallen Star Cliffs','stagCharge','feudSwitch','markShade','talePage','wordSheet','questBounty','auctionPage','sortPack'].map(word=>{const f=all.filter(f=>readFileSync('build/'+f,'utf8').includes(word));assert.equal(f.length,1,word);return f[0]})
 assert.equal(new Set(closed).size,15)
 const named=new Set(all.filter(f=>!closed.includes(f)))
 // The flying game itself comes with a tap on its own button.
 assert.ok(!/\/sky-[A-F0-9]{8}/.test(String(entry)))
 const parts=()=>c.requests.filter(u=>/\/part-[A-Z0-9]{8}\.js$/.test(u))
 assert.equal(parts().length,0)
 await enterOnline(c,'测延迟','试手',1)
 await c.page.waitForFunction(()=>qaGame.ui.screen==='play'&&qaGame.pings.length>=2)
 assert.equal(await c.page.evaluate(()=>window.joinReading),0)
 assert.ok(await c.page.evaluate(()=>qaGame.latency>0))
 assert.deepEqual(parts().map(u=>u.split('/').pop()).sort(),[...named].sort())
 assert.ok(!c.requests.some(u=>/\/sky-|\/public\/sky\//.test(u)))
 // The outfit panel is not needed for joining. Verify the first web
 // preview loads its own part, renders an actor and reuses the same part.
 const preview=async()=>{
  await c.page.evaluate(()=>qaGame.ui.open('outfit'))
  await c.page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='look0')&&qaGame.engine.sample?.canvas)
  await c.page.evaluate(()=>qaGame.ui.close())
 }
 await preview();await preview()
 assert.deepEqual(parts().map(u=>u.split('/').pop()).sort(),[...named,closed[0]].sort())
 // The shared character and inventory page arrives once on first use.
 for(const panel of ['bag','sheet']){
  await c.page.evaluate(panel=>qaGame.ui.open(panel),panel)
  await c.page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),panel==='bag'?'sortPack':'detailsBag')
  await c.page.evaluate(()=>qaGame.ui.close())
 }
 assert.deepEqual(parts().map(u=>u.split('/').pop()).sort(),[...named,closed[0],closed.at(-1)].sort())
 for(const u of parts())assert.ok((await fetch(u,{method:'HEAD'})).headers.get('cache-control').includes('immutable'))
 assert.deepEqual(c.errors,[])
 await c.page.close()
 await guest.join()
 assert.ok(guest.ws.extensions.includes('permessage-deflate'))
 await wait(500)
 const read=()=>guest.ws._socket.bytesRead
 const start=read(),raw=guest.total,n=guest.n
 await wait(2500)
 const traffic=read()-start,plain=guest.total-raw
 assert.ok(guest.n-n>=25,'missing snapshots')
 assert.ok(traffic<plain*.2,'world frames should reuse the compression window')
 console.log('PASS',bytes,'gzip bytes, title without art, real RTT, lazy renderer,',traffic,'wire bytes for',plain,'raw bytes')
}finally{
 guest.ws?.close()
 await browser.close()
 await host.close()
}
