import * as T from 'three'
import {makeActor,setFabric} from '../../src/models.js'
import {S} from '../../src/core.js'
window.renderRefs=async(type,bg)=>{
 const mk=c=>{const d=new Uint8Array(4*16).fill(c);const t=new T.DataTexture(d,4,4);t.needsUpdate=true;return t}
 setFabric([mk(200),mk(180),mk(160),mk(170)])
 const W=512,H=640,r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.setClearColor(bg)
 document.body.appendChild(r.domElement)
 const sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0x444444,1.6));const sun=new T.DirectionalLight(0xfff0dd,2.2);sun.position.set(-20,42,-25);sc.add(sun);const fill=new T.DirectionalLight(0x99aaff,.8);fill.position.set(10,20,30);sc.add(fill)
 const h=1.35,cam=new T.OrthographicCamera(-h*W/H,h*W/H,h*1.25,-h*.75+0.0,.1,200)
 cam.position.set(0,S*62,Math.sqrt(1-S*S)*62);cam.lookAt(0,0,0);cam.position.y+=0;cam.updateProjectionMatrix()
 const a=makeActor(type);sc.add(a.space)
 const out=[]
 for(let i=0;i<8;i++){
  const yaw=i*Math.PI/4
  for(let k=0;k<3;k++)a.pose(yaw,0,1,.5,'',0,0,0)
  r.render(sc,cam);out.push(r.domElement.toDataURL('image/png'))
 }
 return out
}
