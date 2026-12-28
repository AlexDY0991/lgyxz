import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,step} from '../src/core.js'
import {makeItem} from '../src/gear.js'
import {addItem,stats} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {validGather,wants} from '../src/gather.js'
import {geared} from './runs.mjs'
const rng=seedRng(72),w=new Game({rng}),p=w.join(geared(1,20,2)),q=w.join(geared(3,20,2)),g=p.scene,dist=w.distribution
g.mobs=[]
const choose=value=>w.send(p,{op:'gear',action:{op:'gather',value}})
const tick=(n=60)=>{for(let i=0;i<n;i++)w.tick()}
const equip=rank=>makeItem(rank,0,20,rng,-1,p.hero)
const drop=(rank,crew=[p],owner=p)=>dist.place(g,{x:p.x,y:p.y},equip(rank),owner,crew)
const mat=(n=1)=>dist.material(g,{x:p.x,y:p.y},p,'stone',n)
const has=d=>g.drops.has(d.id),bag=()=>p.data.bag.length
const old=stats(p.data)
for(const bad of [6,7,14,15,22,23,30,31,32,1.1,-1,true,'1',null,[],{},NaN,Infinity]){
 choose(bad);assert.equal(p.data.gather,undefined)
 assert.equal(readProfile({...p.data,gather:bad}).gather,undefined)
}
for(let v=0;v<16;v++)if(validGather(v)){
 const legacy=v+16
 assert(!validGather(legacy))
 assert.equal(readProfile({...p.data,gather:legacy}).gather||0,v)
 choose(legacy);assert.equal(p.data.gather||0,v)
 assert(!('wisp' in w.snapshot(p).me))
 choose(0)
 choose(v);assert.equal(readProfile(structuredClone(p.data)).gather||0,v)
 for(let rank=0;rank<5;rank++)assert.equal(wants(v,{rank}),!!(v%8)&&rank+1>=v%8)
 assert.equal(wants(v,{material:'stone'}),!!(v&8))
}
assert.deepEqual(stats(p.data),old)
choose(0);assert(!('gather' in p.data))
const a=drop(2),b=mat(3),c=drop(4),low=drop(1)
tick();assert([a,b,c,low].every(has))
choose(16);tick();assert([a,b,c,low].every(has))
assert(!('gather' in p.data));assert(!('wisp' in w.snapshot(p).me))
assert(!('wisp' in w.snapshot(q).units.find(u=>u.id===p.id)))
choose(3);tick(12);assert(!has(a)&&!has(c)&&has(b)&&has(low));assert.equal(bag(),9)
for(const bad of [22,31,32,43,2**32+11,'27',null])choose(bad)
assert.equal(p.data.gather,3);assert(!('wisp' in w.snapshot(p).me))
w.send(p,{op:'use',id:a.id});assert.equal(bag(),9)
choose(8);const start=p.data.stone;mat(2);tick()
assert.equal(p.data.stone,start+5);assert(has(low));assert(!has(b))
w.send(p,{op:'use',id:low.id});assert.equal(bag(),10)
choose(9)
const far=Object.assign(mat(),step(p,1,64)),wall=mat(),other=drop(2,[q],q)
const clear=g.grid.clear
g.grid.clear=(a,b)=>b!==wall&&clear.call(g.grid,a,b)
const pos=[p.x,p.y];tick();assert([far,wall,other].every(has))
assert.deepEqual([p.x,p.y],pos)
g.grid.clear=clear;Object.assign(far,{x:p.x,y:p.y})
const sweep=()=>{w.frame+=12;dist.tick()}
for(const flag of ['dead','disconnected','duel','trade','bot']){
 const was=p[flag];p[flag]=true;sweep();assert(has(far)&&has(wall),flag);p[flag]=was
}
sweep();assert(!has(far)&&!has(wall));assert.equal(p.data.stone,start+7)
p.party=q.party=77
const shared=drop(1,[p,q]),roll=drop(4,[p,q])
dist.spill(g,p,equip(2),[p.id],q.id)
const lost=[...g.drops.values()].at(-1)
g.t+=2;sweep();assert([shared,roll,lost].every(has))
dist.vote(p,roll.id,'pass');dist.vote(q,roll.id,'pass');sweep()
assert(!roll.rolling&&[shared,roll,lost].every(has))
const rare=drop(4);g.t+=.8;sweep();assert(has(rare))
while(bag()<36)addItem(p.data,1,1)
g.t+=1;sweep();assert(!has(rare));assert.equal(p.data.bag.at(-1).page,2)
assert.equal(bag(),37);assert(g.fxQueue.some(f=>f.type==='loot'&&f.rare&&f.personal))
const expired=mat();expired.expires=w.time;g.t+=3;sweep();assert.equal(p.data.stone,start+7)
console.log('PASS gather thresholds, manual overrides, legacy migration, privacy, full bag, walls, distance, trade, expiry, ownership, rolls and PK')
// Identical auto-loot receipts must both survive before a snapshot is flushed.
p.mail=[]
for(let i=0;i<2;i++){mat(2);g.t+=2;sweep()}
assert.deepEqual(p.mail.map(q=>q.materials),[2,2])
assert.equal(p.data.stone,start+11)
