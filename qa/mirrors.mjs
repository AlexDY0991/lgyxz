/** Role coverage and friend mirrors. All accounts and the database are disposable. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {cap,stats,touch} from '../src/loot.js'
import {setHero} from '../src/combat.js'
import {playable,waits,raidRole,raidAllies,raidSeats} from '../src/core.js'
import {Records,digest} from '../src/records.js'
import {routes} from '../src/world.js'
import {Game} from '../src/game.js'
import {geared} from './runs.mjs'

for(const x of playable)for(const y of [0,...playable]){
 const heroes=y?[x,y]:[x],n=raidSeats('M1',heroes)
 assert.equal(n,y&&raidRole(x)!==raidRole(y)?1:2)
 const w=new Game({online:true}),p=w.join(geared(x,20,2))
 const ally=y&&w.join(geared(y,20,2))
 if(ally){w.partyOp(p,{act:'invite',id:ally.id});w.partyOp(ally,{act:'accept',party:p.party})}
 w.travel(p,24,false,2,0,n)
 if(ally)w.partyOp(ally,{act:'ready'})
 const members=p.scene.players
 assert.equal(p.scene.run.size,heroes.length+n)
 assert.deepEqual(new Set(members.map(q=>raidRole(q.hero))),new Set(['坦克','治疗','输出']))
 assert.deepEqual(members.filter(q=>q.bot).map(q=>q.hero),raidAllies(heroes))
}
assert.deepEqual(raidAllies([2]),[1,10])
assert.deepEqual(raidAllies([11]),[10,8])
assert.deepEqual(raidAllies([10]),[1,8])
assert.deepEqual(raidAllies([7]),[1,10])
assert.equal(raidSeats('M1',[2,3,8]),0)
{
 const w=new Game(),p=w.join(geared(8,20,2))
 w.travel(p,24,true,2)
 assert(p.scene.run.training)
 assert.deepEqual(p.scene.players.map(q=>q.hero),[8,1,10])
}
assert(playable.every(x=>raidAllies([x]).every(i=>!waits(i))))
console.log('PASS every solo and ordered duo, including bard and repeated roles')

// A repeated role can take a fourth participant only by opting into the higher difficulty.
for(const id of ['M1','M2']){
 const hp=[]
 for(const ai of [0,1,2]){
  const w=new Game({online:true}),[p,q]=[2,8].map(h=>w.join(geared(h,20,2)))
  w.partyOp(p,{act:'invite',id:q.id});w.partyOp(q,{act:'accept',party:p.party})
  w.travel(p,routes[id][0],false,2,0,ai);w.partyOp(q,{act:'ready'})
  const s=p.scene,g=w.scene(routes[id].at(-1),s.run)
  for(const u of [...s.players]){s.leave(u);g.enter(u)}
  for(const e of g.mobs)g.kill(e,p)
  g.summon(p);hp.push(g.boss.mhp)
 }
 assert.equal(hp[0],hp[1]);assert.equal(hp[2],Math.round(hp[0]*1.3))
 console.log('PASS',id,'two damage dealers, zero/one/two allies, boss HP',hp)
}

const tmp=fs.mkdtempSync(path.join(tmpdir(),'chime-mirrors-')),file=path.join(tmp,'room.sqlite')
const start=()=>startHost({port:0,file,host:'127.0.0.1'})
let host=await start()
const setup=async(hero,name,reg=true)=>{
 const g=new Guest(host.url,hero,name)
 if(reg){
  const r=await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name,pass:'secret1',key:g.key})})
  assert((await r.json()).ok)
 }
 await g.join()
 assert(!g.error)
 return g
}
const actor=g=>host.world.people.get(g.id)
function promote(g){
 const p=actor(g)
 p.data.xp=cap;p.data.talent=[1,1,1,1];touch(p.data);setHero(p,true)
 host.world.returnHome(p)
}
const friend=(g,k)=>g.got.filter(m=>m.type==='friends').at(-1)?.friends.find(f=>f.name===k.name)
const invite=async(a,b)=>{
 a.send({op:'friendAdd',name:b.name})
 await until(()=>b.got.some(m=>m.type==='friendRequest'&&m.from===a.name),'request')
 b.send({op:'friendAccept',name:a.name})
 await until(()=>friend(a,b)&&friend(b,a),'friendship')
}
const grant=(a,b,act='share')=>a.send({op:'mirror',act,name:b.name,hero:2,stat:{hp:999999}})
const loan=(a,b)=>friend(a,b)?.mirror?.id
const said=(a,re)=>a.got.some(m=>m.type==='social'&&re.test(m.text))
const travel=async(g,mirrors,ai=2,zone=26)=>{
 const p=actor(g)
 await until(()=>host.world.time>=(p.canTravel||0),'travel ready')
 const old=p.canTravel
 g.send({op:'travel',zone,ai,mirrors})
 await until(()=>p.canTravel!==old,'travel handled')
}
try{
 let a=await setup(2,'弓手'),b=await setup(11,'守卫'),c=await setup(4,'祭司'),d=await setup(8,'法师',false)
 grant(d,a);await until(()=>said(d,/注册/),'guest refused')
 grant(b,a);await until(()=>said(b,/已添加/),'nonfriend refused')
 await invite(a,b);await invite(a,c)
 grant(b,a);await until(()=>said(b,/达到/),'below level')
 for(const g of [a,b,c,d])promote(g)
 const hp=stats(actor(b).data).hp
 grant(b,a);grant(c,a)
 await until(()=>loan(a,b)&&loan(a,c)&&friend(b,a).sharing===11,'directional grant')
 const tank=loan(a,b),heal=loan(a,c)
 assert.equal(host.world.resolveMirrors([actor(a),actor(b)],[tank]),null)
 assert(!loan(b,a))
 assert.deepEqual(Object.keys(friend(a,b).mirror).sort(),['hero','id','lv','style'])
 assert.equal(friend(a,b).mirror.hero,11)
 await travel(d,[tank]);assert(!actor(d).scene.run)
 await travel(c,[tank]);assert(!actor(c).scene.run)
 await travel(a,[tank,tank]);assert(!actor(a).scene.run)
 await travel(a,[{hero:11}]);assert(!actor(a).scene.run)
 await travel(a,[tank,heal],1);assert(!actor(a).scene.run)
 await travel(a,[heal],1);assert(!actor(a).scene.run)
 await travel(a,[tank],0);assert(!actor(a).scene.run)
 // Mixed team. Revocation keeps this run alive, never a retry.
 actor(b).data.talent=[2,2,2,2];setHero(actor(b),true);touch(actor(b).data)
 const saved=structuredClone(actor(b).data)
 await travel(a,[tank])
 const s=actor(a).scene,mirror=s.players.find(q=>q.mirror)
 assert.equal(mirror.hero,11);assert.equal(mirror.mirror.hp,hp)
 assert.deepEqual(mirror.book,actor(b).book)
 assert.notDeepEqual(mirror.stat.tal,actor(b).stat.tal)
 host.world.inspect(actor(a),mirror.id)
 assert(!actor(a).mail.some(m=>m.kind==='peek'))
 assert.deepEqual(s.players.map(q=>q.hero),[2,11,10])
 assert(!host.world.people.has(mirror.id))
 assert(!JSON.stringify(host.world.snapshot(actor(a))).includes(tank))
 const last=host.world.scene(7,s.run)
 for(const q of [...s.players]){s.leave(q);last.enter(q)}
 grant(b,a,'revoke')
 await until(()=>!loan(a,b),'revoke')
 for(const e of last.mobs)last.kill(e,mirror)
 last.run.elapsed=137;last.summon(actor(a));last.lend(actor(a));last.kill(last.boss,mirror)
 await until(()=>a.profile.best.M2AI===137,'assisted settlement')
 assert.equal(a.profile.wins[3],1)
 assert(!mirror.rewards&&!actor(b).rewards)
 for(const key of ['bag','equip','gold','xp','best','wins','dry','potions','pts','books'])assert.deepEqual(actor(b).data[key],saved[key])
 a.send({op:'retry'});await until(()=>a.noted(/镜像已失效/),'recheck on retry')
 assert.equal(actor(a).scene,last)
 a.send({op:'return'});await until(()=>a.frame.zone===8,'home')
 grant(b,a);await until(()=>loan(a,b),'share again')
 assert.notEqual(loan(a,b),tank)
 await travel(a,[tank]);assert(!actor(a).scene.run)
 console.log('PASS scoped grants, level, forged and repeated requests, rewards, revocation and retry')
 // Duo rally. Recheck at launch, even if the picker saw a valid mirror.
 a.party('invite',{id:d.id})
 await until(()=>d.frame.invites.length,'invite')
 d.party('accept',{party:d.frame.invites[0].party})
 await until(()=>d.frame.party,'party')
 await travel(a,[loan(a,b)],2,24)
 await until(()=>d.frame.prep?.mirrors===1,'redacted rally')
 assert(!JSON.stringify(d.frame).includes(loan(a,b)))
 grant(b,a,'revoke');await until(()=>!loan(a,b),'revoke during rally')
 d.party('ready');await until(()=>!d.frame.prep,'cancelled')
 assert(!actor(a).scene.run&&!actor(d).scene.run)
 grant(b,a);await until(()=>loan(a,b),'share for offline use')
 const fresh=loan(a,b),keyA=a.key,keyB=b.key,keyC=c.key
 await host.close()
 const db=new Records(file)
 const raw=db.db.prepare('SELECT body FROM mirror WHERE id=?').get(fresh)
 assert.deepEqual(Object.keys(JSON.parse(raw.body)).sort(),['book','fork','stat','style'])
 const source=db.loadHero(digest(keyB),0)
 db.close()
 host=await start()
 a=await new Guest(host.url,2,'弓手',keyA).join()
 await until(()=>loan(a,b)===fresh,'offline grant persists')
 await travel(a,[heal,fresh],2,24)
 assert.deepEqual(actor(a).scene.players.filter(q=>q.mirror).map(q=>q.hero),[11,4])
 assert.equal(host.world.people.size,1)
 a.send({op:'friendRemove',name:b.name})
 await until(()=>!friend(a,b),'friend removed')
 c=await new Guest(host.url,4,'祭司',keyC).connect()
 c.send({op:'remove',slot:0,name:c.name});await until(()=>!c.roster.list.length,'hero removed')
 await host.close();host=null
 const check=new Records(file)
 assert.equal(check.db.prepare('SELECT COUNT(*) AS n FROM mirror').get().n,0)
 assert.deepEqual(check.loadHero(digest(keyB),0),source)
 check.close()
 console.log('PASS rally revocation, two offline mirrors, restart, unchanged save, friend and slot removal')
}finally{await host?.close();fs.rmSync(tmp,{recursive:true,force:true})}
