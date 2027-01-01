/** All live R skills, including late recruits. No GPU or stored profile. */
import assert from 'node:assert/strict'
import {playable} from '../src/core.js'
import {Playbill} from '../src/playbill.js'
import {castView} from '../src/cast-view.js'
import {makeActor,setFabric} from '../src/models.js'
import {performanceCast} from '../src/ultimate-stage.js'
import {spirits,tones} from '../src/apparitions.js'

setFabric([])
const signatures=new Set()
for(const id of playable){
 const key='H'+String(id).padStart(2,'0')+'R'
 const f=new Playbill(key).advance(.4)
 const source=f.events.find(q=>q.type==='cast'&&q.key===key)
 assert.ok(source&&tones[id],key)
 const e={...source,age:.3,life:1.5}
 const detail={H:392,spells:{fx:[e]}}
 const view={detail,screen:(x,y)=>[x*2,y*2],scale:2,quality:'high'}
 const s=performanceCast(view,f)
 assert.equal(s.id,id)
 assert.ok(s.spill.power>0&&s.spill.power<=.36)
 assert.ok([s.x,s.y,s.dx,s.dy,s.angle].every(Number.isFinite))
 signatures.add(spirits[id])
 assert.equal(performanceCast(view,{...f,boss:42}).spill,null)
 assert.equal(performanceCast({...view,strained:true},f).spill,null)
 assert.equal(performanceCast(view,{...f,me:{...f.me,id:999}}),undefined)
 for(const patch of [{trial:{}},{duel:{}},{pk:{on:true}},{hush:true},{threats:[{}]},{me:{...f.me,dead:true}},{me:{...f.me,stun:1}},{me:{...f.me,pose:'dodge'}}]){
  detail.spells.fx=[{...e}]
  assert.equal(performanceCast(view,{...f,...patch}),undefined)
  assert.equal(performanceCast(view,f),undefined,'resumed after danger '+key)
 }
 detail.spells.fx=[{...e}]
 detail.reduced=true
 assert.equal(performanceCast(view,f),undefined)
 assert.equal(source.skipArt,undefined)
 detail.reduced=false
 detail.spells.fx=[{...e,age:1.58}]
 assert.equal(performanceCast(view,f),undefined)
 if(id===8){
  detail.spells.fx=[{...e}]
  assert.equal(performanceCast(view,{...f,me:{...f.me,hold:null},fields:[]}),undefined)
 }
 if([2,8,13].includes(id)){
  const state={}
  assert.equal(castView(state,f,f.events,0).zoom,1)
  const p=castView(state,f,[],250),q=source.to
  const distance=u=>Math.hypot(q.x-u.x,q.y-u.y)
  assert.ok(distance(p)<distance(f.me)&&distance(f.me)-distance(p)<=32.001)
  assert.equal(castView(state,{...f,threats:[{}]},[],266),null)
 }
 const actor=makeActor(id)
 for(let i=0;i<=30;i++){
  actor.pose(source.a,0,2+i/45,1/45,'R',i/30,false,f.me)
  actor.space.updateMatrixWorld(true)
  for(const bone of actor.mesh.skeleton.bones)assert.ok(bone.matrixWorld.elements.every(Number.isFinite),key+' '+bone.name)
 }
 actor.dispose()
}
assert.equal(signatures.size,playable.length)
console.log('PASS',signatures.size,'R casts, poses, camera, warning cancellation, reduced motion and light budget')
