import * as T from 'three'
import {makeActor,setFabric} from '../src/models.js'
import {loadBodies,rigs,bodyFor} from '../src/bodies.js'
const flat=()=>{const t=new T.DataTexture(new Uint8Array([200,200,200,255]),1,1);t.needsUpdate=true;return t}
globalThis.check=async()=>{
 setFabric([0,1,2,3].map(flat));await loadBodies(true)
 return Object.entries(rigs).filter(([,r])=>r.robe).map(([id,r])=>{
  if(!bodyFor(+id))return {file:r.file,missing:true}
  const actor=makeActor(+id),mesh=actor.mesh,g=mesh.geometry,w=g.attributes.skinWeight,ix=g.attributes.skinIndex,at=g.attributes.position,tag=g.attributes._part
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
  const out={file:r.file,triangles:g.index.count/3,weight,bones:ix.array.every(i=>i<mesh.skeleton.bones.length),stretch:+stretch.toFixed(3),where,soles};actor.dispose();return out
 })
}
