/** Geometry budgets and animation smoke tests without a WebGL context. */
import assert from 'node:assert/strict'
import {makeActor} from '../src/models.js'
import {beasts} from '../src/encounters.js'
import {wreckRole} from '../src/wreck.js'
import {Playbill} from '../src/playbill.js'
import {updated} from './foe-coverage.mjs'

// Include alternate coats and other encounters that reuse this batch's rigs.
// 飘在空中的和还没换上身体时顶着的飞虫、鱼、陶罐。
const afloat=['jelly','ember','ashmoth','blindfish','lampfish','waterjar']
const field=Object.keys(beasts).filter(k=>updated.has(beasts[k][1].split('.')[0])&&beasts[k][4]!=='dummy')
for(const kind of field){
 const model=beasts[kind][1],base=model.split('.')[0],actor=makeActor(model),g=actor.mesh.geometry
 const faces=g.index.count/3
 assert.ok(faces>0&&faces<=(['whale','keeper','judge','watch','stag','host','mute','peddler','sandman'].includes(kind)?25000:8000),kind+' triangle budget')
 assert.ok(g.attributes.color.count===g.attributes.position.count)
 for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
 g.computeBoundingBox()
 if(['jar','stag','whale','moth','wisp','ray','scribe','warden',...afloat].includes(base))assert.ok(g.boundingBox.min.y>0,kind+' below ground')
 else assert.ok(Math.abs(g.boundingBox.min.y)<.02,kind+' bind pose off ground')
 const bones=actor.mesh.skeleton.bones
 const u={foe:true,boss:beasts[kind][4]==='boss',id:22,model,hp:100,mhp:100}
 if(['mirror','scribe','soldier','curator','acolyte'].includes(base))assert.equal(actor.space.getObjectByName('stave').parent.name,'handR')
 const joint={stag:'shrine',host:'folioL',mute:'snowBell',buyer:'row0',sands:'glass',watch:'hook',keeper:'needle',judge:'beam',whale:'seaBell',warden:'sashR',wyrm:'spanR',mirror:'knot',scribe:'pages',curator:'stoleL',crab:'thumbR',elk:'chime',ray:'lure'}[base]
 const angles=[]
 const straight=['crab','elk','moth','ray'].includes(base)
 const shape=['watch','judge','soldier','mirror','curator','acolyte','wyrm'].includes(base)?'cone':['wisp','crab','elk','moth','scribe'].includes(base)?'line':'circle'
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
 if(['curator','warden','wyrm','stag'].includes(base)){
  // A small enemy sharing a boss mesh must never display the boss phase.
  const crack=actor.space.getObjectByName('wound')
  for(const hp of [50,49,100]){
   u.hp=hp
   for(let n=0;n<60;n++)actor.pose(0,0,1,.033,'',0,false,u,0,[])
   const open=u.boss&&hp<50
   assert.ok(open?crack.scale.x>.85:crack.scale.x<.01,kind+' incorrect half-health signal '+hp)
  }
 }
 console.log('PASS',kind,faces,'triangles,',bones.length,'bones, 7 phases')
 actor.dispose()
}

// Check server snapshot tags and reuse one skeleton in both directions.
const demo=new Playbill('H01R'),p=demo.actor
const outfits={
 scribe:'brush pages scroll writ',librarian:'edict pages scroll veil',siren:'fork scroll tide',
 drowned:'chimes fork reedHat',verger:'edict reedHat tablet',juror:'chimes edict tablet veil',
 hanger:'brush chimes reedHat writ',mourner:'brush pages tide writ',buyer:'chimes fork scroll veil'
}
const keys=Object.keys(outfits)
// The sailor of the wreck is tagged a scribe but has a body of its own there.
assert.equal(wreckRole(74,{foe:true,model:beasts.sailor[1]}),'soaked')
assert.deepEqual(field.filter(k=>k!=='sailor'&&beasts[k][1].split('.')[0]==='scribe').sort(),keys.slice().sort())
assert.equal(new Set(Object.values(outfits)).size,keys.length)
const items=[...new Set(Object.values(outfits).join(' ').split(' '))].sort()
const ids=new Map(keys.map(k=>[k,p.scene.spawn(k,{x:p.x+15,y:p.y},'demo').id]))
const frame=demo.advance(.05),actor=makeActor('scribe')
for(const k of [...keys,...keys.slice().reverse()]){
 const u=frame.units.find(q=>q.id===ids.get(k))
 assert.equal(u.model,beasts[k][1])
 actor.pose(0,0,1,.033,'',0,false,u,0,[])
 const active=items.filter(name=>actor.space.getObjectByName(name).scale.x>.1)
 assert.equal(active.join(' '),outfits[k],k+' inherited the wrong outfit')
}
actor.dispose()
console.log('PASS nine scribe outfits on one skeleton')

// Patrol accessories are part of one skin. A reused actor must restore
// the crest and blade when a miner or merchant hands it back.
const guard=makeActor('soldier'),combinations=new Set()
const visible=k=>{
 const model=beasts[k][1]
 guard.pose(0,0,1,.03,'',0,false,{foe:true,model,hp:50,mhp:100},0,[])
 const shown=['glaive','crest','pick','pack','pitLamp','spines','wrap','pennon','visor','shadeHat']
  .filter(name=>guard.space.getObjectByName(name).scale.x>.1)
 return shown.join(' ')
}
for(const k of field.filter(k=>beasts[k][1].split('.')[0]==='soldier')){
 const signature=visible(k)
 assert.ok(!combinations.has(signature),k+' repeated patrol kit')
 combinations.add(signature)
}
assert.equal(combinations.size,7)
assert.equal(visible('miner'),'pick pack pitLamp')
assert.equal(visible('soldier'),'glaive crest')
guard.dispose()
console.log('PASS patrol gear, seven distinct combinations and reuse')
