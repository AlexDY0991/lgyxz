/** The clock behind the thirteenth stroke. A separate perspective camera
 * and two independent skeletons keep every world transform untouched. */
import * as T from 'three'
import {makeActor,current} from './models.js'
import {makeCanvas,tau,glowAt,line,lozenge,star} from './ink.js'
import {seedRng,lerp} from './core.js'

const ease=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
function dial(){
 const c=makeCanvas(1024),g=c.getContext('2d')
 g.translate(512,512)
 const ring=(r,color,w)=>{
  g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle=color;g.lineWidth=w;g.stroke()
 }
 glowAt(g,'#208e9e',0,0,510,.42)
 for(const r of [157,166,211,319,328,371,380,462,468])ring(r,'#e8b87499',r===371?4:1.5)
 ring(355,'#e3a36018',34)
 const labels=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
 g.textAlign='center';g.textBaseline='middle';g.font='30px Georgia,serif'
 for(let j=0;j<120;j++){
  const big=j%10===0
  line(g,[0,-380,0,big?-428:j%2?-389:-401],big?'#fee8ac':'#efd8ab91',big?3:1.5)
  if(big){
   g.fillStyle='#ffe2ac';g.fillText(labels[j/10],0,-351)
   lozenge(g,0,-438,9,'#efbd75')
   line(g,[0,-315,0,-216],'#ffd28a55',1)
   line(g,[0,-310,77,-286,102,-194,0,-171,-102,-194,-77,-286,0,-310],'#ffc86873',1)
   star(g,0,-235,9,'#ffe6bc',0)
  }
  if(j%5===0)lozenge(g,0,-189,4,'#bdeee4')
  g.rotate(tau/120)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
function glow(){
 const c=makeCanvas(128),g=c.getContext('2d')
 const grad=g.createRadialGradient(64,64,0,64,64,64)
 for(const [s,a] of [[0,1],[.06,.97],[.18,.42],[.5,.11],[1,0]])grad.addColorStop(s,'rgba(255,255,255,'+a+')')
 g.fillStyle=grad;g.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
function performer(hero){
 const a=makeActor(hero),bones={}
 a.space.traverse(o=>{if(o.isBone)bones[o.name]=o})
 // Procedural bodies share a rig but have different world heights. Align
 // their neckline in the bust shot without stretching the smaller body.
 a.lift=a.painted?0:(1-a.size)*(bones.hips.position.y+bones.chest.position.y+bones.neck.position.y)
 a.type=hero;a.bones=bones
 return a
}
function act(a,side,t,solo){
 const b=a.bones,friend=side<0,up=ease(.32,2.08,t),reach=ease(0,.76,t)*(1-ease(1.9,2.9,t))
 const low=friend?1-up:0,turn=solo?.32+.38*ease(.12,.92,t):.82+.12*reach
 const dt=a.shotTime===undefined||a.wasSolo!==solo?0:Math.max(0,t-a.shotTime)
 a.shotTime=t;a.wasSolo=solo
 a.pose(-side*turn,0,t,dt,'',0,false,{})
 a.space.rotation.y=-side*turn
 // Arms follow a shoulder and elbow arc. Stow weapons during the handoff.
 if(!b.hips)return
 const breath=Math.sin(t*2.9+side)
 b.hips.rotation.set(0,side*.1,0)
 b.hips.position.y-=low*.27
 b.chest.rotation.set(.03+low*.42+(friend?0:.13*reach),0,.04*side*reach)
 b.neck.rotation.set(.04+.27*low+(friend?-.12*up:.12*reach)-.03*breath,-side*(solo?.14:.21),0)
 for(const k of ['L','R']){
  const sign=k==='L'?-1:1
  const extend=sign!==-side?0:solo?ease(0,.72,t):reach*(friend?up:1)
  b['arm'+k].rotation.set(-.15-extend*1.03-low*.25,-.12*sign,(.18-.22*extend)*sign)
  b['fore'+k].rotation.set(-.33-(solo?.68:.31)*extend,0,0)
  if(b['held'+k])b['held'+k].scale.setScalar(.0001)
 }
}
export class ChimeShot{
 constructor(environment){
  const s=this.scene=new T.Scene()
  this.cam=new T.PerspectiveCamera(24,1,.1,25)
  s.background=new T.Color(0x061525)
  s.environment=environment;s.environmentIntensity=1.1
  const key=new T.DirectionalLight(0xffe5be,2.15),rim=new T.DirectionalLight(0x74dfff,3.3)
  key.position.set(-2,4,3);rim.position.set(2,2,-3)
  this.lamp=new T.PointLight(0xffb459,1.2,3,1.8)
  s.add(key,rim,this.lamp,new T.HemisphereLight(0xb9e2ff,0x663b45,1.3))
  const plane=this.plane=new T.PlaneGeometry(1,1)
  this.dial=dial();this.glow=glow()
  const sheet=(map,color,opacity)=>{
   const m=new T.Mesh(plane,new T.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
   s.add(m);return m
  }
  this.face=sheet(this.dial,0xffd99c,.82)
  this.face.position.set(0,1.26,-1.35);this.face.scale.setScalar(2.71)
  this.hand=sheet(null,0xffcb78,.82)
  this.hand.scale.set(.008,1.07,1)
  this.haze=sheet(this.glow,0xff8537,.7)
  this.haze.position.set(0,1.14,-1);this.haze.scale.setScalar(3.1)
  this.light=sheet(this.glow,0xffb048,1)
  this.core=sheet(this.glow,0xffeed2,1)
  const rng=seedRng(13),pos=[]
  for(let i=0;i<310;i++)pos.push(5*rng()-2.5,3*rng()-.1,3*rng()-1.5)
  const dust=new T.BufferGeometry()
  dust.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  this.dust=new T.Points(dust,new T.PointsMaterial({size:.057,map:this.glow,color:0xffd197,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  s.add(this.dust)
  this.cast=[]
 }
 draw(view,{hero,friend,t,solo}){
  const {scene,cam}=this
  for(const [i,id] of [hero,friend].entries()){
   let a=this.cast[i]
   if(!a||id!==a.type||!current(a)){
    a?.dispose();a=this.cast[i]=performer(id);scene.add(a.space)
   }
   a.space.visible=!solo||!i
   if(!a.space.visible)continue
   const side=i?-1:1
   act(a,side,t,solo)
   a.space.position.set(solo?.41:side*.71,a.lift,0)
  }
  const u=ease(0,solo?.93:2.78,t),rise=ease(.46,2,t)
  cam.aspect=view.W/view.H
  const h=(solo?1.15:1.69)*(1-u*.13)*Math.max(1,1.76/cam.aspect)
  const dist=.5*h/Math.tan(cam.fov*Math.PI/360)
  const cy=solo?1.52:1.15+rise*.17
  cam.position.set(lerp(-.38,.32,u),cy+.11,dist);cam.lookAt(0,cy,0);cam.updateProjectionMatrix()
  this.face.rotation.z=.26+.43*u
  const angle=(solo?1:2.45)*u-.45
  this.hand.position.set(-.535*Math.sin(angle),1.26+.535*Math.cos(angle),-1.31)
  this.hand.rotation.z=angle
  this.dust.position.y=.15*t-.23;this.dust.rotation.z=.18*u
  const x=solo?lerp(.06,-.12,u):lerp(.27,-.27,rise),y=solo?1.08+.33*u:1.15+.145*Math.sin(rise*Math.PI)
  this.lamp.position.set(x,y,.45);this.lamp.intensity=solo?.35+u*.87:.45+1.45*Math.sin(Math.PI*u)
  this.light.position.set(x,y,.3);this.core.position.set(x,y,.31)
  this.light.scale.setScalar(solo?.38+.55*u:1.09+.1*Math.sin(t*7))
  this.core.scale.setScalar(solo?.12+.18*u:.27)
  view.gpu.render(scene,cam)
  view.detail.g.clearRect(0,0,view.W,view.H)
 }
 dispose(){
  for(const actor of this.cast)actor.dispose()
  this.plane.dispose();this.dust.geometry.dispose();this.dial.dispose();this.glow.dispose()
  for(const o of this.scene.children)o.material?.dispose()
 }
}
