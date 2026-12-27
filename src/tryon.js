// Draw a still with the stage's own WebGL context. Read pixels only after
// a selection changes, never per frame. GPU resources stay out of the UI.
import * as T from 'three'
import {lantern} from './wisp.js'
import {makeActor} from './models.js'
import {bodyFor} from './bodies.js'
export function fitting(engine,value,back,hero=1){
 const painted=!!bodyFor(hero),key=value+':'+back+':'+painted+':'+hero
 if(engine.sample?.key===key)return engine.sample.canvas
 const gpu=engine.gpu,n=576,scene=new T.Scene(),cam=new T.OrthographicCamera(-1.34,1.34,1.34,-1.34,.1,16)
 scene.environment=engine.scene.environment;scene.environmentIntensity=1.48
 const sun=new T.DirectionalLight(0xffe4b9,2.5),rim=new T.DirectionalLight(0xabdcff,3.3)
 sun.position.set(-3,4,4);rim.position.set(2,2,-3)
 const pet=value==='wisp',a=pet?(engine.lightPet??=lantern()):makeActor(hero,value)
 const space=pet?a.space.clone():a.space
 scene.add(space,sun,rim,new T.HemisphereLight(0xcce5ff,0x5c4445,1.75))
 if(pet){
  space.position.set(0,1.13,0);space.scale.setScalar(1.58);space.rotation.set(-.09,-.22,.05)
  space.children[2].rotation.z=.19;space.children[3].rotation.z=-.19
 }else a.pose(back?Math.PI+.34:-.37,0,.3,.016,'',0,0,{})
 cam.position.set(0,1.53,5);cam.lookAt(0,1.13,0)
 const target=new T.WebGLRenderTarget(n,n,{colorSpace:T.SRGBColorSpace})
 const previous=gpu.getRenderTarget(),color=gpu.getClearColor(new T.Color()),alpha=gpu.getClearAlpha()
 const bytes=new Uint8Array(n*n*4)
 try{
  gpu.setRenderTarget(target);gpu.setClearColor(0,0);gpu.render(scene,cam)
  gpu.readRenderTargetPixels(target,0,0,n,n,bytes)
 }finally{
  gpu.setRenderTarget(previous);gpu.setClearColor(color,alpha)
  target.dispose();if(!pet)a.dispose()
 }
 const canvas=engine.sample?.canvas||document.createElement('canvas')
 canvas.width=canvas.height=n
 const g=canvas.getContext('2d'),img=g.createImageData(n,n)
 for(let i=0;i<n;i++)img.data.set(bytes.subarray(i*n*4,(i+1)*n*4),(n-i-1)*n*4)
 g.putImageData(img,0,0)
 engine.sample={key,canvas}
 return canvas
}
