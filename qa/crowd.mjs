/** How the world server holds up with many players at once. The server runs in
 * a process of its own, pinned to CPUS cores (default 2, like the live
 * machine), with a temporary database.
 *   node qa/crowd.mjs 80 40      eighty players for forty seconds */
import {spawn,execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {strict as assert} from 'node:assert'
import {setTimeout as pause} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
const COUNT=Number(process.argv[2])||80,SECONDS=Number(process.argv[3])||40
const root=fileURLToPath(new URL('..',import.meta.url))
if(process.env.CROWD_HOST){
 const {startHost}=await import('../server.mjs'),{monitorEventLoopDelay}=await import('node:perf_hooks')
 const h=await startHost({port:0,file:':memory:',host:'127.0.0.1'}),lag=monitorEventLoopDelay({resolution:5});lag.enable()
 process.send({url:h.url})
 process.on('message',m=>{
  if(m==='reset'){lag.reset();process.cpu=process.cpuUsage()}
  else if(m==='read'){const c=process.cpuUsage(process.cpu);process.send({p50:lag.percentile(50)/1e6-5,p99:lag.percentile(99)/1e6-5,max:lag.max/1e6-5,cpu:(c.user+c.system)/1e6,mem:process.memoryUsage().rss/1048576})}
  else process.exit(0)
 })
}else{
 const {Guest}=await import('./rooms.mjs'),{CROWD}=await import('../src/game.js')
 const cpus=process.env.CPUS||'0,1'
 const child=spawn('taskset',['-c',cpus,process.execPath,fileURLToPath(import.meta.url)],{env:{...process.env,CROWD_HOST:'1'},stdio:['ignore','ignore','inherit','ipc'],cwd:root})
 const word=()=>new Promise((r,j)=>{child.once('message',r);child.once('exit',c=>j(Error('server stopped '+c)))})
 const guests=[],HEROES=[1,7,8,9,10,11,12,13]
 try{
  const {url}=await word()
  // The house rules slow sign-ups from one address; characters are made in small groups.
  const t0=Date.now()
  for(let i=0;i<COUNT;i+=8){
   const wave=Array.from({length:Math.min(8,COUNT-i)},(_,k)=>new Guest(url,HEROES[(i+k)%8],'旅人'+(i+k+1)))
   await Promise.all(wave.map(g=>g.join()));guests.push(...wave)
   const bad=wave.find(g=>g.error);if(bad)throw Error('#'+guests.length+' '+bad.error)
  }
  console.log(COUNT+' 人全部进入，用时 '+((Date.now()-t0)/1000).toFixed(1)+' 秒')
  const gaps=[];for(const g of guests)g.ws.on('message',b=>{if(b.length<30||b.indexOf('"frame"')<0)return;const n=performance.now();if(g.seen)gaps.push(n-g.seen);g.seen=n})
  await pause(1500)
  child.send('reset');gaps.length=0
  const wire=()=>guests.reduce((x,g)=>x+g.ws._socket.bytesRead,0),wire0=wire(),from=guests.map(g=>[g.total,g.n]),began=Date.now()
  let tick=0,fights=0
  while(Date.now()-began<SECONDS*1000){
   // Everyone fights the nearest foe, or walks on when there is none.
   guests.forEach((g,i)=>{
    const f=g.frame;if(!f?.me||g.ws.readyState!==1||tick%8!==i%8)return
    const me=f.me,foe=f.units.filter(u=>u.foe&&!u.dead).sort((p,q)=>Math.hypot(p.x-me.x,p.y-me.y)-Math.hypot(q.x-me.x,q.y-me.y))[0]
    if(me.dead){g.send({op:'rise'});return}
    if(foe){fights++;g.send({op:'go',id:foe.id});g.send({op:'cast',i:(tick>>3)%4,x:foe.x,y:foe.y})}
    else g.send({op:'go',x:me.x+90*Math.cos(tick/60+i),y:me.y+90*Math.sin(tick/60+i)})
   })
   tick++;await pause(66)
  }
  const sent=wire()-wire0,said=word();child.send('read');const s=await said,sec=(Date.now()-began)/1000
  gaps.sort((a,b)=>a-b);const at=q=>gaps[Math.floor(gaps.length*q)]
  const frames=guests.reduce((x,g,i)=>x+g.n-from[i][1],0),bytes=guests.reduce((x,g,i)=>x+g.total-from[i][0],0)
  const alive=guests.filter(g=>g.ws.readyState===1&&!g.error).length
  console.log(JSON.stringify({在线:alive,出手次数:fights,所在地图:[...new Set(guests.map(g=>g.frame.zone))],每人每秒画面:+(frames/sec/COUNT).toFixed(1),画面间隔ms:{中位:+at(.5).toFixed(0),p99:+at(.99).toFixed(0),最长:+gaps.at(-1).toFixed(0)},
   服务器卡顿ms:{中位:+s.p50.toFixed(1),p99:+s.p99.toFixed(1),最长:+s.max.toFixed(0)},CPU占一个核:+(100*s.cpu/sec).toFixed(0)+'%',内存MB:+s.mem.toFixed(0),总下行Mbps:+(sent*8/sec/1e6).toFixed(1),每人KB每秒:+(sent/sec/COUNT/1024).toFixed(1),压缩前Mbps:+(bytes*8/sec/1e6).toFixed(1)},null,1))
  assert.equal(alive,COUNT,'nobody is dropped')
  // Past the crowd limit a hero is sent the nearest strangers only, always with itself.
  for(const g of guests){const seen=g.frame.units.filter(u=>u.player);assert(seen.length<=CROWD+1&&seen.some(u=>u.id===g.id),'a crowd is thinned')}
  console.log('PASS '+COUNT+' 人同时在线 '+SECONDS+' 秒')
 }finally{for(const g of guests)g.ws?.terminate();child.kill()}
}
