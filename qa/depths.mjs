/** The seven caves and the long night: every floor can be walked from top to
 * bottom, its foes are of its level, and the rule of each cave works. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {createProfile,required} from '../src/loot.js'
import {zones,barred,nav,packLevels,bands,layers,layerId} from '../src/world.js'
import {MINE,mouths,caves} from '../src/caves.js'
import {DEPTHS_OPEN} from '../src/core.js'
import {expose} from '../src/combat.js'
import {LAMP,TIDE,SONG,ICE,STATUE,HOURS} from '../src/depths.js'
const day=864e5
const hero=(preview,lv=24,now=()=>20600*day+3600e3)=>{
 let n=7;const rng=()=>(n=(n*16807)%2147483647)/2147483647
 const w=new Game({preview,rng,now}),d=createProfile(1,false,'矿工');d.xp=required(lv);d.card=1e15
 return {w,p:w.join(d,'矿工')}
}
const run=(w,s)=>{for(let i=0;i<s*30;i++)w.tick(1/30)}
const enter=(id,lv,now)=>{const {w,p}=hero(true,lv,now);w.travel(p,id);const g=p.scene;assert.equal(g.z.id,id);p.mhp=p.hp=1e9;return {w,p,g,still:(x,y)=>{p.x=x;p.y=y;p.hp=p.mhp;p.hold=null}}}
const clear=g=>{for(const v of g.mobs)v.gone=true}
if(!DEPTHS_OPEN){
 const {w,p}=hero(false);w.travel(p,MINE);assert.notEqual(p.scene.z.id,MINE)
 w.travel(p,40);const m=mouths[40][1];p.x=m.x;p.y=m.y
 assert(!p.scene.visiblePoints(p).some(b=>b.depths),'the way down is hidden')
}
// Every floor.
for(const id of [...Object.keys(caves).map(Number),503,623,633]){
 const z=zones[id],n=nav(id),lv=Object.values(packLevels(z)),[lo,hi]=bands[id]
 assert(layers.includes(id)&&z.subtitle&&n.open(...z.spawn),id+' way in')
 assert(lv.every(l=>l>=lo-1&&l<=hi+1),id+' levels '+lv)
 for(const b of [...z.points,...z.packs])if(!(z.base&&b.kind==='chest'))assert(n.open(b.x,b.y),id+' '+b.id)
 const from=n.nearest(...z.spawn)
 for(const b of [...z.points,...z.packs])assert(n.path(from,b).length>0,id+' reach '+b.id)
 if(z.depth&&!z.base)assert(z.points.some(b=>b.kind==='story')&&z.points.some(b=>b.id==='chest'))
}
// In by each mouth, and out again to it.
for(const [field,list] of Object.entries(mouths))for(const m of zones[field].points.filter(b=>b.id==='night'||list.some(q=>q.id===b.id))){
 const {w,p}=hero(true,40);w.travel(p,+field);let g=p.scene;p.x=m.x;p.y=m.y;clear(g)
 g.interact(p,m.id);run(w,.2);g=p.scene;assert.equal(g.z.id,m.value,m.id)
 const up=g.point('up');clear(g);p.x=up.x;p.y=up.y;g.interact(p,'up');run(w,.2);assert.equal(p.scene.z.id,+field)
 if(m.id!=='night')assert(Math.hypot(p.x-m.x,p.y-m.y)<60,'back at '+m.id)
}
console.log('PASS '+Object.keys(caves).length+' floors and three nights: levels, footing, ways in and out')
// 星矿: a lamp is lit, seen by, answered, burnt out, rested.
{
 const {w,p,g,still}=enter(MINE,24),b=g.point('lamp2'),foes=f=>f.units.filter(u=>u.foe)
 for(const at of g.z.packs){still(at.x,at.y);for(const u of foes(w.snapshot(p,false)))assert(u.aggressive||Math.hypot(u.x-p.x,u.y-p.y)<=LAMP.own,'unseen foe sent')}
 clear(g);run(w,.1);still(b.x,b.y);assert(w.snapshot(p,false).points.some(q=>q.id==='lamp2'&&q.name&&!q.lit))
 g.interact(p,'lamp2');run(w,2);assert(b.lit&&w.snapshot(p,false).points.find(q=>q.id==='lamp2').lit,'lit')
 run(w,4);const came=g.mobs.filter(v=>v.group==='lamp2'&&!v.gone)
 assert(came.length>=3&&came.filter(v=>v.elite&&v.affix).length===1,'one elite and company')
 assert(came.find(v=>v.elite&&v.affix).kind==='lamplighter','不是掌灯人走出来')
 const e=came[0];for(const v of came)if(v!==e)v.gone=true
 Object.assign(e,{aggro:0,x:b.x+30,y:b.y+20,speed:0});p.x=b.x+LAMP.own+60;p.y=b.y
 assert(foes(w.snapshot(p,false)).some(u=>u.id===e.id),'seen by lamplight')
 b.until=g.t-1;run(w,.1);Object.assign(e,{aggro:0,x:b.x+30,y:b.y+20});p.x=b.x+LAMP.own+60;p.y=b.y
 assert(!foes(w.snapshot(p,false)).some(u=>u.id===e.id),'gone with the light')
 clear(g);still(b.x,b.y);g.interact(p,'lamp2');run(w,1.5);assert(!b.lit,'rests')
 clear(g);b.cold=g.t;still(b.x,b.y);g.interact(p,'lamp2');run(w,2);assert(b.lit,'can be lit again')
}
// 掌灯人: two to a floor, and his light runs out in one straight line you can step off.
for(const id of [MINE,MINE+1,MINE+2]){
 const {w,p,g}=enter(id,28),all=g.mobs.filter(v=>v.kind==='lamplighter'),e=all[0]
 assert(all.length>=1&&all.length<=3&&all.every(v=>v.elite),'掌灯人 '+id+' '+all.length)
 clear(g);g.mobs.push(e);e.gone=false;e.hp=e.mhp;let h
 const at=g.grid.nearest(e.x+60,e.y);p.x=at.x;p.y=at.y;p.hp=p.mhp;e.aggro=p.id;e.attackAt=0
 for(let i=0;i<300&&!h;i++){run(w,.05);p.hp=p.mhp;h=g.threats.find(t=>t.source===e.id)}
 assert(h?.shape==='line'&&h.end-h.start>=1.4,'他没有按灯')
}
// 沉船: nothing at high water; at low, a crate each and a way across.
{
 const {w,p,g,still}=enter(74,22),has=id=>g.visiblePoints(p).some(b=>b.id===id),until=low=>{for(let i=0;i<250*30&&!!g.ebb!==low;i++){p.hp=p.mhp;w.tick(1/30)}assert.equal(!!g.ebb,low)}
 const c=g.point('sunk1');still(c.x,c.y);until(false);assert(!has('sunk1')&&!has('ford1a'),'under water')
 until(true);assert(has('sunk1')&&has('ford1a'),'low water')
 clear(g);still(c.x,c.y);const gold=p.data.gold;g.interact(p,'sunk1');run(w,1.6);assert(c.took.has(p.id)&&p.data.gold>gold,'crate')
 const after=p.data.gold;g.interact(p,'sunk1');run(w,1.6);assert.equal(p.data.gold,after,'once')
 const f=g.point('ford1a');clear(g);still(f.x,f.y);g.interact(p,'ford1a');run(w,1);assert(Math.hypot(p.x-f.to[0],p.y-f.to[1])<60,'across')
 until(false);run(w,1);assert(g.mobs.some(v=>v.group==='tide'&&v.elite),'the water brings something')
}
// 鲸骨: the song stops them all, and they go on afterwards.
{
 const {w,p,g}=enter(76,28);run(w,SONG.first+1.5);p.hp=p.mhp
 const alive=g.mobs.filter(v=>!v.dead&&!v.gone);assert(alive.length>9&&alive.every(v=>v.stun>g.t+8),'all listen')
 run(w,SONG.last+1);assert(alive.every(v=>!(v.stun>g.t)),'it ends')
}
// 冰下: stand and fight, and the ice goes; keep moving and it does not.
{
 const {w,p,g,still}=enter(78,32),v=g.mobs[0],[x,y]=[v.x,v.y];let cracked=0
 const fx=g.fx.bind(g);g.fx=(k,o,q)=>{if(k==='nova'&&q?.c==='#bfe6ff')cracked++;return fx(k,o,q)}
 for(let i=0;i<30*(ICE.hold+3);i++){still(x,y);v.hp=v.mhp;v.aggro=p.id;v.x=x+40;v.y=y;w.tick(1/30)}
 assert(cracked,'cracks');cracked=0
 for(let i=0;i<30*12;i++){still(x+(Math.floor(i/90)%2)*80,y);v.hp=v.mhp;v.aggro=p.id;w.tick(1/30)}
 assert(!cracked,'moving is safe')
}
// 修院: only a great blow, only near by, and then the seat is empty a while.
{
 const {w,p,g,still}=enter(80,34),b=g.point('statue2');clear(g)
 still(b.x,b.y+60);g.play.great(g,p);run(w,1.2)
 const woke=g.mobs.filter(v=>v.group==='statue2'&&!v.gone);assert(woke.length===3&&woke[0].elite&&woke[0].gift===2)
 clear(g);still(b.x,b.y+60);const cold=b.cold;g.play.great(g,p);assert(b.cold===cold||g.point('statue1').cold>g.t);assert(cold>g.t+STATUE.rest-5)
 const q=enter(80,34);q.p.x=750*1.8;q.p.y=880*1.8;q.g.play.great(q.g,q.p);run(q.w,1.2);assert(!q.g.mobs.some(v=>v.group?.startsWith?.('statue')),'too far')
}
// 埋城: one door of five, another tomorrow, once a day.
{
 let now=20600*day+3600e3;const {w,p,g,still}=enter(83,37,()=>now)
 const open=()=>g.points.filter(b=>b.id.startsWith('door')&&g.visiblePoints(p).find(q=>q.id===b.id)?.name==='开着一条缝的门').map(b=>b.id)
 for(const b of g.points.filter(b=>b.id.startsWith('door')))still(b.x,b.y)
 const seen=[];for(let d=0;d<5;d++){const o=g.points.filter(b=>b.id.startsWith('door')).filter(b=>{still(b.x,b.y);return open().includes(b.id)});assert.equal(o.length,1);seen.push(o[0].id);now+=day}
 assert.equal(new Set(seen).size,5,'a different one each day');now-=5*day
 const b=g.point(seen[0]);clear(g);still(b.x,b.y);g.interact(p,b.id);run(w,1.6);assert(g.groupAlive('vault'),'guards')
 for(let i=0;i<3;i++){for(const v of g.mobs)if(v.group==='vault')v.dead=true,v.hp=0;still(b.x,b.y);run(w,.2)}
 assert(p.data.vaults[83],'opened');const n=p.data.gold;clear(g);still(b.x,b.y);g.interact(p,b.id);run(w,1.6);assert(!g.groupAlive('vault')&&p.data.gold<=n+500,'once a day')
}
// 沙漏: shut outside its hour; inside it the keeper stands there once.
{
 let now=HOURS.every*7000+HOURS.open+60e3;const {w,p}=hero(false,40,()=>now);w.travel(p,86);assert.equal(p.scene.z.id,86)
 w.travel(p,87);assert.equal(p.scene.z.id,86,'shut');now=HOURS.every*7001+60e3;w.travel(p,87);const g=p.scene;assert.equal(g.z.id,87)
 p.mhp=p.hp=1e9;run(w,5);const king=()=>g.mobs.find(v=>v.group==='king87'&&v.chief&&!v.dead&&!v.gone);assert(king(),'the keeper');clear(g);run(w,6);assert(!king(),'once');now+=HOURS.every;run(w,6);assert(king(),'and the next time')
}
// 压舱的人: the swung chain spares whoever stands at his stones, then a crack runs down the planks.
{
 const {p,g,still}=enter(75,24),e=g.mobs.find(v=>v.sig==='ballast');assert.equal(e?.name,'压舱的人')
 const next=()=>{g.threats.length=0;Object.assign(e,{sigAt:0,attackAt:0,swing:null,stagger:0});still(e.x+60,e.y);assert(g.signature(e,p),'his turn');return g.threats.filter(h=>h.source===e.id)}
 const at=(h,n)=>expose({x:h.x+n,y:h.y,radius:p.radius},h)
 const [ring]=next();assert.equal(ring.shape,'ring')
 assert.deepEqual([at(ring,16),at(ring,70),at(ring,125)],[false,true,false],'safe close in and well away')
 const [line]=next();assert.equal(line.shape,'line');assert(at(line,40)&&!expose({x:line.x+40,y:line.y+60,radius:p.radius},line),'straight at the hero')
}
console.log('PASS lamps, tide, song, ice, statues, doors, hours, the ballast')
