/** Integration test of the shared world against a real local server and a
 * temporary database: characters per account, parties, dungeon calls,
 * reconnecting, the shared warehouse and persistence across a restart.
 */
import WebSocket from 'ws'
import {PROTOCOL,PARTY_MAX,LEVEL_CAP,LATER} from '../src/core.js'
import {startHost} from '../server.mjs'
import {Cards} from '../src/cards.js'
import {createSecret,readProfile} from '../src/saves.js'
import {createProfile,cap} from '../src/loot.js'
import {Records,digest} from '../src/records.js'
import {strict as assert} from 'node:assert'
import {tmpdir} from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'

export async function until(fn,label,limit=5000){
 const due=Date.now()+limit
 do{if(fn())return;await pause(18)}while(Date.now()<due)
 throw Error('Timed out: '+label)
}
/** One browser's worth of connection: log in, pick or create a character, play. */
export class Guest{
 constructor(url,hero=1,name='',key=createSecret()){
  this.url=url;this.hero=hero;this.name=name||'队友'+hero;this.key=key
  this.total=0;this.n=0;this.mail=[];this.got=[]
 }
 async connect(resume=false){
  this.frame=null;this.profile=null;this.error=null;this.welcome=null;this.roster=null;this.lobby=null
  const ws=this.ws=new WebSocket(this.url.replace(/^http/,'ws')+'/chime',{origin:this.url})
  ws.on('open',()=>this.send({op:'hello',version:PROTOCOL,key:this.key,...resume?{resume:true}:{}}))
  ws.on('message',buffer=>{
   if(this.ws!==ws)return
   const m=JSON.parse(buffer.toString())
   this.total+=buffer.length
   if(m.type==='roster'){this.roster=m;this.frame=null;this.welcome=null}
   else if(m.type==='lobby')this.lobby=m.text
   else if(m.type==='welcome'){this.id=m.id;this.welcome=m}
   else if(m.type==='error')this.error=m.text
   else if(m.type==='frame'){
    this.n++;const f=m.frame;this.frame=f;this.mail.push(...f.mail);this.mail=this.mail.slice(-150)
    if(f.data){this.profile=readProfile(f.data);this.bank=f.bank}
   }else this.got.push(m)
  })
  ws.on('error',e=>{this.error=e.message})
  await until(()=>this.roster||this.frame||this.error,'signed in')
  return this
 }
 /** Connect, create the character if the account has none, and enter. */
 async join(){
  await this.connect()
  if(this.error)return this
  if(!this.roster.list.length){
   this.roster=null;this.send({op:'create',hero:this.hero,name:this.name})
   await until(()=>this.roster||this.lobby,'created')
   if(this.lobby){this.error=this.lobby;return this}
  }
  return this.play(this.roster.list[0].slot)
 }
 async play(slot){
  this.lobby=null;this.profile=null;this.send({op:'play',slot})
  await until(()=>this.profile||this.lobby||this.error,'entered')
  if(this.lobby)this.error=this.lobby
  return this
 }
 async resume(){
  await this.connect(true)
  await until(()=>this.profile||this.error,'resumed')
  return this
 }
 send(o){if(this.ws.readyState===1)this.ws.send(JSON.stringify(o))}
 party(act,extra={}){this.send({op:'party',act,...extra})}
 noted(re){return this.mail.some(m=>m.kind==='note'&&re.test(m.text))}
 cut(){this.ws.terminate()}
 leave(){this.send({op:'leave'})}
}
/** A level-capped character written straight into the database (test setup). */
function seed(file,key,hero,name,slot=0){
 const db=new Records(file),p=createProfile(hero,false,name)
 p.xp=cap;p.gold=500
 assert.ok(db.create(digest(key),slot,p))
 // With a monthly card, as anyone at the cap has.
 new Cards(db.db);db.db.prepare('INSERT OR REPLACE INTO card VALUES(?,?,?,0,?,?)').run('test-'+digest(key).slice(0,12),digest(key),Date.now()+864e6,'Production',Date.now())
 db.close()
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const dir=fs.mkdtempSync(path.join(tmpdir(),'longge-game-'))
 const file=path.join(dir,'play.sqlite')
 let host
 const start=async()=>host=await startHost({port:0,host:'127.0.0.1',file})
 try{
  const keys=Array.from({length:PARTY_MAX},()=>createSecret())
  for(let i=0;i<PARTY_MAX;i++)seed(file,keys[i],[1,2,3,4,10,13,7][i],'满级'+(i+1))
  await start()
  const {url}=host

  // Characters: create, name rules, five per account, delete with the name.
  const solo=new Guest(url,2,'阿卓')
  await solo.connect()
  assert.deepEqual(solo.roster.list,[])
  solo.send({op:'create',hero:3,name:'x'})
  await until(()=>solo.lobby,'short name refused');assert.match(solo.lobby,/2–8/)
  solo.lobby=null;solo.send({op:'create',hero:3,name:'满级1'})
  await until(()=>solo.lobby,'taken name refused');assert.match(solo.lobby,/已经被使用/)
  for(const hero of [5,6]){
   solo.lobby=null;solo.send({op:'create',hero,name:'旧职业'})
   await until(()=>solo.lobby,'retired class refused');assert.match(solo.lobby,/请选择职业/)
  }
  solo.lobby=null
  for(let i=0;i<5;i++){
   solo.roster=null;solo.send({op:'create',hero:[1,2,3,4,7][i],name:'阿卓'+i})
   await until(()=>solo.roster,'created '+i)
   assert.equal(solo.roster.made,i)
  }
  solo.lobby=null;solo.send({op:'create',hero:8,name:'阿卓9'})
  await until(()=>solo.lobby,'sixth refused');assert.match(solo.lobby,/最多 5/)
  solo.lobby=null;solo.send({op:'remove',slot:4,name:'错名'})
  await until(()=>solo.lobby,'wrong name refused')
  solo.roster=null;solo.send({op:'remove',slot:4,name:'阿卓4'})
  await until(()=>solo.roster,'removed')
  assert.equal(solo.roster.list.length,4)
  await solo.play(1)
  assert.equal(solo.profile.name,'阿卓1');assert.equal(solo.profile.hero,2)
  const twin=await new Guest(url,1,'',solo.key).connect()
  assert.match(twin.error,/已经在游戏中/)
  console.log('Characters: names, limits, delete, one character per account at a time')

  // Shared warehouse: deposit with one character, withdraw with another.
  solo.send({op:'travel',zone:8})
  await until(()=>solo.frame.zone===8,'to the port')
  const gift=solo.profile.bag.find(t=>!solo.profile.equip.includes(t.uid))
  ??(solo.send({op:'gear',action:{op:'equip',uid:solo.profile.equip[1]}}),null)
  await until(()=>solo.profile.bag.some(t=>!solo.profile.equip.includes(t.uid)),'an unworn item')
  const item=gift||solo.profile.bag.find(t=>!solo.profile.equip.includes(t.uid))
  solo.send({op:'gear',action:{op:'deposit',uid:item.uid}})
  await until(()=>solo.bank?.items.length===1,'deposited')
  solo.roster=null;solo.send({op:'unplay'})
  await until(()=>solo.roster,'back to the roster')
  await solo.play(2)
  assert.equal(solo.bank.items.length,1)
  solo.send({op:'travel',zone:8})
  await until(()=>solo.frame.zone===8,'second character in port')
  const before=solo.profile.bag.length
  solo.send({op:'gear',action:{op:'withdraw',uid:solo.bank.items[0].uid}})
  await until(()=>solo.bank.items.length===0&&solo.profile.bag.length===before+1,'withdrawn')
  console.log('Shared warehouse moves gear between characters of one account')

  // Capped characters, one full party: five while the cap is below 30.
  assert.equal(PARTY_MAX,LEVEL_CAP<30||LATER.includes('M3')&&LATER.includes('M4')?5:7)
  const team=[]
  for(let i=0;i<PARTY_MAX;i++)team.push(await new Guest(url,i+1,'',keys[i]).join())
  const leader=team[0]
  assert.equal(leader.profile.name,'满级1')
  leader.party('create')
  await until(()=>leader.frame.party?.leader===leader.id,'party made')
  for(const g of team.slice(1)){
   leader.party('invite',{name:g.profile.name})
   await until(()=>g.frame.invites?.length,'invited '+g.profile.name)
   g.party('accept',{party:g.frame.invites[0].party})
  }
  await until(()=>team.every(g=>g.frame.party?.id===leader.frame.party.id&&g.frame.peers.length===PARTY_MAX),'a full party')
  // One more is refused, by name and by asking to join.
  leader.party('invite',{name:solo.profile.name})
  await until(()=>leader.noted(new RegExp('队伍已满 '+PARTY_MAX+' 人')),'one too many refused')
  assert.ok(!solo.frame.invites?.length)
  solo.party('apply',{id:leader.id})
  await until(()=>solo.noted(/对方队伍已满/),'full party takes no request')
  solo.party('invite',{name:'满级2'})
  await until(()=>solo.noted(/已经在别的队伍/),'busy refused')
  // Party chat reaches mates only.
  team[3].send({op:'chat',channel:'party',text:'集合'})
  await until(()=>leader.got.some(m=>m.type==='chat'&&m.party&&m.text==='集合'),'party chat')
  await pause(150)
  assert.ok(!solo.got.some(m=>m.type==='chat'&&m.text==='集合'))
  console.log('Party of '+PARTY_MAX+', one more refused, invites by name, party chat')
  // Look at a mate's gear: worn pieces only, nothing else from their save.
  leader.send({op:'inspect',id:team[4].id})
  await until(()=>leader.mail.some(m=>m.kind==='peek'),'inspect answered')
  const peek=leader.mail.find(m=>m.kind==='peek').data
  assert.equal(peek.hero,10);assert.equal(peek.name,team[4].profile.name);assert.equal(peek.bag.length,7)
  assert.ok(!('gold' in peek)&&!('bank' in peek))
  console.log('Inspecting another player shows only their worn gear')
  // Trade: an item and gold change hands once both lock and confirm.
  const [A,B]=[team[0],team[1]]
  assert.equal(A.frame.zone,B.frame.zone)
  A.send({op:'gear',action:{op:'equip',uid:A.profile.equip[1]}})
  await until(()=>A.profile.bag.some(t=>!A.profile.equip.includes(t.uid)),'unworn item')
  const give=A.profile.bag.find(t=>!A.profile.equip.includes(t.uid)),goldA=A.profile.gold,goldB=B.profile.gold,bagB=B.profile.bag.length
  A.send({op:'trade',act:'ask',id:B.id})
  await until(()=>B.frame.asks?.some(v=>v.from===A.id),'trade asked')
  B.send({op:'trade',act:'accept',id:A.id})
  await until(()=>A.frame.trade&&B.frame.trade,'trade open')
  A.send({op:'trade',act:'put',uid:give.uid});A.send({op:'trade',act:'gold',amount:120})
  await until(()=>B.frame.trade.theirs.items.length===1&&B.frame.trade.theirs.gold===120,'offer seen')
  A.send({op:'gear',action:{op:'dismantle',uid:give.uid}})
  await until(()=>A.noted(/正在交易中/),'offered item kept')
  A.send({op:'trade',act:'lock'});B.send({op:'trade',act:'lock'})
  await until(()=>A.frame.trade.theirs.lock&&B.frame.trade.theirs.lock,'both locked')
  A.send({op:'trade',act:'confirm'})
  await until(()=>B.frame.trade?.theirs.ok,'one confirmed')
  assert.equal(B.profile.bag.length,bagB)
  B.send({op:'trade',act:'confirm'})
  await until(()=>!A.frame.trade&&!B.frame.trade&&B.profile.bag.length===bagB+1,'trade done')
  assert.equal(A.profile.gold,goldA-120);assert.equal(B.profile.gold,goldB+120)
  assert.ok(!A.profile.bag.some(t=>t.uid===give.uid))
  const got=B.profile.bag.at(-1);assert.equal(got.slot,give.slot);assert.deepEqual(got.fx,give.fx)
  // A change after locking unlocks both sides.
  B.send({op:'trade',act:'ask',id:A.id})
  await until(()=>A.frame.asks?.some(v=>v.from===B.id),'second ask')
  A.send({op:'trade',act:'accept',id:B.id})
  await until(()=>A.frame.trade&&B.frame.trade,'second trade open')
  A.send({op:'trade',act:'lock'});B.send({op:'trade',act:'gold',amount:10})
  await until(()=>B.frame.trade.mine.gold===10&&!B.frame.trade.theirs.lock,'unlocked on change')
  B.send({op:'trade',act:'cancel'})
  await until(()=>!A.frame.trade&&A.noted(/取消了交易/),'cancelled')
  console.log('Trading: offers, locks, confirm, swap of items and gold, cancel')

  // Reconnect keeps the character and the party.
  const g5=team[4],id5=g5.id
  g5.cut()
  await until(()=>leader.frame.peers.find(a=>a.id===id5)?.away,'grace period')
  await g5.resume()
  assert.equal(g5.id,id5);assert.equal(g5.frame.party?.id,leader.frame.party.id)
  await until(()=>!leader.frame.peers.find(a=>a.id===id5)?.away,'rejoined')

  // A raid that takes the whole party: seven fit only those from level 30 on.
  const RAID=PARTY_MAX>5?(LATER.includes('M3')?48:44):24
  // The leader calls the raid; everyone confirms and it starts by itself.
  team[2].send({op:'travel',zone:RAID})
  await until(()=>team[2].noted(/由队长发起/),'only the leader calls')
  leader.send({op:'travel',zone:RAID})
  await until(()=>team.every(g=>g.frame.prep?.id===RAID),'call reached the party')
  for(const g of team.slice(1))g.party('ready')
  await until(()=>team.every(g=>g.frame.zone===RAID&&g.frame.units.filter(q=>q.player).length===PARTY_MAX),'entered together',8000)
  const last=team.at(-1),old=last.id
  last.cut()
  await until(()=>leader.frame.peers.find(a=>a.id===old)?.away,'preserved instance')
  await last.resume()
  assert.equal(last.id,old);assert.equal(last.frame.zone,RAID)
  assert.equal(leader.frame.scene,last.frame.scene)
  console.log('The full party entered the raid on one call; reconnect restored the live instance')
  for(const g of team)g.send({op:'return'})
  await until(()=>team.every(g=>g.frame.zone===8),'back in port')

  // A party can run a solo dungeon together; a member may still go alone.
  for(const g of team.slice(2))g.party('leave')
  await until(()=>leader.frame.peers.length===2,'party of two')
  // Level 20 raids admit two. Higher raids still require three.
  await new Promise(r=>setTimeout(r,450))  // so soon after going home the call would be throttled
  leader.send({op:'travel',zone:RAID})
  if(RAID===24){
   await until(()=>team[1].frame.prep?.id===24,'duo call')
   team[1].party('ready')
   await until(()=>leader.frame.zone===24&&leader.frame.scene===team[1].frame.scene,'duo entered')
   for(const g of team.slice(0,2))g.send({op:'return'})
   await until(()=>team.slice(0,2).every(g=>g.frame.zone===8),'duo returned')
  }else{
   await until(()=>leader.noted(/团队副本需要 3 人/),'raid needs three')
   assert.ok(!leader.frame.prep)
  }
  await new Promise(r=>setTimeout(r,450))  // travel calls are throttled
  leader.send({op:'travel',zone:26,ai:1})
  await until(()=>team[1].frame.prep?.ai===1,'duo AI call')
  team[1].party('ready')
  const duo=team.slice(0,2)
  await until(()=>duo.every(g=>g.frame.zone===26&&g.frame.peers.filter(p=>p.bot).length===1),'duo and AI')
  const ally=leader.frame.peers.find(p=>p.bot).id
  team[1].cut()
  await until(()=>leader.frame.locked,'AI cannot replace a disconnected human')
  await team[1].resume()
  await until(()=>duo.every(g=>!g.frame.locked&&g.frame.peers.some(p=>p.bot&&p.id===ally)),'same AI after reconnect')
  // Exercise the host's actual receipt, save and leaderboard callbacks. Move
  // the test party to the boss floor and resolve a kill credited to the AI.
  const original=host.world.people.get(leader.id).scene
  const throne=host.world.scene(7,original.run)
  for(const unit of [...original.players]){original.leave(unit);throne.enter(unit)}
  const helper=throne.players.find(q=>q.bot)
  for(const e of throne.mobs)throne.kill(e,helper)
  throne.run.elapsed=137
  throne.summon(throne.players[0])
  for(const q of throne.players)throne.lend(q) // whoever stands by is paid nothing (qa/fair.mjs)
  throne.kill(throne.boss,helper)
  await until(()=>duo.every(g=>g.frame.rewards?.ai===1&&g.profile.best.M2AI===137),'both paid exactly once')
  for(const g of duo)g.send({op:'return'})
  await until(()=>duo.every(g=>g.frame.zone===8&&!g.frame.peers.some(p=>p.bot)),'AI stays inside raid')
  console.log('PASS assisted raid rally, pause, resume and cleanup')
  await pause(450)
  leader.send({op:'travel',zone:20})
  await until(()=>team[1].frame.prep?.id===20,'solo-dungeon call')
  team[1].party('ready')
  await until(()=>leader.frame.zone===20&&team[1].frame.zone===20&&leader.frame.scene===team[1].frame.scene,'two in the beast den')
  team[2].send({op:'travel',zone:20,training:'solo'})
  await until(()=>team[2].frame.zone===20&&team[2].frame.scene!==leader.frame.scene,'alone in the den')
  console.log('Party called a solo dungeon; a single player entered on their own')

  // Two fresh characters fighting in the first field gain experience.
  const t1=await new Guest(url,2,'新手甲').join(),t2=await new Guest(url,4,'新手乙').join()
  for(let j=0;j<60&&(!t1.profile.xp||!t2.profile.xp);j++){
   for(const g of [t1,t2]){
    const v=g.frame.objective
    if(Number.isInteger(v.id)){g.send({op:'go',id:v.id});g.send({op:'cast',i:j%4,x:v.x,y:v.y})}
   }
   await pause(297)
  }
  assert.ok(t1.profile.xp>0&&t2.profile.xp>0)
  const xp=t1.profile.xp
  console.log('Two new characters reached level',t1.frame.me.stat.lv,t2.frame.me.stat.lv)

  // Everything survives a restart.
  await host.close();await start()
  const again=await new Guest(host.url,1,'',solo.key).connect()
  assert.deepEqual(again.roster.list.map(r=>r.name),['阿卓0','阿卓1','阿卓2','阿卓3'])
  await again.play(1)
  assert.equal(again.bank.items.length,0)
  const back=await new Guest(host.url,2,'',t1.key).join()
  assert.ok(back.profile.xp>=xp)
  const lead=await new Guest(host.url,1,'',keys[0]).join()
  assert.equal(lead.profile.name,'满级1');assert.equal(lead.frame.party,null)
  assert.equal(lead.profile.best.M2AI,137);assert.equal(lead.profile.wins[3],1)
  lead.send({op:'ranks'})
  await until(()=>lead.got.some(m=>m.type==='ranks'),'assisted ranking after restart')
  const boards=lead.got.findLast(m=>m.type==='ranks').boards
  assert.equal(boards.ai3[0].v,137);assert.equal(boards.ai3[0].team.length,2)
  assert.equal(boards.d3.length+boards.solo3.length,0)
  console.log('PASS AI victory retained on the assisted board only')
  console.log('After restart, characters, warehouse and experience were kept')
  for(const g of [again,back,lead])g.leave()
  console.log('PASS')
 }finally{if(host)await host.close();fs.rmSync(dir,{recursive:true,force:true})}
}
