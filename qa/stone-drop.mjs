// Run the presentation clock against the same personal view and receipts
// as the game. No graphics driver or audio device required.
import assert from 'node:assert/strict'
import {StoneDrops} from '../src/stone-drop.js'
import {Playbill} from '../src/playbill.js'
import {createProfile} from '../src/loot.js'

const play=new Playbill('H01P'),p=play.actor,g=p.scene,w=play.world,d=w.distribution
const pal=w.join(createProfile(2,true))
pal.scene.leave(pal);g.enter(pal,{x:p.x,y:p.y})
p.party=pal.party=9
const stones=new StoneDrops(),voices=[],bells={voice(...args){voices.push(args)}}
function frame(time,enabled=true,beat=null){
 g.t=time
 const f=w.snapshot(p)
 stones.step(f,f.events,bells,time*1000,enabled,beat)
 w.flush()
 return f
}
function add(kind,owner=p){return d.material(g,{x:p.x,y:p.y},owner,kind)}
const attacks=()=>voices.filter(v=>v[4]==='wind').map(v=>v[3])
frame(10)
add('stone');add('soul',pal)
frame(10.1)
assert.equal(stones.live.size,0)
g.drops.clear()
const one=add('bless')
assert.ok(!d.view(pal).drops.some(q=>q.id===one.id))
frame(10.2);frame(10.39)
assert.equal(voices.length,0)
const f=frame(10.44)
stones.step(f,[],bells,10450,true)
assert.deepEqual(attacks(),[0])
const before=p.data.bless
assert.ok(d.pickup(g,p,one))
const got=frame(10.49)
assert(stones.handled.has(got.events.find(e=>e.type==='loot')))
assert.equal(p.data.bless,before+1)
assert.equal(stones.trails.length,1)
// Draw the return at least once. The airborne mesh is gone at this point.
{
 let lights=0
 const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}}),
  drawImage(_,x,y){assert(Number.isFinite(x)&&Number.isFinite(y));lights++}
 },{get:(g,k)=>g[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{stones.flights(ctx,(x,y)=>[x,y],false,true)}finally{delete globalThis.document}
 assert(lights>0)
}
assert.deepEqual(attacks(),[0])
frame(11)
assert.equal(stones.trails.length,0)
add('soul');add('soul');add('bless')
frame(11.05);frame(11.36);frame(11.44)
assert.deepEqual(attacks(),[0,0,.165,.11])
stones.reset()
frame(11.46);frame(11.82)
assert.equal(attacks().length,4)
add('soul');frame(11.92);frame(12.06,false);frame(12.41)
assert.equal(attacks().length,4)
add('bless');stones.reset();frame(12.51);frame(12.9)
assert.equal(attacks().length,4)
const off=add('bless');off.x+=300
frame(13);frame(13.3)
off.x-=300;frame(13.5)
assert.equal(attacks().length,4)
const end={beat:'fell',at:13500}
add('soul');frame(13.6,true,end);frame(14,true,end);frame(14.8,true,end);frame(15.2,true,end)
assert.equal(attacks().length,4)
frame(15.35,true,end)
assert.equal(attacks().length,6)
g.drops.clear();frame(16)
const early=add('bless')
frame(16.06)
assert.ok(d.pickup(g,p,early));frame(16.14)
assert.equal(attacks().length,7)
frame(16.8)
const old=add('soul');old.start=14
frame(17);g.drops.delete(old.id);frame(17.3)
assert.equal(stones.trails.length,0)
assert.equal(attacks().length,7)
const mixed=add('bless');add('stone');frame(17.4)
assert.ok(d.pickup(g,p,mixed));frame(17.5)
// The receipt names the stone, so another drop on the same spot cannot blur it.
assert.equal(stones.trails.length,1)
frame(18.2);g.drops.clear()
// Two stones and a heap taken in one automatic sweep: both stones answer.
const pair=[add('bless'),add('soul')],heap=add('stone'),sweep=[]
frame(18.3)
for(const q of [heap,...pair])assert.ok(d.pickup(g,p,q,sweep))
frame(18.4)
assert.equal(stones.trails.length,2)
frame(19.2)
// A receipt without a name never moves a stone.
const plain=add('bless');frame(19.3)
g.drops.delete(plain.id);g.fx('loot',plain,{to:{x:p.x,y:p.y},source:p.id,personal:true});frame(19.4)
assert.equal(stones.trails.length,0)
console.log('PASS blessing, soul, ordinary drops, party isolation, early pickup, cluster, stale/hidden replay, boss hold, named receipts and automatic sweeps')

// End-to-end auto pickup. A second material shares a batch with blessing,
// while rarer soul stays on the ground for the longer rule timer.
{
 const arena=new Playbill('H01P'),player=arena.actor,scene=player.scene,dist=arena.world.distribution
 const here={x:player.x,y:player.y},fx=new StoneDrops()
 const heard=[],spans=[],old=[player.data.bless,player.data.soul]
 player.data.gather=8
 for(let i=0;i<48;i++){
  if(i===2)for(const mat of ['bless','soul','stone'])dist.material(scene,here,player,mat)
  const snap=arena.advance(.05)
  fx.step(snap,snap.events,{voice(...args){if(args[4]==='wind')heard.push(i)}},i*50,true)
  for(const e of fx.handled)spans.push(i)
 }
 assert.deepEqual([player.data.bless,player.data.soul],[old[0]+1,old[1]+1])
 assert.equal(spans.length,2);assert(spans[1]>spans[0])
 assert.equal(heard.length,3);assert(Math.max(...heard)<spans[0])
 assert.equal(fx.live.size,0)
 console.log('PASS real gather tick and two timed pickups',spans)
}

// The body of each chime must stay in the bright register, with no
// sub-octave thump or descending sine ramp underneath it.
const modes=voices.filter(v=>v[4]==='sine')
assert(modes.every(([hz,,,,,end])=>hz>=1900&&hz===end))
assert.deepEqual([...new Set(modes.filter(v=>v[1]>1.4).map(v=>v[0]))],[2240,1990,2650])
console.log('PASS fixed bright glass modes, no low strike')
