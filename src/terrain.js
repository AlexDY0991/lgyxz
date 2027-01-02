import {SkillDepth} from './skill-depth.js'
import {styleBeat} from './style-art.js'
import {bladeBeat} from './peiran.js'
import {seatAnchor} from './cave-contact.js'
import {wreckRole} from './wreck.js'
import {StoneStage} from './stone-cut.js'
import {StoneDrops} from './stone-drop.js'
export {rangedCue} from './ranged-audio.js'
export {gloom} from './gloom.js'
import {bindPhase,contactSound,contactWeight,finishView} from './strike-response.js'
import {performanceCast} from './ultimate-stage.js'
/**
 * Orthographic theatre. The painted diffuse plate supplies complex architecture.
 * Water, broken reflections, wind, occlusion and pan are evaluated at render time.
 * Simulation coordinates are projected onto the floor in projected map units.
 */
// 流派 in words with its page, and the face behind a big skill, come with the 3D view.
export {stylePage,TALK} from './styletalk.js'
export {forkLine} from './forktalk.js'
export {cutIn} from './ui/cutin.js'
export {wayHud} from './ui/wayhud.js'
import {themeFor,hot,meadow,regionalGLSL} from './regions.js'
import {flare,brighter,fadeLight,lightLevel,contact,passingLight} from './battle-light.js'
import {fitting} from './tryon.js'
import {weigh,HOLD,PUSH,GLOW,recoil} from './impact.js'
import * as T from 'three'
import { S, U, MW, MH, sizeOf, clamp, lerp, link, code, dir } from './core.js'
import { makeActor,setFabric,current } from './models.js'
import { hasSprite,makeSprite } from './sprites.js'
import { makeShard } from './shard.js'
import { askBody } from './bodies.js'
import { hallOf, holdOf } from './kings.js'
import { Details } from './weather.js'
import { Fixtures,prepareTownsfolk } from './props.js'
import { wintry } from './season.js'
import { Yuletide,winterGLSL,GRADE,LAMPS } from './yuletide.js'
import { Covers,coverShader,maskCanvas } from './covers.js'
import { stature } from './toon.js'
const gilt=new T.Color()
const TAU=Math.PI*2,GRADED=[.78,.045,1.2,1]
const texLoader=new T.TextureLoader()
const loadT=n=>texLoader.loadAsync(link(n))
// Stream only the required map. Optional high-resolution tiles arrive
// after entry and must never block the player or reset the percentage.
async function loadGround(name,report){
 const url=link(name)
 if(!report||!url.startsWith('/public/')||!globalThis.ReadableStream)return loadT(name)
 const response=await fetch(url)
 if(!response.ok)throw Error('Map HTTP '+response.status)
 const total=Number(response.headers.get('content-length'))
 let blob
 if(total>0&&response.body&&!response.headers.get('content-encoding')){
  const reader=response.body.getReader(),parts=[]
  let bytes=0
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   parts.push(value);bytes+=value.byteLength
   report(Math.min(1,bytes/total))
  }
  blob=new Blob(parts,{type:'image/webp'})
 }else blob=await response.blob()
 const src=URL.createObjectURL(blob)
 try{return await texLoader.loadAsync(src)}
 finally{URL.revokeObjectURL(src)}
}
/** Lets the screen move before the next piece of work. */
const breath=(ms=0)=>new Promise(r=>setTimeout(r,ms))
const paint=`
varying vec2 screen;
uniform sampler2D image;
uniform sampler2D image1;
uniform sampler2D image2;
uniform sampler2D image3;
uniform sampler2D overview;
uniform vec4 tiles;
uniform vec4 have;
uniform vec2 size;
uniform sampler2D dynamics;
uniform vec4 box;
uniform float t;
uniform float dim;
uniform vec3 dusk;
uniform float vivid;
uniform float wind;
uniform float heat;
uniform vec3 lowTint;
uniform vec3 highTint;
uniform float scenery;
uniform float effect;
uniform vec4 haze;
uniform float radius;
uniform float sheen;
uniform vec4 light[8];
uniform vec3 lamp[8];
uniform vec2 flash;
uniform vec3 accent;
uniform float pulse;
uniform sampler2D snow;
uniform float yule;
float hash21(vec2 p){
 vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);
}
float valueNoise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1)),f.x),f.y);
}
// A large map's plate is cut into 900 x 600 tiles. The four nearest the
// camera are bound as image..image3 (tiles.xy is the first one's column and
// row, tiles.zw one tile's share of the map); a tile still downloading shows
// the whole-map overview instead. A single-plate map is one tile.
// The plates were painted dark and close to a photograph. Read as a drawn
// backdrop: shadows opened and cooled, lights warmed, every colour a step
// cleaner, but nothing pushed so far that a red mark could hide on it.
uniform vec4 air;
// How much of the weather shows on the ground: .x clouds, .y wind in the grass,
// .z light on the water. It fades while a warning is out.
uniform vec3 stir;
vec3 drawn(vec3 a){
 float l=max(.012,dot(a,vec3(.299,.587,.114)));
 vec3 c=a*((air.y+(1.-air.y)*pow(l,air.x))/l);
 float v=dot(c,vec3(.299,.587,.114)),hot=max(c.r,max(c.g,c.b)),chroma=hot-min(c.r,min(c.g,c.b));
 // A colour that is rich already, a night-blue cliff or a lava bank, is left be.
 float rich=smoothstep(.36,.80,chroma/max(hot,.05));
 c=v+(c-v)*(air.z-.52*smoothstep(.26,.7,chroma)-.24*rich);
 vec3 mood=mix(vec3(.92,.98,1.16),vec3(1.035,1.01,.94),clamp((v-.12)/.5,0.,1.));
 return c*mix(vec3(1.),mood,air.w*(1.-.85*rich));
}
vec3 plate(vec2 u){
 vec2 c=clamp(floor(u/tiles.zw)-tiles.xy,0.,1.);
 vec2 l=clamp(u/tiles.zw-tiles.xy-c,0.,1.);
 float k=c.x+2.*c.y;
 if(k<.5){if(have.x>.5)return drawn(texture2D(image,l).rgb);}
 else if(k<1.5){if(have.y>.5)return drawn(texture2D(image1,l).rgb);}
 else if(k<2.5){if(have.z>.5)return drawn(texture2D(image2,l).rgb);}
 else if(have.w>.5)return drawn(texture2D(image3,l).rgb);
 return texture2D(overview,u).rgb; // tools/mapedit/charts.py has been over it
}
void main(){
 vec2 uv=box.xy+screen*box.zw;
 vec2 m=uv*size;
 vec2 drift=vec2(t*.34,-t*.28);
 vec3 mask=texture2D(dynamics,uv).rgb;
 float n=valueNoise(m/vec2(26.,14.)+drift*.31);
 vec2 u=uv;
 float wave=0.;
 if(mask.r>.005){
  // Sampled along slanted axes: straight rows of specks would look like a grid.
  float b=valueNoise(mat2(.87,.5,-.5,.87)*m*vec2(.19,.5)+drift*4.);
  float a=valueNoise(mat2(.9,-.44,.44,.9)*m*vec2(.4,.24)+drift*2.);
  wave=(a+b)*.5;
  u+=(effect==2. ? .19 : effect==3. ? .46 : 1.)*mask.r*vec2((b-.5)*.005,(a-.5)*.004);
 }
 if(mask.g>.001){
  u.x+=mask.g*wind*scenery*min(1.,540./size.x)*(sin(t*1.12+m.y*.22)*.0006+(n-.5)*.002);
 }
 vec3 albedo=plate(u);
 float gust=0.;
 if(stir.y>.01&&mask.r<.05){
  // Dry grass and leaves are yellower than the stones among them. Only they
  // bend, and a bright ripple runs over them the way wind crosses a field.
  float veg=smoothstep(.31,.47,(min(albedo.r,albedo.g)-albedo.b)/max(.05,max(albedo.r,albedo.g)))*smoothstep(.07,.2,albedo.g);
  if(veg>.02){
   float fine=valueNoise(m*vec2(.15,.27)+vec2(-t*1.5,t*.2));
   gust=smoothstep(.46,.8,valueNoise(vec2(m.x*.013+m.y*.007-t*.30,m.y*.024-t*.06)));
   vec2 bend=vec2(.35*sin(t*1.6+m.x*.08+m.y*.05)+(fine-.5)*(.7+2.2*gust),(fine-.5)*.5*gust);
   albedo=mix(albedo,plate(u+bend*veg*stir.y/size),min(1.,veg*1.5));
   gust*=veg*(.35+.9*fine)*stir.y;
  }
 }
 float l=dot(albedo,vec3(.28,.6,.12));
 float cloud=valueNoise(m*.012+drift*.17);
 float shade=.956+.076*cloud;
 vec3 color=mix(vec3(l),albedo,vivid);
 color*=shade*dim*dusk;
 color*=1.+vec3(.34,.30,.16)*gust;
 if(stir.x>.01){
  // Clouds pass overhead: wide cool shadows with soft edges.
  float over=smoothstep(.50,.68,valueNoise(m*vec2(.0052,.0074)+vec2(t*.035,t*.012))*.72+cloud*.28);
  color*=mix(vec3(1.025,1.015,.995),vec3(.70,.77,.93),over*stir.x);
 }
 if(mask.r>.01&&stir.z>.01){
  // Curling bands of light. Two slanted, warped fields cross each other, so
  // neither the noise lattice nor the outline of the water area shows.
  vec2 q=mat2(.82,.57,-.57,.82)*m+vec2(n,wave)*9.;
  float c1=1.-abs(2.*valueNoise(q*vec2(.052,.115)+drift*vec2(1.2,.9))-1.),c2=1.-abs(2.*valueNoise(mat2(.74,-.67,.67,.74)*q*vec2(.061,.10)-drift*vec2(.9,.7)+7.3)-1.);
  float net=smoothstep(.62,.95,c1*c2)*smoothstep(.55,1.,mask.r);
  color+=net*stir.z*dusk*(heat>0.?vec3(.5,.2,.05):vec3(.17,.27,.27))*(.3+1.3*l);
 }
 color=mix(color,vec3(.065,.10,.143),.09*(1.-smoothstep(.04,.62,l)));
 color+=(effect==2. ? .46 : 1.)*mask.r*smoothstep(.58,.94,wave)*(.06+.58*l)*(heat>0.?vec3(1.1,.39,.09):vec3(.57,.82,.93));
 if(heat>.0){color+=max(0.,albedo.r-albedo.b*1.65)*vec3(.24,.052,.022)*(.48+.45*sin(t*2.5+m.x/11.)+.45*n);}
 float rays=.56*valueNoise(vec2((m.x+m.y*.67)*.020+sin(t*.35)*.28,t*.061))+.44*valueNoise(vec2((m.x+m.y*.67)*.047-t*.05,t*.032));
 ${regionalGLSL}
 //WINTER
 for(int i=0;i<8;i++){
  vec4 L=light[i];
  if(L.z>.0){
   vec2 dif=(m-L.xy)*vec2(.8,1.16);
   float power=L.w*(.91+.08*sin(t*6.2+float(i)*2.14)+.07*sin(t*17.+float(i)*11.));
   color+=lamp[i]*power*exp(-dot(dif,dif)/(L.z*L.z))*(.22+l);
  }
 }
 // Use the painted luminance for the dry bounce. Break the reflection
 // with the same wave field that perturbs the water; skip lava.
 if(pulse>.0){
  vec2 offset=(m-flash)*vec2(1.,1.4793)/radius;
  float pool=max(0.,1.-dot(offset,offset));
  float bounce=pool*pool*(.26+1.12*l)*(.78+.44*n);
  if(sheen>.0&&mask.r>.01&&heat==.0){
   vec2 streak=vec2(offset.x*3.4+(wave-.5)*.54,(offset.y-.42)*.67);
   bounce+=mask.r*max(0.,1.-dot(streak,streak))*smoothstep(.24,.82,wave)*.94;
  }
  color+=accent*pulse*bounce;
 }
 // Atmospheric perspective on the far edge of the painted plane only.
 // Keep the route through the middle, all models and telegraphs sharp.
 float farBank=1.-smoothstep(.0,.44,screen.y);
 color=mix(color,haze.rgb,haze.w*farBank*(.38+.55*cloud+.35*n));
 // Low moving shafts in open air, with shadowed negative space at the edges.
 float halo=smoothstep(.48,1.,rays)*wind*.105*pow(max(.0,1.0-screen.y),1.4);
 color+=vec3(1.,.84,.61)*halo;
 vec2 p=screen*2.-1.;
 color*=1.01-.105*dot(p,p)-.18*smoothstep(.80,1.8,dot(p,p));
 color+=.005*(hash21(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(color,1.);
}`.replace('//WINTER',winterGLSL)
function canvas(size=128){const c=document.createElement('canvas'); c.width=c.height=size;return c}
function gradientTexture(){
 const c=canvas(96),ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,2,48,48,47)
 for(const [a,b] of [[0,.95],[.18,.87],[.38,.51],[.72,.17],[1,0]])g.addColorStop(a,'rgba(6,4,7,'+b+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(c)
}
function dynamicTexture(z){
 const [w,h]=sizeOf(z),[c,ctx,k]=maskCanvas(z)
 ctx.fillStyle='black';ctx.fillRect(0,0,w,h)
 for(const [paths,color] of [[z.brush||(z.art===30?meadow:null),'#00ff00'],[z.water,'#ff0000']]){
  ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=3*k
  for(const pts of paths||[]){
   ctx.beginPath()
   for(let j=0;j<pts.length;j+=2)ctx.lineTo(pts[j],pts[j+1])
   ctx.closePath();ctx.fill()
  }
 }
 // Match the capsule used by ground marks. A bridge painted across
 // water should neither ripple nor shimmer under a spell.
 ctx.save();ctx.scale(1,S);ctx.shadowBlur=0;ctx.lineCap='round';ctx.strokeStyle='black'
 for(const paths of [z.bridges,z.walkways])for(const [x,y,u,v,width] of paths||[]){
  ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y/S);ctx.lineTo(u,v/S);ctx.stroke()
 }
 ctx.restore()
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
const FLAME=[1,.46,.13]
function addLight(map,lit,s,arr,base){
 for(let n=0;n<8;n++){
  const L=lit[n]
  if(!L){arr[n].set(0,0,0,0);continue}
  arr[n].set(L[0],L[1],L[2]||19,L[3]||.36);if(base)base[n].set(...L[4]||FLAME)
 }
}
/** Tiles of a large map kept in memory at once (four in view, two ahead). */
const KEEP=6
const tags=['surface0','surface1','surface2','surface3']
// Sun, sky, reflected ground, sun power, edge light, edge power.
// Warm edges separate white cloth from snow. Fire needs a cooler fill.
const haze={sun:[.92,.72,.48,.16],sea:[.46,.69,.74,.29],ice:[.62,.78,.95,.23],fire:[.87,.33,.16,.2]}
const clearColors={
 sun:[0xffe0ad,0xadc7e7,0x4d4135,2.48,0xb0d7ff,1.32],
 sea:[0xffe5bc,0xa9cae2,0x433d39,2.4,0x88e1ef,1.39],
 ice:[0xdcecff,0x9cb1dd,0x504040,2.52,0xffd39c,1.57],
 fire:[0xffbea1,0xa9bddb,0x85422d,2.28,0xff803f,1.46]
}
export class Theatre{
 constructor(surface,effects){
  const driver=this.gpu=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
  driver.shadowMap.enabled=true;driver.shadowMap.type=T.PCFShadowMap;driver.autoClear=true
  this.detail=new Details(effects)
  this.stones=new StoneDrops()
  this.crystals=new StoneStage()
  this.cam=new T.OrthographicCamera(-14,14,8,-8,.01,420)
  this.scene=new T.Scene()
  this.depthSkills=new SkillDepth(this.scene)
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
  for(const [k,d] of Object.entries({image:null,image1:null,image2:null,image3:null,snow:null,yule:0,overview:null,tiles:new T.Vector4(0,0,1,1),have:new T.Vector4(1,0,0,0),size:new T.Vector2(MW,MH),dynamics:null,box:new T.Vector4(),t:0,dim:1,air:new T.Vector4(...GRADED),stir:new T.Vector3(),vivid:1.04,wind:1,heat:0,lowTint:new T.Vector3(),highTint:new T.Vector3(),effect:0,scenery:0,haze:new T.Vector4(),radius:32,sheen:0,dusk:new T.Vector3(1,1,1),light:Array.from({length:8},()=>new T.Vector4()),lamp:Array.from({length:8},()=>new T.Vector3()),flash:new T.Vector2(),pulse:0,accent:new T.Color()}))u[k]={value:d}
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
  this.room=1;this.actors=new Map();this.cx=this.cy=0;this.scale=3;this.targetWidth=this.width=379;this.quality='high';this.fx=[]
  this.ready=Promise.all(tags.map(loadT)).then(arr=>setFabric(arr))
  this.clock=0;this.tremor=0;this.W=1280;this.H=720;this.kicks=new Map();this.shakeAt=0;this.push={x:0,y:0};this.strained=false
  this.tiles=new Map();this.loading=0;this.drawn=new WeakSet()
 }
 resize(W,H,dpr=1,q='high'){
  this.W=W;this.H=H;this.quality=q
  const ratio=Math.max(.58,Math.min(dpr,q==='high'?1.7:q==='normal'?1.1:.82,Math.sqrt((q==='high'?3.5e6:q==='normal'?2.25e6:1.3e6)/(W*H))))
  this.gpu.setPixelRatio(ratio);this.gpu.setSize(W,H,false)
  this.detail.resize(W,H,ratio)
  const size=this.gpu.getDrawingBufferSize(new T.Vector2());this.covers.size(size.x,size.y)
 }
 async setZone(z,focus,report,quiet){
  // Set ready behind the character list (rehearse): wait for the rest of it,
  // then only step to where the hero stands.
  const early=this.early
  if(early?.z===z&&report){
   this.early=null;early.report=report;report(early.got)
   if(await early.done.then(()=>this.zone===z,()=>false)){
    // Their pictures are normally here already; never wait long for them.
    const folk=prepareTownsfolk(z,focus)
    if(folk)await Promise.race([folk,new Promise(done=>setTimeout(done,150))])
    this.look(focus);report(1);return
   }
  }else if(report)this.early=null
  const code0=++this.revision||1;this.revision=code0
  askBody(hallOf[z.id]);holdOf[z.id]?.forEach(t=>askBody(t))
  const art=code(z.art||z.id),[w,h]=sizeOf(z),big=w>MW||h>MH
  let base=0,map=0
  const tell=report||quiet,update=()=>tell?.(base+map)
  const ground=loadGround(big?'map'+art:'land'+art,tell&&((fraction)=>{map=.65*fraction;update()}))
   .then(tex=>{map=.75;update();return tex})
  // Without its snow the harbour simply opens in everyday clothes.
  const flakes=wintry(z.id)?loadT('snow08').catch(()=>null):null
  const folk=prepareTownsfolk(z,focus)
  // Your own hero should not change looks in view: wait a little for the body.
  const own=askBody(focus.model)
  const [tex]=await Promise.all([ground,this.ready.then(()=>{base=.2;update()})])
  if(folk&&code0===this.revision)await Promise.race([folk,new Promise(done=>setTimeout(done,150))])
  if(own)await Promise.race([own,new Promise(done=>setTimeout(done,2500))])
  const snow=await flakes;await breath()
  if(code0!==this.revision){tex.dispose();snow?.dispose();return}
  tex.flipY=false;tex.colorSpace=T.NoColorSpace;tex.anisotropy=4;tex.needsUpdate=true
  this.dropTiles()
  const u=this.u
  for(const k of ['image','overview','dynamics'])u[k].value?.dispose()
  u.image.value=big?null:tex;u.overview.value=big?tex:null
  u.tiles.value.set(0,0,MW/w,MH/h);u.have.value.set(big?0:1,0,0,0);u.size.value.set(w,h)
  u.dynamics.value=dynamicTexture(z)
  this.back.visible=true;this.zone=z;this.big=big;this.u.dim.value=z.dim||.99
  this.light=this.nextLight=null;u.pulse.value=this.spark.intensity=0
  this.look(focus)
  this.u.wind.value=z.mood==='sun'?1:z.mood==='sea'?.65:.12;this.u.heat.value=hot(z)?1:0
  const region=this.region=themeFor(z)
  u.lowTint.value.fromArray(region.shade);u.highTint.value.fromArray(region.glint);u.air.value.fromArray(region.grade||GRADED)
  u.effect.value=region.effect||0
  const [key,sky,earth,intensity,rim,power]=region.light||clearColors[z.mood]||clearColors.sun
  this.daylight=intensity;this.edge=power
  this.sun.color.setHex(key);this.sun.intensity=intensity;this.ambient.color.setHex(sky);this.ambient.groundColor.setHex(earth)
  this.rim.color.setHex(rim);this.rim.intensity=power
  this.dress(snow)
  this.fires=[...snow?LAMPS:[],...z.fire||[]].slice(0,8);this.lightsAt=-1e9
  addLight(z,this.fires,null,this.u.light.value,this.u.lamp.value)
  this.detail.reset(z);this.fixtures.reset(z);this.covers.reset(z);this.fx.length=0;this.tremor=0;this.push.x=this.push.y=0;this.kicks.clear();this.edgeAt=this.finisher=null;this.finishNext=0
  report?.(1)
 }
 look(focus){
  this.cx=focus.x;this.cy=focus.y-13;this.width=this.targetWidth
  // Show the overview at once and fetch the tile underfoot first.
  if(this.big)this.want(Math.floor(focus.x/MW),Math.floor(focus.y/MH),0)
 }
 /** While the player still looks at the character list: the map this hero
  * stands on, their body and the shaders, so that 进入 has little left to do. */
 async rehearse(z,hero,on){
  const [x,y]=z.spawn,at={x,y,model:hero}
  if(this.zone!==z){
   const early=this.early={z,got:0}
   early.done=this.setZone(z,at,null,f=>{early.got=f;early.report?.(f)})
   await early.done
  }else this.early={z,got:1,done:Promise.resolve()}
  if(!on()||this.zone!==z)return
  await askBody(hero);await breath()
  if(!on()||this.zone!==z)return
  if(this.understudy?.type!==hero||!current(this.understudy)){this.understudy?.dispose();this.understudy?.group.removeFromParent();this.understudy=this.cast({model:hero})}
  this.understudy.group.position.set(x/U,.005,y/(U*S));await breath()
  await this.settle({units:[],points:[]},at,on,true)
  if(on())this.staged=z.id+'.'+hero
 }
 /** Everything the first frame would otherwise build in one go, in small
  * pieces with the screen alive in between: bodies, shaders (the driver
  * compiles them in the background) and pictures. The first draw after this
  * finds it all ready. */
 async settle(frame,focus,on=()=>true,early=false){
  let mark=performance.now()
  const rest=async()=>{
   if(performance.now()-mark>9)await breath()
   mark=performance.now();return on()
  }
  this.pan(focus.x,focus.y,0,0,0,true)
  const near=frame.units.filter(e=>!e.gone&&this.sees(e))
  // Friends whose bodies are on this phone already are dressed once, not twice.
  await Promise.race([Promise.all(near.map(e=>askBody(e.model))),breath(400)]);if(!on())return
  for(const e of near)if(!this.actors.has(e.id)){this.actors.set(e.id,this.cast(e));if(!await rest())return}
  // A returning hero can be wearing a different kit from the preloaded one.
  // Remove any unused body from the spawn before the first visible frame.
  if(!early&&this.understudy){
   this.understudy.dispose();this.understudy.group.removeFromParent();this.understudy=null
  }
  this.fixtures.paint(frame,this.clock);if(!await rest())return
  const wait=this.gpu.compile(this.scene,this.cam),till=performance.now()+6000
  const busy=()=>{for(const m of wait)if(this.gpu.properties.get(m).currentProgram?.isReady()===false)return true}
  do{await breath(12);if(!on())return}while(busy()&&performance.now()<till)
  const seen=new Set()
  const load=async t=>{if(!t?.isTexture||t.isRenderTargetTexture||!t.image||seen.has(t))return true;seen.add(t);this.gpu.initTexture(t);return rest()}
  for(const {value} of Object.values(this.u))if(!await load(value))return
  for(const m of wait){
   for(const v of Object.values(m))if(!await load(v))return
   for(const v of Object.values(this.gpu.properties.get(m).uniforms||{}))if(!await load(v?.value))return
  }
  if(!early)return
  // With time to spare: thumbnails nobody sees, one kind of thing at a time,
  // because a graphics chip finishes a shader when it first draws with it.
  const kinds=new Map(),all=this.scene.children.filter(c=>c.visible&&!c.isLight)
  for(const c of all)c.traverse(o=>{
   for(const m of [o.material||[]].flat()){const p=this.gpu.properties.get(m).currentProgram;if(p&&!this.drawn.has(p)){this.drawn.add(p);kinds.set(c,1)}}
  })
  if(!kinds.size)return
  const shade=this.gpu.shadowMap,full=this.gpu.getViewport(new T.Vector4())
  const thumb=only=>{
   for(const c of all)c.visible=!only||c===only
   shade.autoUpdate=!only;this.gpu.setViewport(0,0,16,16)
   try{this.gpu.render(this.scene,this.cam)}finally{shade.autoUpdate=true;this.gpu.setViewport(full);for(const c of all)c.visible=true}
  }
  for(const c of kinds.keys()){await breath();if(!on()||!c.parent)return;thumb(c)}
  // Shadows have shaders of their own.
  await breath();if(on())thumb()
 }
 sees(e){return e.x>=this.x-80&&e.x<this.x+this.W/this.scale+80&&e.y>this.y-80&&e.y<this.y+this.H/this.scale+120}
 // Offscreen comparisons for the rendering regression tests only.
 fitting(...a){if(globalThis.qaGame)return fitting(this,...a)}
 /** Puts a body on the stage, or takes the one that has been waiting. */
 cast(e,zone=this.zone?.id){
  let a=this.understudy
  if(a?.type===e.model&&current(a)&&!e.livery){this.understudy=null;return a}
  const shade=typeof e.model==='string'&&e.model.startsWith('shard')
  const island=e.foe&&!e.dummy&&(zone>=40&&zone<=51||zone>=71&&zone<=87) ? (e.geode?2:1) : 0
  const role=wreckRole(zone,e)
  if(!shade)askBody(role||e.model)
  a=shade?makeShard(e.model):hasSprite(e.model)?makeSprite(e.model):makeActor(role||e.model,e.livery,island);a.type=e.model;a.role=role;a.group=new T.Group()
  a.contact=new T.Mesh(this.plane,this.contacts);a.contact.rotation.x=-Math.PI/2
  const extent=a.size*1.28
  a.extent=extent
  a.contact.scale.set(extent,extent*1.01,1)
  a.contact.position.y=.022;a.group.add(a.contact,a.space);this.scene.add(a.group)
  return a
 }
 /** Winter clothes for the harbour (season.js), or none. */
 dress(snow){
  this.yule?.dispose();this.yule=null;this.u.snow.value?.dispose();this.u.snow.value=null;this.u.yule.value=0
  if(snow){
   snow.flipY=false;snow.colorSpace=T.NoColorSpace;snow.needsUpdate=true
   this.u.snow.value=snow;this.u.yule.value=1;this.yule=new Yuletide(this.scene)
   this.sun.color.setHex(GRADE.key);this.sun.intensity=GRADE.power;this.ambient.color.setHex(GRADE.sky);this.ambient.groundColor.setHex(GRADE.earth)
  }
  this.detail.yule=this.yule
 }
 /** Large maps: at most KEEP tiles stay in memory; the ones the camera sees
  * are bound to the shader, the rest are near enough to be needed soon. */
 dropTiles(){
  for(const t of this.tiles.values())t.tex?.dispose()
  this.tiles.clear();this.loading=0
  for(const k of ['image1','image2','image3'])this.u[k].value=null
 }
 want(col,row,d){
  const [w,h]=sizeOf(this.zone)
  if(col<0||row<0||col>=w/MW||row>=h/MH)return
  const key='land'+code(this.zone.art||this.zone.id)+'_'+col+'_'+row
  let t=this.tiles.get(key)
  // A tile lost to a bad connection is asked for again, not left blurred.
  if(t?.retry<this.clock){this.tiles.delete(key);t=null}
  if(t){t.d=d;return}
  // Regions without bundled tiles keep the whole-map picture offline.
  if(globalThis.CHIME_FILES&&!globalThis.CHIME_FILES[key]){this.tiles.set(key,{key,col,row,d,tex:null,failed:true});return}
  if(this.loading>=2)return
  t={key,col,row,d,tex:null};this.tiles.set(key,t);this.loading++
  const rev=this.revision
  loadT(key).then(tex=>{
   tex.flipY=false;tex.colorSpace=T.NoColorSpace;tex.anisotropy=4
   // Tiles are picked per pixel in the shader, so they go without mipmaps.
   tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.needsUpdate=true
   if(rev!==this.revision||this.tiles.get(key)!==t)tex.dispose();else t.tex=tex
  },()=>{t.failed=true;t.retry=this.clock+4}).finally(()=>{if(rev===this.revision)this.loading--})
 }
 stream(X,Y,vw,vh){
  const [w,h]=sizeOf(this.zone),cols=w/MW,rows=h/MH,u=this.u
  const c0=clamp(Math.floor((X+vw/2)/MW-.5),0,Math.max(0,cols-2)),r0=clamp(Math.floor((Y+vh/2)/MH-.5),0,Math.max(0,rows-2))
  u.tiles.value.set(c0,r0,MW/w,MH/h)
  const cx=X+vw/2,cy=Y+vh/2,near=[]
  for(let r=Math.floor((Y-160)/MH);r<=Math.floor((Y+vh+160)/MH);r++)for(let c=Math.floor((X-200)/MW);c<=Math.floor((X+vw+200)/MW);c++){
   if(c<0||r<0||c>=cols||r>=rows)continue
   near.push([c,r,Math.hypot(Math.max(0,Math.abs(cx-(c+.5)*MW)-MW/2),Math.max(0,Math.abs(cy-(r+.5)*MH)-MH/2)/S)])
  }
  near.sort((a,b)=>a[2]-b[2])
  for(const [c,r,d] of near.slice(0,KEEP))this.want(c,r,d)
  const have=[0,0,0,0]
  for(let i=0;i<4;i++){
   const t=this.tiles.get('land'+code(this.zone.art||this.zone.id)+'_'+(c0+i%2)+'_'+(r0+(i>>1)))
   if(t)t.slot=this.clock
   u[i?'image'+i:'image'].value=t?.tex||null;have[i]=t?.tex?1:0
  }
  u.have.value.set(...have)
  if(this.tiles.size>KEEP){
   const spare=[...this.tiles.values()].filter(t=>t.slot!==this.clock&&(t.tex||t.failed))
   for(const t of spare){
    t.d=Math.hypot(Math.max(0,Math.abs(cx-(t.col+.5)*MW)-MW/2),Math.max(0,Math.abs(cy-(t.row+.5)*MH)-MH/2)/S)
   }
   spare.sort((a,b)=>b.d-a.d)
   for(const t of spare.slice(0,this.tiles.size-KEEP)){t.tex?.dispose();this.tiles.delete(t.key)}
  }
 }
 pan(x,y,dt,dx=0,dy=0,snap=false,zoom=1){
  const ratio=this.H/this.W,credit=clamp(this.W/this.H,1.1,2.5)
  this.width=lerp(this.width,this.targetWidth,snap?1:1-Math.exp(-dt*9))
  const [w,h]=sizeOf(this.zone)
  const vw=Math.min(MW,w,h/ratio,Math.min(580/ratio,Math.max(this.width*.68,this.width*Math.min(this.H<520?.94:1.12,credit/1.73)*this.room)))/zoom
  const vh=vw*ratio
  this.cx=lerp(this.cx,x+dx,snap?1:1-Math.exp(-dt*8.1));this.cy=lerp(this.cy,y-9+dy,snap?1:1-Math.exp(-dt*8.1))
  this.tremor*=Math.exp(-dt*14)
  const ease=Math.exp(-dt*11);this.push.x*=ease;this.push.y*=ease
  this.scale=this.W/vw
  const X=this.x=clamp(this.cx-vw/2+Math.sin(this.clock*137)*this.tremor+this.push.x,0,w-vw)
  const Y=this.y=clamp(this.cy-vh/2+Math.sin(this.clock*177)*this.tremor*.67+this.push.y,0,h-vh)
  const a=(X+vw/2)/U,b=(Y+vh/2)/(S*U)
  this.u.box.value.set(X/w,Y/h,vw/w,vh/h)
  if(this.big)this.stream(X,Y,vw,vh)
  // The shadow catcher is a fixed square; on a large map it follows the view.
  this.ground.position.x=a;this.ground.position.z=b
  if(this.zone.fire?.length>8&&this.clock-this.lightsAt>.5){
   // Only eight fires can glow at once: the ones nearest the view.
   this.lightsAt=this.clock
   this.fires=this.zone.fire.map(q=>[q,(q[0]-X-vw/2)**2+((q[1]-Y-vh/2)/S)**2]).sort((p,q)=>p[1]-q[1]).slice(0,8).map(p=>p[0])
   addLight(this.zone,this.fires,null,this.u.light.value,this.u.lamp.value)
  }
  const camera=this.cam
  camera.left=-vw/(2*U);camera.right=-camera.left;camera.top=vh/(2*U);camera.bottom=-camera.top;camera.updateProjectionMatrix()
  camera.position.set(a,S*62,b+Math.sqrt(1-S*S)*62);camera.lookAt(a,0,b)
  this.sun.position.set(a-20,42,b-25);this.sun.target.position.set(a,0,b)
 }
 toMap(x,y){return {x:this.x+x/this.scale,y:this.y+y/this.scale}}
 screen(x,y){return [(x-this.x)*this.scale,(y-this.y)*this.scale]}
 strikeSound(e,bells,amount){
  const target=this.detail.actors?.get(e.who)
  if(target?.foe&&!target.player)contactSound(bells,e,target.model,amount)
 }
 event(e){
  const flash=flare(e,this.me)
  if(flash&&this.sees(e))this.nextLight=brighter(this.nextLight,flash)
  if(e.shake&&this.shake!==false)this.tremor=Math.max(this.tremor,e.shake)
  if(e.type==='hit'&&e.who!=null&&e.a!=null){
   const w=weigh(e,this.me),old=this.kicks.get(e.who),response=w?contactWeight(e):null
   // A flurry must not pin a body in place: one hold per .22 s.
   const held=old?.held>this.clock-.22?old.held:0
   const pose=this.detail.me?.pose
   if(w&&[1,11,12].includes(e.basic)&&this.shake!==false){
    this.edgeAt=this.clock
    if(e.heavy&&this.clock>=(this.finishNext||0)){
     this.finisher={id:e.source,start:this.clock,x:e.x,y:e.y}
     this.finishNext=this.clock+2.7
    }
   }
   // Allied ticks cannot erase the first contact of a local strike.
   if(w||!old?.w||this.clock-old.t>.16){
    const stop=held?0:this.clock+HOLD[w]*(response?.freeze??1)
    this.kicks.set(e.who,{t:this.clock,a:e.a,reverse:pose==='attack2',m:e.heavy?1.6:e.crit?1.3:1,
     w,held:held||(HOLD[w]?this.clock:0),response,stop})
   }
  }
  // The target recoils independently. Never freeze a previous world frame:
  // the camera, other actors and floor warnings must follow the live state.
  if(this.shake!==false&&this.me!=null&&e.type==='hit'&&e.source===this.me&&
     (e.heavy||e.crit)&&this.clock>=this.shakeAt){
   this.shakeAt=this.clock+.16
   this.tremor=Math.max(this.tremor,e.heavy?.55:.32)
  }
  const w=weigh(e,this.me)
  if(PUSH[w]&&this.shake!==false&&e.a!=null&&this.clock>=(this.pushAt||0)){
   // The camera leans the way the blow went, then settles.
   this.pushAt=this.clock+.12
   this.push.x=Math.sin(e.a)*PUSH[w];this.push.y=Math.cos(e.a)*PUSH[w]*S
  }
  this.detail.event(e)
 }
 draw(frame,focus,dt=1/60,snap=false){
  if(!this.zone)return
  this.me=frame.me?.id
  this.clock+=dt
  // The exercise supplies an already eased focus. Keep the map, skeletons,
  // projected effects and hit coordinates on the same orthographic camera.
  const kickView=finishView(this,frame,focus,this.detail.reduced||!this.shake||this.strained||focus.busy||this.quality==='low')
  const near=!this.detail.reduced&&(focus.near||kickView)
  // Step back for a chief, so its marks and the way out of them stay in view.
  this.room=lerp(this.room,(frame.boss?this.H<520?1.36:1.24:1)*(this.zone.under?1.3:1),1-Math.exp(-dt*1.6))
  if(near)this.pan(near.x,near.y,dt,0,0,true,near.zoom)
  else this.pan(focus.x,focus.y,dt,focus.dx||0,focus.dy||0,snap||this.wasNear)
  this.wasNear=!!near
  let best=null,p=1e8
  for(let q of this.fires||[]){const d=(focus.x-q[0])**2+(focus.y-q[1])**2;if(d<p){best=q;p=d}}
  this.torch.intensity=best?10.5+1.4*Math.cos(this.clock*13):0
  if(best)this.torch.position.set(best[0]/U,1.05,best[1]/(S*U))
  const low=this.quality==='low'||this.strained,warning=!!frame.threats?.length
  this.detail.apparition=performanceCast(this,frame)
  this.light=brighter(fadeLight(this.light,dt),this.nextLight)
  const travel=passingLight(this.detail.spells.fx,this.me,low||warning||this.detail.reduced||this.detail.apparition)
  const light=brighter(brighter(this.light,travel),this.detail.apparition?.spill)
  this.nextLight=null
  const level=lightLevel(light,warning,low,this.detail.reduced)
  const u=this.u,tone=frame.tone
  // A story can bring the night, and light lamps in it.
  if(tone){
   u.dusk.value.set(tone[0],tone[1],tone[2]);const k=(tone[0]+tone[1]+tone[2])/3
   this.sun.intensity=this.daylight*(.24+.76*k);this.rim.intensity=this.edge*(1.5-.5*k);this.scene.environmentIntensity=1.65*(.4+.6*k);this.toned=true
   // A boss's dusk (spotlight.js) leaves the place its own fires.
   if(!frame.mood){
    const near=(frame.lights||[]).map(q=>[q,(q[0]-focus.x)**2+(q[1]-focus.y)**2]).sort((p,q)=>p[1]-q[1]).slice(0,8).map(p=>p[0])
    addLight(this.zone,near,null,u.light.value,u.lamp.value)
   }
  }else if(this.toned){
   this.toned=false;u.dusk.value.set(1,1,1);this.sun.intensity=this.daylight;this.rim.intensity=this.edge;this.scene.environmentIntensity=1.65
   addLight(this.zone,this.fires,null,u.light.value,u.lamp.value)
  }
  u.scenery.value=low||warning||this.detail.reduced?0:1
  const calm=this.detail.reduced||low?0:warning?.4:1,ease=1-Math.exp(-dt*2.2),sky=this.zone.mood==='sun'||this.region.id==='harbour'?1:0
  const st=u.stir.value;st.x=lerp(st.x,sky*Math.max(calm,low?0:.4),ease);st.y=lerp(st.y,sky*calm*(this.region.id==='harbour'?0:1),ease);st.z=lerp(st.z,calm,ease)
  u.t.value=this.clock;u.pulse.value=level;u.sheen.value=low?0:1
  this.spark.intensity=level*12
  if(level){
   u.flash.value.set(light.x,light.y);u.accent.value.set(light.c);u.radius.value=light.radius
   this.spark.color.copy(u.accent.value)
   this.spark.position.set(light.x/U,light.height??1.28,light.y/(S*U))
  }
  u.haze.value.fromArray((!this.yule&&this.region.haze)||haze[this.zone.mood]||haze.sun)
  if(low||this.detail.reduced)u.haze.value.w=0
  else if(warning)u.haze.value.w*=.4
  // Effects for actors that left sight also have a finite lifetime.
  for(const [id,kick] of this.kicks)if(this.clock-kick.t>.36)this.kicks.delete(id)
  const living=new Set()
  for(const e of frame.units){
   let a=this.actors.get(e.id)
   if(e.gone)continue
   living.add(e.id)
   if(!this.sees(e)){if(a)a.group.visible=false;continue}
   // Bodies that have just arrived go on one at a time, never all in one frame.
   if(!a||a.type!==e.model||(a.livery||0)!==(e.livery||0)||!current(a)&&this.clock>=(this.dressAt||0)){
    if(a){this.dressAt=this.clock+.15;a.dispose();a.group.removeFromParent()}
    a=this.cast(e);this.actors.set(e.id,a)
   }
   a.group.visible=true
   a.group.position.set(e.x/U,.005,e.y/(U*S))
   const tall=(e.scale||1)*stature(e)
   a.group.scale.setScalar(tall)
   const kick=this.kicks.get(e.id);let still=false,hot=0,flinch=0,blow=null
   if(a.finish)a.finish.light.value.w=0
   const creature=e.foe&&!e.player&&!e.dummy
   const braced=creature&&(e.cast||e.pose==='wind'||e.pose==='slam'||e.stagger)
   if(kick){
    const age=this.clock-kick.t,span=kick.w>1?.35:.265
    if(age>span||e.dead)this.kicks.delete(e.id)
    else{
     // Recoil away from the blow: big for ordinary foes, slight for elites,
     // none for bosses (their spine can still react).
     const motion=!this.detail.reduced&&!braced
     const push=creature?(kick.w>1?.23:.16):(kick.w>1?.42:.34)
     const m=motion?kick.m*(e.boss?0:e.elite?.35:e.player?.5:1)*recoil(age,span)*push*(kick.response?.push??1):0
     if(creature&&motion&&kick.w){
      kick.age=age;blow=kick
     }else if(creature&&motion)flinch=Math.sin(age/span*Math.PI)*recoil(age,span)*kick.m*(e.boss?.24:e.elite?.65:1.55)
     a.group.position.x+=Math.sin(kick.a)*m;a.group.position.z+=Math.cos(kick.a)*m
     // Squashed by the blow, then springing back up.
     if(motion&&kick.w&&!e.boss){
      const q=Math.sin(Math.min(1,age/span)*Math.PI*1.5)*recoil(age,span)*(kick.w>1?.17:.08)*(e.elite?.5:1)
      a.group.scale.set(tall*(1+q*.6),tall*(1-q),tall*(1+q*.6))
     }
     still=motion&&this.clock<kick.stop;hot=GLOW[kick.w]*(1-Math.min(1,age/.11))
     if(a.finish&&creature&&motion&&kick.w&&!low){
      const strength=(kick.w>1?1.7:1.1)*Math.max(0,1-age/.19)**2
      a.finish.light.value.set(-Math.sin(kick.a)*.94,.34,-Math.cos(kick.a)*.94,strength)
      hot*=.19
     }
    }
   }
   a.space.position.y=e.lift||0
   // A solid blow holds the struck body for a few hundredths of a second. It
   // still moves with the live world; only its own animation waits.
   if(!still||!a.last)a.last=[e.a||0,e.speed||0,this.clock+e.id*.07,e.pose||'',e.phase||0]
   const [face,speed,clock,pose,phase]=a.last
   let play=phase
   if(e.id===this.me&&this.edgeAt!=null){
    if(this.detail.reduced||e.dead||this.clock-this.edgeAt>.29||!/^attack[23]?$/.test(pose))this.edgeAt=null
    else play=bindPhase(phase,pose==='attack3')
   }
   // Feet follow the route. The head can still watch the target on a flank.
   const prey=creature&&e.gaze!=null&&(e.gaze===this.me?frame.me:frame.units.find(u=>u.id===e.gaze))
   const bearing=prey&&!prey.dead?dir(e,prey):undefined
   const notice=a.pose(face,speed,clock,still?1e-4:dt,pose,play,e.dead,e,flinch,frame.threats,this.detail.reduced,blow,bearing,e.model===12?bladeBeat(this.detail.spells.fx,e):styleBeat(this.detail.spells.fx,e))
   if(a.role==='ballast')seatAnchor(a,e,dt)
   if(notice>0&&a.finish&&!kick&&!low&&!warning&&bearing!=null){
    a.finish.light.value.set(Math.sin(bearing)*.86,.48,Math.cos(bearing)*.86,.23*notice)
   }
   if(creature&&e.dead&&!this.detail.reduced){
    a.fellAt??=this.clock
    const age=this.clock-a.fellAt
    // Leave the fall visible before sinking the remains, clear of the loot.
    const f=clamp((age-(e.boss?.88:e.elite?.54:.34))/.54,0,1)
    a.space.position.y-=f*f*.43
    a.group.scale.multiplyScalar(1-f*f*.86)
    if(f===1)a.group.visible=false
   }else a.fellAt=null
   a.contact.visible=!e.dead
   if(a.inks)for(const line of a.inks)line.visible=!this.strained||!!e.boss||e.id===this.me
   // The shadow stays on the floor and contracts during a leap.
   const footprint=a.extent/(1+Math.max(0,e.lift||0)*.45)
   contact(light,e,low?0:level,footprint,a.contact.position)
   const width=footprint*(creature&&e.elite?1.16:1)
   a.contact.scale.set(width,footprint*(e.player?.84:1.01),1)
   if(a.finish)a.finish.value=creature&&!e.dead?(e.boss?2:e.elite?1:0):0
   a.setAura?.(e.dead?0:e.glow||0,this.clock+e.id*.37,e.dead?0:e.edge||0,e.id===this.me||!(this.strained||this.quality==='low'))
   a.mesh.material.emissive.setHex(e.double?0x1c1630:e.foe?0x80301a:0x853824).multiplyScalar(e.double?1.3:e.flash?Math.min(.25,e.flash)*3.8:0)
   if(hot>.01)a.mesh.material.emissive.addScalar(hot*(e.boss?.45:1))
   // Somebody's yesterday: the shape of them, made of light.
   if(e.ghost){const [r,g,b]=e.ghost,k=.34+.08*Math.sin(this.clock*3.1+e.id);a.mesh.material.color.setRGB(r*.5,g*.5,b*.5);a.mesh.material.emissive.setRGB(r*k,g*k,b*k)}
   if(e.shade){a.mesh.material.color.setRGB(.035,.025,.075);a.mesh.material.emissive.setRGB(.028,.016,.075)}
   if(e.affix==='gold'){const k=.06+.03*Math.sin(this.clock*2.6);a.mesh.material.color.setRGB(1.9,1.28,.42);a.mesh.material.emissive.add(gilt.setRGB(k*1.7,k*.95,k*.18))}
   // 钟印: a burning foe glows from below, a frozen one turns to ice.
   if(e.burn){const k=(.05+.028*e.burn)*(1+.3*Math.sin(this.clock*17+e.id));a.mesh.material.emissive.r+=k*1.5;a.mesh.material.emissive.g+=k*.42}
   if(e.ice){const m=a.mesh.material.emissive;m.r+=.06;m.g+=.24;m.b+=.44}
  }
  for(const [id,a] of this.actors)if(!living.has(id)){a.dispose();a.group.removeFromParent();this.actors.delete(id)}
  this.covers.follow(frame.me)
  this.depthSkills.paint(this,frame,low||warning||this.detail.reduced)
  this.detail.prepare(this,frame,dt)
  this.signs.needsUpdate=true
  this.fixtures.paint(frame,this.clock)
  this.crystals.paint(this,warning,low)
  this.gpu.render(this.scene,this.cam)
  this.detail.paint(this,frame,focus,dt)
 }
}
