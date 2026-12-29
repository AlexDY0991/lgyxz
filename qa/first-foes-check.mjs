/** Geometry budgets and animation smoke tests without a WebGL context. */
import assert from 'node:assert/strict'
import {makeActor} from '../src/models.js'
import {beasts} from '../src/encounters.js'

for(const kind of ['moss','hound','soldier']){
 const actor=makeActor(beasts[kind][1]),g=actor.mesh.geometry
 const faces=g.index.count/3
 assert.ok(faces>0&&faces<=8000,kind+' triangle budget')
 assert.ok(g.attributes.color.count===g.attributes.position.count)
 for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
 g.computeBoundingBox()
 assert.ok(Math.abs(g.boundingBox.min.y)<.02,kind+' bind pose off ground')
 const bones=actor.mesh.skeleton.bones
 const u={foe:true,id:22,model:kind,hp:100,mhp:100}
 if(kind==='soldier')assert.equal(actor.space.getObjectByName('stave').parent.name,'handR')
 for(const phase of ['idle','walk','wind','slam','hit','down','recover']){
  const marks=phase==='wind'?[{source:22,shape:kind==='soldier'?'cone':'circle'}]:[]
  for(let n=0;n<45;n++){
   const t=n/44
   u.dead=phase==='down'
   actor.pose(.2,phase==='walk'?38:0,t,.02,['wind','slam'].includes(phase)?phase:'',t,u.dead,u,phase==='hit'?1-t:0,marks)
   actor.space.updateMatrixWorld(true)
   assert.ok(bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),kind+' '+phase)
  }
 }
 console.log('PASS',kind,faces,'triangles,',bones.length,'bones, 7 phases')
 actor.dispose()
}
