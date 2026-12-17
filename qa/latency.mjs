/** Movement feel over a slow link. A local proxy delays every chunk by
 * LAG ms (each way) plus jitter, then two browsers share a room:
 *  - mover: how long until its own hero moves after a key press, and whether
 *    it is pulled back after stopping;
 *  - watcher: how evenly the mover's hero advances on the other screen.
 * Pass --legacy to measure the old server-driven movement for comparison. */
import net from 'node:net'
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {execGame,launch} from './browser.mjs'
import {until} from './rooms.mjs'

const LAG=Number(process.env.LAG||250),JITTER=Number(process.env.JITTER||40)
const legacy=process.argv.includes('--legacy')
const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
// Delaying proxy that keeps byte order.
const proxy=net.createServer(client=>{
 const server=net.connect(host.port,'127.0.0.1')
 // Only the game socket is slowed; page files load at full speed.
 let slow=null
 const pipe=(from,to)=>{let free=0;from.on('data',b=>{
  if(slow===null)slow=/upgrade:\s*websocket/i.test(b.toString('latin1',0,Math.min(b.length,2048)))
  if(!slow)return to.write(b)
  const at=Math.max(free,Date.now()+LAG+Math.random()*JITTER);free=at;setTimeout(()=>to.write(b),at-Date.now())})}
 pipe(client,server);pipe(server,client)
 const end=()=>{client.destroy();server.destroy()};client.on('error',end);server.on('error',end);client.on('close',end);server.on('close',end)
})
await new Promise(r=>proxy.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+proxy.address().port
const browser=await launch()
async function player(name,hash){
 // Low quality so the software renderer here keeps a usable frame rate.
 const low=()=>{if(!localStorage.getItem('longge.chimes.v3.config'))localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',motion:false,zoom:352}))}
 const c=await execGame(browser,base+'/?qa'+(legacy?'&legacy':'')+hash,960,560,low)
 c.page.on('websocket',ws=>ws.on('framereceived',({payload})=>{const m=JSON.parse(payload.toString());if(m.type==='welcome')c.room=m.room}))
 await c.page.waitForSelector('#acct-name',{timeout:20000})
 await c.page.fill('#acct-name',name);await c.page.fill('#acct-pass','secret1');await c.page.click('#acct-new')
 if(hash.includes('join')){await c.page.waitForSelector('#room');await c.page.click('#accept')}
 else{
  await c.page.waitForFunction(()=>document.getElementById('veil').hidden)
  // The home menu can still be settling on a slow machine: press until it moves on.
  for(let i=0;i<8&&await c.page.evaluate(()=>qaGame.ui.screen==='home');i++)await c.press('Enter')
 }
 await c.page.waitForFunction(()=>globalThis.qaGame?.ui.screen==='choose',null,{timeout:30000}).catch(async e=>{console.log(name,await c.page.evaluate(()=>[qaGame?.ui.screen,qaGame?.ui.panel,document.getElementById('veil').hidden,document.getElementById('dialog').innerText.slice(0,200)]));throw e});await c.wait(300);await c.press('Enter')
 await c.page.waitForFunction(()=>globalThis.qaGame?.frame?.me&&globalThis.qaGame.ui.screen==='play',null,{timeout:30000})
 await c.wait(1500)
 return c
}
const stats=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return {mean:m,sd:Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length)}}
try{
 const a=await player('阿甲','#lobby'),room=a.room
 const b=await player('阿乙','#join=adventure-'+room)
 await until(()=>b.room===room,'same room',5000)
 await a.page.evaluate(()=>{qaGame.qa.length=0})
 await b.page.evaluate(()=>{qaGame.qa.length=0})
 const t0=await a.page.evaluate(()=>performance.now())
 await a.page.keyboard.down('KeyD');await a.wait(200)
 if(process.env.DEBUG)console.log(JSON.stringify(await a.page.evaluate(()=>({pred:qaGame.pred,inGame:qaGame.ui.inGame,rej:qaGame.rejoining,me:(({x,y,dead,stun,lift,pose,hold,fix})=>({x,y,dead,stun,lift,pose,hold,fix}))(qaGame.frame.me)}))))
 await a.wait(1200);await a.page.keyboard.up('KeyD')
 await a.wait(2600)
 const rec=await a.page.evaluate(()=>qaGame.qa)
 if(process.env.DEBUG){const g=rec.slice(1).map((r,i)=>r.t-rec[i].t);console.log('frames',rec.length,'gap ms avg',(g.reduce((x,y)=>x+y,0)/g.length).toFixed(1),'max',Math.max(...g).toFixed(0))}
 const start=rec.find(r=>r.t>=t0)
 const moved=rec.find(r=>r.t>=t0&&Math.abs(r.x-start.x)>1)
 const peak=Math.max(...rec.map(r=>r.x)),end=rec.at(-1).x
 const delay=moved?Math.round(moved.t-t0):-1,frames=moved?rec.filter(r=>r.t>=t0&&r.t<=moved.t).length-1:-1
 // Rubber band: how far the drawn hero went back from its furthest point.
 const back=Math.round((peak-end)*10)/10
 const server=await a.page.evaluate(()=>qaGame.frame.me.x)
 // Watcher: per-frame advance of the mover while it walks, on the other screen.
 const seen=await b.page.evaluate(()=>qaGame.qa)
 const id=await a.page.evaluate(()=>qaGame.frame.me.id)
 const xs=seen.map(r=>[r.t,r.others.find(o=>o[0]===id)?.[1]]).filter(r=>r[1]!=null)
 const steps=[];for(let i=1;i<xs.length;i++){const d=xs[i][1]-xs[i-1][1],dt=xs[i][0]-xs[i-1][0];if(d>0.05&&dt>0)steps.push(d/dt*1000)}
 const st=stats(steps.length?steps:[0]),stalls=steps.length?xs.slice(1).filter((r,i)=>r[1]-xs[i][1]<=.05&&r[1]>xs[0][1]+2&&r[1]<Math.max(...xs.map(q=>q[1]))-2).length:0
 console.log((legacy?'LEGACY':'NEW   ')+` lag ${LAG}±${JITTER}ms | own hero moves after ${delay}ms (${frames} frames) | pulled back ${back}px | final drawn ${end.toFixed(1)} vs server ${server.toFixed(1)} | watcher speed ${st.mean.toFixed(0)}±${st.sd.toFixed(0)} px/s, ${stalls} stalled frames`)
 // Roll while walking: the drawn hero should never jump backwards.
 await a.page.evaluate(()=>{qaGame.qa.length=0})
 const fix0=await a.page.evaluate(()=>qaGame.frame.me.fix)
 await a.page.keyboard.down('KeyA');await a.wait(800);await a.press('Space');await a.wait(900);await a.page.keyboard.up('KeyA');await a.wait(2200)
 const roll=await a.page.evaluate(()=>qaGame.qa)
 const jumps=roll.slice(1).map((r,i)=>r.x-roll[i].x),worst=-Math.round(Math.max(0,...jumps)*10)/10,went=Math.round(roll[0].x-roll.at(-1).x)
 if(process.env.DEBUG)console.log(roll.map(r=>r.x.toFixed(0)+'|'+r.lx.toFixed(0)+(r.pose||'')[0]+(r.act?'*':'')).join(' '))
 const fixes=await a.page.evaluate(()=>qaGame.frame.me.fix)-fix0
 console.log(`       roll while walking left ${went}px: worst backward step ${worst}px, ${fixes} server corrections, ends ${roll.at(-1).x.toFixed(1)} vs server ${(await a.page.evaluate(()=>qaGame.frame.me.x)).toFixed(1)}`)
 assert.ok(a.errors.length===0&&b.errors.length===0,[...a.errors,...b.errors].join('\n'))
 if(!legacy){
  assert.ok(frames>=0&&frames<=2,'own hero should move on the next frame or so, took '+frames+' frames')
  assert.ok(back<3,'no rubber band after stopping, went back '+back)
  assert.ok(Math.abs(end-server)<2,'drawn and server position agree')
  assert.ok(worst>-6,'no backward jump around a roll: '+worst)
 }
}finally{await browser.close();proxy.close();await host.close()}
