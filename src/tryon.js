// Draw a still with the stage's own WebGL context. Read pixels only after
// a selection changes, never per frame. GPU resources stay out of the UI.
import {S} from './core.js'
import * as T from 'three'
import {makeActor} from './models.js'
import {bodyFor} from './bodies.js'
/** One picture of the figure. Raised pieces give their light as it is at sec. */
function still(engine,value,back,hero,edge,glow,sec,canvas=document.createElement('canvas')){
 const gpu=engine.gpu,n=256,scene=new T.Scene(),cam=new T.OrthographicCamera(-1.34,1.34,1.34,-1.34,.1,16)
 scene.environment=engine.scene.environment;scene.environmentIntensity=1.48
 const sun=new T.DirectionalLight(0xffe4b9,2.5),rim=new T.DirectionalLight(0xabdcff,3.3)
 sun.position.set(-3,4,4);rim.position.set(2,2,-3)
 const a=makeActor(hero,value)
 // Lit for a portrait the metal is bright, so its light needs more to be seen.
 a.setAura(glow,sec,edge,true,1.55)
 scene.add(a.space,sun,rim,new T.HemisphereLight(0xcce5ff,0x5c4445,1.75))
 // Keep the lyre below the face and the bow out of its edge-on angle.
 const yaw=hero===2?.48:hero===7?-.86:hero===3?.42:-.37
 a.pose(back?Math.PI+.34:yaw,0,.3,.016,'',0,0,{})
 cam.position.set(0,1.06+S*5,Math.sqrt(1-S*S)*5);cam.lookAt(0,1.06,0)
 const target=new T.WebGLRenderTarget(n,n,{colorSpace:T.SRGBColorSpace})
 const previous=gpu.getRenderTarget(),color=gpu.getClearColor(new T.Color()),alpha=gpu.getClearAlpha()
 const bytes=new Uint8Array(n*n*4)
 try{
  gpu.setRenderTarget(target);gpu.setClearColor(0,0);gpu.render(scene,cam)
  gpu.readRenderTargetPixels(target,0,0,n,n,bytes)
 }finally{
  gpu.setRenderTarget(previous);gpu.setClearColor(color,alpha)
  target.dispose();a.dispose()
 }
 canvas.width=canvas.height=n
 // Around the body there is only added light. The target stored it brightened
 // for the screen: undo that, or every colour fades to grey.
 if(edge)for(let i=0;i<bytes.length;i+=4){const a=bytes[i+3];if(a&&a<255)for(let j=0;j<3;j++)bytes[i+j]=Math.min(255,255*(bytes[i+j]/255)**2.2*255/a)}
 const g=canvas.getContext('2d'),img=g.createImageData(n,n)
 for(let i=0;i<n;i++)img.data.set(bytes.subarray(i*n*4,(i+1)*n*4),(n-i-1)*n*4)
 g.putImageData(img,0,0)
 return canvas
}
export function fitting(engine,value,back,hero=1,edge=0,glow=0){
 const painted=!!bodyFor(hero),key=value+':'+back+':'+painted+':'+hero+':'+edge+':'+glow
 if(engine.sample?.key===key)return engine.sample.canvas
 // Keep exactly the last two poses, so A/B toggles never read the GPU again.
 if(engine.previousSample?.key===key){
  const last=engine.sample
  engine.sample=engine.previousSample;engine.previousSample=last
  return engine.sample.canvas
 }
 const canvas=still(engine,value,back,hero,edge,glow,1.4,engine.previousSample?.canvas)
 engine.previousSample=engine.sample
 engine.sample={key,canvas}
 return canvas
}
