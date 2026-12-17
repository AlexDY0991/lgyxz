/**
 * Orthographic theatre. The painted diffuse plate supplies complex architecture.
 * Water, broken reflections, wind, occlusion and pan are evaluated at render time.
 * Simulation coordinates are projected onto the floor in projected map units.
 */
import * as T from 'three'
import { S, U, MW, MH, clamp, lerp, link, code } from './core.js'
import { makeActor,setFabric } from './models.js'
import { hasSprite,makeSprite } from './sprites.js'
import { loadBodies } from './bodies.js'
import { Details } from './weather.js'
import { Fixtures } from './props.js'
import { Covers,coverShader } from './covers.js'
const TAU=Math.PI*2
const texLoader=new T.TextureLoader()
const loadT=n=>texLoader.loadAsync(link(n))
const paint=`
varying vec2 screen;
uniform sampler2D image;
uniform sampler2D dynamics;
uniform vec4 box;
uniform float t;
uniform float dim;
uniform float vivid;
uniform float wind;
uniform float heat;
uniform float rainy;
uniform vec4 light[8];
uniform vec2 flash;
uniform vec3 accent;
uniform float pulse;
float hash21(vec2 p){
 vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);
}
float valueNoise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1)),f.x),f.y);
}
void main(){
 vec2 uv=box.xy+screen*box.zw;
 vec2 m=uv*vec2(900.,600.);
 vec2 drift=vec2(t*.34,-t*.28);
 vec3 mask=texture2D(dynamics,uv).rgb;
 float n=valueNoise(m/vec2(26.,14.)+drift*.31);
 vec2 u=uv;
 float wave=0.;
 if(mask.r>.005){
  float b=valueNoise(m*vec2(.23,.69)+drift*4.);
  float a=valueNoise(m*vec2(.53,.32)+drift*2.);
  wave=(a+b)*.5;
  u+=mask.r*vec2((b-.5)*.005,(a-.5)*.004);
 }
 if(mask.g>.001){
  u.x+=mask.g*wind*(sin(t*1.12+m.y*.22)*.0006+(n-.5)*.002);
 }
 vec3 albedo=texture2D(image,u).rgb;
 float l=dot(albedo,vec3(.28,.6,.12));
 float cloud=valueNoise(m*.012+drift*.17);
 float shade=.956+.076*cloud;
 vec3 color=mix(vec3(l),albedo,vivid);
 color*=shade*dim;
 color=mix(color,vec3(.065,.10,.143),.09*(1.-smoothstep(.04,.62,l)));
 color+=mask.r*smoothstep(.58,.94,wave)*(.06+.58*l)*(heat>0.?vec3(1.1,.39,.09):vec3(.57,.82,.93));
 if(heat>.0){color+=max(0.,albedo.r-albedo.b*1.65)*vec3(.24,.052,.022)*(.48+.45*sin(t*2.5+m.x/11.)+.45*n);}
 for(int i=0;i<8;i++){
  vec4 L=light[i];
  if(L.z>.0){
   vec2 dif=(m-L.xy)*vec2(.8,1.16);
   float power=L.w*(.91+.08*sin(t*6.2+float(i)*2.14)+.07*sin(t*17.+float(i)*11.));
   color+=vec3(1.0,.46,.13)*power*exp(-dot(dif,dif)/(L.z*L.z))*(.22+l);
  }
 }
 vec2 offset=(m-flash)*vec2(.86,1.27);
 color+=accent*max(0.,pulse)*exp(-dot(offset,offset)/1850.)*(l+.37);
 // Low moving shafts in open air, with shadowed negative space at the edges.
 float rays=.56*valueNoise(vec2((m.x+m.y*.67)*.020+sin(t*.35)*.28,t*.061))+.44*valueNoise(vec2((m.x+m.y*.67)*.047-t*.05,t*.032));
 float halo=smoothstep(.48,1.,rays)*wind*.105*pow(max(.0,1.0-screen.y),1.4);
 color+=vec3(1.,.84,.61)*halo;
 vec2 p=screen*2.-1.;
 color*=1.01-.105*dot(p,p)-.18*smoothstep(.80,1.8,dot(p,p));
 color+=.005*(hash21(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(color,1.);
}`
function canvas(size=128){const c=document.createElement('canvas'); c.width=c.height=size;return c}
function gradientTexture(){
 const c=canvas(96),ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,2,48,48,47)
 for(const [a,b] of [[0,.86],[.32,.65],[.68,.25],[1,0]])g.addColorStop(a,'rgba(6,4,7,'+b+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(c)
}
function dynamicTexture(z){
 const c=canvas(900);c.height=600
 let ctx=c.getContext('2d');ctx.fillStyle='black';ctx.fillRect(0,0,900,600)
 for(const [paths,color] of [[z.brush,'#00ff00'],[z.water,'#ff0000']]){
  ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=3
  for(const pts of paths||[]){
   ctx.beginPath()
   for(let j=0;j<pts.length;j+=2)ctx.lineTo(pts[j],pts[j+1])
   ctx.closePath();ctx.fill()
  }
 }
 const texture=new T.CanvasTexture(c);texture.flipY=false;return texture
}
function lighting(){
 let width=256,height=128,px=new Float32Array(width*height*4)
 for(let i=0;i<height;i++)for(let j=0;j<width;j++){
  const y=(i+.5)/height,x=(j+.5)/width,T0=1.21*Math.max(0,Math.sin((y-.42)*3.1)),ang=(x-.5)*6.28
  const a=(Math.exp(-Math.pow((y-.59)*13,2))*Math.pow(.5+.5*Math.cos(ang*4),17)*3.7 +Math.exp(-Math.pow((y-.9)*8,2))*Math.pow(.5+.5*Math.cos(ang*2),3)*2.4)
  let v=.052+T0*.67
  px.set([v*.89+a*1.15,v*.98+a,v*1.13+a*.75,1],4*(i*width+j))
 }
 let tex=new T.DataTexture(px,width,height,T.RGBAFormat,T.FloatType)
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 return tex
}
function addLight(map,lit,s,arr,base){
 for(let n=0;n<8;n++){
  const L=lit[n]
  if(!L){arr[n].set(0,0,0,0);continue}
  arr[n].set(L[0],L[1],L[2]||19,L[3]||.36)
 }
}
const tags=['surface0','surface1','surface2','surface3']
const clearColors={sun:[0xffe0ad,0xadc7e7,0x4d4135,2.4],sea:[0xffe5bc,0xa9cae2,0x433d39,2.4],ice:[0xdcecff,0x9cb1dd,0x504040,2.7],fire:[0xffbea1,0xdddedf,0x9a4c36,2.28]}
export class Theatre{
 constructor(surface,effects){
  const driver=this.gpu=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
  driver.shadowMap.enabled=true;driver.shadowMap.type=T.PCFShadowMap;driver.autoClear=true
  this.detail=new Details(effects)
  this.cam=new T.OrthographicCamera(-14,14,8,-8,.01,420)
  this.scene=new T.Scene()
  this.fixtures=new Fixtures(this.scene)
  this.scene.environment=lighting();this.scene.environmentIntensity=1.65
  this.scene.background=new T.Color(0x181819)
  this.ambient=new T.HemisphereLight(0xadc7e7,0x433831,1.31);this.scene.add(this.ambient)
  const sun=this.sun=new T.DirectionalLight(0xffdfb9,2.65)
  const shadow=sun.shadow
  shadow.mapSize.set(1024,1024);shadow.camera.left=-16;shadow.camera.right=16;shadow.camera.top=16;shadow.camera.bottom=-16;shadow.camera.near=1;shadow.camera.far=110;shadow.radius=2.15;shadow.bias=-.00048;shadow.normalBias=.022
  sun.castShadow=true
  this.scene.add(sun,sun.target)
  this.rim=new T.DirectionalLight(0xadcaff,1.15);this.rim.position.set(4,2,-6);this.scene.add(this.rim)
  this.torch=new T.PointLight(0xff9538,0,9,1.7);this.scene.add(this.torch)
  this.spark=new T.PointLight(0xffd8a8,0,9,1.7);this.scene.add(this.spark)
  this.contacts=new T.MeshBasicMaterial({map:gradientTexture(),transparent:true,depthWrite:false,opacity:.88})
  this.plane=new T.PlaneGeometry(1,1)
  const ground=this.ground=new T.Mesh(new T.PlaneGeometry(105,105),new T.ShadowMaterial({opacity:.51,color:0x070810,depthWrite:false}))
  ground.rotation.x=-Math.PI/2;ground.position.set(450/U,.002,300/(S*U));ground.receiveShadow=true;this.scene.add(ground)
  const u=this.u={}
  for(const [k,d] of Object.entries({image:null,dynamics:null,box:new T.Vector4(),t:0,dim:1,vivid:1.04,wind:1,heat:0,rainy:0,light:Array.from({length:8},()=>new T.Vector4()),flash:new T.Vector2(),pulse:0,accent:new T.Color()}))u[k]={value:d}
  const surfaceMaterial=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 screen;void main(){screen=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.99999,1.);}',fragmentShader:paint,depthWrite:false,depthTest:false})
  const back=this.back=new T.Mesh(new T.PlaneGeometry(2,2),surfaceMaterial)
  back.renderOrder=-500;back.frustumCulled=false;back.visible=false;this.scene.add(back)
  this.covers=new Covers(this.scene,u,coverShader(paint))
  const signs=this.signs=new T.CanvasTexture(this.detail.floor)
  signs.minFilter=T.LinearFilter;signs.magFilter=T.LinearFilter;signs.generateMipmaps=false
  signs.colorSpace=T.SRGBColorSpace
  const guide=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   transparent:true,depthTest:true,depthWrite:false,uniforms:{floorImage:{value:signs}},
   vertexShader:'varying vec2 uv0; void main(){ uv0=uv;gl_Position=vec4(position.xy,.9999,1.);}',
   fragmentShader:'varying vec2 uv0;uniform sampler2D floorImage;void main(){gl_FragColor=texture2D(floorImage,uv0);\n#include <colorspace_fragment>\n}'
  }))
  guide.frustumCulled=false;guide.renderOrder=-10;this.scene.add(guide)
  this.actors=new Map();this.cx=this.cy=0;this.scale=3;this.targetWidth=this.width=379;this.quality='high';this.fx=[]
  this.ready=Promise.all([Promise.all(tags.map(loadT)).then(arr=>setFabric(arr)),loadBodies().catch(()=>{})])
  this.clock=0;this.tremor=0;this.W=1280;this.H=720;this.kicks=new Map();this.stop=0;this.stopFree=0;this.held=null
 }
 resize(W,H,dpr=1,q='high'){
  this.W=W;this.H=H;this.quality=q
  const ratio=Math.max(.58,Math.min(dpr,q==='high'?1.7:q==='normal'?1.1:.82,Math.sqrt((q==='high'?3.5e6:q==='normal'?2.25e6:1.3e6)/(W*H))))
  this.gpu.setPixelRatio(ratio);this.gpu.setSize(W,H,false)
  this.detail.resize(W,H,ratio)
  const size=this.gpu.getDrawingBufferSize(new T.Vector2());this.covers.size(size.x,size.y)
 }
 async setZone(z,focus){
  const code0=++this.revision||1;this.revision=code0
  const [tex]=await Promise.all([loadT('land'+code(z.art||z.id)),this.ready])
  if(code0!==this.revision){tex.dispose();return}
  tex.flipY=false;tex.colorSpace=T.NoColorSpace;tex.anisotropy=4;tex.needsUpdate=true
  this.u.image.value?.dispose();this.u.dynamics.value?.dispose();this.u.image.value=tex;this.u.dynamics.value=dynamicTexture(z)
  this.back.visible=true;this.zone=z;this.cx=focus.x;this.cy=focus.y-13;this.width=this.targetWidth;this.u.dim.value=z.dim||.99
  this.u.wind.value=z.mood==='sun'?1:z.mood==='sea'?.65:.12;this.u.heat.value=z.mood==='fire'?1:0
  const [key,sky,earth,intensity]=clearColors[z.mood||'sun']
  this.sun.color.setHex(key);this.sun.intensity=intensity;this.ambient.color.setHex(sky);this.ambient.groundColor.setHex(earth);this.rim.color.setHex(z.mood==='fire'?0xff7840:0xc7dafe)
  addLight(z,z.fire||[],null,this.u.light.value)
  this.detail.reset(z);this.fixtures.reset(z);this.covers.reset(z);this.fx.length=0;this.tremor=0
 }
 pan(x,y,dt,dx=0,dy=0,snap=false){
  const ratio=this.H/this.W,credit=clamp(this.W/this.H,1.1,2.5)
  this.width=lerp(this.width,this.targetWidth,snap?1:1-Math.exp(-dt*9))
  const vw=Math.min(MW,Math.min(580/ratio,Math.max(this.width*.68,this.width*Math.min(1.22,credit/1.73))))
  const vh=vw*ratio
  this.cx=lerp(this.cx,x+dx,snap?1:1-Math.exp(-dt*8.1));this.cy=lerp(this.cy,y-9+dy,snap?1:1-Math.exp(-dt*8.1))
  this.tremor*=Math.exp(-dt*14)
  this.scale=this.W/vw
  const X=this.x=clamp(this.cx-vw/2+Math.sin(this.clock*137)*this.tremor,0,MW-vw)
  const Y=this.y=clamp(this.cy-vh/2+Math.sin(this.clock*177)*this.tremor*.67,0,MH-vh)
  const a=(X+vw/2)/U,b=(Y+vh/2)/(S*U)
  this.u.box.value.set(X/MW,Y/MH,vw/MW,vh/MH)
  const camera=this.cam
  camera.left=-vw/(2*U);camera.right=-camera.left;camera.top=vh/(2*U);camera.bottom=-camera.top;camera.updateProjectionMatrix()
  camera.position.set(a,S*62,b+Math.sqrt(1-S*S)*62);camera.lookAt(a,0,b)
  this.sun.position.set(a-20,42,b-25);this.sun.target.position.set(a,0,b)
 }
 toMap(x,y){return {x:this.x+x/this.scale,y:this.y+y/this.scale}}
 screen(x,y){return [(x-this.x)*this.scale,(y-this.y)*this.scale]}
 event(e){
  if(e.flash){
   this.u.flash.value.set(e.x,e.y);this.u.accent.value.set(e.c||'#ffd39c')
   this.u.pulse.value=Math.max(this.u.pulse.value,e.flash)
   this.spark.color.set(e.c||'#ffd39c');this.spark.position.set(e.x/U,.9,e.y/(S*U))
  }
  if(e.shake&&this.shake!==false)this.tremor=Math.max(this.tremor,e.shake)
  if(e.type==='hit'&&e.who!=null&&e.a!=null)this.kicks.set(e.who,{t:this.clock,a:e.a,m:e.heavy?1.6:e.crit?1.3:1})
  // Hitstop: only for blows the local player lands, so a full party does not
  // stutter everyone's screen. Short, capped, and never back to back.
  if(this.me!=null&&this.shake!==false){
   let hold=0
   if(e.type==='hit'&&e.source===this.me)hold=e.heavy?.075:e.crit?.06:.035
   if(e.type==='death'&&e.big)hold=.12
   if(hold&&this.clock>=this.stopFree){
    this.stop=Math.max(this.stop,hold);this.stopFree=this.clock+hold+.09
    if(e.heavy||e.crit)this.tremor=Math.max(this.tremor,e.heavy?.55:.32)
   }
  }
  this.detail.event(e)
 }
 draw(frame,focus,dt=1/60,snap=false){
  if(!this.zone)return
  this.me=frame.me?.id
  // While a hitstop holds, keep showing the frame it started on and let time
  // crawl; afterwards the live frame resumes.
  if(this.stop>0){this.stop-=dt;frame=this.held||frame;dt*=.07}
  else this.held=frame
  this.clock+=dt;this.pan(focus.x,focus.y,dt,focus.dx||0,focus.dy||0,snap)
  let best=null,p=1e8
  for(let q of this.zone.fire||[]){const d=(focus.x-q[0])**2+(focus.y-q[1])**2;if(d<p){best=q;p=d}}
  this.torch.intensity=best?10.5+1.4*Math.cos(this.clock*13):0
  if(best)this.torch.position.set(best[0]/U,1.05,best[1]/(S*U))
  this.u.t.value=this.clock;this.u.pulse.value*=Math.exp(-dt*6.0);this.spark.intensity=this.u.pulse.value*9
  const living=new Set()
  for(const e of frame.units){
   let a=this.actors.get(e.id)
   if(e.gone)continue
   living.add(e.id)
   let visible=e.x>=this.x-80&&e.x<this.x+this.W/this.scale+80&&e.y>this.y-80&&e.y<this.y+this.H/this.scale+120
   if(!visible){if(a)a.group.visible=false;continue}
   if(!a||a.type!==e.model){
    if(a){a.dispose();a.group.removeFromParent()}
    a=hasSprite(e.model)?makeSprite(e.model):makeActor(e.model);a.type=e.model;a.group=new T.Group()
    a.contact=new T.Mesh(this.plane,this.contacts);a.contact.rotation.x=-Math.PI/2
    const extent=a.size*1.28
    a.contact.scale.set(extent,extent*1.01,1)
    a.contact.position.y=.022;a.group.add(a.contact,a.space);this.scene.add(a.group);this.actors.set(e.id,a)
   }
   a.group.visible=true
   a.group.position.set(e.x/U,.005,e.y/(U*S))
   const kick=this.kicks.get(e.id)
   if(kick){
    const age=this.clock-kick.t,span=.2
    if(age>span||e.dead)this.kicks.delete(e.id)
    else{
     // Recoil away from the blow: big for ordinary foes, slight for elites,
     // none for bosses (they only flash).
     const m=kick.m*(e.boss?0:e.elite?.35:e.player?.5:1)*(1-age/span)**2*.34
     a.group.position.x+=Math.sin(kick.a)*m;a.group.position.z+=Math.cos(kick.a)*m
    }
   }
   a.group.scale.setScalar(e.scale||1)
   a.space.position.y=e.lift||0
   a.pose(e.a||0,e.speed||0,this.clock+e.id*.07,dt,e.pose||'',e.phase||0,e.dead,e.dye||0,e)
   a.contact.visible=!e.dead
   a.mesh.material.emissive.setHex(e.double?0x1c1630:e.foe?0x80301a:0x853824).multiplyScalar(e.double?1.3:e.flash?Math.min(.25,e.flash)*3.8:0)
  }
  for(const [id,a] of this.actors)if(!living.has(id)){a.dispose();a.group.removeFromParent();this.actors.delete(id)}
  this.detail.prepare(this,frame,dt)
  this.signs.needsUpdate=true
  this.fixtures.paint(frame,this.clock)
  this.gpu.render(this.scene,this.cam)
  this.detail.paint(this,frame,focus,dt)
 }
}
