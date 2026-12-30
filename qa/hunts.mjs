/** Reasons to go out (src/hunts.js, src/chase.js): rested hunting counts down
 * only while foes fall, the golden visitor keeps its hours, slips away twice
 * and pays each hand once, four scraps lead to one chest, and the week's three
 * names can be found and struck off. Run: node qa/hunts.mjs */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import '../src/lands.js'
import {seedRng,dst} from '../src/core.js'
import {live} from '../src/combat.js'
import {required,guide,level,touch} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {bounties,siteOf,dayOf,fieldBosses,huntSites} from '../src/quests.js'
import {TUNE} from '../src/tune.js'
import {restLeft,guestAt,guestSite,guestZones,GUEST_LAST,GUEST_CALL,wantedList,wantedOf,markOf,WANTED_LV,SCRAPS,crownOf} from '../src/hunts.js'
import {geared} from './runs.mjs'

const DAY=864e5,start=Date.UTC(2027,0,6,12)
const setup=(lv,zone,at=start,n=1,seed=5)=>{
 let clock=at;const w=new Game({rng:seedRng(seed),online:true,marks:false,roads:true,now:()=>clock}),team=[],said=[]
 w.herald=t=>said.push(t)
 for(let i=0;i<n;i++){
  const d=geared([12,1,10][i],lv,3,6);d.trial=false;d.card=9e15;d.quest=127;d.name='猎'+i;d.tasks=guide.map(s=>s.id).concat(bounties.map(b=>b.id))
  const p=w.join(d);w.detach(p);w.scene(zone).enter(p,w.scene(zone).points[0]);p.wayAt=1e12;team.push(p)
 }
 const p=team[0],g=p.scene;g.surgeAt=1e12
 return {w,g,p,team,said,add:ms=>{clock+=ms},run:(sec,each)=>{for(let i=0;i<sec*30;i++){for(const q of team){q.lastAction=w.time;q.hp=q.mhp}if(each?.(i)===true)return true;w.tick();clock+=1000/30}return false}}
}
const strike=(g,e,p)=>{e.tags.set(p.id,g.t);p.hand=g.world.time;g.kill(e,p)}

// ---- rested hunting
{
 const s=setup(24,40),{p,g}=s,d=p.data
 assert.equal(restLeft(d,start),TUNE.restDay,'the first day holds half an hour')
 d.rest=[dayOf(start)-9,0];assert.equal(restLeft(d,start),TUNE.restMost,'never more than four days')
 d.rest=[dayOf(start),60]
 const foe=()=>{const e=g.spawn('shell',{x:p.x+20,y:p.y},'t');return e}
 s.w.tick();const a=foe(),before=d.xp;strike(g,a,p);const twice=d.xp-before
 d.rest=[dayOf(start),0];const b=foe(),mid=d.xp;strike(g,b,p);const once=d.xp-mid
 assert.ok(Math.abs(twice-2*once)<=2,'double while it lasts '+twice+' '+once)
 d.rest=[dayOf(start),60];s.run(30);assert.equal(d.rest[1],60,'standing about costs nothing')
 for(let i=0;i<9;i++){strike(g,foe(),p);s.run(8)}
 assert.equal(restLeft(d,start),0,'hunting uses it up')
 const low=setup(15,1);assert.equal(restLeft(low.p.data,start),0,'not before level 20')
}
// ---- the golden visitor
{
 for(let h=0;h<48;h++){const v=guestAt(start+h*36e5);assert.ok(v.until>start+h*36e5&&v.until-v.from===GUEST_LAST);assert.equal(v.on,v.from<=start+h*36e5)}
 const day=new Set;for(let m=0;m<1440;m+=5){const v=guestAt(start+m*6e4);if(v.on)day.add(v.id)}assert.equal(day.size,2,'twice a day')
 for(const z of guestZones)for(let i=0;i<40;i++)assert.equal(guestSite(z,464e3+i).zone,z)
 const v=guestAt(start),s=setup(26,40,v.from-GUEST_CALL-2e3,3),{g,team,said}=s
 s.run(4);assert.equal(said.length,1,'called ahead');assert.ok(!g.guest)
 s.add(GUEST_CALL);s.run(4);assert.equal(said.length,2);assert.ok(g.guest,'and there it is')
 const e=g.mobs.find(m=>m.group==='guest'),hop=g.guest.hops,where={x:e.x,y:e.y};assert.equal(e.lv,g.guest.lv)
 for(const q of team){const c=g.grid.nearest(e.x+20,e.y);q.x=c.x;q.y=c.y}
 s.run(1);const [a,b,idle]=team;a.focus='guest'
 for(const q of [a,b])e.tags.set(q.id,g.t)
 e.hp=e.mhp*.6;s.run(1);assert.equal(g.guest.hops,hop+1);assert.ok(dst(e,where)>200,'it slips away')
 assert.equal(g.goal(a).src,'guest');assert.ok(dst(g.goal(a),e)<30,'and the trail follows it')
 e.hp=e.mhp*.3;s.run(1);assert.equal(g.guest.hops,2);e.hp=e.mhp*.1;s.run(1);assert.equal(g.guest.hops,2,'only twice')
 idle.x=100;idle.y=100;for(const q of [a,b]){const c=g.grid.nearest(e.x+16,e.y);q.x=c.x;q.y=c.y;e.tags.set(q.id,g.t)}
 e.tags.delete(idle.id);idle.hand=-99
 const had=team.map(q=>[q.data.bless,q.data.soul,q.data.bag.length]);g.kill(e,a);s.run(1)
 for(const [i,q] of [a,b].entries()){assert.ok(q.data.bless>=had[i][0]+5&&q.data.soul>=had[i][1]+1&&q.data.bag.length===had[i][2]+1,'every hand is paid');assert.equal(q.data.guest,v.id)}
 assert.equal(idle.data.soul,had[2][1],'whoever stood aside is not')
 s.run(20);assert.ok(!g.mobs.some(m=>m.group==='guest'&&live(m)),'once a visit')
 const back=readProfile(JSON.parse(JSON.stringify(a.data)));assert.equal(back.guest,v.id)
 const t=setup(26,40,v.until-3e3);t.run(1);assert.ok(t.g.guest);t.run(5);assert.ok(!t.g.guest&&!t.g.mobs.some(m=>m.group==='guest'&&live(m)),'it leaves by itself')
}
// ---- the map
for(const [lv,zone] of [[14,1],[26,40],[34,52],[39,53]]){
 const s=setup(lv,zone),{w,g,p}=s,d=p.data
 d.scrap=SCRAPS-1;w.act?.(p,{op:'gear',action:{op:'chart'}});assert.ok(!d.chart)
 d.scrap=SCRAPS+1
 for(let i=0;i<60&&(!d.chart||siteOf(d.chart).zone!==zone);i++){d.chart='';d.scrap=SCRAPS+1;w.equip(p,{op:'chart'})}
 assert.equal(d.scrap,1);const site=siteOf(d.chart);assert.equal(site.zone,zone)
 assert.equal(readProfile(JSON.parse(JSON.stringify(d))).chart,d.chart)
 p.focus='c';assert.equal(g.goal(p).step,'寻宝图')
 for(const m of g.mobs)m.gone=true;g.mobs=[]
 const c=g.grid.nearest(site.x,site.y);p.x=c.x;p.y=c.y
 assert.ok(s.run(8,()=>g.ways.some(w=>w.job)),'it starts where the cross is')
 const way=g.ways.find(w=>w.job);assert.equal(way.kind,'dig')
 const bag=d.bag.length,bless=d.bless
 assert.ok(s.run(60,i=>{
  const now=g.ways.find(w=>w.job);if(!now)return true
  if(!now.foe&&i%90===0){const b=g.points.find(b=>b.way===now.id);p.x=b.x;p.y=b.y;g.interact(p,b.id)}
  if(now.foe&&i%20===0)for(const m of g.mobs)if(m.group===now.id&&live(m))g.kill(m,p)
 }),'dug and won')
 assert.ok(!d.chart&&d.bag.length===bag+1&&d.bless>=bless+4,'one chest for one map')
 s.run(6);assert.ok(!g.ways.some(w=>w.kind==='dig'))
}
// ---- the week's three names
for(let lv=WANTED_LV;lv<=40;lv++)for(let week=2900;week<2930;week++){
 const l=wantedList(week,lv);assert.equal(l.length,3,lv+' '+week);assert.equal(new Set(l.map(b=>b.id)).size,3)
 for(const b of l)assert.ok(b.lv<=lv+1&&markOf(b.id)===b)
}
{
 const s=setup(33,52),{w,g,p}=s,d=p.data;s.run(2);assert.ok(d.wanted,'read once')
 const list=wantedList(d.wanted[0],d.wanted[1]),looks=JSON.stringify(d.prints||0)
 p.focus='w';assert.equal(g.goal(p).src,'w')
 for(const [i,b] of list.entries()){
  assert.equal(wantedOf(d,start)[2],(1<<i)-1)
  const e=g.spawn('shell',{x:p.x+12,y:p.y},b.id);e.chief=true;e.name=b.name;strike(g,e,p);s.run(.2)
 }
 assert.equal(d.wanted[2],7);assert.notEqual(JSON.stringify(d.prints||0),looks,'a new look')
 const gold=d.gold,e=g.spawn('shell',{x:p.x+12,y:p.y},list[0].id);e.chief=true;strike(g,e,p);assert.ok(d.gold-gold<400,'and not twice')
 assert.deepEqual(readProfile(JSON.parse(JSON.stringify(d))).wanted,d.wanted)
 // From each open field the way to every cave lord is told.
 for(const [z,b] of [[8,'king75'],[40,'king73'],[72,'king73'],[74,'king73'],[80,'king82'],[86,'king87'],[87,'king87']]){
  const q=setup(40,z),m=markOf(b),goal=q.g.lair(q.p,m,(title,hint,obj=null,zone=z,step='')=>({title,hint,zone,step,...obj?{x:obj.x,y:obj.y,id:obj.id}:{}}))
  assert.ok(goal&&(z===8||goal.x!==undefined),b+' from '+z)
 }
}
assert.deepEqual([35,36,38,40].map(crownOf),[0,1,2,3])
console.log('PASS hunts')
