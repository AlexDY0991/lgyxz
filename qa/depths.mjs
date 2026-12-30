/** 星矿深井: closed to players, open to a look around; the way in and out,
 * the dark, the lamps and what they draw. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {createProfile,required} from '../src/loot.js'
import {zones,barred,nav} from '../src/world.js'
import {DEPTHS_OPEN,MINE,mouths} from '../src/caves.js'
import {LAMP} from '../src/depths.js'
const hero=(preview,lv=24)=>{
 let n=7;const rng=()=>(n=(n*16807)%2147483647)/2147483647
 const w=new Game({preview,rng}),d=createProfile(1,false,'矿工');d.xp=required(lv);d.card=1e15
 return {w,p:w.join(d,'矿工')}
}
const run=(w,s)=>{for(let i=0;i<s*30;i++)w.tick(1/30)}
const z=zones[MINE],mouth=mouths[40]
if(!DEPTHS_OPEN){
 assert(barred(z))
 const {w,p}=hero(false);w.travel(p,MINE);assert.notEqual(p.scene.z.id,MINE)
 w.travel(p,40);p.x=mouth.x;p.y=mouth.y
 assert(!p.scene.visiblePoints(p).some(b=>b.depths),'the way down is hidden')
 console.log('PASS closed: no travel, no gate')
}
const {w,p}=hero(true)
w.travel(p,40);let g=p.scene;[p.x,p.y]=[mouth.x,mouth.y]
g.interact(p,'down');g=p.scene;assert.equal(g.z.id,MINE)
p.x=260;p.y=925;g.interact(p,'up');assert.equal(p.scene.z.id,40);assert(Math.hypot(p.x-mouth.x,p.y-mouth.y)<60,'back at the mouth')
w.travel(p,MINE);g=p.scene
p.mhp=p.hp=1e9
const foes=f=>f.units.filter(u=>u.foe)
for(const at of z.packs){p.x=at.x;p.y=at.y;for(const u of foes(w.snapshot(p,false)))assert(u.aggressive||Math.hypot(u.x-p.x,(u.y-p.y))<=LAMP.own,'unseen foe sent')}
// A lamp: lit, seen by, answered, burnt out, rested.
const b=g.point('lamp2'),far={x:720,y:630}
for(const v of g.mobs)v.gone=true;run(w,.1)
p.x=b.x;p.y=b.y
const still=()=>{p.x=b.x;p.y=b.y;p.hp=p.mhp}
assert(w.snapshot(p,false).points.some(q=>q.id==='lamp2'&&q.name&&!q.lit))
g.interact(p,'lamp2');for(let i=0;i<60;i++)w.tick(1/30)
assert(b.lit,'lit');assert(w.snapshot(p,false).points.find(q=>q.id==='lamp2').lit)
run(w,4);const came=g.mobs.filter(v=>v.group==='lamp2'&&!v.gone)
assert(came.length>=3&&came.filter(v=>v.elite&&v.affix).length===1,'one elite and company')
assert(came.every(v=>v.lv>=24&&v.lv<=25))
// Somebody far away sees what stands in its light, and nothing once it is out.
const e=came[0];for(const v of came)if(v!==e)v.gone=true
Object.assign(e,{aggro:0,x:b.x+30,y:b.y+20,speed:0});p.x=880;p.y=690
assert(foes(w.snapshot(p,false)).some(u=>u.id===e.id),'seen by lamplight')
b.until=g.t-1;run(w,.1);Object.assign(e,{aggro:0,x:b.x+30,y:b.y+20})
assert(!foes(w.snapshot(p,false)).some(u=>u.id===e.id),'gone with the light')
still();g.interact(p,'lamp2');run(w,1.5);assert(!b.lit,'rests')
for(const v of g.mobs)v.gone=true
b.cold=g.t;still();p.hold=null;g.interact(p,'lamp2');for(let i=0;i<60;i++)w.tick(1/30);assert(b.lit,'can be lit again')
assert.match(g.goal(p).title??g.goal(p).text??JSON.stringify(g.goal(p)),/./)
console.log('PASS open: the way in and out, sight, lamp, elite, dark again')
