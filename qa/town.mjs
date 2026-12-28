/** 失钟镇 (S3, floors 41-43): hidden while its level is closed, the three
 * doors, the clerk who follows the register, and what the watchman does. */
import {strict as assert} from 'node:assert'
import {existsSync} from 'node:fs'
import {Game,frameDt} from '../src/game.js'
import {seedRng,dst,dungeons,step,playable} from '../src/core.js'
import {inside} from '../src/combat.js'
import {zones,nav,closed,openDungeons,routes} from '../src/world.js'
import {BOARDS} from '../src/ranks.js'
import {annals,known} from '../src/annals.js'
import {geared} from './runs.mjs'
import {moment} from '../src/moments.js'

const floors=routes.S3
const world=(floor=41,preview=true,hero=1)=>{
 const w=new Game({rng:seedRng(9),online:true,preview,marks:false});w.preview=preview
 const p=w.join(geared(hero,20,3,5));w.send(p,{op:'travel',zone:41})
 if(floor!==41&&p.scene.z.id===41){const g=p.scene,n=w.scene(floor,g.run);g.leave(p);n.enter(p)}
 return [w,p,p.scene]
}
const run=(w,p,sec,each)=>{for(let i=0;i<sec/frameDt;i++){p.hp=p.mhp;each?.();w.tick()}}
const sweep=g=>{g.calm=true;for(const m of g.mobs)if(!m.boss){m.dead=true;m.gone=true}}
{// Closed levels: no way in, no tab, no board. Scouting sees everything.
 if(closed.has('S3')){
  const [,,g]=world(41,false);assert.notEqual(g.z.id,41)
  assert(!openDungeons().some(i=>dungeons[i].id==='S3'));assert(!BOARDS.some(b=>b.label==='失钟镇'))
 }
 assert.deepEqual(openDungeons(true).map(i=>dungeons[i].id),['S1','S2','S3','S4','S5','M1','M2','M3','M4','M5','M6'])
 assert(zones[40].points.some(b=>b.kind==='gate'&&b.value===41))
 for(const id of floors){
  for(const k of ['land','map'])assert(existsSync(new URL('../public/'+k+id+'.webp',import.meta.url)))
  const z=zones[id],n=nav(id),from=n.nearest(...z.spawn)
  for(const b of [...z.points,...z.packs])assert(dst(n.nearest(b.x,b.y),b)<9&&n.path(from,n.nearest(b.x,b.y))?.length,z.name+' '+(b.name||b.id))
 }
}
{// Three doors in any order, then the same door says the same thing again.
 const [w,p,g]=world(),said=[]
 const knock=id=>{
  const b=g.point(id);p.x=b.x;p.y=b.y;w.send(p,{op:'use',id})
  run(w,p,4,()=>{for(const m of p.mail.splice(0))if(m.text)said.push(m.text)})
 }
 knock('doorHome');assert(!g.flags.doorHome,'a guarded door does not open')
 sweep(g)
 for(const id of ['doorHome','doorCloth'])knock(id)
 assert(!g.ready());knock('doorCloth');assert(said.some(s=>s.includes('换一家')))
 knock('doorSmith');assert(!g.ready());assert(g.goal(p).title.includes('再敲一次'))
 assert(said.some(s=>s.includes('第十三下')))
 knock('doorHome');assert(g.ready())
 assert.equal(said.filter(s=>s==='潮生娘：“潮生跟她爹出海了，天黑就回。”').length,2)
}
{// The lit window: everybody's own moment, in the journal as they saw it, and
 // no hint of whose voice it is.
 const told=playable.map(moment)
 assert.equal(new Set(told).size,playable.length)
 for(const s of told){assert(s.includes('留下来'));assert(!/第八|守钟人|未来/.test(s));assert(s.length<120,s)}
 for(const id of [1,12]){
  const [w,p,g]=world(41,true,id),b=g.point('window41');sweep(g);p.x=b.x;p.y=b.y;p.mail=[];w.send(p,{op:'use',id:'window41'})
  assert.equal(p.mail.find(m=>m.kind==='story').text,moment(id));assert(JSON.stringify(p.data).includes(moment(id).slice(0,12)))
  const s=g.point('doorSmith');p.x=s.x;p.y=s.y;p.mail=[];w.send(p,{op:'use',id:'doorSmith'});const said=[]
  run(w,p,2,()=>said.push(...p.mail.splice(0).map(m=>m.text||'')))
  assert.equal(said.some(t=>t.includes('最后一锤')),id===12)
 }
}
{// The register wakes the clerk; he has to fall before the stairs open.
 const [w,p,g]=world(42),b=g.point('ledger')
 assert(!g.mobs.some(v=>v.chief))
 p.x=b.x;p.y=b.y;w.send(p,{op:'use',id:'ledger'});assert(!g.flags.ledger)
 sweep(g);w.send(p,{op:'use',id:'ledger'});run(w,p,3)
 const clerk=g.mobs.find(v=>v.chief);assert(clerk);assert(!g.ready())
 let shadow=false;run(w,p,9,()=>{shadow||=g.threats.some(h=>h.step)});assert(shadow,'he sends your own footsteps after you')
 g.kill(clerk,p);assert(g.ready())
}
const fight=()=>{
 const [w,p,g]=world(43);sweep(g);p.x=460;p.y=320;g.summon(p)
 const e=g.boss;assert.equal(e.name,'无名更夫');e.attackAt=1e9;return [w,p,g,e]
}
/** Health lost while `move` steers the hero for some seconds. */
const cost=(w,p,sec,move)=>{
 let lost=0,hp=p.hp=p.mhp
 for(let i=0;i<sec/frameDt;i++){move?.(i*frameDt);w.tick();lost+=Math.max(0,hp-p.hp);hp=p.hp=p.mhp}
 return lost/p.mhp
}
{// Medicine at the top of the stairs: two at least on arrival and after a fall.
 const [w,p,g]=world(43);assert(p.data.potions>=2)
 p.data.potions=0;g.wipe('全队倒下');for(let i=0;i<4/frameDt;i++)w.tick()
 assert.equal(g.reviveAt,0);assert.equal(p.data.potions,2)
 p.data.potions=3;g.restock(p);assert.equal(p.data.potions,3,'never takes any away')
 const [,q]=world(42);q.data.potions=0;q.scene.restock(q);assert.equal(q.data.potions,0)
}
{// Yesterday's shadow: one strike at most, none for who leaves the old path.
 for(const [back,want] of [[true,true],[false,false]]){
  const [w,p,g,e]=fight();p.trail=[];for(let i=0;i<14;i++)p.trail.push({x:360+i*10,y:320})
  p.x=490;p.y=320;g.yesterday(e,.2)
  const lost=cost(w,p,4,()=>{p.x=back?430:560;p.y=back?320:250;p.trail=[]})
  assert.equal(lost>0,want);assert(lost<.4)
 }
}
{// 敲更: stepping in behind the first stroke avoids all of it.
 const [w,p,g,e]=fight();g.gong(e);assert(e.cast.blue)
 const lost=cost(w,p,3.4,t=>Object.assign(p,step(e,1.2,t<1.55?75:20)));assert.equal(lost,0)
 const [w2,p2,g2,e2]=fight();g2.gong(e2);assert(cost(w2,p2,3.4,()=>Object.assign(p2,step(e2,1.2,75)))>.1)
}
{// 五更天: lanterns go one by one; the last can always be walked to in time.
 for(let n=0;n<30;n++){
  const [w,p,g,e]=fight();for(let i=0;i<n;i++)g.rng()
  p.x=200+n*17;p.y=[230,320,410][n%3];Object.assign(p,g.grid.nearest(p.x,p.y))
  g.fifthWatch(e,p);let least=5,spot=null,before=null
  const lost=cost(w,p,8.3,()=>{
   const h=g.threats.find(h=>h.safeList);if(!h)return
   assert(h.safeList.length<=least&&h.safeList.length>=1)
   if(h.safeList.length===2&&!before)before=h.safeList.slice()
   if(h.safeList.length<least){least=h.safeList.length;spot=null}
   spot=h.safeList.slice().sort((a,b)=>dst(a,p)-dst(b,p))[0]
   if(dst(spot,p)>10)w.send(p,{op:'go',x:spot.x,y:spot.y})
  })
  assert.equal(least,1);assert(dst(...before)<265,'apart '+dst(...before));assert(inside(p,spot,spot.r),'under it '+n+' '+dst(p,spot));assert.equal(lost,0,'run '+n)
  assert(e.breakCount,'he pauses afterwards');assert(g.points.every(b=>b.kind!=='mechanism'||b.lit))
 }
 const [w,p,g,e]=fight();g.fifthWatch(e,p);assert(cost(w,p,8,()=>{p.x=e.x;p.y=e.y+20})>.2)
}
{// The end of it: reward, a win, and the seventh page.
 const [w,p,g,e]=fight();assert(!known(p.data,annals[6]));g.kill(e,p);w.tick()
 const said=[];run(w,p,4,()=>said.push(...p.mail.splice(0).map(m=>m.text||'')));assert(said.some(t=>t.includes('天亮是什么样子')))
 assert(g.clear);assert.equal(p.data.wins[4],1);assert(known(p.data,annals[6]))
}
console.log('PASS 失钟镇: hidden until open, doors, clerk, shadow, gong, last lantern, page seven, the lit window')
