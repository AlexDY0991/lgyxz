/** Large maps: per-map size, navigation across it, the route budget, nearby
 * snapshots, sleeping foes far from heroes, positions kept in saves. Runs on
 * a made-up 2700 × 1800 map, so it does not depend on any painted plate. */
import { strict as assert } from 'node:assert'
import { Grid } from '../src/nav.js'
import { Game } from '../src/game.js'
import { zones, closed, exploreIds, explored } from '../src/world.js'
import { createProfile } from '../src/loot.js'
import { huntSites } from '../src/quests.js'
import { readProfile as loadProfile } from '../src/saves.js'
import { seedRng, dst, sizeOf, SIGHT, WAKE } from '../src/core.js'

// 1. Navigation on a 3600 × 2400 field split by a wall with one gap.
const field={id:'test',w:3600,h:2400,spawn:[200,200],
 floors:[[20,20,3580,20,3580,2380,20,2380]],
 block:[[1780,20,1820,20,1820,1900,1780,1900]]}
const grid=new Grid(field)
assert.deepEqual(sizeOf(field),[3600,2400])
assert.equal(grid.W,1200);assert.equal(grid.H,800)
assert.ok(grid.open(3500,2300)&&!grid.open(1800,500)&&grid.open(1800,2100))
let t0=performance.now()
const route=grid.path({x:200,y:200},{x:3400,y:300})
const ms=performance.now()-t0,searched=grid.fine.searched
assert.ok(route.length>=2,'goes round the wall')
assert.ok(route.some(q=>q.y>1900),'through the gap at the bottom')
assert.ok(dst(route.at(-1),{x:3400,y:300})<4)
// Coarse lane first: the refined search covers a small part of the map.
assert.ok(searched<grid.LEN/10,'searched '+searched+' cells')
// A pass too narrow for the coarse grid (a 12-unit slot) is still found.
const slot=new Grid({id:'slot',w:3600,h:2400,spawn:[200,200],floors:[[20,20,3580,20,3580,2380,20,2380]],
 block:[[1700,20,1900,20,1900,1194,1700,1194],[1700,1206,1900,1206,1900,2380,1700,2380]]})
const through=slot.path({x:200,y:300},{x:3400,y:300})
assert.ok(through.length&&through.some(q=>q.x>1700&&q.x<1900&&Math.abs(q.y-1200)<8),'through the slot')
assert.deepEqual(grid.path({x:200,y:200},{x:3400,y:300},2000),[],'a small budget gives up')
// Old maps keep their 900 × 600 grid.
const old=new Grid(zones[5])
assert.equal(old.W,300);assert.equal(old.LEN,60000)
console.log('Navigation: '+grid.W+'×'+grid.H+' cells, cross-map route searched '+searched+' cells ('+ms.toFixed(0)+' ms), narrow pass, budget stop')

// 2. A large open map in a world: two packs, one by the entrance, one far off.
zones[99]={...zones[1],id:99,name:'测试大地图',big:true,w:2700,h:1800,spawn:[200,200],
 floors:[[20,20,2680,20,2680,1780,20,1780]],ways:[],holes:[],block:[],water:[],brush:[],fire:[],
 points:[],packs:[{id:'near',x:330,y:260,enemies:['moss']},{id:'far',x:2400,y:1500,enemies:['moss','moss']}],
 packLevels:{near:1,far:3}}
const w=new Game({rng:seedRng(7),online:true})
const p=w.join(createProfile(1,true,'远行者'))
w.detach(p);w.scene(99).enter(p)
const g=p.scene
assert.equal(g.z.id,99)
p.x=200;p.y=200
for(let i=0;i<40;i++)w.tick(1/30)
const far=g.mobs.filter(m=>m.group==='far'),near=g.mobs.filter(m=>m.group==='near')
assert.equal(far.length,2);assert.equal(near.length,1)
assert.ok(far.every(m=>m.sleeping),'far foes sleep')
assert.ok(near.every(m=>!m.sleeping),'a foe near the hero is awake')
let ids=w.snapshot(p).units.map(u=>u.id)
assert.ok(ids.includes(p.id)&&ids.includes(near[0].id))
assert.ok(!far.some(m=>ids.includes(m.id)),'far foes are not sent')
// A second hero across the map is always sent; foes near them are not.
const q=w.join(createProfile(2,true,'守望者'));w.detach(q);g.enter(q);q.x=2300;q.y=1450
for(let i=0;i<30;i++)w.tick(1/30)
assert.ok(far.every(m=>!m.sleeping),'a hero nearby wakes them')
ids=w.snapshot(p).units.map(u=>u.id)
assert.ok(ids.includes(q.id)&&!far.some(m=>ids.includes(m.id)))
assert.ok(far.every(m=>w.snapshot(q).units.some(u=>u.id===m.id)))
assert.ok(SIGHT<WAKE)
// Moves are checked against this map's size, not 900 × 600.
w.send(p,{op:'input',mx:0,my:0,ax:2500,ay:1600})
assert.ok(p.input.aim.x>900&&p.input.aim.y>600)
console.log('World: far foes sleep and stay out of snapshots; heroes always sent; aim on a large map')

// 3. Saves keep a position anywhere on a large map.
p.x=2500;p.y=1700;w.savePosition(p)
const back=loadProfile(JSON.parse(JSON.stringify(p.data)))
assert.deepEqual(back.pos,{zone:99,x:2500,y:1700,m:1})
// A spot saved on the old 900 × 600 high road (no m) is not kept on the field.
assert.equal(loadProfile({...JSON.parse(JSON.stringify(p.data)),pos:{zone:1,x:286,y:440}}).pos.m,1)
assert.equal(loadProfile({...JSON.parse(JSON.stringify(p.data)),pos:{zone:2,x:286,y:440}}).pos.zone,1)
console.log('Saves: position on a large map kept')

// 4. Physics on the first field (zone 1, 钟鸣原野): the river, the pool, the
// creek and the frozen lake block; the two bridge decks are the only way over;
// walking straight at the water stops on the bank; every point is reachable.
const z1=zones[1],f=new Grid(z1)
const inside=(x,y,pts)=>{let c=false;for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){const [x1,y1,x2,y2]=[pts[i],pts[i+1],pts[j],pts[j+1]];if((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)c=!c}return c}
const wet={pool:[1450,600],falls:[1300,780],underFootbridgeN:[1440,890],underFootbridgeS:[1450,1000],river:[1700,1140],
 aboveStoneBridge:[1990,1300],underArch:[2140,1400],belowArch:[2150,1470],riverSE:[2400,1580],riverS:[2700,2150],creek:[2730,480],lake:[150,700]}
for(const [k,[x,y]] of Object.entries(wet))assert.ok(!f.open(x,y),'water is blocked: '+k)
for(const [k,deck] of Object.entries(z1.decks)){
 let n=0,open=0,x0=Infinity,x1=-Infinity
 for(let i=0;i<deck.length;i+=2){x0=Math.min(x0,deck[i]);x1=Math.max(x1,deck[i])}
 for(let x=x0;x<=x1;x+=4)for(let y=0;y<2400;y+=4)if(inside(x,y,deck)){n++;if(f.open(x,y))open++}
 assert.ok(open/n>.8,k+' deck is mostly open: '+(open/n).toFixed(2))
}
// Walk across each bridge with the same stepping the server uses.
const walk=(from,to,steps=400)=>{const pos={...from};for(let i=0;i<steps;i++){const dx=to.x-pos.x,dy=to.y-pos.y,d=Math.hypot(dx,dy);if(d<3)break;f.move(pos,dx/d*3,dy/d*3)}return pos}
for(const [k,a,b] of [['footbridge',{x:1320,y:940},{x:1560,y:912}],['stonebridge',{x:1890,y:1440},{x:2290,y:1335}]]){
 assert.ok(f.open(a.x,a.y)&&f.open(b.x,b.y),k+' landings open')
 assert.ok(dst(walk(a,b),b)<6,'walks across the '+k)
 assert.ok(dst(walk(b,a),a)<6,'walks back over the '+k)
}
// Straight at the water from a bank, or off the side of a deck: stops dry.
const stop=(from,dx,dy)=>{const pos={...from};for(let i=0;i<200;i++)f.move(pos,dx,dy,false);return pos}
assert.ok(stop({x:1600,y:840},0,3).y<1040&&!f.open(1600,1050),'meadow bank stops at the river')
assert.ok(stop({x:1450,y:925},0,3).y<975,'cannot step off the footbridge into the river')
assert.ok(stop({x:1450,y:925},0,-3).y>870,'nor upstream of it')
assert.ok(stop({x:2100,y:1350},0,3).y<1420,'cannot drop under the stone arch')
assert.ok(stop({x:2100,y:1350},0,-3).y>1290,'nor into the water above the bridge')
assert.ok(stop({x:2900,y:1720},-3,0).x>2620,'mine yard stops on the bank of the south river')
// Landmarks that used to be walkable despite the painted obstacles.
const solid={campBank:[2090,1690],campFire:[2150,1950],logs:[1980,1955],snowFence:[415,532],
 snowFire:[346,608],cart:[2934,977],shaftWall:[3010,852],scaffold:[3327,1040],
 cliff:[2520,1290],bridgeCrack:[2070,1280],grove:[499,2155],towerRock:[3531,213]}
for(const [k,xy] of Object.entries(solid))assert(!f.open(...xy),k+' is solid')
assert(stop({x:2150,y:2010},0,-3).y>=1980,'campfire stops movement')
assert(stop({x:2934,y:1050},0,-3).y>=1005,'cart stops movement')
assert(stop({x:2360,y:1330},3,0).x<2440,'shrine wall stops movement')
for(const [x,y,u,v] of z1.walkways){
 const a={x,y},b={x:u,y:v}
 assert(f.clear(a,b)&&dst(walk(a,b),b)<4&&dst(walk(b,a),a)<4,'mine walkway open both ways')
}
// A pre-fix logout on the campfire restores on nearby ground in the same layer.
for(const id of [1,112,113]){
 const hero=createProfile(1,true,'旧驿道')
 hero.pos={zone:id,x:2150,y:1950,m:1}
 const game=new Game({online:true}),back=game.join(loadProfile(JSON.parse(JSON.stringify(hero))))
 assert.equal(back.scene.z.id,id)
 assert(back.scene.grid.open(back.x,back.y)&&dst(back,hero.pos)<70,'old position restored near camp')
}
// These solid footprints belong to the same painted bases on all three
// layers. A pre-update logout on a trunk must migrate to nearby open ground.
for(const id of [1,112,113]){
 const zone=zones[id],hero=createProfile(2,true,'树影')
 hero.pos={zone:id,x:1210,y:2315,m:1}
 const game=new Game({online:true}),back=game.join(loadProfile(JSON.parse(JSON.stringify(hero))))
 const grid=back.scene.grid
 assert.equal(back.scene.z.id,id)
 assert.equal(zone.holes.length,8)
 for(const [x,y] of zone.holes)assert(!grid.open(x,y),id+' solid '+x+','+y)
 assert(grid.open(back.x,back.y)&&dst(back,hero.pos)<26)
 const a={x:1210,y:2295},b={x:1210,y:2338}
 assert(!grid.clear(a,b)&&grid.path(a,b)?.length)
 assert(grid.open(1210,2240)&&grid.open(1962,2086))
}
console.log('PASS field: eight solid bases, walk behind two trees, detour, old positions on three layers')
// Every point and pack stands on ground connected to the entrance, and a route
// from the entrance reaches the far corners.
for(const q of [...z1.points,...z1.packs])assert.ok(f.open(q.x,q.y),'on ground: '+q.id)
const start={x:z1.spawn[0],y:z1.spawn[1]}
for(const id of ['steps','root','ice','cabin','north','chest','bone','port']){
 const q=[...z1.points,...z1.packs].find(q=>q.id===id),r=f.path(start,q)
 assert.ok(r.length&&dst(r.at(-1),q)<6,'route to '+id)
}
// Routes over the river use a deck: west bank to the meadow, camp to the shrine.
const via=(a,b,deck)=>{const r=[a,...f.path(a,b)];return r.slice(1).some((q,i)=>{const p=r[i];for(let t=0;t<=1;t+=.02)if(inside(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t,z1.decks[deck]))return true})}
assert.ok(via({x:1300,y:960},{x:1640,y:820},'footbridge'),'hollow to meadow goes over the footbridge')
assert.ok(via({x:1850,y:1480},{x:2360,y:1330},'stonebridge'),'road to shrine goes over the stone bridge')
// Levels 1-20, low by the entrance, the tower plateau boss at 20.
const lv=Object.values(z1.packLevels)
assert.equal(Math.min(...lv),1);assert.equal(Math.max(...lv),20)
assert.equal(z1.packLevels.warden,20);assert.ok(z1.packs.find(q=>q.id==='warden').chief)
for(const q of z1.packs)if(dst(q,start)<500)assert.ok(z1.packLevels[q.id]<=4,'low near the entrance: '+q.id)
console.log('Field physics: '+Object.keys(wet).length+' water samples blocked, 2 decks walked both ways, banks stop the hero, all '+(z1.points.length+z1.packs.length)+' points reachable')
// 坠星群岛 (levels 21-30): same rules, and shut until the level cap opens it.
{
 const z=zones[40],g=new Grid(z),from={x:z.spawn[0],y:z.spawn[1]},reach=q=>{const r=g.path(from,q);return r.length&&dst(r.at(-1),q)<6}
 for(const q of [...z.points,...z.packs])assert.ok(g.open(q.x,q.y)&&reach(q),'islands, reachable: '+q.id)
 for(const s of z.sites)assert.ok(g.path(from,s).length,'islands, place: '+s.id)
 for(const [k,[x,y]] of Object.entries({lagoonW:[640,900],lagoonE:[1900,900],gorge:[2900,1300],falls:[3100,700],tide:[1960,2080],sky:[1150,250]}))assert.ok(!g.open(x,y),'islands, no walking on '+k)
 const lv=Object.values(z.packLevels)
 assert.deepEqual([Math.min(...lv),Math.max(...lv),z.packLevels.porter],[21,30,30])
 for(const q of z.packs)if(dst(q,from)<700)assert.ok(z.packLevels[q.id]<=22,'islands, low near the landing: '+q.id)
 // Bounties and a hero's record name places, bosses and finds by id alone.
 const ids=q=>[...(q.sites||[]).map(v=>'site:'+v.id),...q.packs.filter(v=>v.chief?.skill).map(v=>v.id),...q.points.filter(v=>v.kind==='story'||v.kind==='cache').map(v=>v.id)]
 const known=new Set(Object.values(zones).filter(q=>q!==z).flatMap(ids))
 assert.deepEqual(ids(z).filter(id=>known.has(id)),[])
 const go=preview=>{const w=new Game({preview}),p=w.join(createProfile(1));w.send(p,{op:'travel',zone:40});w.tick();return [w,p]}
 if(closed.has(z.region)){assert.notEqual(go(false)[1].scene.z.id,40);assert.ok(!huntSites.some(v=>v.zone===40))}
 const [w,p]=go(true);assert.equal(p.scene.z.id,40)
 // A field boss calls the islands' own creatures, not the old ones.
 const boss=p.scene.mobs.find(m=>m.group==='tidelord'),had=new Set(p.scene.mobs)
 p.x=boss.x;p.y=boss.y;p.mhp=p.hp=1e7;boss.hp=boss.mhp*.3
 for(let i=0;i<40;i++)w.tick()
 const names=new Set(z.packs.flatMap(v=>v.enemies||[])),came=p.scene.mobs.filter(m=>!had.has(m))
 // Waking the pack spills shadows independently of the boss's call.
 const help=came.filter(m=>m.calledBy===boss.id),shadows=came.filter(m=>m.shard)
 assert.deepEqual(help.map(m=>m.kind).sort(),['crystal','skiff'])
 assert.ok(help.every(m=>names.has(m.kind)))
 assert.ok(shadows.length&&shadows.every(m=>m.kind==='shade'&&m.group===boss.group+'~'&&!m.calledBy))
 assert.equal(came.length,help.length+shadows.length)
 console.log('Islands: '+(z.points.length+z.packs.length)+' points and '+z.sites.length+' places reachable, water blocked, closed below the cap')
}
// Exploration: every named place and hidden cache can be reached; walking in
// finds a place once, a cache shows only up close and pays once, and finding
// everything pays the field's reward once.
for(const q of [...z1.sites,...z1.points.filter(b=>b.kind==='cache')]){
 const r=f.path(start,q);assert.ok(r.length&&dst(r.at(-1),q)<(q.r??6),'route to '+q.id)
}
{
 const e=new Game({rng:seedRng(5),online:true}),h=e.join(createProfile(3,false,'探路人'));e.detach(h);e.scene(1).enter(h)
 const s=h.scene,d=h.data,all=exploreIds(z1).length
 const step=()=>{for(let i=0;i<10;i++)e.tick()}
 h.x=z1.spawn[0];h.y=z1.spawn[1];step()
 assert.ok(d.seen.includes('site:post'),'the entrance is found on arrival')
 const g0=d.gold,x0=d.xp;h.x=1450;h.y=800;step();step()
 assert.ok(d.seen.includes('site:falls')&&d.gold>g0&&d.xp>x0,'walking in finds a place and pays')
 const g1=d.gold;step();assert.equal(d.gold,g1,'a place pays once')
 const box=z1.points.find(b=>b.id==='cacheFalls')
 h.x=1450;h.y=800;assert.ok(!s.visiblePoints(h).some(b=>b.id===box.id),'a cache hides from afar')
 h.x=box.x+30;h.y=box.y;assert.ok(s.visiblePoints(h).some(b=>b.id===box.id),'and shows up close')
 s.inspect(h,s.point(box.id));assert.ok(d.seen.includes(box.id)&&d.gold>g1,'searching a cache pays')
 const g2=d.gold;s.inspect(h,s.point(box.id));assert.equal(d.gold,g2,'a cache pays once')
 assert.ok(!s.visiblePoints(h).some(b=>b.id===box.id),'and is gone once searched')
 assert.equal(explored(z1,d).got,3)
 for(const id of exploreIds(z1))if(!d.seen.includes(id))d.seen.push(id)
 d.seen.splice(d.seen.indexOf('site:tower'),1)
 const g3=d.gold;h.x=3300;h.y=480;step();step()
 assert.ok(d.seen.includes('explored1')&&d.gold>=g3+150,'finding everything pays the field reward')
 assert.equal(explored(z1,d).got,all)
 assert.ok(d.journal.some(j=>j.title==='踏遍钟鸣原野'))
 console.log('Exploration: '+z1.sites.length+' places, '+(all-z1.sites.length)+' hidden caches, all reachable and paid once')
}
// Field habits, each in a fresh field: a hurt wolf flees and keeps away, a
// ranged foe steps back from a hero at its side, a soldier lunges across a
// gap, and a hurt dragon acolyte calls a whelp.
{
 const fresh=kind=>{
  const e=new Game({rng:seedRng(5),online:true}),h=e.join(createProfile(3,true,'试手'));e.detach(h);e.scene(1).enter(h)
  const m=h.scene.mobs.find(m=>m.kind===kind);h.hp=h.mhp=1e9;h.x=m.x+30;h.y=m.y
  const run=n=>{for(let i=0;i<n;i++)e.tick()};run(5);return {h,m,run,g:h.scene}
 }
 let {h,m,run,g}=fresh('hound');m.hp=m.mhp*.2;run(20)
 assert.ok(m.fled&&dst(m,h)>45,'a hurt wolf breaks off')
 ;({h,m,run}=fresh('bee'));h.x=m.x+25;h.y=m.y;run(15)
 assert.ok(m.kiteAt&&dst(m,h)>40,'a needle bee steps back')
 ;({h,m,run}=fresh('soldier'));h.x=m.x+130;h.y=m.y;m.attackAt=0;run(3)
 assert.equal(m.cast?.name,'突进');run(25);assert.ok(dst(m,h)<60,'a soldier lunges across the gap')
 ;({h,m,run,g}=fresh('acolyte'));m.hp=m.mhp*.5;m.attackAt=0;run(1)
 assert.equal(m.cast?.name,'召唤幼龙 · 可打断')
 const whelps=()=>g.mobs.filter(q=>q.kind==='drake'&&q.group===m.group&&!q.dead).length,w0=whelps();run(40)
 assert.ok(whelps()>w0&&m.summoned,'a hurt acolyte calls a whelp')
 console.log('Field habits: flee, step back, lunge and summon')
}
// Exploration labels and main quest progress must coexist on the same field.
{
 const e=new Game({online:true}),h=e.join(createProfile(1,false,'风铃'))
 const before=h.scene.exploreText(h),gold=h.data.gold
 h.data.tasks.push('bell1','bell2','bell3','iron','wind')
 h.scene.progress(h)
 assert.ok((h.data.quest&2)&&h.data.gold>gold,'bell quest is still rewarded')
 const paid=h.data.gold
 h.scene.progress(h)
 assert.equal(h.data.gold,paid)
 assert.equal(h.scene.exploreText(h),before)
}
console.log('PASS')
