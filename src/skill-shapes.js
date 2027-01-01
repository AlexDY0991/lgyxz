// Map x,z and model height use the same units in every skill batch.
import {S,U} from './core.js'

const {sin,cos,PI}=Math,tau=2*PI,up=[0,1,0],right=[1,0,0]
const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-sat(x))**3
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const unit=a=>{const d=Math.hypot(...a)||1;return [a[0]/d,a[1]/d,a[2]/d]}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const mix=(a,b,k)=>add(a,add(b,a,-1),k),dir=a=>[sin(a),0,cos(a)]
const pos=(e,h=0)=>[e.x,h,e.y/S]
// Keep shaft positions fixed on release. A guard, in contrast, follows the wrist.
function joint(actor,name,reach,fallback){
 const mounts=actor.skillJoints??={}
 const b=mounts[name]??=actor.space.getObjectByName(name)
 if(!b)return fallback
 b.updateWorldMatrix(true,false)
 const m=b.matrixWorld.elements,p=[0,1,2].map(i=>U*(m[12+i]+reach*m[4+i]))
 return Math.hypot(...add(p,fallback,-1))<43&&p[1]>1?p:fallback
}
export {tau,up,right,sat,ease,add,unit,cross,mix,dir,pos,joint}
