/**
 * Field props are actual geometry and cast onto the same floor as the party.
 * Merge the detail meshes once per archetype to keep draw count low.
 */
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {S,U,link,dst} from './core.js'
import {NPCS,NPC_HEIGHT} from './npcs.js'
import {solid,askSkin,raised,makeFolk} from './townsfolk.js'
import {isWinter} from './season.js'
import {hatted} from './yuletide.js'
import {makeActor} from './models.js'
import {askBody,bodyFor} from './bodies.js'
import {diffuseAccess} from './patina.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const gold=0xc69855,bronze=0x865728,stone=0x655a51,iron=0x464547,night=0x181821,wood=0x573629,ivory=0xe8c48a
const hot=0xffb758,light=0xffdf98,ice=0x74d8ff,sage=0x90dfcc,plum=0xbc83ff
const tau=Math.PI*2
const models=new Map()
const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.52,side:T.DoubleSide})
const glow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
function prototype(type){
 const metalParts=[],luminous=[]
 function part(shape,color,p,r=[0,0,0],size=[1,1,1],hot=false){
  const mat=new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),V(...size))
  shape.applyMatrix4(mat)
  if(!shape.index)shape.setIndex(Array.from({length:shape.attributes.position.count},(_,i)=>i))
  const c=new T.Color(color),n=shape.attributes.position.count,data=new Float32Array(3*n)
  for(let i=0;i<n;i++)c.toArray(data,i*3)
  shape.setAttribute('color',new T.BufferAttribute(data,3))
  ;(hot?luminous:metalParts).push(shape)
 }
 const slab=(c,p,s,r,h)=>part(new T.BoxGeometry(...s),c,p,r,[1,1,1],h)
 const disk=(c,p,a,b,height,n=10,h)=>part(new T.CylinderGeometry(a,b,height,n),c,p,undefined,undefined,h)
 const band=(c,p,radius,thick,turn=[Math.PI/2,0,0],h)=>part(new T.TorusGeometry(radius,thick,5,24),c,p,turn,undefined,h)
 const tip=(c,p,s,h)=>part(new T.OctahedronGeometry(1,0),c,p,undefined,s,h)
 function support(s=1){
  disk(iron,[0,.045,0],.45*s,.47*s,.09,8)
  disk(bronze,[0,.104,0],.429*s,.444*s,.038,8)
  disk(stone,[0,.15,0],.356*s,.409*s,.088,8)
  disk(night,[0,.227,0],.284*s,.31*s,.08,8)
  band(gold,[0,.245,0],.287*s,.019)
 }
 function pillar(s,a,b,x=0,z=0){
  disk(iron,[x,(a+b)/2,z],s*.8,s,b-a,8)
  for(let i=0;i<4;i++)disk(i===2?bronze:gold,[x,a+(b-a)*[.02,.095,.9,.975][i],z],s*1.1,s*1.13,.026,8)
 }
 function book(y){
  for(let j of [-1,1]){
   slab(wood,[j*.171,y,0],[.349,.049,.448],[.12,0,j*.19])
   slab(ivory,[j*.161,y+.044,0],[.322,.058,.409],[.12,0,j*.19])
   for(let k=0;k<6;k++)slab(bronze,[j*.171,y+.078-k*.005,-.103+.042*k],[.212,.007,.008],[.12,0,j*.19])
  }
 }
 const ashen=type.endsWith(':off')
 const kind=type.split(':')[0]
 if(kind==='chest'){
  slab(wood,[0,.249,0],[.89,.467,.55])
  slab(0x41261a,[0,.509,-.025],[.874,.18,.491],[0,0,0])
  for(let j of [-1,1]){
   slab(iron,[j*.258,.26,0],[.062,.51,.587])
   slab(bronze,[j*.272,.559,-.02],[.073,.136,.573])
   for(let k=0;k<3;k++)tip(gold,[j*.257,.112+k*.145,.304],[.027,.026,.015])
  }
  slab(bronze,[0,.416,0],[.959,.055,.614])
  slab(gold,[0,.365,.303],[.16,.194,.047])
  tip(light,[0,.372,.34],[.043,.058,.024],true)
  if(!ashen)slab(hot,[0,.455,.295],[.862,.021,.016],undefined,true)
 }else if(kind==='column'){
  support(1.12);pillar(.246,.25,1.1)
  for(let i=0;i<5;i++){
   let a=i*tau/5,x=.219*Math.sin(a),z=.219*Math.cos(a)
   slab(bronze,[x,.726,z],[.109,.857,.062],[0,a,.03])
   tip(gold,[x,1.249,z],[.081,.347,.103])
  }
  if(!ashen)tip(hot,[0,1.253,0],[.219,.495,.224],true)
 }else if(kind==='mirror'){
  support(.9);pillar(.122,.23,.753)
  disk(gold,[0,.612,0],.253,.17,.145)
  part(new T.CylinderGeometry(.403,.403,.054,26),0x526277,[0,1.007,0],[Math.PI/2,0,0],[1,1,1.25])
  for(let j of [1,-1])part(new T.TorusGeometry(.411,.034,6,29),gold,[0,1.007,.027*j],undefined,[1,1.28,1])
  for(let i=0;i<8;i++){
   const u=tau*i/8
   tip(i%2?gold:bronze,[.446*Math.sin(u),1.017+.548*Math.cos(u),0],[.05,.088,.05])
  }
  if(!ashen)tip(ice,[0,1.013,.069],[.065,.114,.039],true)
 }else if(kind==='bell'){
  support(1.02)
  for(let i of [-1,1]){pillar(.068,.198,1.071,i*.344);tip(gold,[i*.344,1.143,0],[.09,.223,.103])}
  slab(iron,[0,1.053,0],[.901,.079,.106])
  slab(gold,[0,1.009,0],[.916,.031,.111])
  band(gold,[0,.922,0],.09,.022,[0,0,0])
  disk(0xb4793d,[0,.668,0],.155,.207,.368,24)
  disk(gold,[0,.472,0],.206,.269,.126,20)
  disk(bronze,[0,.874,0],.09,.153,.065)
  for(let i=0;i<3;i++)band(gold,[0,.794-i*.063,0],.171+i*.01,.011)
  band(gold,[0,.419,0],.261,.022)
  tip(ashen?iron:hot,[0,.362,0],[.073,.096,.073],!ashen)
  tip(gold,[0,1.15,0],[.147,.289,.128])
  if(!ashen)tip(light,[0,1.166,.115],[.05,.094,.035],true)
 }else if(kind==='post'){
  // A street lamp: glass that is black until somebody comes home.
  disk(stone,[0,.05,0],.2,.24,.1,8);disk(iron,[0,.13,0],.12,.17,.08,8);disk(iron,[0,.72,0],.036,.05,1.2,8)
  band(bronze,[0,.42,0],.055,.014);band(gold,[0,1.27,0],.075,.018)
  disk(ashen?0x1d2130:light,[0,1.47,0],.15,.105,.33,6,!ashen)
  for(let i=0;i<6;i++){const a=(i+.5)*tau/6;slab(iron,[.128*Math.sin(a),1.47,.128*Math.cos(a)],[.02,.36,.02],[.13*Math.cos(a),0,-.13*Math.sin(a)])}
  disk(iron,[0,1.69,0],.05,.2,.12,6);tip(gold,[0,1.79,0],[.035,.09,.035])
 }else if(kind==='lantern'||kind==='orb'||kind==='star'||kind==='rift'){
  const c=kind==='orb'?hot:kind==='rift'?plum:kind==='star'?ice:light
  const mobile=kind==='star'
  if(!mobile){support(.83);pillar(.128,.217,.665)}
  const y=mobile?.86:.987
  for(let j of [-1,1])band(j===1?gold:bronze,[0,y,0],j===1?.239:.281,.013,[.272,j*.63,j*.12])
  if(!ashen)tip(c,[0,y,0],[.108,.251,.117],true)
  for(let i=0;i<5;i++){
   const u=i*tau/5
   tip(gold,[.179*Math.cos(u),y-.167,.187*Math.sin(u)],[.044,.176,.043])
  }
 }else if(kind==='book'){
  support(.85);pillar(.173,.195,.781)
  slab(gold,[0,.753,0],[.705,.035,.47],[.126,0,0]);book(.81)
 }else if(kind==='altar'){
  support(1.28)
  disk(gold,[0,.32,0],.37,.26,.15,12);disk(iron,[0,.428,0],.409,.341,.109,12)
  for(let j=0;j<8;j++)tip(bronze,[.417*Math.cos(j*.785),.503,.417*Math.sin(j*.785)],[.063,j%2?.27:.163,.068])
  if(!ashen){disk(hot,[0,.495,0],.331,.3,.015,20,true);tip(light,[0,.664,0],[.109,.231,.115],true)}
 }else if(kind==='root'){
  for(let i=0;i<7;i++){
   const u=tau*i/7,x=Math.cos(u),z=Math.sin(u)
   slab(wood,[.203*x,.538,.205*z],[.133,1.14,.156],[.233*z,0,-.312*x])
   tip(gold,[.33*x,1.164,.34*z],[.071,.222,.061])
   band(bronze,[0,.281+.071*i,0],.309,.019,[1.43,.02,.17])
  }
  if(!ashen)tip(hot,[0,1.029,0],[.168,.486,.171],true)
 }else if(kind==='trunk'){
  // What an old tree left standing: bark in plates, roots, and a broken top.
  const bark=0x4a3426,dark=0x2e2019,moss=0x5d6a3a,pale=0xa98760
  disk(dark,[0,.62,0],.25,.36,1.24,9)
  for(let i=0;i<9;i++){
   const a=i*tau/9+.2*(i%2),r=.27+.03*(i%3),h=1.02+.34*Math.abs(Math.sin(i*2.3))
   slab(i%3?bark:dark,[r*Math.sin(a),h/2,r*Math.cos(a)],[.17,h,.09],[-.09*Math.cos(a),a,.09*Math.sin(a)])
   part(new T.ConeGeometry(.075,.3+.16*(i%3),4),i%2?bark:pale,[.19*Math.sin(a),1.24+.1*(i%3),.19*Math.cos(a)],[.14*Math.cos(a),a,-.14*Math.sin(a)])
  }
  for(let i=0;i<6;i++){const a=i*tau/6+.4;part(new T.ConeGeometry(.11,.66,5),bark,[.43*Math.sin(a),.07,.43*Math.cos(a)],[1.42,0,0].map((v,k)=>k?0:v*Math.cos(a)).map((v,k)=>k===2?-1.42*Math.sin(a):v))}
  for(let i=0;i<5;i++){const a=i*1.31+.7;tip(moss,[.31*Math.sin(a),.24+.2*i,.31*Math.cos(a)],[.1,.05,.1])}
 }else if(kind==='stele'){
  // A standing stone on a sled of logs; the name on it has been chiselled flat.
  for(let i=-1;i<2;i++)part(new T.CylinderGeometry(.085,.085,.92,10),wood,[0,.085,i*.29],[0,0,Math.PI/2])
  for(const j of [-1,1])slab(0x4a3226,[j*.31,.2,0],[.13,.1,.98])
  slab(iron,[0,.27,0],[.78,.05,.5]);slab(0x6d6a68,[0,.95,0],[.66,1.34,.24],[-.05,0,.02])
  part(new T.CylinderGeometry(.33,.33,.24,16,1,false,-Math.PI/2,Math.PI),0x6d6a68,[0,1.6,-.035],[Math.PI/2-.05,0,0],[1,1,1.1])
  slab(0x8f8a83,[0,1.14,.115],[.36,.62,.03],[-.05,0,.02]);slab(0x55514e,[.02,1.2,.134],[.2,.34,.012],[-.05,0,.12])
  for(const j of [-1,1]){slab(gold,[0,.62+j*.17,0],[.7,.035,.28],[-.05,0,.02]);slab(wood,[j*.36,.62,-.1],[.07,.8,.07],[-.3,0,j*.08])}
  if(!ashen)for(const j of [-1,0,1])tip(light,[j*.2,.5,.155],[.035,.075,.02],true)
 }else if(kind==='bowl'){ // a stool with one bowl of something hot
  for(let i=0;i<4;i++)slab(wood,[.2*(i%2?1:-1),.22,.2*(i<2?1:-1)],[.06,.46,.06],[.09*(i<2?-1:1),0,.09*(i%2?1:-1)])
  disk(0x6b4632,[0,.46,0],.34,.31,.075,14);disk(0x9a4b2c,[0,.57,0],.2,.115,.15,18);band(gold,[0,.645,0],.2,.016)
  disk(0xffc98a,[0,.63,0],.178,.17,.014,18,true)
  for(let i=0;i<3;i++)tip(ivory,[.07*Math.cos(i*2.1),.8+.09*i,.07*Math.sin(i*2.1)],[.022,.075,.022],true)
 }else if(kind.startsWith('sleeper')){ // a guest asleep over the table; spent: awake, the bowl in both hands
  const cloth=[0x2f4058,0x553626,0x5c2c3b,0x37482f][+kind.slice(-1)-1]||0x2f4058,up=ashen
  disk(wood,[0,.16,0],.24,.27,.32,10)
  part(new T.ConeGeometry(.33,.86,14),cloth,[0,.62,up?0:-.06],[up?0:-.36,0,0])
  part(new T.SphereGeometry(.17,14,10),0x2a1c17,[0,up?1.06:.9,up?.01:-.27],[up?0:-.9,0,0],[1,1.08,1.05])
  part(new T.SphereGeometry(.128,12,8),0xb98a69,[0,up?1.03:.84,up?.075:-.36])
  for(const j of [-1,1])part(new T.CylinderGeometry(.052,.07,.42,8),cloth,[j*.17,up?.7:.66,up?.16:-.2],[up?-1.15:1.3,0,j*(up?-.4:.5)])
  band(gold,[0,.88-(up?0:.08),up?0:-.12],.15,.018)
  if(up){disk(0x9a4b2c,[0,.68,.36],.12,.07,.1,14);tip(0xffc98a,[0,.8,.36],[.03,.08,.03],true)}
 }else if(kind==='sledge'){ // the load is small bells, tied down
  for(const j of [-1,1]){slab(0x3d2a20,[j*.34,.07,0],[.075,.1,1.62]);slab(0x3d2a20,[j*.34,.2,-.86],[.075,.1,.34],[.8,0,0]);for(let i=-1;i<2;i++)slab(iron,[j*.34,.19,i*.5],[.05,.18,.05])}
  for(let i=0;i<6;i++)slab(i%2?0x6b4a35:0x5d3f2d,[0,.3,-.62+i*.25],[.86,.06,.225],[0,.01*(i%3-1),0])
  for(let i=0;i<8;i++){const x=-.24+(i%3)*.24,z=-.42+(i/3|0)*.4,y=.47+(i%2)*.05;disk(i%2?0xb4793d:bronze,[x,y,z],.06,.125,.24,12);band(gold,[x,y-.12,z],.12,.014);disk(gold,[x,y+.14,z],.022,.03,.05,8)}
  for(const z of [-.24,.2])slab(0xb59a6d,[0,.6,z],[.82,.022,.045],[0,.05,0])
  slab(0x7b573c,[.3,.56,.1],[.045,.045,1.5],[.12,.1,0]);slab(iron,[.36,.68,.86],[.24,.02,.28],[.12,.1,0])
  if(!ashen)tip(hot,[-.38,.62,-.66],[.07,.12,.07],true)
 }else if(kind==='iceglass'){
  disk(iron,[0,.06,0],.36,.4,.12,12);disk(0x6d7d90,[0,.14,0],.26,.33,.07,12);pillar(.075,.17,.62)
  slab(0x8ba0b5,[0,1.08,0],[.86,1.02,.06]);slab(0xcdeaff,[0,1.08,.034],[.74,.9,.012],undefined,!ashen)
  for(const j of [-1,1]){slab(0x5b6b80,[j*.45,1.08,0],[.075,1.16,.11]);tip(0xbfe6ff,[j*.45,1.72,0],[.06,.17,.06])}
  slab(0x5b6b80,[0,1.63,0],[.94,.08,.11]);slab(0x5b6b80,[0,.55,0],[.94,.08,.11]);tip(0xe6f7ff,[0,1.78,0],[.1,.2,.08],!ashen)
  slab(0xffffff,[-.13,1.16,.045],[.05,.62,.008],[0,0,-.5],true)
 }else if(kind==='hourglass'){
  for(const y of [.07,1.63]){disk(bronze,[0,y,0],.44,.47,.11,18);band(gold,[0,y+.05,0],.44,.024)}
  for(let i=0;i<4;i++){const a=i*tau/4+.4;pillar(.034,.1,1.6,.38*Math.cos(a),.38*Math.sin(a))}
  for(const j of [-1,1])part(new T.CylinderGeometry(j>0?.3:.045,j>0?.045:.3,.68,18,1,true),0xf6dfae,[0,.85+j*.36,0],undefined,undefined,true)
  disk(0xffc35c,[0,.27,0],.17,.27,.24,16,true);disk(0xffc35c,[0,1.22,0],.2,.09,.26,16,true);disk(0xffe0a0,[0,.72,0],.016,.016,.76,6,true)
  tip(gold,[0,1.83,0],[.09,.2,.09])
 }else if(kind==='sandbags'){
  for(let r=0;r<4;r++)for(let i=0;i<5-r%2;i++){const x=(i-(4-r%2)/2)*.46,y=.13+r*.2,z=.05*((i+r)%2)-r*.06,a=.2*((i*7+r)%3-1),c=[0x5b4427,0x4d3920,0x66502f][(i+r)%3];part(new T.CapsuleGeometry(.14,.24,3,8),c,[x,y,z],[0,a,Math.PI/2],[.86,1,1.25]);slab(0x33251a,[x+.17*Math.cos(a),y+.02,z-.17*Math.sin(a)],[.03,.2,.3],[0,a,0])}
 }else if(kind==='timber'){
  slab(iron,[0,-.029,0],[.68,.098,2.23])
  for(let i=0;i<3;i++){
   const a=(i-1)*.224
   slab(i===1?0x695042:0x594037,[a,.017+(i%2)*.009,0],[.213,.087,2.24],[.003*i,.008*(i-1),0])
   for(let j of [-1,1])disk(bronze,[a,.073,.87*j],.023,.028,.026,8)
  }
  for(let j of [-1,1]){
   slab(iron,[0,.086,1.017*j],[.685,.123,.141])
   slab(bronze,[0,.155,1.017*j],[.682,.032,.109])
   slab(wood,[0,.232,1.015*j],[.067,.113,.142])
   tip(ivory,[0,.297,1.017*j],[.042,.063,.061])
  }
 }else if(kind==='slab'){
  slab(iron,[0,.026,0],[.68,.084,2.21])
  for(let j of [-1,1]){
   slab(bronze,[0,.069,j*.921],[.681,.05,.293])
   slab(gold,[0,.112,j*.978],[.688,.048,.025])
   slab(hot,[0,.101,j*.84],[.679,.019,.028],undefined,true)
  }
  tip(gold,[0,.071,0],[.245,.048,.354])
  tip(light,[0,.119,0],[.083,.026,.137],true)
 }
 const group=new T.Group()
 for(const [arr,material] of [[metalParts,metal],[luminous,glow]]){
  if(!arr.length)continue
  const g=mergeGeometries(arr,false);arr.forEach(q=>q.dispose())
  if(arr===metalParts){
   diffuseAccess(g)
   const color=g.attributes.color.array,ao=g.attributes.access.array
   for(let i=0;i<color.length;i++)color[i]*=ao[i/3|0]
   g.deleteAttribute('access')
  }
  const m=new T.Mesh(g,material);m.castShadow=material===metal;m.receiveShadow=material===metal;group.add(m)
 }
 return group
}
function propName(b){
 if(b.prop!==undefined)return b.prop
 if(b.kind==='chest')return 'chest'
 if(b.kind==='service'||b.kind==='story'||b.kind==='gate'||b.kind==='exit'||b.kind==='boss'||b.kind==='practice')return null
 if(b.id==='seat'||b.id==='gear'||b.id==='eye'||b.id==='disc')return 'orb'
 if(/^(lever|hymn|notch|seat.|dot|chart)/.test(b.id))return null
 // The snow and the sands: what the painting already shows needs nothing here.
 if(/^(fire|pine|pile|plate|hour|snowbell|gong)/.test(b.id))return null
 if(b.id.startsWith('guest'))return 'sleeper'+b.id.slice(-1)
 if(b.id.startsWith('bowl'))return 'bowl'
 if(b.id.startsWith('sled'))return 'sledge'
 if(b.id.startsWith('sluice'))return b.spent?'sandbags':null
 if(/^glass\d/.test(b.id))return 'iceglass'
 if(/^glass[A-Z]/.test(b.id))return 'hourglass'
 if(b.id==='stele')return 'stele'
 if(b.id.startsWith('mirror'))return 'mirror'
 if(/^(folio|page)/.test(b.id))return 'book'
 if(/^(tune|bell|wave|chime|sound)/.test(b.id)||b.id==='whale')return 'bell'
 if(/^(sun|altar)/.test(b.id))return 'altar'
 if(/^rift/.test(b.id))return 'rift'
 if(/^(root|knot)/.test(b.id))return 'root'
 if(/^pole/.test(b.id))return 'column'
 if(/^trunk/.test(b.id))return 'trunk'
 if(b.id==='stone')return 'orb'
 if(b.id==='star')return 'star'
 if(b.kind==='mechanism'&&/^lamp/.test(b.id))return 'post'
 return 'lantern'
}
// NPC sheets are packed to one size with the feet on one line (tools/art/pack_npc.py).
const NPC_W=384,NPC_H=576,NPC_FOOT=14,NPC_TALL=540
const npcMaps=new Map()
function npcMap(art){
 if(!npcMaps.has(art)){
  const entry={}
  entry.ready=new Promise(resolve=>{
   const m=new T.TextureLoader().load(link(art),tex=>{if(isWinter()){tex.image=hatted(art,tex.image);tex.needsUpdate=true}resolve(tex)},undefined,()=>{
    // An unavailable portrait must not prevent entry or poison future visits.
    npcMaps.delete(art);resolve(null)
   })
   m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
   entry.texture=m
  })
  npcMaps.set(art,entry)
 }
 return npcMaps.get(art)
}
// Request the closest townsfolk alongside the map, before the first draw.
// A slow sprite may finish after entry; never hold up a usable map for it.
export function prepareTownsfolk(z,focus){
 const folk=(z.points||[]).filter(b=>b.kind==='service'&&NPCS[b.id])
 if(!folk.length)return null
 return Promise.all(folk.sort((a,b)=>dst(a,focus)-dst(b,focus)).map(b=>solid(NPCS[b.id].art)?askSkin(NPCS[b.id].art,link):npcMap(NPCS[b.id].art).ready))
}
let blob
function shadowBlob(){
 if(!blob){
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31)
  r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(.6,'rgba(0,0,0,.25)');r.addColorStop(1,'rgba(0,0,0,0)')
  g.fillStyle=r;g.fillRect(0,0,64,64);blob=new T.CanvasTexture(c)
 }
 return blob
}
// One shape for all of them: the port is entered many times.
const SHADE=new T.PlaneGeometry(1.25,1.25*S)
/** A painted townsperson: camera-facing figure plus a soft shadow at the feet.
 * With a `size` of their own they hover, like the pilot in the aircraft. */
function townsfolk({art,size}){
 const group=new T.Group()
 const material=new T.SpriteMaterial({map:npcMap(art).texture,transparent:true,alphaTest:.06,depthWrite:false})
 const fig=new T.Sprite(material),h=NPC_HEIGHT*NPC_H/NPC_TALL
 fig.center.set(.5,size?0:NPC_FOOT/NPC_H);size?fig.scale.set(...size,1):fig.scale.set(h*NPC_W/NPC_H,h,1);fig.renderOrder=2
 const shade=new T.Mesh(SHADE,new T.MeshBasicMaterial({map:shadowBlob(),transparent:true,depthWrite:false}))
 shade.rotation.x=-Math.PI/2;shade.position.y=.012;if(size)shade.scale.set(size[0]*.62,1.1,1)
 group.air=!!size;group.add(shade,fig);group.figure=fig;group.shade=shade;group.base=fig.scale.clone()
 return group
}
/** The same person as a body with bones, where there is one (townsfolk.js). */
const TURN=.38,LEAN=.3 // how far a walk may turn them, and how far they lean back to face the camera
function body(n){
 const who=makeFolk(n.art,link),group=new T.Group();who.space.scale.setScalar(1.13);group.rotation.x=-LEAN;group.add(who.space);group.who=who;group.at=null
 return group
}
/** The heroes who walk through the stories are the ones people play. */
export const HEROES={npcdrake:1,npccamellia:11,npcluna:13}
function hero(n){
 const type=HEROES[n.art],group=new T.Group(),skin={};let a=null;group.rotation.x=-LEAN;group.at=null
 const come=()=>{if(!skin.gone){a=makeActor(type);group.add(a.space)}}
 bodyFor(type)?come():Promise.resolve(askBody(type)).then(()=>bodyFor(type)?come():skin.lost=true)
 group.who={skin,hero:true,get here(){return !!a},pose:(dt,t,{yaw,moving,pace})=>a?.pose(yaw,moving?pace||58:0,t+type,dt,'',0,0,{}),dispose(){skin.gone=true;a?.dispose()}}
 return group
}
export class Fixtures {
 constructor(scene){
  this.system=new T.Group();this.objects=new Map();this.folk=new Map();scene.add(this.system)
 }
 get(k,type){
  let q=this.objects.get(k)
  if(q&&q.group===type)return q
  if(q)this.system.remove(q)
  if(!models.has(type))models.set(type,prototype(type))
  q=models.get(type).clone();q.group=type
  this.system.add(q);this.objects.set(k,q)
  return q
 }
 reset(z){
  for(const q of this.folk.values())q.who?.dispose()
  this.system.clear();this.objects.clear();this.folk.clear()
  // Old pillars that only stand there (the 3v3 yard); 'slab' keeps them drawn.
  for(const [n,[x,y]] of (z.pillars||[]).entries()){
   const q=this.get('slab-post'+n,'column:off')
   q.position.set(x/U,0,y/(S*U));q.scale.set(2,2.3,2);q.rotation.y=n*1.3
  }
  const bridges=z.bridges||[]
  for(let [n,[x,y,ex,ey,width]] of [...bridges,...(z.walkways||[])].entries()){
   const dx=(ex-x)/U,dz=(ey-y)/(U*S),len=Math.hypot(dx,dz)
   const steps=Math.max(2,Math.ceil(len/.65)),angle=-Math.atan2(dz,dx)
   for(let i=0;i<steps;i++){
    const t=(i+.5)/steps
    const q=this.get('slab'+n+'-'+i,z.id===11||n>=bridges.length?'timber':'slab')
    q.position.set(x/U+dx*t,.061*Math.sin(t*Math.PI),y/(U*S)+dz*t)
    q.rotation.set(0,angle,.036*Math.cos(t*Math.PI),'YXZ')
    q.scale.set(len/(steps*.684),1,width/(U*2.21))
   }
  }
 }
 paint(frame,t){
  for(const [id,obj] of this.objects)if(!id.startsWith('slab'))obj.visible=false
  for(const q of this.folk.values())q.visible=false
  const dt=Math.min(.1,Math.max(0,t-(this.last??t)));this.last=t
  let busy=false
  for(const b of frame.points||[]){
   const n=b.kind==='service'?NPCS[b.id]:b.kind==='extra'&&b
   if(!n)continue
   let q=this.folk.get(b.id)
   if(q?.who?.skin.lost){(this.lost??=new Set()).add(n.art);q.removeFromParent();q.who.dispose();q=null}
   // Taken by the light, a hero is the picture of a hero until given back.
   if(q&&HEROES[n.art]&&!this.lost?.has(n.art)&&!!q.who===!!b.ghost){q.removeFromParent();q.who?.dispose();q=null}
   // A body takes a moment to raise: one new person in a frame.
   if(!q&&solid(n.art)&&!raised(n.art)){if(busy)continue;busy=true}
   if(!q){q=this.lost?.has(n.art)?townsfolk(n):HEROES[n.art]&&!b.ghost?hero(n):solid(n.art)?body(n):townsfolk(n);this.folk.set(b.id,q);this.system.add(q)}
   // Stand just behind the spot, so a hero walking up stays in front.
   q.visible=true;q.position.set(b.x/U,0,(b.y-(b.way?0:7))/(S*U))
   if(q.who){
    // They keep their painted side to the camera, as the pictures did: nobody
    // turns after a player, and a walk only leans a little the way it goes.
    const px=b.x/U,pz=(b.y-(b.way?0:7))/(S*U)
    if(b.moving&&q.at&&Math.hypot(px-q.at[0],pz-q.at[1])>1e-4)q.way=TURN*Math.sin(Math.atan2(px-q.at[0],pz-q.at[1]))
    q.at=[px,pz];q.scale.setScalar(q.who.hero?1:b.tall||n.tall||1)
    q.visible=q.who.hero?q.who.here:!!q.who.material.map.image
    q.who.pose(dt,t,{moving:!!b.moving,pace:b.pace,yaw:b.moving?q.way??0:0})
    if(q.who.hero)continue
    const mat=q.who.material,m=frame.tone,ghost=!!b.ghost
    if(mat.transparent!==ghost){mat.transparent=ghost;mat.alphaToCoverage=!ghost;mat.depthWrite=!ghost;mat.blending=ghost?T.AdditiveBlending:T.NormalBlending;q.who.mesh.castShadow=!ghost;mat.needsUpdate=true}
    if(ghost){mat.color.setRGB(...b.ghost);mat.opacity=(b.fadeTo??1)*(.72+.12*Math.sin(t*1.7+b.x*.05))}else if(m)mat.color.setRGB(m[0]*1.1,m[1]*1.08,Math.min(1,m[2]*1.05));else mat.color.setHex(0xffffff)
    continue
   }
   const breathe=Math.sin(t*1.9+b.x)*.008
   if(q.air)q.figure.position.y=.2+breathe*7
   else q.figure.scale.set(q.base.x*(1-breathe*.5),q.base.y*(1+breathe),1)
   if(n.tall&&b.kind==='service')q.scale.setScalar(n.tall)
   if(b.kind==='extra'){
    // Somebody passing through: a hop at every step, and a size of their own.
    q.scale.setScalar(b.tall||1);q.figure.position.y=b.moving?.1*Math.abs(Math.sin(t*9+(b.pace||0))):0;q.figure.material.rotation=b.moving?.05*Math.sin(t*9+(b.pace||0)):0
   }
   const m=frame.tone,mat=q.figure.material
   if(b.ghost){
    // Somebody's yesterday: seen through, in the colour of its light.
    mat.blending=T.AdditiveBlending;mat.color.setRGB(...b.ghost);mat.opacity=(b.fadeTo??1)*(.72+.12*Math.sin(t*1.7+b.x*.05));q.shade.visible=false
   }else m?mat.color.setRGB(m[0]*1.25,m[1]*1.2,Math.min(1,m[2]*1.1)):mat.color.setHex(0xffffff)
  }
  let list=frame.points||[]
  if(frame.star)list=list.concat([{id:'star',...frame.star}])
  for(let b of list){
   if(b.kind==='extra')continue
   const kind=propName(b)
   if(!kind)continue
   let off=b.spent||b.lit===false
   const q=this.get(b.id,kind+(off?':off':''))
   // The stele is pushed along: follow it smoothly between two updates.
   if((kind==='stele'||kind==='sledge')&&q.moved){q.visible=true;q.position.x+=(b.x/U-q.position.x)*.16;q.position.z+=(b.y/(S*U)-q.position.z)*.16;continue}
   q.moved=true;q.visible=true
   const back=kind==='iceglass'?15:kind==='sandbags'?26:kind.startsWith('sleeper')?-2:0
   q.position.set(b.x/U,kind==='star'?.19*Math.sin(t*2.75):.003,(b.y-back)/(S*U))
   q.scale.setScalar(kind==='hourglass'?1.7:kind==='iceglass'?1.45:kind==='sandbags'?1.35:kind.startsWith('sleeper')||kind==='sledge'?1.25:kind==='bowl'?1.1:kind==='bell'&&b.kind==='mechanism'?1.26:kind==='column'?1.44:kind==='trunk'?1.55:kind==='altar'?1.27:1)
   if(b.face!==undefined){let d=(b.face-q.rotation.y)%tau;d-=tau*Math.round(d/tau);q.rotation.y=q.shown?q.rotation.y+d*.18:b.face;q.shown=true}
   else q.rotation.y=kind==='star'?t*.92:kind==='mirror'?.08:kind==='sledge'?(b.id==='sledL'?-.26:.26):kind==='sandbags'?0:kind.startsWith('sleeper')?.5*(b.x<450?-1:1):-.346
  }
 }
}
