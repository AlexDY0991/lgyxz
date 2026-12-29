/** Geometry budgets and animation smoke tests without a WebGL context. */
import assert from 'node:assert/strict'
import {makeActor} from '../src/models.js'
import {beasts} from '../src/encounters.js'

// Include alternate coats and other encounters that reuse this batch's rigs.
const models=['wisp','crab','elk','moth','ray']
const field=Object.keys(beasts).filter(k=>models.includes(beasts[k][1].split('.')[0]))
for(const kind of ['moss','hound','soldier',...field]){
 const model=beasts[kind][1],base=model.split('.')[0],actor=makeActor(model),g=actor.mesh.geometry
 const faces=g.index.count/3
 assert.ok(faces>0&&faces<=8000,kind+' triangle budget')
 assert.ok(g.attributes.color.count===g.attributes.position.count)
 for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
 g.computeBoundingBox()
 if(['moth','wisp','ray'].includes(base))assert.ok(g.boundingBox.min.y>0,kind+' below ground')
 else assert.ok(Math.abs(g.boundingBox.min.y)<.02,kind+' bind pose off ground')
 const bones=actor.mesh.skeleton.bones
 const u={foe:true,id:22,model,hp:100,mhp:100}
 if(kind==='soldier')assert.equal(actor.space.getObjectByName('stave').parent.name,'handR')
 const joint={crab:'thumbR',elk:'chime',ray:'lure'}[base]
 const angles=[]
 const straight=['crab','elk','moth','ray'].includes(base)
 const shape=base==='soldier'?'cone':['wisp','crab','elk','moth'].includes(base)?'line':'circle'
 const chest=actor.space.getObjectByName('chest')
 for(const phase of ['idle','walk','wind','slam','hit','down','recover']){
  const marks=phase==='wind'?[{source:22,shape}]:[]
  for(let n=0;n<45;n++){
   const t=n/44
   u.dead=phase==='down'
   actor.pose(.2,phase==='walk'?38:0,t,.02,['wind','slam'].includes(phase)?phase:'',t,u.dead,u,phase==='hit'?1-t:0,marks)
   actor.space.updateMatrixWorld(true)
   if(joint&&phase==='wind')angles.push(actor.space.getObjectByName(joint).quaternion.clone())
   if(straight&&((phase==='wind'&&t>=.7)||(phase==='slam'&&t<=.12))){
    assert.ok(Math.abs(chest.rotation.y)<.1,kind+' turned away from its warning')
   }
   assert.ok(bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),kind+' '+phase)
  }
 }
 if(joint)assert.ok(angles.some(q=>q.angleTo(angles[0])>.15),joint+' never moved')
 console.log('PASS',kind,faces,'triangles,',bones.length,'bones, 7 phases')
 actor.dispose()
}
