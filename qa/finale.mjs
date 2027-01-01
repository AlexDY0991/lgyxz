import assert from 'node:assert/strict'
import * as T from 'three'
import {SkillDepth} from '../src/skill-depth.js'
import {SpellLayer} from '../src/sorcery.js'
import {castView} from '../src/cast-view.js'
import {flare,brighter} from '../src/battle-light.js'
import {contactWeight} from '../src/strike-response.js'
import {castWeight} from '../src/cast-weight.js'
import {sequence,FPS} from './peiran-sequence.mjs'
import {STYLES} from '../src/styles.js'
import {makeActor,setFabric} from '../src/models.js'
import {styleBeat} from '../src/style-art.js'
import {bladeBeat} from '../src/peiran.js'
import {S,U} from '../src/core.js'

setFabric([])
const scene=new T.Scene(),depth=new SkillDepth(scene),spells=new SpellLayer()
const cameraPaths=new Set(),contacts=new Set()
let peak=0
for(const hero of Object.keys(STYLES).map(Number)){
 const actor=makeActor(hero)
 actor.group=new T.Group();actor.group.add(actor.space)
 const paths=[]
 for(const way of [0,1]){
  spells.clear()
  const frames=sequence(way,3,0,{hero,count:31}),camera={}
  const view={actors:new Map([[frames[0].me.id,actor]]),detail:{spells}}
  const shape=[],lens=[],hits=[]
  for(const [i,f] of frames.entries()){
   const u=f.me
   for(const e of f.events){
    spells.add(e)
    if(e.type==='hit'&&e.key?.endsWith('R'))hits.push(i)
   }
   const near=castView(camera,f,f.events,i*1000/FPS)
   if(i<2||i>=16)assert.equal(near,null)
   else{
    assert(near.zoom>=1&&near.zoom<=1.32)
    assert(Math.hypot(near.x-u.x,near.y-u.y)<44)
    lens.push([near.zoom,near.x,near.y])
   }
   // Match Theatre.pan at the default phone zoom in an unclamped room.
   const focus=near||u
   view.scale=852/(352*.94)*(near?.zoom||1)
   view.H=392
   view.screen=(x,y)=>[426+(x-focus.x)*view.scale,196+(y-focus.y+9)*view.scale]
   actor.group.position.set(u.x/U,0,u.y/(U*S))
   const beat=(hero===12?bladeBeat:styleBeat)(spells.fx,u)
   actor.pose(u.a,0,f.t,1/FPS,u.pose,u.phase,false,u,0,[],false,null,null,beat)
   actor.space.updateMatrixWorld(true)
   for(const bone of actor.mesh.skeleton.bones)assert(bone.matrixWorld.elements.every(Number.isFinite))
   depth.paint(view,f,false)
   if(i===5){
    const cast=spells.fx.find(e=>e.type==='cast')
    assert(cast?.depth,'missing R '+hero+' '+way)
    for(const patch of [{duel:true},{trial:true},{pk:{on:true}},{me:{...u,dead:true}},{me:{...u,stun:true}},{me:{...u,pose:'dodge'}},...hero===8?[{me:{...u,hold:null}}]:[]]){
     depth.paint(view,{...f,...patch},false)
     assert(!cast.depth)
    }
    depth.paint(view,f,true)
    assert(!depth.body.n&&!depth.light.n)
    depth.paint(view,f,false)
   }
   assert(!depth.body.overflow&&!depth.light.overflow)
   for(const batch of [depth.body,depth.light]){
    const n=batch.n
    peak=Math.max(peak,n)
    for(const a of [batch.xyz,batch.rgb])assert(a.array.subarray(0,n*a.itemSize).every(Number.isFinite))
    if(hero===1||hero===9){
     const v=batch.xyz.array
     for(let j=0;j<n*3;j+=3){
      const y=view.screen(v[j],v[j+2]*S)[1]-view.scale*v[j+1]*Math.sqrt(1-S*S)
      assert(y>=18,'clipped R '+hero+' '+way+' at frame '+i+' y='+y)
     }
    }
    shape.push([n,...batch.xyz.array.slice(0,Math.min(n*3,6)),...batch.rgb.array.slice(0,Math.min(n*4,8))])
   }
   for(const e of spells.fx){
    if(e.type==='hit'&&e.age===0&&e.hero&&e.key?.endsWith('R')){
     assert(e.depth)
     assert(contactWeight(e))
     const light=flare(e,u.id)
     assert.equal(brighter(light,flare({...e,type:'nova',flash:.7},u.id)),light)
    }
    e.age+=1/FPS
   }
   spells.fx=spells.fx.filter(e=>e.age<e.life)
  }
  if(hero===12)assert.deepEqual(hits,way?[12]:[4,6,8,11,14,16])
  if(hero===1||hero===9)assert.equal(hits.length,0)
  cameraPaths.add(JSON.stringify(lens))
  paths.push(shape)
  const f=frames[2]
  for(const patch of [{threats:[{}]},{boss:true},{duel:true},{me:{...f.me,pose:'dodge'}}]){
   const s={}
   assert(castView(s,f,f.events,0))
   assert.equal(castView(s,{...f,...patch},[],200),null)
   assert.equal(castView(s,f,[],350),null)
  }
 }
 assert.notDeepEqual(paths[0],paths[1])
 actor.dispose()
 for(const action of 'QWER'){
  const sample=(p,move)=>{
   const b=Object.fromEntries('hips chest neck thighL thighR calfL calfR footL footR armL foreR'.split(' ').map(n=>[n,new T.Object3D()]))
   castWeight(b,hero,action,p,move)
   return b
  }
  for(const p of [0,1]){
   const b=sample(p,0)
   assert.equal(b.hips.position.z,0)
   assert(Object.values(b).every(o=>o.quaternion.w===1))
  }
  assert(sample(.19,0).calfL.rotation.x>0)
  assert.equal(sample(.19,1).calfL.rotation.x,0)
 }
}
for(const [hero,way] of [[1,1],[9,0],[8,1],[12,0]]){
 const event=sequence(way,0,0,{hero}).flatMap(f=>f.events).find(e=>e.type==='hit')
 const w=contactWeight(event)
 assert(w&&w.freeze<=1&&w.freeze>0)
 contacts.add(w)
 assert.equal(contactWeight({...event,way:undefined}),undefined)
}
assert.equal(contacts.size,4)
assert.equal(cameraPaths.size,9)
assert.equal(scene.children.length,2)
console.log('PASS 8 heroes, 16 R takes, 32 weight curves, 4 hit responses, 9 camera paths. Peak vertices',peak)
