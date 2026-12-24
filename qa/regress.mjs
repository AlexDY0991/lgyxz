/** Faults found in the December review; each stays fixed. */
import {strict as assert} from 'node:assert'
import http from 'node:http'
import {brotliDecompressSync,gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Game} from '../src/game.js'
import {createProfile,required} from '../src/loot.js'
import {zones} from '../src/world.js'
import {dst,PARTY_MAX,crewMax} from '../src/core.js'
import {startHost} from '../server.mjs'

const join=(w,hero,name)=>{const d=createProfile(hero,false,name);d.xp=required(20);return w.join(d)}
const run=(w,sec)=>{for(let i=0;i<sec*30;i++){w.tick();w.flush()}}

{// A stale invitation to a full party must not cost you the party you are in.
 const w=new Game({online:true}),lead=join(w,1,'队长'),p=join(w,2,'甲'),q=join(w,3,'乙')
 w.partyOp(lead,{act:'create'})
 for(let i=1;i<PARTY_MAX;i++){const m=join(w,1,'员'+i);w.partyOp(lead,{act:'invite',id:m.id});w.partyOp(m,{act:'accept',party:lead.party})}
 w.partyOp(q,{act:'invite',id:p.id});w.partyOp(p,{act:'accept',party:q.party})
 const mine=p.party
 p.invites=[{party:lead.party,from:'队长',at:w.time}]
 w.partyOp(p,{act:'accept',party:lead.party})
 assert.equal(p.party,mine);assert.equal(q.party,mine);assert.equal(w.partyOf(lead).members.length,PARTY_MAX)
}
{// A dungeon takes only its own number of heroes, whoever calls.
 const w=new Game({online:true}),team=[1,2,3,4,7,8,10].map((h,i)=>join(w,h,'众'+i)),lead=team[0],party=w.makeParty(lead)
 for(const p of team.slice(1)){party.members.push(p.id);p.party=party.id}
 const said=()=>lead.mail.splice(0).map(m=>m.text||'').join()
 said();w.travel(lead,24)
 assert.match(said(),/这个副本最多 5 人/);assert(!party.prep)
 party.prep={id:24,until:w.time+30,ready:team.map(p=>p.id),host:lead.id};w.launch(lead)
 assert.match(said(),/这个副本最多 5 人/);assert.equal(lead.scene.z.id,1)
 for(const p of team.slice(5))w.leaveParty(p)
 party.prep.ready=team.slice(0,5).map(p=>p.id);w.launch(lead)
 assert.equal(lead.scene.z.id,24);assert.equal(lead.scene.players.length,5)
 assert.deepEqual(['S1','S2','M1','M2','S3','M3','M4'].map(crewMax),[5,5,5,5,5,7,7])
 // Practice with companions fills the same number.
 const o=new Game(),q=join(o,1,'独');o.travel(q,24,true,6);assert.equal(q.scene.players.length,5)
}
{// Pings work at once in a new map, however long the last one had been open.
 const w=new Game({online:true}),p=join(w,1,'甲')
 run(w,60);w.send(p,{op:'ping',x:p.x,y:p.y});w.travel(p,20);w.flush()
 w.send(p,{op:'ping',x:p.x,y:p.y})
 assert(p.scene.fxQueue.some(f=>f.type==='ping'))
}
{// A field boss a party gave up on is back to one hero's worth of health.
 const w=new Game({online:true}),team=[1,2,3,4,7].map((h,i)=>join(w,h,'甲'+i)),g=team[0].scene
 const e=g.mobs.find(v=>v.sig==='toll'),base=e.mhp,count=()=>g.mobs.filter(v=>v.group===e.group&&!v.dead).length
 for(const p of team){Object.assign(p,g.grid.nearest(e.x+30,e.y+20));p.hp=p.mhp=1e7;p.stat.power=1}
 const pack=count()
 run(w,1);for(const p of team)g.hit(p,e,1);run(w,1);e.hp=e.mhp*.2;run(w,3)
 assert(e.mhp>base*3&&e.rage&&count()>pack,'the party fight did not escalate')
 for(const p of team.slice(1))w.remove(p)
 const [p]=team,away=g.grid.nearest(e.home.x-420,e.home.y)
 Object.assign(p,away,{lock:0,route:null});run(w,40)
 assert.equal(e.mhp,base);assert.equal(e.hp,base);assert(!e.rage&&e.calls.every(c=>!c.done));assert(count()<=pack)
}
{// One broken map neither stops the world nor holds its heroes.
 const faults=[],w=new Game({online:true,onError:(e,z)=>faults.push(z.z.id)}),a=join(w,1,'甲'),b=join(w,2,'乙')
 w.returnHome(b,8)
 const t=b.scene.t,bad=a.scene;bad.tickFields=()=>{throw Error('test')}
 run(w,2)
 assert(b.scene.t-t>1.9);assert.equal(faults.length,30);assert.equal(a.scene.z.id,8)
 assert(w.scene(1)!==bad);w.returnHome(a,1);run(w,1);assert.equal(faults.length,30)
}
{// The client is told the pace the server walks at, and only that.
 const w=new Game({online:true}),p=join(w,8,'甲'),pace=()=>w.snapshot(p).me.boost
 run(w,.1);assert.equal(pace(),1)
 p.data.tasks.push('whale');p.speed=60;run(w,.1);assert.equal(pace(),1)
 w.send(p,{op:'cast',i:2,x:p.x,y:p.y});run(w,.5);assert.equal(pace(),1.2)
 run(w,3);assert.equal(pace(),1)
}
{// Asking again and again for one far place still gets there.
 const w=new Game(),p=join(w,1,'甲'),to=zones[1].points.find(b=>b.id==='bell1')
 p.scene.mobs=[];Object.assign(p,{x:1456,y:1484})
 for(let i=0;i<30*40&&dst(p,to)>21;i++){if(i%5===0)w.send(p,{op:'go',x:to.x,y:to.y});w.tick();w.flush()}
 assert(dst(p,to)<=21,'walked in circles at '+[p.x|0,p.y|0])
}
{// The three mirrors: visible from afar, answered by walking up, never a guess.
 for(let real=1;real<=3;real++)for(const ink of [false,true]){
  const w=new Game(),p=join(w,1,'甲');w.begin([p],10,false);w.flush()
  const g=p.scene,seen=id=>g.visiblePoints(p).find(b=>b.id===id);g.mobs=[];p.hp=p.mhp=1e7
  assert.equal(g.z.id,10);assert(!seen('mirror1'))
  g.rng=()=>(real-.5)/3
  for(const id of ['folioW','folioE'])g.mechanism(p,g.point(id))
  assert.equal(g.correct,'mirror'+real);g.mobs=[]
  for(let i=1;i<=3;i++){const b=seen('mirror'+i);assert(b.marked&&b.cold&&!b.spent,'a mirror hides')}
  let steps=0,fakes=0
  if(ink){p.extra=1;g.useExtra(p);assert.equal(p.extra,0)}
  while(!g.truth&&steps++<4){
   const o=g.goal(p);assert(o.id?.startsWith('mirror')&&!g.point(o.id).looked,'the arrow points at a finished mirror')
   Object.assign(p,{x:o.x,y:o.y+20});run(w,.2)
   if(o.id!==g.correct){fakes++;const b=seen(o.id);assert(b.spent&&!b.marked);assert.equal(g.mobs.filter(v=>v.group==='error').length,fakes)}
  }
  assert(g.truth&&steps<=3);if(ink)assert.equal(fakes,0)
  const b=seen(g.correct);assert(b.marked&&!b.cold&&b.name==='真镜');assert.equal(g.goal(p).id,g.correct)
  Object.assign(p,{x:b.x,y:b.y+15});g.mobs=[];g.interact(p);assert(g.flags.mirror&&g.ready())
 }
}
{// Scripts and pages travel compressed; hashed addresses are kept for good.
 const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
 const get=(path,headers={},method='GET')=>new Promise((yes,no)=>http.request(host.url+path,{headers,method},r=>{
  const list=[];r.on('data',d=>list.push(d));r.on('end',()=>yes({code:r.statusCode,h:r.headers,body:Buffer.concat(list)}))
 }).on('error',no).end())
 try{
  const raw=readFileSync('public/privacy.html')
  for(const [kind,open] of [['br',brotliDecompressSync],['gzip',gunzipSync]]){
   const r=await get('/privacy.html',{'accept-encoding':kind})
   assert.equal(r.h['content-encoding'],kind);assert(open(r.body).equals(raw));assert(r.body.length<raw.length*.7)
   assert.equal(+r.h['content-length'],r.body.length)
   assert.equal((await get('/privacy.html',{'accept-encoding':kind,'if-none-match':r.h.etag})).code,304)
   const head=await get('/privacy.html',{'accept-encoding':kind},'HEAD')
   assert.equal(head.body.length,0);assert.equal(head.h['content-length'],r.h['content-length'])
  }
  const plain=await get('/privacy.html');assert(!plain.h['content-encoding']&&plain.body.equals(raw))
  const art=q=>get('/public/map30.webp'+q,{'accept-encoding':'gzip, br'},'HEAD').then(r=>r.h)
  assert((await art('?v=0123456789abcdef'))['cache-control'].includes('immutable'))
  assert(!(await art(''))['cache-control'].includes('immutable'));assert(!(await art(''))['content-encoding'])
 }finally{await host.close()}
}
console.log('PASS party room, ping, field boss reset, broken map, pace, repeated route, three mirrors, compressed files')
