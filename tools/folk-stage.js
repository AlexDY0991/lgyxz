import * as T from 'three'
import {makeFolk} from '../src/townsfolk.js'
globalThis.show=async(art,views,size=[420,560],opt={})=>{
 const link=n=>FILES[n],gpu=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});gpu.setSize(size[0]*views.length,size[1]);document.body.append(gpu.domElement)
 gpu.shadowMap.enabled=true;gpu.setScissorTest(true)
 const scene=new T.Scene();scene.background=new T.Color(0x59626b);scene.add(new T.HemisphereLight(0xadc7e7,0x433831,1.31))
 const sun=new T.DirectionalLight(0xffdfb9,2.65);sun.position.set(-5,9,5);sun.castShadow=true;sun.shadow.camera.left=sun.shadow.camera.bottom=-3;sun.shadow.camera.right=sun.shadow.camera.top=3;sun.shadow.bias=-.0015;sun.shadow.normalBias=.03;scene.add(sun)
 const rim=new T.DirectionalLight(0xadcaff,1.15);rim.position.set(4,2,-6);scene.add(rim)
 const floor=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshStandardMaterial({color:0x6a7076}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const a=makeFolk(art,link);scene.add(a.space);await new Promise(r=>setTimeout(r,500))
 views.forEach(([yaw,elev,o={}],i)=>{
  const h=o.h||2.6,cam=new T.OrthographicCamera(-h/2*size[0]/size[1],h/2*size[0]/size[1],h/2,-h/2,.1,60),m=o.y||1.02
  cam.position.set(0,m+20*Math.sin(elev),20*Math.cos(elev));cam.lookAt(0,m,0)
  for(let j=0;j<50;j++)a.pose(.04,(o.t||3)+j*.04,{yaw,moving:!!o.moving,look:o.look??null})
  gpu.setViewport(i*size[0],0,...size);gpu.setScissor(i*size[0],0,...size);gpu.render(scene,cam)
 })
 return a.mesh.geometry.index.count/3
}
