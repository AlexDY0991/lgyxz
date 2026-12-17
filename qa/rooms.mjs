/** Integration test against a real, local room server and a temporary database.
 * Each player connects with a separate credential. No game state is injected.
 */
import WebSocket from 'ws'
import {startHost} from '../server.mjs'
import {createSecret} from '../src/saves.js'
import {strict as assert} from 'node:assert'
import {tmpdir} from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
import {readProfile} from '../src/saves.js'

export async function until(fn,label,limit=5000){
 const due=Date.now()+limit
 do{if(fn())return;await pause(18)}while(Date.now()<due)
 throw Error('Timed out: '+label)
}
export class Guest{
 constructor(url,hero=1,trial=true,key=createSecret()){
  this.url=url;this.hero=hero;this.trial=trial;this.key=key;this.nick='队友'+hero
  this.total=0;this.n=0;this.mail=[];this.room=''
 }
 async join(room='',extra={}){
  this.room=room;this.frame=null;this.profile=null;this.error=null;this.welcome=null
  const ws=this.ws=new WebSocket(this.url.replace(/^http/,'ws')+'/chime',{origin:this.url})
  ws.on('open',()=>this.send({op:'hello',version:3,hero:this.hero,key:this.key,nick:this.nick,trial:this.trial,room,...extra}))
  ws.on('message',buffer=>{
   if(this.ws!==ws)return
   let m=JSON.parse(buffer.toString())
   this.total+=buffer.length
   if(m.type==='welcome'){this.room=m.room;this.id=m.id;this.welcome=m}
   else if(m.type==='error')this.error=m.text
   else if(m.type==='frame'){
    this.n++;let f=m.frame;this.frame=f;this.mail.push(...f.mail);this.mail=this.mail.slice(-150)
    if(f.data)this.profile=readProfile(f.data)
   }
  })
  ws.on('error',e=>{this.error=e.message})
  await until(()=>this.frame||this.error,'signed in')
  return this
 }
 send(o){if(this.ws.readyState===1)this.ws.send(JSON.stringify(o))}
 cut(){this.ws.terminate()}
 leave(){this.send({op:'leave'})}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const dir=fs.mkdtempSync(path.join(tmpdir(),'longge-game-'))
 const file=path.join(dir,'play.sqlite')
 let host
 const start=async()=>host=await startHost({port:0,host:'127.0.0.1',file})
 try{
  await start()
  const {url}=host
  const team=[]
  const leader=await new Guest(url,1).join()
  assert.ok(leader.room)
  const code=leader.room
  team.push(leader)
  const wrong=await new Guest(url,1,false).join(code)
  assert.ok(wrong.error?.includes('进度模式'))
  for(let count=2;count<=7;count++){
   const g=await new Guest(url,count).join(code)
   assert.ok(g.frame)
   team.push(g)
   await until(()=>leader.frame.peers.length===count,'others are visible')
   if([2,4,6,7].includes(count)){
    const id=g.id
    g.cut()
    await until(()=>leader.frame.peers.find(a=>a.id===id)?.away,'grace period')
    await g.join(code,{resume:true})
    assert.equal(g.id,id)
    assert.equal(g.profile.hero,count)
    await until(()=>!leader.frame.peers.find(a=>a.id===id)?.away,'rejoined')
    console.log('Synchronized and resumed',count)
   }
  }
  const eighth=await new Guest(url).join(code)
  assert.match(eighth.error,/7 人/)
  const same=await new Guest(url,1,true,leader.key).join(code)
  assert.ok(same.error.includes('已在游戏中'))
  const missing=await new Guest(url).join('',{restore:true})
  assert.ok(missing.error.includes('密钥'))
  console.log('Rejected room overflow, duplicate login, wrong mode and unknown recovery key')
  for(const g of team){
   g.send({op:'grant',gold:2000000})
   g.send({op:'gear',action:{op:'upgrade',i:0}})
   g.send({op:'gear',action:{op:'equip',uid:7}})
   g.send({op:'gear',action:{op:'book',ids:[g.frame.me.book[0],'F01','B03','B04']}})
  }
  await until(()=>team.every(g=>g.profile.up[0]===1&&g.profile.equip[0]===7&&g.frame.me.book[3]==='B04'),'server gear and book')
  assert.ok(team.every(g=>g.profile.gold===2300))
  leader.send({op:'go',x:339,y:406})
  await until(()=>team.at(-1).frame.units.find(q=>q.id===leader.id)?.x>311,'observed movement')
  leader.send({op:'travel',zone:11})
  await until(()=>team.every(g=>g.frame.prep?.id===11),'assembly')
  for(let g of team.slice(1))g.send({op:'travel',zone:11})
  await until(()=>leader.frame.prep.ready.length===7,'seven ready')
  leader.send({op:'launch'})
  await until(()=>team.every(g=>g.frame.zone===11&&g.frame.peers.every(q=>q.same)&&g.frame.units.filter(q=>q.player).length===7),'entered bridge')
  const guest=team.at(-1),old=guest.id
  guest.cut()
  await until(()=>leader.frame.peers.at(-1).away,'preserved instance')
  await guest.join(code,{resume:true})
  assert.equal(guest.id,old);assert.equal(guest.frame.zone,11)
  assert.equal(leader.frame.scene,guest.frame.scene)
  console.log('Seven in dungeon, gear and position synchronized, reconnect restored the live instance')
  for(const g of team.slice(1))g.send({op:'return'})
  await until(()=>leader.frame.zone===8,'last traveler returned safely')
  const test1=await new Guest(url,2,false).join()
  const test2=await new Guest(url,5,false).join(test1.room)
  for(const g of [test1,test2])g.send({op:'go',id:g.frame.objective.id})
  await until(()=>test1.frame.units.some(q=>q.foe&&q.hp<q.mhp),'first hit')
  for(let j=0;j<44&&(!test1.profile.xp||!test2.profile.xp);j++){
   for(const g of [test1,test2]){
    const v=g.frame.objective
    if(Number.isInteger(v.id)){
     g.send({op:'go',id:v.id})
     g.send({op:'cast',i:j%4,x:v.x,y:v.y})
    }
   }
   await pause(297)
  }
  assert.ok(test1.profile.xp>=300&&test2.profile.xp>=300)
  const prev=test1.profile.xp
  console.log('Two fresh accounts reached level',test1.frame.me.stat.lv,test2.frame.me.stat.lv)
  await host.close();await start()
  for(const g of [...team,test1,test2]){
   g.url=host.url;await g.join(g.room,{restore:true})
   assert.ok(g.frame,g.error)
   if(g.trial){
    assert.equal(g.profile.gold,2300);assert.equal(g.profile.equip[0],7)
    assert.equal(g.profile.up[0],1);assert.equal(g.frame.me.book[3],'B04')
    assert.equal(g.frame.zone,8)
   }else assert.equal(g.profile.xp,prev)
  }
  console.log('After SQLite restart, recovered 7 trial and 2 adventure accounts')
  for(const g of [...team,test1,test2])g.leave()
  console.log('PASS')
 }finally{if(host)await host.close();fs.rmSync(dir,{recursive:true,force:true})}
}
