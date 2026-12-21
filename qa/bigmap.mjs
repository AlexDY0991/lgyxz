/** Large maps: per-map size, navigation across it, the route budget, nearby
 * snapshots, sleeping foes far from heroes, positions kept in saves. Runs on
 * a made-up 2700 × 1800 map, so it does not depend on any painted plate. */
import { strict as assert } from 'node:assert'
import { Grid } from '../src/nav.js'
import { Game } from '../src/game.js'
import { zones } from '../src/world.js'
import { createProfile } from '../src/loot.js'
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
console.log('PASS')
