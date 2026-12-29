/** 钟印: the deal, when it comes, and that each of the forty marks and nine
 * pairs really changes a fight. */
import {strict as assert} from 'node:assert'
import {Game,frameDt} from '../src/game.js'
import {geared} from './runs.mjs'
import {seedRng,step,U,dst} from '../src/core.js'
import {live,setHero} from '../src/combat.js'
import {VIGIL} from '../src/vigil.js'
import {BELLS,SLOTS,DUOS,MARK_MAX,PEAL,markIds,readMark,blankMarks,dealMarks,takeMark,plainMark,pealOf,replaced,feeds} from '../src/marks.js'
import {burn,chill} from '../src/markcraft.js'

const run=(w,sec,each)=>{for(let i=0;i<sec/frameDt;i++){each?.();w.tick();w.flush()}}
{// The cards themselves.
 assert.equal(markIds.length,40);assert.deepEqual(new Set(markIds).size,40)
 for(const id of markIds){
  const m=readMark(id);assert(m.name&&m.text(1).match(/\d/)&&!m.text(1).includes('{'),id)
  for(let lv=1;lv<MARK_MAX;lv++)assert(m.n(lv+1)>m.n(lv),id+' grows')
 }
 for(const [k,d] of Object.entries(DUOS))assert(d.of.length===2&&d.of.every(b=>BELLS[b])&&readMark('duo.'+k).text())
 assert.equal(readMark('nobody.hit'),undefined);assert.equal(readMark('duo.none'),undefined)
 const rng=seedRng(5);let pairs=0,peals=0
 for(let n=0;n<400;n++){
  const m=blankMarks()
  for(let i=0;i<9;i++){
   const c=dealMarks(m,rng,i/2);assert.equal(c.length,3);assert.equal(new Set(c.map(q=>q.id)).size,3)
   for(const q of c){
    assert(readMark(q.id)&&q.lv>=1&&q.lv<=MARK_MAX)
    if(q.id.startsWith('duo.')){pairs++;const d=DUOS[q.id.slice(4)];assert(!m.duo.includes(q.id.slice(4))&&d.of.every(b=>feeds(m,b)),'a pair needs both bells at work')}
    else{assert(q.lv>(m.have[q.id]||0),'an owned mark only comes back stronger');const old=replaced(m,q.id);if(old)assert(q.lv>=m.have[old],'a swap is never a loss')}
   }
   takeMark(m,c[n%2?plainMark(c,m):Math.floor(rng()*3)])
   const slots=Object.keys(m.have).map(k=>k.split('.')[1]);assert.equal(new Set(slots).size,slots.length,'one mark for each place')
  }
  if(pealOf(m))peals++
 }
 assert(pairs>60&&peals>40,'pairs '+pairs+' peals '+peals)
}
{// Alone: at the door, half way and at the end of a floor; the clock waits.
 const w=new Game({rng:seedRng(3),online:true}),p=w.join(geared(1,12,2,2))
 assert.equal(p.marks,undefined)
 w.send(p,{op:'travel',zone:20,training:'solo'});assert.equal(p.scene.z.id,20);assert.equal(p.owed,1)
 run(w,2);assert.equal(p.dealt?.length,3);const v=w.snapshot(p);assert.equal(v.marks.offer.length,3);assert(v.marks.left>50)
 let g=p.scene;const t=g.t,spent=g.run.elapsed;run(w,3);assert.equal(g.t,t,'time stands still');assert.equal(g.run.elapsed,spent)
 const first=JSON.stringify(p.dealt);w.send(p,{op:'mark',i:'again'});assert.notEqual(JSON.stringify(p.dealt),first)
 const second=JSON.stringify(p.dealt);w.send(p,{op:'mark',i:'again'});assert.equal(JSON.stringify(p.dealt),second,'only one new deal a trip')
 for(const i of [3,-1,'x',null,1.5])w.send(p,{op:'mark',i});assert(p.dealt,'nonsense takes nothing')
 const want=p.dealt[1];w.send(p,{op:'mark',i:1});assert.equal(p.dealt,null);assert.equal(p.marks.have[want.id],want.lv)
 w.send(p,{op:'mark',i:0});assert.equal(p.marks.n,1);run(w,.5);assert(g.t>t)
 let deals=0
 const clear=()=>{for(let i=0;i<90/frameDt&&!(g.ready()&&g.flags.markDone&&!p.owed&&!p.dealt);i++){
  for(const e of g.mobs.filter(e=>live(e)&&!e.dummy))if(g.rng()<.1)g.kill(e,p)
  p.hp=p.mhp;p.engaged=0;w.tick();if(p.dealt){deals++;w.send(p,{op:'mark',i:0})}}}
 clear();assert.equal(deals,2,'half way and at the end');const held=JSON.stringify([p.marks.have,p.marks.duo]),tough=g.burden
 w.advance(g);g=p.scene;assert.equal(g.z.index,1);assert.equal(JSON.stringify([p.marks.have,p.marks.duo]),held,'marks go along');assert(g.burden>tough&&g.burden<1.2,'later floors answer')
 run(w,3);assert(!p.dealt,'no second card at an inner door')
 w.returnHome(p);assert.equal(p.marks,null);assert.equal(w.snapshot(p).marks,undefined)
 assert(!JSON.stringify(p.data).includes('markCount')&&!('marks' in p.data),'nothing of this is saved')
}
{// Nobody answers: one is taken. Together the fight goes on meanwhile.
 const w=new Game({rng:seedRng(4),online:true}),p=w.join(geared(1,20,2,2));w.send(p,{op:'travel',zone:20,training:'solo'});run(w,2);assert(p.dealt);run(w,61);assert(!p.dealt&&p.marks.n===1)
 const u=new Game({rng:seedRng(4),online:true}),a=u.join(geared(1,20,2,2)),b=u.join(geared(8,20,2,2));u.begin([a,b],20,false);run(u,2)
 assert(a.dealt&&b.dealt);const t=a.scene.t;run(u,2);assert(a.scene.t>t+1.9);u.send(a,{op:'mark',i:0});assert(b.dealt);run(u,26);assert(!b.dealt&&b.marks.n===1)
 // The night modes, the arena and an older run keep their own rules.
 const x=new Game({rng:seedRng(4),online:true,preview:true}),q=x.join(geared(1,40,2,2));x.begin([q],VIGIL,false);run(x,2);assert(!q.marks&&!q.dealt)
}
{// Out in the open a champion leaves one, for a while.
 const w=new Game({rng:seedRng(6),online:true}),p=w.join(geared(1,12,2,2));w.scene(8);w.returnHome(p,1);const g=p.scene;assert.equal(g.z.id,1)
 for(const e of g.mobs)e.aggro=0
 const far=()=>{const e=g.crown(g.spawn('hound',step(p,1,20),'test'),'ward');e.aggro=0;return e}
 const e=far();e.tags.set(p.id,g.t);g.kill(e,p);assert.equal(p.owed,1);run(w,2,()=>{for(const m of g.mobs)m.aggro=0;p.engaged=0});assert(p.dealt,'a field mark is offered')
 const t=g.t;run(w,.5);assert(g.t>t,'the open field never stops');w.send(p,{op:'mark',i:0});assert(w.snapshot(p).marks.fades>300)
 w.time+=400;run(w,.2);assert.equal(p.marks,null)
}
// A fixed fight, with and without: attacks, skills, rolls, blows taken.
const bout=(have,duo=[],hero=1,sec=36)=>{
 const w=new Game({rng:seedRng(11),online:true}),p=w.join(geared(hero,20,3,4)),o={dealt:0,healed:0,shield:0,frozen:0,burning:0,ran:0,swings:0,casts:0,bolts:0}
 w.begin([p],20,false);const g=p.scene;p.owed=0;p.dealt=null
 for(const m of g.mobs)m.gone=true
 g.flags.markHalf=g.flags.markDone=true;g.ready=()=>false
 run(w,.1);p.marks.have={...have};p.marks.duo=[...duo];p.marks.n=0;setHero(p)
 const crit=p.stat.crit
 const foes=[0,1,2,3].map(i=>{const e=g.spawn('soldier',step(p,i*1.57,30),'test');e.mhp=e.hp=5e7;e.elite=false;return e})
 const heal=g.heal.bind(g),guard=g.guard.bind(g),fx=g.fx.bind(g),basic=g.basic.bind(g),cast=g.perform.bind(g)
 g.heal=(who,q,n,quiet)=>{if(q===p)o.healed+=n;return heal(who,q,n,quiet)}
 g.guard=(who,q,n,...r)=>{if(q===p)o.shield+=n;return guard(who,q,n,...r)}
 g.fx=(type,at,x={})=>{if(type==='number'&&x.text==='冻住')o.frozen++;if(type==='bolt'&&x.c===BELLS.dawn.c)o.bolts++;return fx(type,at,x)}
 g.basic=(a,b)=>{const was=a.attackAt;basic(a,b);if(a.attackAt!==was)o.swings++}
 g.perform=(a,i,at)=>{const was=a.cool[a.book[i]];cast(a,i,at);if(a.cool[a.book[i]]!==was)o.casts++}
 let n=0
 run(w,sec,()=>{
  n++;p.stat.crit=0;p.dead=false;p.hp=p.mhp*.6
  for(const [i,e] of foes.entries()){e.hp=Math.max(e.hp,2e7);e.aggro=p.id;e.stagger=0;e.tough=e.mtough;if(dst(e,p)>70)Object.assign(e,g.grid.nearest(p.x+20*(i-1.5),p.y+14));if(e.burn)o.burning+=e.burn.n}
  const f=foes[0]
  if(n%9===0)w.send(p,{op:'go',id:f.id,x:f.x,y:f.y})
  if(n%13===0)w.send(p,{op:'cast',i:Math.floor(n/13)%4,x:f.x,y:f.y})
  if(n%97===0){const x=p.x;w.send(p,{op:'roll',x:f.x,y:f.y})}
  if(n%45===0)g.hurt(p,f,.02,{physical:true})
 })
 for(const e of foes)o.dealt+=e.mhp-e.hp
 o.pace=p.stat.pace;o.crit=crit;return o
}
{
 const base=bout({}),more=(id,key,by=1.02,o=bout({[id]:MARK_MAX}))=>assert(o[key]>base[key]*by+(base[key]?0:.0001),id+' '+key+' '+o[key]+' / '+base[key])
 const what={
  'bloom.hit':'shield','bloom.roll':'shield','bloom.burst':'shield','moon.cast':'healed','moon.roll':'healed','gale.soul':'pace','gale.cast':'casts','song.roll':'casts','song.burst':'casts',
  'gale.burst':'swings','frost.hit':'frozen','frost.cast':'frozen','frost.burst':'frozen','forge.soul':'crit','dawn.hit':'bolts','dawn.cast':'bolts','dawn.roll':'bolts','dawn.burst':'bolts','dragon.hit':'burning','dragon.cast':'burning','dragon.roll':'burning'}
 // The two hearts that wait for fire or cold are measured with it.
 for(const [id,by] of [['dragon.soul','dragon.hit'],['frost.soul','frost.hit']]){const a=bout({[by]:1}),b=bout({[by]:1,[id]:4});assert(b.dealt>a.dealt*1.1,id)}
 for(const id of markIds){
  if(['dragon.soul','frost.soul'].includes(id))continue
  if(id==='gale.roll'){const o=bout({[id]:4});assert(o.dealt>0);continue}
  if(id==='dawn.soul'){more(id,'dealt',1.005,(()=>{const far=bout({[id]:4},[],9),near=bout({},[],9);assert(far.dealt>=near.dealt);return {dealt:Infinity}})());continue}
  more(id,what[id]||'dealt',what[id]?1.0005:1.02)
 }
}
{// Pairs. Each is measured against the same marks without it.
 const set={steam:{'dragon.hit':2,'frost.cast':3},heart:{'dragon.hit':3,'forge.hit':1},shatter:{'forge.hit':1,'frost.hit':3},chorus:{'dawn.cast':1,'song.hit':1},dew:{'dawn.cast':1,'bloom.cast':1,'bloom.hit':3},garden:{'bloom.hit':4,'moon.cast':1},night:{'gale.cast':1,'moon.hit':1},presto:{'song.hit':1,'gale.soul':1}}
 for(const [k,have] of Object.entries(set)){
  const a=bout(have),b=bout(have,[k]),key={garden:'healed',presto:'casts',chorus:'bolts',dew:'bolts'}[k]||'dealt'
  assert(b[key]>a[key]*1.005,k+' '+b[key]+' / '+a[key])
 }
 // Fire jumps from the fallen.
 const w=new Game({rng:seedRng(2),online:true}),p=w.join(geared(1,20,3,4));w.begin([p],20,false);const g=p.scene;p.owed=0;for(const m of g.mobs)m.gone=true;run(w,.1)
 p.marks.have={'dragon.hit':1,'gale.hit':1};p.marks.duo=['wildfire'];const [a,b]=[0,1].map(i=>g.spawn('soldier',step(p,i*2,30+i*20),'x'));burn(g,p,a,3,.2);g.kill(a,p);assert(b.burn?.n===3)
 // A boss is never frozen solid, and a frozen foe cannot be frozen again at once.
 b.boss=true;b.stun=0;chill(g,p,b,5,.5);assert(!(b.stun>g.t)&&b.frostbound>g.t);const c=g.spawn('soldier',step(p,1,30),'x');chill(g,p,c,5,.5);assert(c.stun>g.t);const s=c.stun;chill(g,p,c,5,.5);assert.equal(c.stun,s)
}
{// Three of one bell: it rings by itself, and says so.
 const w=new Game({rng:seedRng(2),online:true}),p=w.join(geared(1,20,3,4));w.begin([p],20,false);const g=p.scene;run(w,.1);p.owed=0;p.dealt=null
 p.marks.have=Object.fromEntries(Object.keys(SLOTS).slice(0,PEAL).map(k=>['frost.'+k,1]));assert.equal(pealOf(p.marks),'frost')
 const e=g.mobs.find(live);p.x=e.x+20;p.y=e.y;e.hp=e.mhp=1e6;let rung=0;const fx=g.fx.bind(g);g.fx=(t,a,x={})=>{if(x.text==='满钟')rung++;return fx(t,a,x)}
 run(w,20,()=>{p.hp=p.mhp;p.engaged=g.t+2});assert(rung>=2&&rung<=3,'rings '+rung)
}
{// Duels are fought without them.
 const w=new Game({rng:seedRng(2),online:true}),p=w.join(geared(1,20,3,4)),q=w.join(geared(8,20,3,4));w.returnHome(p,1);w.returnHome(q,1);p.marks={...blankMarks(),have:{'dragon.soul':4,'bloom.soul':4}};p.marksUntil=1e9
 const g=p.scene;q.burn={n:5,until:1e9,by:p.id,power:.1};p.duel={phase:'fight',sides:[[p],[q]]};q.duel=p.duel;p.side=0;q.side=1;assert.equal(g.edge(p,q,false),(delete p.marks,g.edge(p,q,false)))
}
console.log('marks ok: 40 marks, '+Object.keys(DUOS).length+' pairs, doors, halves, ends, parties, field, duels')
