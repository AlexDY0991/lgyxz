// Compare the base kits at level 16 before choosing any variants.
// This is a measurement, not a requirement to keep sharing names or icons.
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,heroes,debut,skills,U} from '../src/core.js'
import {way,styleName} from '../src/styles.js'
import {geared} from './runs.mjs'

function setup(hero,style){
 const w=new Game({rng:seedRng(7),online:true,marks:false,swarm:false})
 const d=geared(hero,16,2,1)
 d.styles[hero-1]=style
 const p=w.join(d)
 w.card(p,w.now()+1e9)
 w.begin([p],20,false)
 const g=p.scene
 for(const m of g.mobs)m.gone=true
 w.tick()
 assert.equal(way(p),style)
 assert.ok(!p.fork.some(Boolean))
 Object.assign(p,{x:356,y:452,attackAt:1e9,invuln:0})
 p.stat.crit=0
 return {w,g,p}
}

for(const hero of debut){
 const [a,b]=[0,1].map(i=>setup(hero,i).p.book.map(id=>skills[id]))
 assert.equal(a.length,4)
 assert.equal(b.length,4)
 console.log(heroes[hero-1].name,...['id','name','icon','cd'].map(k=>k+'='+a.filter((s,j)=>s[k]===b[j][k]).length+'/4'))
}

// Fresh scene for each cast. Aim at the middle mob, with two neighbours 1.5 yards away.
for(const style of [0,1])for(let slot=0;slot<4;slot++){
 const {w,g,p}=setup(8,style)
 const mobs=[-1,0,1].map(i=>{
  const v=g.spawn('moss',{x:p.x+60,y:p.y+i*1.5*U},'none')
  return Object.assign(v,{hp:1e7,mhp:1e7,stun:1e9,aggro:p.id,speed:0,elite:false,affix:null})
 })
 const key=p.book[slot],start=g.t
 g.cast(p,slot,{x:mobs[1].x,y:mobs[1].y,manual:true})
 assert.ok(p.cool[key]>start,key+' failed to cast')
 const title=p.hold?.text
 for(let frame=0;frame<(slot===3?126:36);frame++)w.tick()
 console.log(styleName(8,style),skills[key].name,{
  damage:mobs.map(v=>Math.round(v.mhp-v.hp)), frozen:mobs.filter(v=>v.frozen>g.t).length,
  ...(slot===2?{shield:+p.shield.toFixed(2),seconds:p.ward.end-start,speedSeconds:+(p.state.wind-start).toFixed(2)}:{}),
  ...(title?{title}:{})
 })
}
