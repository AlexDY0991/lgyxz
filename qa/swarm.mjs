/** 碎影 and 连斩 (src/swarm.js): a pack lets its shadows out once, they fall to
 * a skill or two plain blows, give nothing, hold nothing up, and every tenth
 * cut in a row rings the bell. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,dst,U} from '../src/core.js'
import {live} from '../src/combat.js'
import {TUNE} from '../src/tune.js'
import {VIGIL,TOWER} from '../src/vigil.js'
import {geared} from './runs.mjs'

const start=(zone,o={},hero=12,lv=16)=>{
 const w=new Game({rng:seedRng(5),online:true,...o}),p=w.join(geared(hero,lv,2,1));if(zone)w.begin([p],zone,false)
 const g=p.scene,run=sec=>{for(let i=0;i<sec*30;i++)w.tick()}
 return {w,p,g,run,shades:()=>g.mobs.filter(v=>v.shard&&live(v)),pack:id=>g.mobs.filter(v=>v.group===id&&live(v))}
}
const near=(p,v)=>{p.x=v.x+24;p.y=v.y;p.invuln=1e9}

// Later field packs still address the crystal wolf as "shard". The
// rendering prefix of small shades must never select that combat record.
{
 const {g,p}=start(20,{marks:false,swarm:true})
 const wolf=g.spawn('shard',p,'probe'),shade=g.spawn('shade',p,'probe~')
 assert.deepEqual([wolf.name,wolf.model,wolf.style],['晶脊狼','hound','leap'])
 assert.deepEqual([shade.name,shade.model,shade.style],['碎影','shard','nip'])
 assert(shade.scale<wolf.scale&&shade.mhp<wolf.mhp)
}

// A sleeping pack shows none; the first sight of a hero lets them out, once.
{
 const {p,g,run,shades}=start(20,{marks:false,swarm:true}),v=g.mobs.find(v=>v.nest)
 assert.equal(v.nest,TUNE.brood);assert.equal(shades().length,0)
 near(p,v);run(.4)
 const out=shades();assert.ok(out.every(q=>q.name==='碎影'&&q.style==='nip'&&q.scale===.56));assert.equal(out.length,TUNE.brood);assert.ok(!v.nest)
 for(const s of out){assert.equal(s.group,v.group+'~');assert.equal(s.lv,v.lv);assert.equal(s.aggro,p.id)}
 // They crowd round, and never all bite at once: six of them for ten seconds
 // cost less than a quarter of the health of somebody who just stands there.
 p.invuln=0;p.stun=1e9;for(const m of g.mobs)if(!m.shard){m.stun=1e9;m.gone=!m.nest&&m!==v}
 const from=p.hp;let healed=0,last=p.hp;for(let i=0;i<300;i++){run(1/30);if(p.hp>last)healed+=p.hp-last;last=p.hp}
 const lost=(from-p.hp+healed)/p.mhp;assert.ok(lost>.02&&lost<.25,'bites '+lost)
 assert.equal(shades().length,TUNE.brood)
 assert.ok(shades().every(s=>dst(s,p)<30))
 // One skill each, two plain blows at most; nothing dropped, nothing learned.
 p.stun=0;const xp=p.data.xp,gold=p.data.gold,drops=g.drops.size,[a,b]=shades()
 g.hit(p,a,.01,{seen:new Set(),key:'H12Q'});assert.ok(a.dead)
 p.stat.crit=0;g.hit(p,b,.01,null,'basic');assert.ok(live(b));g.hit(p,b,.01,null,'basic');assert.ok(b.dead)
 assert.deepEqual([p.data.xp,p.data.gold,g.drops.size],[xp,gold,drops])
 // The pack is what counts: it falls, and what is left of its shadows goes.
 for(const m of g.mobs.filter(m=>m.group===v.group))g.kill(m,p)
 assert.ok(shades().length>0);assert.ok(!g.groupAlive(v.group))
 run(1.4);assert.equal(shades().filter(m=>m.group===v.group+'~').length,0)
}
// Whoever is cut down before it could turn round still lets them out.
{
 const {p,g,shades}=start(20,{marks:false,swarm:true}),v=g.mobs.find(v=>v.nest);near(p,v);g.kill(v,p)
 assert.equal(shades().length,TUNE.brood)
}
// None in port, with the two moss of the first lesson, in the trials, or
// where the count is switched off.
{const {w,p}=start(0);w.scene(8).enter(p);w.tick();assert.equal(p.scene.z.id,8);assert.ok(p.scene.mobs.every(v=>!v.nest))}
{const {g}=start(0,{},1,1);assert.equal(g.z.id,1);assert.ok(g.mobs.filter(v=>v.group==='first').every(v=>!v.nest));assert.ok(g.mobs.some(v=>v.nest===TUNE.broodField))}
for(const id of [VIGIL,TOWER])assert.ok(start(id,{},12,20).g.mobs.every(v=>!v.nest))
assert.ok(start(20,{swarm:false}).g.mobs.every(v=>!v.nest))
// However many packs wake together, one hero never has a sea of them.
{
 const {p,g,run,shades}=start(9,{marks:false,swarm:true});p.invuln=1e9
 for(const v of g.mobs)if(v.nest){v.x=v.home.x=p.x+20;v.y=v.home.y=p.y;v.aggro=p.id}
 run(1);assert.ok(shades().length<=TUNE.broodMax&&shades().length>TUNE.brood)
}
// 连斩: ten notes, a bell on the tenth, over after five seconds without a cut.
{
 const {w,p,g,run}=start(20,{marks:false,swarm:true});for(const m of g.mobs)m.gone=true;run(.1);p.invuln=1e9
 const spawn=(x=30)=>{const v=g.spawn('shade',{x:p.x+x,y:p.y},'none~');v.shard=true;v.fadeAt=1e9;v.stun=1e9;v.model='shard2';return v}
 const notes=[];const fx=g.fx;let rung=[]
 g.fx=function(t,o,d={}){if(t==='death'&&d.small)notes.push(d.note);if(d.peal)rung.push(d.peal);return fx.call(this,t,o,d)}
 for(let i=0;i<9;i++)g.kill(spawn(),p)
 assert.deepEqual(notes,[0,1,2,3,4,5,6,7,8]);assert.equal(p.rush.n,9);run(.3);assert.equal(rung.length,0)
 assert.equal(w.snapshot(p).me.id,p.id);assert.equal(w.snapshot(p).rush.n,9)
 const bystander=spawn(50),far=spawn(150);p.cool[p.book[0]]=g.t+5;const cool=p.cool[p.book[0]]
 g.kill(spawn(),p);assert.equal(notes.at(-1),9);run(.4)
 assert.deepEqual(rung,[1]);assert.ok(bystander.dead);assert.ok(live(far));assert.equal(p.cool[p.book[0]],cool-1)
 assert.equal(p.rush.n,11)
 run(5.2);assert.equal(w.snapshot(p).rush,undefined);g.kill(spawn(),p);assert.equal(p.rush.n,1);assert.equal(p.bestRush,11)
 assert.deepEqual(g.run.cuts[p.id],{n:12,best:11})
}
// What a client hears of one: that it is a shadow, and which colour.
{
 const {w,p,g,run}=start(22,{marks:false,swarm:true}),v=g.mobs.find(v=>v.nest);near(p,v);run(.4)
 const seen=w.snapshot(p).units.filter(u=>u.shard);assert.equal(seen.length,TUNE.brood);assert.ok(seen.every(u=>/^shard\d$/.test(u.model)))
}
console.log('swarm ok')
