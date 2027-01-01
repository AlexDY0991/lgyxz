// 七位首领和每座洞穴自己的怪的新身体：洞穴里站出来的是谁、模型没到时谁顶着、权重和拉扯、脚底、手里的东西、轻重。
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {readFileSync,statSync} from 'node:fs'
import {launch} from './browser.mjs'
import {kings,standIn,hallOf,holdOf} from '../src/kings.js'
import {wreckRole} from '../src/wreck.js'
import {makeActor,current} from '../src/models.js'
import {zones} from '../src/world.js'
import {caves} from '../src/caves.js'
import {Playbill} from '../src/playbill.js'

for(const [id,type] of Object.entries(hallOf)){
 assert.ok(kings[type],type);const king=(zones[id]||caves[id])?.packs?.find(p=>p.id==='king'+id)
 if(+id>=70)assert.equal(king.chief.body,type,'洞穴 '+id)
}
// The one who really stands up in each cave wears it, with the numbers he always had.
const bill=new Playbill('H01R')
for(const id of [73,77,82,85,87]){
 const g=bill.world.scene(id),pack=g.z.packs.find(p=>p.id==='king'+id);g.mobs=[];g.spawnPack(pack)
 const e=g.mobs[0];assert.equal(e.model,hallOf[id]);assert.equal(e.name,pack.chief.name);assert.equal(e.kind,pack.enemies[0]);assert.ok(e.chief&&e.radius===14&&g.mobs.slice(1).every(m=>!Object.values(hallOf).includes(m.model)))
}
// 沉船底舱、星矿深井：模型键和动作没变，身体按地图换上；别的海上溺钟人不换。
const fresh=new Playbill('H02R')
for(const [id,types] of Object.entries(holdOf)){
 const seen=new Set(fresh.world.scene(+id).mobs.map(e=>wreckRole(+id,{foe:true,model:e.model,chief:e.chief,elite:e.elite})||e.model).filter(t=>kings[t]&&!Object.values(hallOf).includes(t)))
 assert.deepEqual([...seen].sort(),[...types].sort(),'洞里 '+id)
}
for(const type of Object.keys(kings)){
 const a=makeActor(type);assert.equal(a.painted,false);a.type=type;assert.ok(current(a),type+' 顶着的时候不该反复换')
 for(const act of ['','wind','slam'])a.pose(0,20,1,.03,act,.6,false,{id:1,foe:true,chief:true,model:type,hp:40,mhp:100},0,[])
 a.dispose()
}
assert.deepEqual(Object.keys(standIn).filter(k=>!kings[k]),[])

const code=(await build({stdin:{resolveDir:'qa',contents:`
import * as T from 'three'
import {makeActor,setFabric} from '../src/models.js'
import {askBody} from '../src/bodies.js'
import {kings} from '../src/kings.js'
globalThis.check=async()=>{
 setFabric([0,1,2,3].map(()=>{const t=new T.DataTexture(new Uint8Array([200,200,200,255]),1,1);t.needsUpdate=true;return t}))
 await Promise.all(Object.keys(kings).map(k=>askBody(k)))
 return Object.keys(kings).map(type=>{
  const a=makeActor(type),m=a.mesh,g=m.geometry,w=g.attributes.skinWeight,at=g.attributes.position,tag=g.attributes._part,e=g.index.array,p=new T.Vector3(),q=new T.Vector3()
  let weight=0,stretch=0,where='';const soles={}
  for(let i=0;i<w.count;i++)weight=Math.max(weight,Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1))
  for(const [name,act,ph,speed] of [['idle','',0,0],['walk','',0,40],['wind','wind',.8,0],['slam','slam',.15,0]]){
   for(let i=0;i<24;i++)a.pose(0,speed,2+i*.04,.04,act,ph,false,{id:1,foe:true,chief:true,model:type,hp:100,mhp:100},0,[])
   a.space.updateMatrixWorld(true);const pts=Array.from({length:w.count},(_,i)=>m.getVertexPosition(i,new T.Vector3()))
   soles[name]=Math.min(...pts.filter((_,i)=>tag.getX(i)===(type==='ballast'?3:1)).map(v=>v.y))
   for(let i=0;i<e.length;i++){const u=e[i],v=e[i%3===2?i-2:i+1],d=pts[u].distanceTo(pts[v])-p.fromBufferAttribute(at,u).distanceTo(q.fromBufferAttribute(at,v));if(d>stretch){stretch=d;where=name+' '+tag.getX(u)+'-'+tag.getX(v)+' '+p.toArray().map(x=>x.toFixed(2))}}
  }
  const names=m.skeleton.bones.map(b=>b.name)
  return {type,painted:a.painted,triangles:e.length/3,weight,stretch:+stretch.toFixed(3),where,soles,names}
 })
}`},bundle:true,format:'iife',write:false,charset:'utf8'})).outputFiles[0].text
const files=Object.fromEntries(Object.values(kings).map(r=>['model:'+r.file,'data:model/gltf-binary;base64,'+readFileSync('public/models/'+r.file+'.glb').toString('base64')]))
const browser=await launch()
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addScriptTag({content:'globalThis.CHIME_FILES='+JSON.stringify(files)});await page.addScriptTag({content:code})
 for(const r of await page.evaluate(()=>check())){
  const {names,...show}=r;console.log(JSON.stringify(show))
  assert.ok(r.painted,r.type+' 没有穿上新身体')
  assert.ok(r.triangles<17500&&statSync('public/models/'+kings[r.type].file+'.glb').size<800e3,r.type+' 太重')
  assert.ok(r.weight<1e-4,r.type+' 权重');assert.ok(r.stretch<.4,r.type+' 拉丝：'+r.where)
  // 不是人形的：骨头和动作在 creatures.js，至少有胯、胸、脖子。
  if(kings[r.type].wild){for(const n of ['hips','chest','neck'])assert.ok(names.includes(n),r.type+' 缺 '+n);continue}
  for(const [k,y] of Object.entries(r.soles))assert.ok(y>-.06&&y<.09,r.type+' '+k+' 脚底在 '+y)
  for(const n of ['sleeveL','sleeveR','footL','skirtFL'])assert.ok(names.includes(n),r.type+' 缺 '+n)
  if(r.type==='soaked')assert.ok(names.includes('pool'),'领口里没有水')
  else if(r.type==='tally')assert.ok(names.includes('crate'),'背上没有箱子')
  else if(r.type==='lamplighter')assert.ok(names.includes('oil'),'手里没有灯')
  else if(r.type==='ballast')assert.ok(['keel','tether','chain6','anchor'].every(n=>names.includes(n)),'没有锚')
  else if(['prior','drownling'].includes(r.type))assert.ok(names.includes('oil'),r.type+' 手里没有灯')
  else if(r.type==='mender')assert.ok(names.includes('crate'),'背上没有沙斗')
  else if(r.type==='puppet')assert.ok(names.includes('bell')&&names.includes('oil'),'没有断掉的线')
  else if(!['headless','pourer','scholar','hourman','backward'].includes(r.type))assert.ok(names.includes('stave'),r.type+' 手里是空的')
 }
 assert.deepEqual(errors,[]);console.log('PASS seven painted bosses and every cave\'s own bodies')
}finally{await browser.close()}
