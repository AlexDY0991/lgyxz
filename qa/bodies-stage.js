import * as T from 'three'
import {makeActor,setFabric} from '../src/models.js'
import {loadBodies,rigs,bodyFor} from '../src/bodies.js'
const flat=()=>{const t=new T.DataTexture(new Uint8Array([200,200,200,255]),1,1);t.needsUpdate=true;return t}
globalThis.check=async()=>{
 setFabric([0,1,2,3].map(flat));await loadBodies(true)
 return Object.entries(rigs).map(([id,r])=>{
  if(!bodyFor(+id))return {file:r.file,missing:true}
  const t0=performance.now()
  const actor=makeActor(+id),ready=performance.now()-t0,mesh=actor.mesh,g=mesh.geometry,w=g.attributes.skinWeight,ix=g.attributes.skinIndex,at=g.attributes.position,tag=g.attributes._part
  let weight=0,stretch=0,where='';const a=new T.Vector3(),b=new T.Vector3(),soles={}
  for(let i=0;i<w.count;i++)weight=Math.max(weight,Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1))
  for(const [name,action,speed,phase] of [['idle','',0,0],['walk','',25,0],['run','',85,0],['shot','shot',0,.4],['Q','Q',0,.5],['E','E',0,.5],['R','R',0,.5],['guard','guard',0,1]]){
   for(let q=0;q<30;q++)actor.pose(0,speed,2+q*.03,.03,action,phase,false)
   actor.space.updateMatrixWorld(true)
   const p=Array.from({length:w.count},(_,i)=>mesh.getVertexPosition(i,new T.Vector3()))
   let low=9;for(let i=0;i<p.length;i++)if(tag.getX(i)===1)low=Math.min(low,p[i].y)
   soles[name]=+low.toFixed(3)
   const e=g.index.array
   for(let i=0;i<e.length;i++){
    const u=e[i],v=e[i%3===2?i-2:i+1],d=p[u].distanceTo(p[v])-a.fromBufferAttribute(at,u).distanceTo(b.fromBufferAttribute(at,v))
    if(d>stretch){stretch=d;where=name+' part '+tag.getX(u)+'-'+tag.getX(v)+' at '+a.fromBufferAttribute(at,u).toArray().map(x=>x.toFixed(2))}
   }
  }
  // How much of the way round the shaft the closed hand reaches, in twelfths,
  // while standing, running and drawing; and how far the string hand is off.
  const bones=Object.fromEntries(mesh.skeleton.bones.map(b=>[b.name,b])),fist={},m=new T.Matrix4(),q=new T.Vector3()
  for(const s of r.grips||''){
   const held=bones['held'+s];if(!held)continue
   for(const [name,action,speed,phase] of [['idle','',0,0],['run','',85,0],['shot','shot',0,0]]){ // the arrow leaves at phase 0, and the hand with it
    
    for(let i=0;i<30;i++)actor.pose(0,speed,2+i*.03,.03,action,phase,false)
    actor.space.updateMatrixWorld(true);m.copy(held.matrixWorld).invert()
    const round=new Set(),off=bones.upperString?.02:0
    for(let i=0;i<w.count;i++){
     if(tag.getX(i)!==4||(at.getX(i)<0?'L':'R')!==s)continue
     q.copy(mesh.getVertexPosition(i,new T.Vector3())).applyMatrix4(mesh.matrixWorld).applyMatrix4(m);q.z-=off
     if(Math.hypot(q.x,q.z)<.075&&Math.abs(q.y)<.09)round.add(Math.floor((Math.atan2(q.x,q.z)/Math.PI+1)*5.999))
    }
    fist[s+' '+name]=round.size
   }
   const other=bones['hand'+(s==='R'?'L':'R')]
   if(bones.upperString&&other.userData.palm){
    const nock=bones.upperString.localToWorld(new T.Vector3(0,-.68,0))
    fist.nock=+other.localToWorld(new T.Vector3(...other.userData.palm)).distanceTo(nock).toFixed(3)
   }
  }
  const out={fist,ready:Math.round(ready),file:r.file,triangles:g.index.count/3,weight,bones:ix.array.every(i=>i<mesh.skeleton.bones.length),stretch:+stretch.toFixed(3),where,soles};actor.dispose();return out
 })
}
