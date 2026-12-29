import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeActor} from '../src/models.js'
import {formFor} from '../src/foe-motion.js'
import {takes,take,isles} from './foe-takes.mjs'

const forms=['cut','needle','fan','pound','breath']
const joints=actor=>actor.mesh.skeleton.bones
const joint=(a,name)=>a.space.getObjectByName(name)
const spot=(a,name,y=0,z=0)=>joint(a,name).localToWorld(new Vector3(0,y,z)).divideScalar(a.size)
const sample=a=>joints(a).flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
function same(x,y){
 assert(x.every((v,i)=>Math.abs(v-y[i])<1e-6),'pose discontinuity')
}
for(const [i,row] of takes.entries()){
 const {m,p,d,b,duration}=take(row),actor=makeActor(m.model)
 const form=forms[i],original=structuredClone(b.threats)
 const pose=(action,phase,flags=m,marks=original,low=false)=>{
  actor.pose(0,0,2,.016,action,phase,flags.dead,flags,0,marks,low)
  actor.space.updateMatrixWorld(true)
  assert(sample(actor).every(Number.isFinite))
  assert.deepEqual(actor.space.position.toArray(),[0,0,0])
 }
 assert.equal(formFor(m.model,m,original),form)
 assert.equal(formFor(m.model,{...m,id:-9},original),'')
 assert.equal(formFor(m.model,{...m,stagger:2},original),'')
 pose('',0)
 const idle=sample(actor)
 for(const reduced of [false,true]){
  pose('wind',0,m,original,reduced)
  same(sample(actor),idle)
  const previous=joints(actor).map(b=>b.quaternion.clone())
  let turn=0,who=''
  for(let n=1;n<=120;n++){
   pose('wind',n/120,m,original,reduced)
   for(const [j,bone] of joints(actor).entries()){
    const angle=previous[j].angleTo(bone.quaternion)
    if(angle>turn){turn=angle;who=bone.name}
    previous[j].copy(bone.quaternion)
   }
  }
  assert(turn<.42,form+' abrupt rotation '+turn+' '+who)
  const contact=sample(actor)
  pose('slam',0,m,[],reduced)
  same(sample(actor),contact)
  assert.equal(actor.attackForm,form)
  if(!reduced){
   if(form==='cut'){
    const tip=spot(actor,'handR',.64)
    assert(tip.z>1&&Math.abs(tip.x)<.23&&tip.y<.92)
   }
   if(form==='pound')for(const name of ['handL','handR']){
    const fist=spot(actor,name,-.29,.14)
    assert(fist.y>-.075&&fist.y<.13&&fist.z>.4)
   }
   if(form==='breath'){
    assert(joint(actor,'jaw').rotation.x>.6)
    for(const leg of ['fL','fR','bL','bR'])assert(spot(actor,'paw'+leg).y>.02)
   }
  }
  pose('slam',1,m,[],reduced)
  same(sample(actor),idle)
  pose('wind',.68,m,original,reduced);pose('',0)
  assert.equal(actor.attackForm,'');same(sample(actor),idle)
 }
 // Lock the actual turn, inspect overshoot independent of rendering cadence.
 for(const hz of [15,30,60]){
  const {d,b,p,m,cast}=take(row),hp=p.hp
  let hits=0,previous=hp
  for(let n=0;n<Math.ceil((duration+.65)*hz);n++){
   const f=d.advance(1/hz),u=f.units.find(u=>u.id===m.id)
   actor.pose(u.a,u.speed,f.t,1/hz,u.pose,u.phase,u.dead,u,0,f.threats)
   if(p.hp<previous){hits++;assert.equal(u.pose,'slam');assert.equal(actor.attackForm,form)}
   previous=p.hp
  }
  assert.equal(hits,1)
  assert.equal(m.swing.name,cast)
  assert(m.swing.at>=duration-1e-6&&m.swing.at<=duration+1/30+.00001)
 }
 // A break during the wind-up removes all marks and the pending hit.
 const start=p.hp
 d.advance(duration*.5)
 b.fracture(p,m)
 const broken=d.advance(duration*.55)
 assert(!m.swing&&p.hp===start&&broken.threats.every(h=>h.source!==m.id))
 pose('wind',.5)
 for(let n=0;n<40;n++)pose('',0,m,[])
 assert(!actor.attackForm)
 const bent=sample(actor)
 for(let n=0;n<55;n++)pose('',0,{...m,dead:true},[])
 assert(sample(actor).some((v,k)=>Math.abs(bent[k]-v)>.15))
 for(let n=0;n<160;n++)pose('',0,{...m,stagger:0},[])
 same(sample(actor),idle)
 actor.dispose()
 console.log('PASS',form,'wind, contact, single damage, recovery, cancel, break, death, reuse')
}
const u={id:9,foe:true,boss:true}
for(const [model,mark,expected] of [
 ['warden',{shape:'cone'},'sweep'],['warden',{shape:'line'},''],
 ['wyrm',{shape:'circle',step:true},'breath'],['wyrm',{shape:'soak'},'breath'],
 ['wyrm',{shape:'cone'},'snap'],['wyrm',{shape:'ring'},'']
])assert.equal(formFor(model,u,[{source:9,...mark},{source:11,shape:'circle'}]),expected)
assert.equal(formFor('wyrm',{...u,boss:false},[{source:9,impact:'line',shape:'line'}]),'pierce')

// Let the elite spend its second attack naturally, then check the straight
// follow-up has its own lift. Reduced motion removes the hop, not the attack.
{
 const {m,p,d,b}=take(takes[2]),a=makeActor(m.model)
 b.clear=false
 for(let n=0;n<130&&m.cast?.name!=='追击 · 贯穿';n++)d.advance(1/30)
 assert.equal(m.cast?.name,'追击 · 贯穿')
 const origin=[m.x,m.y],hp=p.hp
 const sampleHop=reduced=>{
  a.pose(m.a,0,3,.03,'wind',.62,false,m,0,b.threats,reduced)
  assert.equal(a.attackForm,'pierce')
  return joint(a,'hips').position.y
 }
 assert(sampleHop(false)-sampleHop(true)>.23)
 const end=m.cast.end
 for(let n=0;n<45&&b.t<end;n++)d.advance(1/30)
 assert(p.hp<hp&&m.openUntil>b.t)
 assert.deepEqual([m.x,m.y],origin)
 a.dispose()
 console.log('PASS fan into straight follow-up, planted origin and reduced motion')
}

// At full health both bosses call 横扫. Their silhouettes still differ.
for(const [i,form] of [[3,'sweep'],[4,'snap']]){
 const {m,d,b,p}=take(takes[i]),actor=makeActor(m.model)
 b.cancel(m);m.hp=m.mhp;m.step=1;b.tickMob(m,1/30)
 const hp=p.hp
 assert.equal(m.cast.name,'横扫')
 for(let n=0;n<42;n++){
  const f=d.advance(1/30),u=f.units.find(q=>q.id===m.id)
  actor.pose(u.a,0,f.t,1/30,u.pose,u.phase,u.dead,u,0,f.threats)
  assert.equal(actor.attackForm,form)
  assert(sample(actor).every(Number.isFinite))
 }
 assert(p.hp<hp&&m.swing.name==='横扫')
 actor.dispose()
}
console.log('PASS boss sweeps with a shared label and distinct skeletons')

// Sample the shaft in the head's frame, so a raised weapon cannot slip
// into the face during the transition from the pull-back to the strike.
for(const row of isles){
 const {m,d,b,p,duration}=take(row),a=makeActor(m.model)
 const pose=(action,t)=>{
  a.pose(0,0,2,.016,action,t,false,m,0,b.threats)
  a.space.updateMatrixWorld(true)
  return sample(a)
 }
 same(pose('wind',1),pose('slam',0))
 if(m.kind!=='whale'){
  const brim=m.kind==='watch',head=joint(a,brim?'hat':'neck'),shaft=joint(a,'stave')
  assert.equal(shaft.parent.name,'handR')
  const grip={watch:-.62,keeper:-.404,judge:-.526}[m.kind]
  for(const phase of ['wind','slam'])for(let n=0;n<=40;n++){
   pose(phase,n/40)
   for(let y=grip;y<.85;y+=.04){
    const q=head.worldToLocal(shaft.localToWorld(new Vector3(0,y,0)))
    if(q.y<-.05||q.y>.42)continue
    assert.ok(Math.hypot(q.x,q.z)>(brim?.49:.25),m.kind+' shaft near face '+phase+' '+n)
   }
  }
 }
 const hp=p.hp
 for(let i=0;i<Math.ceil((duration+.73)*20);i++)d.advance(.05)
 assert.ok(p.hp<hp&&m.swing?.name===row[2])
 a.dispose()
 console.log('PASS',m.kind,'cast, release continuity and contact')
}
