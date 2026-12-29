/** 路上的事 and 没说完的话 (src/wayside.js, src/whispers.js): each of the eight
 * can be won, each ends by itself, nothing is left behind, and every sentence
 * can be walked to. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {createProfile,required} from '../src/loot.js'
import {seedRng,dst,step,dir} from '../src/core.js'
import {live} from '../src/combat.js'
import {nav,zones} from '../src/world.js'
import {WAYS,wayKinds,wayKey,met,startWay,hidden,WARES,OIL,oiled,wayView,COMPANY} from '../src/wayside.js'
import {WORDS,WORD_GIFTS,wordKey,heard} from '../src/whispers.js'
import {debut} from '../src/core.js'
import {TUNE} from '../src/tune.js'
import {geared} from './runs.mjs'

/** A hero on an open map, with its dens asleep somewhere else. */
const start=(kind,{zone=1,lv=10,hero=12,seed=3,at}={})=>{
 const w=new Game({rng:seedRng(seed),online:true,marks:false,roads:true}),p=w.join(geared(hero,lv,2,2));w.scene(zone).enter(p,at||null)
 const g=p.scene;for(const m of g.mobs)m.gone=true;w.tick();p.data.daily=null
 const run=(sec,each)=>{for(let i=0;i<sec*30;i++){p.lastAction=w.time;if(each?.(i)===true)return true;w.tick()}return false}
 const go=o=>{const q=g.grid.nearest(o.x,o.y);p.x=q.x;p.y=q.y;p.route=null}
 const way=kind&&startWay(g,p,kind);if(kind)assert.ok(way,kind)
 return {w,p,g,way,run,go,over:()=>!g.ways.includes(way),clean:()=>{assert.equal(g.ways.length,0);assert.ok(!g.points.some(b=>b.way));run(3);assert.ok(!g.mobs.some(m=>live(m)&&String(m.group).startsWith('way')));assert.ok(!g.players.some(q=>q.bot))}}
}
const paid=(k,s,won=true)=>assert.equal(s.p.data.seen.includes(wayKey(k)),won,k+(won?' should pay':' should not pay'))

// Follow the moth from stop to stop and dig where it stays.
{
 const s=start('moth'),{way,p,g,run,go}=s;let hops=0
 assert.ok(way.beads.length>=3);const gold=p.data.gold
 assert.ok(run(70,()=>{if(way.dig)return true;const to=way.beads[way.i];if(dst(way.fly,to)<8){go(to);hops++}}))
 go(way.dig);g.interact(p,way.dig.id);run(2);assert.ok(s.over());paid('moth',s);assert.ok(p.data.gold>gold);s.clean()
}
// The watchman: hold on for him; left alone he gives up his post.
{
 const s=start('rescue'),{way,p,g,run,go}=s;go(way);run(.5);assert.ok(way.on)
 const foes=g.mobs.filter(m=>m.group===way.id);assert.equal(foes.length,4);foes.forEach(m=>assert.ok(Math.abs(m.lv-10)<=1))
 for(const m of foes)g.kill(m,p);run(1);assert.ok(s.over());paid('rescue',s);assert.ok(p.tip&&hidden(g,p).slice(0,3).some(o=>o.key===p.tip.key),'he marks what is hidden near by');s.clean()
 const t=start('rescue');t.p.x=t.way.x+150;t.p.invuln=1e9;for(const m of t.g.mobs)m.stun=1e9
 t.p.x=t.g.grid.nearest(t.way.x+200,t.way.y).x;t.run(.2);assert.ok(t.way.on)
 assert.ok(t.run(62,()=>t.over()),'it ends');paid('rescue',t,false);t.clean()
}
// The thief runs, bleeds coins, and gets away from somebody who only looks.
{
 const s=start('thief'),{way,p,g,run,go}=s,e=g.mobs.find(m=>m.id===way.foe);go({x:e.x+40,y:e.y});const from={x:e.x,y:e.y}
 run(3);assert.ok(way.on);assert.ok(dst(from,e)>70,'it runs');assert.ok(g.grid.clear(e,{x:e.x+.5,y:e.y}))
 const gold=p.data.gold;p.x=e.x;p.y=e.y;e.hp=e.mhp*.45;e.tags.set(p.id,g.t);run(.2);assert.ok(p.data.gold>gold,'coins for a blow')
 g.kill(e,p);run(.3);assert.ok(s.over());paid('thief',s);s.clean()
 const t=start('thief');t.go({x:t.way.x+40,y:t.way.y});assert.ok(t.run(40,()=>{t.p.invuln=1e9;t.p.attackAt=1e9;return t.over()}));paid('thief',t,false);t.clean()
}
// The voice: walk on and it falls silent; turn to it and fight yourself.
{
 const s=start('voice'),{way,p,run}=s;assert.ok(dst(way,p)>70)
 assert.ok(run(24,()=>{assert.ok(dst(way,p)>44);return s.over()}));paid('voice',s);s.clean()
 const t=start('voice');t.go(t.way);t.run(.2);assert.ok(t.way.turned);const foes=t.g.mobs.filter(m=>m.group===t.way.id&&live(m))
 assert.equal(foes.filter(m=>m.shard).length,5);const boss=foes.find(m=>!m.shard);assert.equal(boss.name,'你的影子');t.g.kill(boss,t.p);t.run(.2);assert.ok(t.over());paid('voice',t);t.clean()
}
// Three bells: twice in the order they rang; a wrong one only plays it again.
{
 const s=start('bells'),{way,p,g,run,go}=s;go(way);run(.2);assert.ok(way.on);let wrong=true
 for(const n of [3,4]){
  run(6,()=>!way.play);assert.equal(way.seq.length,n)
  if(wrong){wrong=false;const i=(way.seq[0]+1)%3;go(way.spots[i]);g.interact(p,way.id+'bell'+i);assert.ok(way.play);run(8,()=>!way.play)}
  for(const i of [...way.seq]){go(way.spots[i]);run(.35);assert.equal(g.closestPoint(p)?.n,i);g.interact(p,way.id+'bell'+i)}
 }
 run(.2);assert.ok(s.over());paid('bells',s);s.clean()
}
// Stars: stand where one lands. All eight can be reached at a run.
{
 const s=start('star'),{way,p,run,go}=s;go(way);run(.2)
 let last=null;assert.ok(run(30,()=>{const o=way.orbs.find(o=>!o.done);if(o){if(o!==last&&last)assert.ok(dst(last,o)<84*2.1,'near enough to run to');last=o;go(o)}return s.over()}))
 assert.equal(way.got,8);paid('star',s);s.clean()
 const t=start('star');t.go(t.way);t.run(.2);t.go({x:t.way.x+140,y:t.way.y});assert.ok(t.run(30,()=>t.over()))
}
// 老沙 sells each thing once, for gold, and what he sells works.
{
 const s=start('peddler'),{way,p,g,w,run,go}=s;go(way);run(.2);assert.ok(way.on);p.data.gold=1000;p.data.potions=0;p.hp=p.mhp*.3
 const buy=id=>g.touch?.(id)||g.interact(p,way.id+id)
 for(const q of WARES){const gold=p.data.gold;go(g.point(way.id+q.id));buy(q.id);assert.equal(p.data.gold,gold-q.cost(way.lv));buy(q.id);assert.equal(p.data.gold,gold-q.cost(way.lv),'once each')}
 assert.equal(oiled(p),OIL);assert.equal(p.data.potions,3);assert.equal(p.hp,p.mhp);assert.ok(p.tip)
 assert.ok(w.snapshot(p).way.oil>590);w.time+=601;assert.equal(oiled(p),1)
 assert.ok(run(80,()=>s.over()));s.clean()
 const t=start('peddler');t.go(t.way);t.run(.2);t.p.data.gold=0;t.go(t.g.point(t.way.id+'oil'));t.g.interact(t.p,t.way.id+'oil');assert.ok(!t.p.oil&&t.p.data.gold===0)
}
// A companion walks and fights beside one hero, and is gone afterwards.
{
 const s=start('friend'),{way,p,g,w,run}=s,q=g.players.find(v=>v.bot);assert.ok(q&&debut.includes(q.hero)&&q.hero!==p.hero);assert.equal(q.stat.lv,p.stat.lv)
 const foe=g.spawn('moss',step(p,1,50),'x');foe.hp=foe.mhp=400;foe.aggro=p.id;p.attackAt=1e9;p.invuln=1e9
 run(12);assert.ok(foe.hp<400,'they lend a hand');assert.ok(dst(p,q)<220);const n=p.data.bag.length
 assert.equal(w.snapshot(p).peers.filter(v=>v.bot).length,1)
 const other=w.join(geared(1,10,2,2));g.enter(other,{x:p.x,y:p.y});assert.equal(w.snapshot(other).peers.filter(v=>v.bot).length,0,'only beside whom they came for')
 assert.ok(run(160,()=>s.over()));paid('friend',s);assert.ok(!g.players.includes(q));g.leave(other);s.clean()
 const t=start('friend');t.g.leave(t.p);assert.ok(!t.g.players.length,'nobody stays behind on an empty map');t.w.scene(8).enter(t.p);t.run(1)
 for(const h of debut)assert.equal(COMPANY[h].length,2)
}
// They come by themselves: not in port, in a fight, a duel or a dungeon, the
// moth first, no two alike in a row, eight different ones in eight.
{
 const s=start(null,{lv:14,seed:9}),{w,p,g,run}=s,order=[];p.data.seen=[];p.data.tasks.push(...['g1','g2','g3','g4','g5'])
 assert.ok(!run(TUNE.wayFirst-5,()=>g.ways.length>0));p.lastHit=g.t+1e6;run(20);assert.equal(g.ways.length,0,'never in a fight');p.lastHit=-99
 for(let i=0;i<8;i++){
  assert.ok(run(30,()=>g.ways.length>0),'one comes ('+i+')');const v=g.ways[0];order.push(v.kind);assert.equal(g.ways.length,1);assert.equal(v.for,p.id)
  v.until=0;v.bye=true;run(.2);for(const x of [...g.ways]){x.until=0;x.bye=true}run(.3);assert.ok(p.wayAt>w.time+40);p.wayAt=w.time
 }
 assert.equal(order[0],'moth');assert.equal(new Set(order).size,8,order.join())
 const port=start(null,{zone:8});port.p.wayAt=0;port.run(10);assert.equal(port.g.ways.length,0)
 const den=new Game({rng:seedRng(2),online:true,marks:false,roads:true}),q=den.join(geared(1,16,2,2));den.begin([q],20,false);q.wayAt=0;for(let i=0;i<300;i++)den.tick();assert.equal(q.scene.ways.length,0)
 const off=new Game({rng:seedRng(2),roads:false}),o=off.join(geared(1,16,2,2));off.scene(1).enter(o);o.wayAt=0;for(let i=0;i<300;i++){o.lastAction=off.time;off.tick()}assert.equal(o.scene.ways.length,0)
}
// All eight met: once, and only once, something for it.
{
 const s=start('voice'),{p,g,run}=s;p.data.seen=wayKinds.filter(k=>k!=='voice').map(wayKey);const n=p.data.journal.length
 run(24,()=>s.over());assert.equal(met(p.data).length,8);assert.ok(p.data.journal.some(j=>JSON.stringify(j).includes('都遇见过了')))
}
// The sentences: on walkable ground, reachable, apart from each other, and
// heard to the end by walking in. The last one closes the book.
{
 assert.equal(WORDS.length,24);assert.equal(new Set(WORDS.map(o=>o.id)).size,24)
 for(const o of WORDS){const n=nav(o.zone),q=n.nearest(o.x,o.y);assert.ok(dst(q,o)<9,o.id);const z=zones[o.zone],path=n.path({x:z.spawn[0],y:z.spawn[1]},q);assert.ok(path?.length&&dst(path.at(-1),q)<14,o.id+' cannot be walked to');assert.ok(o.a.endsWith('——')&&o.b.startsWith('——'))}
 const s=start(null,{lv:18}),{w,p,g,run,go}=s;p.wayAt=1e12;p.data.seen=WORDS.slice(1).map(wordKey);const o=WORDS[0]
 go({x:o.x+300,y:o.y});run(.5);let v=w.snapshot(p).way.hush;assert.ok(v&&v.text===undefined,'only a direction from far off');assert.ok(Math.abs(Math.sin(v.a-dir(p,o)))<.05)
 go({x:o.x+90,y:o.y});run(.5);assert.equal(w.snapshot(p).way.hush.text,o.a)
 go(o);run(.5);assert.equal(heard(p.data),24);assert.equal(w.snapshot(p).way.spoke.b,o.b);assert.ok(p.data.journal.some(j=>JSON.stringify(j).includes('都说完了')))
 const bag=p.data.gold;go({x:o.x+60,y:o.y});run(.5);go(o);run(1);assert.equal(p.data.gold,bag,'once')
 assert.deepEqual(WORD_GIFTS.map(v=>v.n),[6,12,18,24])
}
console.log('路上的事通过：8 种都能完成也会自己结束，24 句话都走得到。')
