/** Real charge, pillar fracture and scripted counterattack, 20 fps.
 * Use the identical sequence on both HTML builds. */
import {take} from './foe-takes.mjs'
import {animate} from '../src/combat.js'
import {dir} from '../src/core.js'
import assert from 'node:assert/strict'
export function duel(){
 const {d,b,p,m,focus}=take(['stag','荆冠鹿王','荆棘冲锋',55,264,4,0])
 b.clear=false
 for(const point of b.points)if(point.kind==='mechanism')point.lit=true
 focus.y-=2
 const frames=[],events=[]
 for(let i=0;i<116;i++){
  if(i===48||i===63||i===80){
   p.a=dir(p,m)
   animate(p,i===48?'attack':i===63?'attack2':'attack3',b.t,.49)
  }
  if(i===52||i===67||i===85){
   if(i===85)m.hp=1
   b.hit(p,m,1,null,i===52?'basic':'crit',i!==52)
  }
  const frame=structuredClone(d.advance(.05))
  for(const e of frame.events)events.push([i,e.type,e.who])
  const label=i<30?'荆棘冲锋':i<39?'撞柱':i<48?'破韧':i<64?'起手':i<81?'重击':i<86?'终结':'倒地'
  frames.push({frame,label,dt:.05})
 }
 assert.ok(p.hp<p.mhp&&events.some(([i,k,id])=>k==='break'&&id===m.id&&i===38))
 assert.equal(events.filter(([,k,id])=>k==='hit'&&id===m.id).length,3)
 assert.ok(events.some(([,k,id])=>k==='death'&&id===m.id))
 return {frames,focus}
}
