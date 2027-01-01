import {wreckBodies,wreckMotion,brine} from './wreck.js'
import {islandKit} from './isle-craft.js'
import {study,perform} from './bounty.js'
import {attention} from './foe-life.js'
import {respond} from './strike-response.js'
import {validLivery,unpackLivery} from './livery.js'
import {formFor,strikePose,collapse,habit} from './foe-motion.js'
import {monsterMotion} from './impact.js'
import {motion} from './motion.js'
import {strike,weaponPose} from './locomotion.js'
import { diffuseAccess } from './patina.js'
import {forgedSurface,heirloom,tidemark} from './surface.js'
import {cel} from './toon.js'
import {edgeOf} from './radiance.js'
import {BEASTS} from './beasts.js'
import {wild,creature,skinNear,stir} from './creatures.js'
import {kings,standIn,carried} from './kings.js'
/**
 * The Thirteenth Chime • original characters
 * Metric armatures authored with +Z forward. Rigid armour is skinned to the
 * bone underneath it. One indexed mesh per body, one cloth mesh per cape.
 */
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bodyFor, joints, skin, smooth } from './bodies.js'
import {manner,shape} from './core.js'
const v=(...a)=>new T.Vector3(...a), col=c=>new T.Color(c), PI=Math.PI, half=PI/2
const z=[0,0,0], whiteGold=0xf4d79a, gilt=0x916636, darkgold=0x76512d, black=0x17151b, steel=0x565765, silver=0xadb0ac, raw=0x2f2021
const palettes=[null,
 [0x711725,0x3a3335,0xd49a4f,0xffb64c,0x211d19,0xbd8062],
 [0x194172,0x20364a,0xc6c7c3,0x77dfff,0x1d1a1c,0xd99974],
 [0x143c33,0x22232a,0xbb9660,0x4fffc3,0x130f12,0xc08561],
 [0x88401d,0x1a4946,0xe4b064,0x51eee4,0x392423,0xe7a57c],
 [0x422f5c,0x413852,0xe0dbcc,0xffefbd,0x1a1117,0xe8b599],
 [0x251f46,0x1c1e28,0xb3c1d4,0x9797ff,0x16121c,0xe0a381],
 [0x9b3529,0x683c29,0xefbd77,0xff957c,0x2e211c,0xd0916b],
 [0x6fa9d6,0xd5e3ef,0xf4f8fc,0x9fe8ff,0x5a3626,0xf0c2a6],
 [0xe8e0cc,0xc9a45c,0xf4d79a,0xffe48a,0x22160f,0xf0c4a4],
 [0xe8798f,0x3aa9a6,0xf5ead9,0x8ff4ff,0x6a3d22,0xf2c6aa],
 [0x9e2338,0xd69a86,0xf6e3cf,0xff9fb0,0x7e3420,0xf0c2a6],
 [0xa11d25,0x1c293e,0xe3ae64,0xff7021,0x221b1c,0xe6ad89],
 [0x503580,0x302459,0xe2ebff,0x57ffda,0x191429,0xf2c3a0]]
const fabrics={metal:0,mesh:1,cloth:2,leather:3,skin:4,glow:5,hair:6,sail:7,pelt:8}
const prototypes=new Map()
let tex=[],mat,cloakBase
export function setFabric(t){
 tex=t
 for(const x of tex){x.wrapS=x.wrapT=T.RepeatWrapping;x.colorSpace=T.NoColorSpace;x.anisotropy=4}
 mat=forgedSurface(tex)
 cloakBase=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9,metalness:.06})
 cloakBase.onBeforeCompile=s=>{s.uniforms.brocade={value:tex[2]};s.fragmentShader='uniform sampler2D brocade;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=.23+1.5*texture2D(brocade,vUv).r;')}
 cloakBase.defines={USE_UV:''}
}
export function bone(p,n,x=0,y=0,z=0){
 const b=new T.Bone();b.name=n;b.position.set(x,y,z);if(p)p.add(b);return b
}
export function piece(b,geom,c,P=z,R=z,S=[1,1,1],k='metal'){
 const m=new T.Mesh(geom,mat);m.position.set(...P);m.rotation.set(...R);m.scale.set(...S)
 m.userData={c,k};b.add(m);return m
}
export function lozenge(b,c,p,s,r=z,k='metal',l=0){
 return piece(b,new T.IcosahedronGeometry(1,l),c,p,r,s,k)
}
export function oval(b,c,p,s,r=z,k='metal',d=10){
 return piece(b,new T.SphereGeometry(1,d,Math.max(5,d>>1)),c,p,r,s,k)
}
export function pipe(b,c,top,btm,h,p,s=[1,1,1],r=z,k='metal',n=12){
 return piece(b,new T.CylinderGeometry(top,btm,h,n),c,p,r,s,k)
}
export function ring(b,c,p,r,t,angle=z,s=[1,1,1],k='metal'){
 return piece(b,new T.TorusGeometry(r,t,5,24),c,p,angle,s,k)
}
export function link(b,c,start,end,wide,tail=wide,k='metal',n=8){
 const a=v(...start),e=v(...end),d=e.clone().sub(a)
 const m=pipe(b,c,tail,wide,d.length(),a.add(e).multiplyScalar(.5).toArray(),[1,1,1],z,k,n)
 m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return m
}
export function curve(b,c,pts,w,k='metal',samples=10){
 return piece(b,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),samples,w,6,false),c,z,z,[1,1,1],k)
}
export function extrude(b,c,points,thick,pos,rot=z,k='metal',edge=.008){
 const s=new T.Shape(points.map(a=>new T.Vector2(...a)))
 return piece(b,new T.ExtrudeGeometry(s,{depth:thick,bevelThickness:edge,bevelSize:edge,bevelSegments:1}),c,pos,rot,[1,1,1],k)
}
function part(p,x,y,h=0){return[p[0]+x,p[1]+y,p[2]+h]}
export function tip(b,c,A,B,C,r,k='metal'){link(b,c,A,B,r,r*.65,k);link(b,c,B,C,r*.69,.001,k)}
let loose=false
export function freezeParts(root,keep=null){
 if(loose)return {template:root}
 root.updateMatrixWorld(true)
 const bones=[],pieces=[],erase=[]
 root.traverse(o=>{
  if(o.isBone)bones.push(o)
  if(!o.isMesh)return
  erase.push(o)
  if(keep&&!keep(o))return
  const g=o.geometry;g.applyMatrix4(o.matrixWorld)
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  const m=g.attributes.position.count,c=col(o.userData.c),colors=new Float32Array(m*3),typ=new Float32Array(m),ind=new Uint16Array(m*4),weights=new Float32Array(m*4),bi=bones.indexOf(o.parent)
  // A part may bring its own paint, one tone to a point.
  const own=o.userData.tones;if(own)colors.set(own)
  for(let i=0;i<m;i++){if(!own){colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b}typ[i]=fabrics[o.userData.k];ind[i*4]=bi;weights[i*4]=1}
  if(root.userData.hero){
   // A guard's shield is the weapon. Preserve its relief, rose and gold rim.
   const parent=o.parent.name,guard=[1,11].includes(root.userData.hero)&&parent==='heldR'
   const dyedFace=[0x2a2827,0x25252a,0x574638,0xf3ebe2,0xf6efe6].includes(o.userData.c)
   const part=o.userData.kit??(held(o)?(guard&&!dyedFace?0:1):['chest','hips'].includes(parent)&&o.userData.k!=='skin'?2:0)
   const rim=held(o)&&(o.userData.c===whiteGold||o.userData.c===gilt||o.userData.k==='leather'||o.userData.k==='glow')
   g.setAttribute('kitPart',new T.BufferAttribute(new Uint8Array(m).fill(rim?0:part),1))
  }
  g.setAttribute('substance',new T.BufferAttribute(typ,1));g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setAttribute('skinIndex',new T.BufferAttribute(ind,4));g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  pieces.push(g)
 })
 erase.forEach(o=>o.removeFromParent())
 const g=mergeGeometries(pieces,false);pieces.forEach(x=>x.dispose())
 diffuseAccess(g)
 return {geo:g,template:root}
}
// Irregular overlapping lamellae, hems, straps and cloth folds. A ring
// specifies its own elliptical section. Local +Z is the front of a body.
export function latheShell(b,c,sections,k='metal',n=18,pleats=0,drop=0,shiftX=0,angle=0){
 const pos=[],uv=[],idx=[]
 for(let i=0;i<sections.length;i++){
  const [height,rx,rz=rx,z0=0,x0=0]=sections[i],v=i/(sections.length-1)
  for(let j=0;j<=n;j++){
   const u=j/n,a=PI*2*u,fold=1+pleats*Math.cos(a*8+v*.37)
   const point=drop*Math.pow(Math.abs(Math.cos(a)),6)*v
   pos.push(shiftX+x0+Math.sin(a)*rx*fold,height-point,z0+Math.cos(a)*rz*fold)
   uv.push(u,v)
   if(i&&j){
    const h=i*(n+1)+j
    idx.push(h-n-2,h-1,h,h,h-n-1,h-n-2)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return piece(b,g,c,z,[0,angle,0],[1,1,1],k)
}
function costume(h,b,hips,s,shoulder,fore,bulk){
 const [cloth,armor,trim,fire,hair,face]=palettes[h]
 const caster=h===4||h===5||h===7||h===8||h===10||h===13
 const archer=h===2||h===9,guard=h===1||h===11
 const large=h===1||h===6
 const dark=0x251c19
 if(s>0){
  // Long coats carry a split tabard that clears the stride.
  if(caster||h===6){
   const length=h===5||h===8||h===10||h===13?.7:h===4?.49:.41
   const hem=h===7?0xb39c77:cloth
   latheShell(hips,hem,[[.026,.19*bulk,.135],[-.14,.225*bulk,.166,-.018],[-length*.7,.294,.211,-.043],[-length,.344,.255,-.064]],'cloth',32,.058,.068)
   latheShell(hips,h===5?0xaca292:h===8?0xffffff:h===10?0xf3e3c8:trim,[[-length+.04,.346,.256,-.064],[-length+.025,.347,.256,-.064]],'metal',32,.06,.068)
   const sash=[[-.112,.035],[.131,.035],[.10,-length+.055],[.038,-length-.11],[-.104,-length+.005]]
   extrude(hips,h===5?0x94718a:h===7?0x78341c:h===4?0x204c47:h===8?0xbfe6ff:h===10?0x3aa9a6:0x253142,sash,.01,[0,0,.163],[-.116,.08,-.085],'cloth',.004)
  }else {
   latheShell(hips,armor,[[.033,.179*bulk,.136],[-.087,.222*bulk,.154],[-.196,.239*bulk,.177]],'metal',18,.027,.053)
   const flap=[[-.104,-.023],[.113,-.028],[.079,-.26],[-.036,-.407],[-.117,-.281]]
   extrude(hips,cloth,flap,.008,[.029,.05,.172],[-.183,-.15,-.045],'cloth',.005)
   curve(hips,trim,[[.105,0,.204],[.101,-.184,.226],[.035,-.319,.26]],.006)
  }
  if(archer){
   // Archery case and fletching silhouette above the left shoulder.
   link(b,raw,[-.075,.026,-.224],[-.312,.509,-.2],.074,.097,'leather')
   for(let j=0;j<6;j++){
    let x=-.304+j*.019,r=.68+.067*Math.sin(3*j)
    link(b,0xb19062,[x,.459,-.217],[x-.111,r,-.252],.007,.006)
    lozenge(b,trim,[x-.094,r-.031,-.244],[.016,.059,.012],[0,.07,.446],'cloth',0)
   }
  }
  if(h===7||archer||h===4){
   curve(b,0x62442b,[[-.21,.485,.116],[-.095,.365,.181],[.016,.264,.193],[.106,.143,.172],[.166,.064,.122]],.035,'leather')
   link(b,trim,[-.083,.381,.209],[.038,.254,.223],.009,.007)
   lozenge(hips,0x694939,[.208,-.044,.115],[.129,.108,.057],[.1,.46,.23],'leather',1)
   ring(hips,gilt,[.213,-.038,.167],.043,.009)
  }
 }
 if(caster){
  const sleeve=h===7?0xbdab8e:cloth
  latheShell(shoulder,sleeve,[[.043,.085,.089],[-.045,.127,.136],[-.151,.105,.119],[-.295,.119,.128]],'cloth',24,.069,.036)
  latheShell(fore,sleeve,[[.016,.085,.086],[-.127,.10,.097],[-.222,.121,.109]],'cloth',24,.05,.03)
  for(let j=0;j<2;j++)latheShell(fore,j?trim:armor,[[-.197+j*.037,.128,.115],[-.222+j*.037,.129,.114]],'metal',20,.03,.03)
 }
 if(h===3){
  // Fighter. Expose the shoulders and bias the silhouette toward the fists.
  oval(shoulder,face,[0,-.038,.005],[.113,.148,.129],[0,0,-s*.13],'skin',12)
  oval(shoulder,face,[.002,-.164,.015],[.10,.131,.11],[.136,0,0],'skin',12)
  for(let i=0;i<3;i++)pipe(shoulder,i===1?trim:0x253335,.106,.106,.019,[0,-.158+i*.022,0],[1,1,1.21],[-.08,0,.17*s],i===1?'metal':'leather')
  for(let j=0;j<5;j++){
   const x=(.057+.017*j)*s
   tip(fore,j===3?0x327d63:0x2b3940,[x,-.225,.06],[x+.063*s,-.081,.029],[x+.048*s,.094,-.03-j*.042],.038)
  }
  return
 }
 const span=(large?.175:h===2?.148:caster?.118:.137)*bulk
 const length=large?.187:.156
 for(let j=0;j<(caster?2:3);j++){
  const y=.122-j*.065,rad=span*(1-j*.116),x=.023*s
  const out=large?.062*s:.021*s
  const parts=[[y,.02,.04,-.01,x],[y-.039,.765*rad,length*.81,.005,x],[y-.092,rad,length,0,x+out*.21],[y-.135,rad*.98,length,0,x+out*.65]]
  latheShell(shoulder,caster&&h!==4?cloth:armor,parts,'metal',18,.035,.042)
  latheShell(shoulder,j===0?trim:darkgold,[[y-.116,rad*1.013,length*1.027,0,x+out*.49],[y-.132,rad*1.01,length*1.02,0,x+out*.65]],'metal',18,.017,.048)
 }
 if(large||h===2||h===11){
  for(let j=0;j<4;j++){
   const pts=[[.001,.089],[.089,.087],[.235,.149+.011*j],[.206,.061],[.132,.018],[.007,-.016]].map(([x,y])=>[x*s,y])
   extrude(shoulder,j===0&&h===1?trim:armor,pts,.013,[0,.016-j*.029,-.105+.044*j],[.1,-s*.31,0],'metal',.005)
   link(shoulder,trim,[.076*s,.083-j*.027,-.112+j*.047],[.235*s,.147-j*.024,-.036+j*.045],.009,.004)
  }
 }
 for(let j=0;j<4;j++)oval(shoulder,trim,[s*(.06+j*.033),.038-j*.009,.162-j*.021],[.013,.014,.01],z,'metal',7)
 if(h===6)for(let j=0;j<7;j++){
  const a=s*.188,z=-.161+.041*j
  tip(shoulder,j%2?0x384253:0x292738,[.024*s,.099,z],[a,.153,z-.051],[s*(.29+.054*Math.cos(j)),.203+.036*Math.sin(j),z-.234],.066)
 }
 if(h===8)for(let j=0;j<9;j++)oval(b,0xffffff,[Math.sin(j*.7-2.8)*.2,.49-Math.abs(j-4)*.006,Math.cos(j*.7-2.8)*.16],[.06,.045,.06],z,'pelt',8)
 if(h===4||h===5){
  for(let i=0;i<2;i++)curve(b,trim,[[s*.034,.498,.134],[s*.157,.43,.147],[s*.199,.421-i*.022,.073]],.009)
 }
}
function addHair(b,h){
 const base=palettes[h][4]
 if(h===4){
  for(let s of [-1,1]){
   curve(b,0x9c6c3b,[[0,.286,.104],[s*.078,.291,.07],[s*.113,.243,.11],[s*.161,.181,.043]],.006)
   tip(b,0x8c6741,[.1,.211,-.012],[.17,.316,-.114],[.13,.413,-.214],.027,'cloth')
  }
  return
 }
 const short=h===3,long=h===5||h===7||(h>=8&&h!==12)
 for(let j=0;j<23;j++){
  const a=j*2.4,s=Math.sin(a),q=Math.cos(a)
  const x=(j/23-.46)*.182
  const shade=j%4===0?0x332621:base
  if(short){
   const v=.255+.04*s
   tip(b,shade,[x,.192,.04*q],[x+.022*s,v,.065*q],[x+.047*s,v+.064,-.054+.117*q],.030,'hair')
  }else{
   const x0=h===2?.033:-.04
   const edge=j<13?-.082:.082
   const tilt=long?.036:.055
   const path=[[x0,.238,.027*q],[x*1.26,.299+s*.013,.037*q],[x*1.22+tilt,.249+.026*s,edge],[x*1.23+.02,.165+q*.041,edge*1.27]]
   if(h===1||h===6)path[3][1]+=.055
   for(let i=0;i<3;i++)link(b,shade,path[i],path[i+1],.035-i*.008,.031-i*.012,'hair',7)
  }
 }
 if(h===5)oval(b,base,[0,.117,-.174],[.116,.105,.112],z,'hair',13)
 if(h===8){
  // Shoulder-length waves and see-through bangs.
  for(let s of [-1,1])for(let i=0;i<5;i++){
   const depth=-.12+i*.04
   curve(b,i%2?0x47291c:base,[[.1*s,.21,depth],[.15*s,.12,depth-.01],[.13*s,.04,depth+.02],[.16*s,-.04,depth-.04]],.026,'hair')
  }
  for(let i=0;i<5;i++){const x=(i-2)*.035;curve(b,base,[[x,.25,.11],[x*1.1,.21,.14],[x*1.2,.17,.142]],.012,'hair')}
  lozenge(b,0xe8f6ff,[.105,.235,.07],[.02,.02,.012],z,'glow')
 }
 if(h===9||h===11)for(let s of [-1,1])for(let i=0;i<6;i++){
  // Long hair down the back: straight for 黎晓, waved for 顾山茶.
  const depth=-.14+i*.035,w=h===11?.03:0
  curve(b,i%2?(h===9?0x120c08:0x5e2414):base,[[.1*s,.21,depth],[.15*s+w,.1,depth-.02],[.14*s-w,-.02,depth-.03],[.16*s+w,-.15,depth-.08],[.13*s,-.26,depth-.12]],.025,'hair')
 }
 if(h===13){
  ring(b,0xe2ebff,[0,.24,0],.158,.014,[1.57,0,0])
  for(const s of [-1,1]){
   for(let j=0;j<3;j++)link(b,base,[s*(.02+.034*j),.265,.114],[s*(.024+.034*j),.157,.145],.024,.011,'hair')
   lozenge(b,0xe2ebff,[.066*s,.318,.089],[.043,.09,.024],[0,0,-s*.76],'metal')
   link(b,0xe2ebff,[.167*s,.245,0],[.167*s,.037,0],.007)
   oval(b,0x69ffe8,[.167*s,.031,0],[.022,.032,.022],z,'glow',6)
  }
 }
 if(h===11)lozenge(b,0xffd0d8,[.11,.24,.07],[.022,.014,.012],z,'glow')
 if(h===10){
  // Hair pinned up into a high bun, a few loose strands and a starfish pin.
  oval(b,base,[0,.29,-.1],[.085,.08,.085],z,'hair',12)
  ring(b,0xf5ead9,[0,.27,-.06],.06,.008,[.9,0,0])
  for(const s of [-1,1])curve(b,base,[[.1*s,.2,.08],[.12*s,.12,.09],[.11*s,.05,.07]],.01,'hair')
  lozenge(b,0xff9f80,[-.07,.3,-.04],[.024,.024,.012],z,'glow')
 }
 if(h===7)for(let s of [-1,1])for(let i=0;i<6;i++){
  const depth=-.139+i*.033
  curve(b,i%2?0x2a211f:base,[[.107*s,.205,depth],[.152*s,.11,depth-.02],[.135*s,.031,depth],[.172*s,-.074,depth-.094],[.145*s,-.146,depth-.13]],.024,'hair')
 }
}


function head(b,h){
 const [cloth,armor,trim,fire,hair,face]=palettes[h],female=h==4||h==5||(h>=8&&h!==12)
 oval(b,face,[0,.10,.022],[.113,.141,.122],z,'skin',16)
 oval(b,hair,[0,.156,-.012],[.134,.138,.139],[.16,0,0],'hair',14)
 oval(b,hair,[0,.086,-.078],[.121,.117,.085],z,'hair')
 if(h===4){
  oval(b,0x533521,[0,.205,0],[.164,.116,.161],z,'leather')
  oval(b,0x4c2c19,[0,.171,.071],[.152,.018,.146],[.145,0,0])
  ring(b,trim,[0,.184,.019],.147,.008,[half+.04,0,0])
  curve(b,trim,[[0,.18,.165],[.015,.26,.128],[0,.32,0]],.005)
  lozenge(b,fire,[.062,.198,.159],[.023,.023,.015],z,'glow')
 }
 addHair(b,h)
 for(const s of [-1,1]){
  oval(b,face,[.105*s,.094,.01],[.021,.036,.022],z,'skin',7)
  oval(b,0x231c1c,[.049*s,.108,.136],[.018,.009,.009],z,'hair',6)
  link(b,hair,[.019*s,.126,.138],[.071*s,.137,.119],.008,.005,'hair')
  if([1,2,5].includes(h)){ring(b,h===5?0x251b19:0x796142,[s*.052,.109,.141],.04,.005,[0,.15*s,0],[1.12,.81,1]);link(b,darkgold,[s*.092,.11,.126],[s*.118,.118,.012],.005)}
  if(female||h===7){
   for(let i=0;i<4;i++)oval(b,hair,[s*(.091+.017*i),.10-.05*i,-.067+.04*Math.sin(i)],[.044,.115+.025*i,.072],[.28,.2,i*.05*s],'hair')
  }
 }
 if([1,2,5].includes(h))link(b,black,[-.015,.11,.143],[.015,.11,.143],.006)
 lozenge(b,face,[0,.083,.142],[.018,.033,.022],z,'skin',1)
 link(b,0x863f39,[-.021,.047,.128],[.021,.047,.128],.005,.004,'skin')
}
// Shared profiles for each hand. The same bones as the original halberd
// and shield keep weapon trails and grip poses in combat unchanged.
function polearm(grip,id){
 const blue=id%2===1,edge=blue?0xc6ced8:0xe6bb6c,core=blue?0x33282a:0x6b1f18,light=0xffa040
 link(grip,core,[0,-.7,0],[0,1.16,0],.029,.026)
 for(const y of [-.66,-.13,.13,.52,.93])pipe(grip,gilt,.038,.038,.052,[0,y,0])
 const head=bone(grip,'halberdHead',0,1.14,0)
 head.scale.setScalar(1.45)
 if(id>=3){
  // Bright split edges around a dark fuller. Keep the original head bone.
  for(const side of [-1,1]){
   const x=side*(blue?.18:.14)
   const points=blue?[[0,.02],[x,.095],[x*1.22,.29],[x*.55,.21],[0,.51]]:
    [[0,.02],[x*.68,.12],[x*1.6,.06],[x,.28],[x*.42,.29],[0,.53]]
   extrude(head,edge,points,.026,[0,0,-.013])
   tip(head,core,[0,0,.032],[x*.42,.17,.032],[0,.4,.032],.03)
  }
  link(head,gilt,[0,-.06,0],[0,.23,0],.042,.019)
  lozenge(head,light,[0,.11,.047],[.032,.062,.026],z,'glow')
  return
 }
 const blade=blue?[[0,-.07],[.045,.06],[.16,.18],[.19,.38],[.11,.55],[.07,.37],[-.075,.16],[-.08,.08]]:
  [[0,-.06],[.105,.12],[.042,.24],[0,.57],[-.042,.24],[-.105,.12]]
 extrude(head,edge,blade,.034,[0,0,-.017])
 for(const s of [-1,1]){
  if(blue)curve(head,core,[[0,0,s*.034],[.014,.16,s*.034],[.117,.31,s*.034],[.111,.44,s*.034]],.016)
  else{
   extrude(head,gilt,[[0,.05],[s*.2,.27],[s*.17,.11],[s*.06,0]],.025,[0,0,-.012])
   tip(head,edge,[0,.02,0],[s*.12,.01,0],[s*.18,-.06,0],.026)
  }
  lozenge(head,light,[0,.088,s*.043],[.034,.073,.022],z,'glow',1)
 }
 pipe(head,gilt,.052,.033,.09,[0,-.02,0])
 for(let i=0;i<4;i++)curve(head,core,[[0,0,0],[-.05,.01,.012*i],[-.09-i*.022,-.17-i*.026,0]],.015,'cloth')
}
/** A rod that swells and thins along its way; `r` gives the radius at 0..1. */
function taper(b,c,pts,r,k='metal',n=18){
 const path=new T.CatmullRomCurve3(pts.map(p=>v(...p))),g=new T.TubeGeometry(path,n,1,8),a=g.attributes.position,q=v()
 for(let i=0;i<=n;i++){
  path.getPointAt(i/n,q);const w=r(i/n)
  for(let j=0;j<=8;j++){const m=i*9+j;a.setXYZ(m,q.x+(a.getX(m)-q.x)*w,q.y+(a.getY(m)-q.y)*w,q.z+(a.getZ(m)-q.z)*w)}
 }
 return piece(b,g,c,z,z,[1,1,1],k)
}
/** One cupped petal, dark at the heart, with a gold hem. */
function petal(b,turn,len,wide,lift,z0,[deep,bright]){
 const pos=[],uv=[],idx=[],tones=[],across=[-1,-.91,-.5,0,.5,.91,1],along=[0,.2,.4,.6,.78,.945,1],n=6,m=6,A=col(deep),B=col(bright),gold=col(0xd9ac62),c=new T.Color()
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
  const t=along[i],u=across[j],x=u*wide*Math.pow(Math.sin(Math.min(1,t*.86+.07)*PI),.62),y=len*(t-.07*t*u*u+(t>.99?.05*(1-Math.abs(u)):0))
  pos.push(x*Math.cos(turn)+y*Math.sin(turn),(y*Math.cos(turn)-x*Math.sin(turn))*1.16,z0+lift*t*t+.03*u*u*(1-t*.5)-.014*(1-Math.abs(u)))
  uv.push(j/n,t);c.copy(A).lerp(B,t*.85+.15*u*u);if(i===m||j%n===0&&t>.3)c.copy(gold)
  tones.push(c.r,c.g,c.b)
  if(i&&j){const q=i*(n+1)+j;idx.push(q-n-2,q-1,q,q,q-n-1,q-n-2)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx.map((_,i)=>idx[i%3===1?i+1:i%3===2?i-1:i]));g.computeVertexNormals()
 piece(b,g,bright,z,z,[1,1,1],'cloth').userData.tones=tones
}
// The shield 顾山茶 carries on her portrait: one open camellia, gold at every hem.
function blossom(b,ember,style){
 const gold=0xd9ac62,n=6
 piece(b,new T.CylinderGeometry(.3,.27,.045,20),0x7a1a26,[0,0,-.03],[PI/2,0,0],[1,1,1.16],'metal')
 for(let i=0;i<n;i++)petal(b,(i+.5)*TAU/n,.43,.215,.02,.0,[0x7d1322,0xc4303c])
 for(let i=0;i<5;i++)petal(b,i*TAU/5,.29,.155,.045,.045,[0x8f1828,0xd2424a])
 for(let i=0;i<4;i++)petal(b,(i+.4)*TAU/4,.16,.095,.06,.085,[0x9c1f2d,0xde5d5f])
 oval(b,gold,[0,0,.115],[.05,.058,.035],z,'metal',12);oval(b,ember,[0,0,.143],[.02,.023,.012],z,'glow',8)
 for(let i=0;i<9;i++){const a=i*TAU/9;oval(b,0xf2d48c,[.06*Math.sin(a),.069*Math.cos(a),.12],[.012,.012,.012],z,'metal',6)}
 if(style>=3)for(let i=0;i<n;i++){const a=i*TAU/n,x=Math.sin(a),y=Math.cos(a)*1.16;tip(b,gold,[.32*x,.32*y,-.01],[.4*x,.4*y,.0],[.49*x,.49*y,.02],.026)}
}
// 龙骁's: a gold dragon coiled up the face of a dark iron tower shield.
function dragon(b,ember){
 const gold=0xd8a24c,pale=0xf0cd84
 taper(b,gold,[[.02,-.4,.05],[.13,-.31,.075],[.13,-.19,.09],[-.03,-.12,.1],[-.15,-.02,.1],[-.13,.11,.1],[.02,.14,.11],[.1,.2,.135]],t=>.012+.036*Math.sin(Math.min(1,t*1.12)*PI*.62),'metal',28)
 for(let i=0;i<9;i++){const a=[[.17,-.33],[.185,-.24],[.12,-.115],[0,-.07],[-.12,.06],[-.19,-.03],[-.2,.08],[-.1,.19],[0,.2]][i];tip(b,pale,[a[0]*.86,a[1]*.94,.1],[a[0]*.98,a[1],.115],[a[0]*1.12,a[1]*1.04+.02,.11],.013)}
 // Head turned to the viewer's side: brow, muzzle, jaw, horns and mane.
 oval(b,gold,[.115,.225,.155],[.06,.055,.05],[0,0,-.5],'metal',12)
 oval(b,gold,[.055,.262,.18],[.058,.033,.036],[0,0,-.55],'metal',10);oval(b,0x8f5e28,[.066,.225,.17],[.045,.016,.026],[0,0,-.35],'metal',8)
 for(const q of [.015,-.02]){tip(b,pale,[.13,.26,.17+q],[.2,.33,.15+q],[.205,.42,.13+q],.018);tip(b,gold,[.15,.215,.15+q],[.215,.225,.13+q],[.25,.27+q*2,.11],.017)}
 oval(b,ember,[.095,.255,.2],[.012,.01,.01],z,'glow',8)
 curve(b,pale,[[.03,.27,.2],[-.05,.3,.17],[-.1,.27,.14]],.006,'metal',8)
 for(const [x,y,d] of [[.12,-.2,1],[-.15,.0,-1]])for(const e of [-.045,0,.045])tip(b,gold,[x,y,.1],[x+d*.05,y+e*.8-.02,.13],[x+d*.07,y+e*1.5-.055,.1],.013)
}
// 柳行歌's lyre on the portrait: a gold phoenix whose neck carries the strings.
function phoenix(b,ember,style){
 const gold=0xd9a955,pale=0xf3d592,wood=0x5a2c1c
 taper(b,gold,[[-.27,.21,0],[-.17,.08,.01],[-.02,.01,.015],[.13,.06,.01],[.23,.2,0],[.255,.38,0],[.2,.54,0],[.09,.63,0],[-.01,.62,.01]],t=>.014+.05*Math.sin(PI*Math.pow(t,.72))*(1-.35*t),'metal',30)
 taper(b,wood,[[-.18,.1,.045],[-.02,.035,.058],[.12,.08,.045]],t=>.006+.017*Math.sin(PI*t),'leather',10)
 oval(b,gold,[-.015,.622,.005],[.046,.037,.034],[0,0,.25],'metal',12)
 tip(b,0x8f5e28,[-.045,.615,.01],[-.085,.592,.012],[-.105,.55,.012],.018)
 for(const q of [-1,1])oval(b,ember,[-.022,.632,.034*q],[.009,.009,.006],z,'glow',8)
 for(const [x,y,u,w] of [[.0,.65,.05,.75],[.03,.655,.11,.75],[.06,.65,.17,.72]])tip(b,pale,[x,y,0],[(x+u)/2,(y+w)/2+.012,0],[u,w,0],.011)
 for(let i=0;i<8;i++){const a=-.55+i*.34,x=.03+.235*Math.cos(a),y=.33+.27*Math.sin(a),l=(style>2?.14:.105)*(1-.05*i);tip(b,i%2?pale:gold,[x,y,0],[x+l*.55*Math.cos(a-.5),y+l*.55*Math.sin(a-.5),.01],[x+l*1.15*Math.cos(a-.85),y+l*1.15*Math.sin(a-.85),0],.024)}
 for(const [x,y] of [[-.27,.21],[-.23,.15]])tip(b,pale,[x,y,0],[x-.06,y+.05,0],[x-.075,y+.13,0],.017)
 for(let i=0;i<8;i++){const t=i/7;link(b,ember,[-.17+.28*t,.09-.05*Math.sin(PI*t),.03],[.02+.18*t,.6-.13*t*t,.012],.0028,.0028,'glow')}
}
function shield(b,trim,ember,rose=false,fine=false,style=0){
 if(rose&&fine)return blossom(b,ember,style)
 const pos=(b,x,y,z0)=>[x,y,z0]
 const pts=style===3?[[0,.53],[.13,.37],[.32,.42],[.29,.06],[.17,-.31],[0,-.56],[-.17,-.31],[-.29,.06],[-.32,.42],[-.13,.37]]:
  style===4?[[0,.43],[.24,.36],[.36,.14],[.31,-.17],[.19,-.31],[0,-.44],[-.19,-.31],[-.31,-.17],[-.36,.14],[-.24,.36]]:
  style===1?[[0,.49],[.30,.37],[.295,.16],[.21,-.23],[0,-.59],[-.21,-.23],[-.295,.16],[-.30,.37]]:
  style===2?Array.from({length:20},(_,j)=>[.349*Math.sin(j*PI/10),.436*Math.cos(j*PI/10)]):
  [[0,.48],[.092,.388],[.275,.338],[.25,.047],[.16,-.244],[0,-.51],[-.16,-.244],[-.25,.047],[-.275,.338],[-.092,.388]]
 extrude(b,rose?0xd69a86:0x574638,pts,.047,[0,0,-.045])
 for(const [s,c,k] of (rose?[[.97,0xd69a86,.009],[.9,0xf6efe6,.033],[.75,0xb0283e,.05],[.62,0xf6efe6,.067]]:[[.97,trim,.009],[.9,0x2a2827,.033],[.75,0x60241d,.05],[.62,0x25252a,.067]]))extrude(b,c,pts.map(([x,y])=>[x*s,y*s]),.012,[0,0,k])
 if(style>=3){
  for(const s of [-1,1]){
   const x=s*(style===3?.245:.30)
   curve(b,whiteGold,[[0,-.35,.086],[x*.81,-.08,.09],[x,.18,.064],[x*.6,.28,.061]],.012)
   for(let j=0;j<3;j++)link(b,gilt,[x*.82,.18-j*.06,.09],[x*.55,.11-j*.06,.1],.019,.009)
   if(style===3)tip(b,trim,[x*.95,.23,.055],[x*1.2,.34,.054],[x*1.4,.48,.04],.029)
  }
  if(style===4)ring(b,gilt,[0,0,.079],.257,.017,z,[1,1.05,1])
 }
 if(fine){dragon(b,ember);return}
 for(const s of [-1,1]){
  for(let i=0;i<4;i++)tip(b,trim,[0,-.1+.04*i,.10],[s*(.12+i*.014),-.033+.085*i,.13],[s*(.143+.025*i),.104+.103*i,.11],.023)
  for(let j=0;j<7;j++)oval(b,whiteGold,[s*(.228-.012*j),.317-j*.076,.045],[.010,.012,.013],z,'metal',6)
  tip(b,gilt,[.055*s,.085,.175],[s*.119,.19,.177],[s*.096,.34,.11],.028)
 }
 lozenge(b,trim,[0,.03,.14],[.090,.149,.075],z,'metal',1)
 lozenge(b,ember,[0,.032,.211],[.043,.084,.024],z,'glow')
 link(b,gilt,[0,-.415,.065],[0,.31,.104],.004,.014)
}
/** Longge's fangtian halberd: a long lacquered shaft along +y from the grip,
 * a spear point flanked by two crescent blades, and a red tassel under the head.
 * The head hangs from its own bone so it can be drawn a little larger than
 * life and still read from the high camera. */
function halberd(b,trim,fire){
 const lacquer=0x5a1d18,tassel=0xb3221d
 link(b,lacquer,[0,-.66,0],[0,1.16,0],.027,.024,'leather')
 pipe(b,0x2a1a12,.032,.032,.22,[0,.02,0],[1,1,1],z,'leather',8)
 for(const y of [-.12,.16,.6])pipe(b,trim,.033,.033,.028,[0,y,0],[1,1,1],z,'metal',10)
 tip(b,gilt,[0,-.66,0],[0,-.7,0],[0,-.76,0],.028)
 const h=bone(b,'halberdHead',0,1.14,0);h.scale.setScalar(1.45)
 // Red tassel hanging from the collar under the head.
 pipe(h,tassel,.02,.068,.15,[0,-.01,0],[1,1,1],z,'cloth',12)
 for(let i=0;i<8;i++){const a=i*PI/4;curve(h,tassel,[[0,.06,0],[.05*Math.cos(a),-.02,.05*Math.sin(a)],[.076*Math.cos(a),-.12+.02*(i%2),.076*Math.sin(a)]],.012,'cloth',6)}
 pipe(h,trim,.032,.026,.07,[0,.1,0],[1,1,1],z,'metal',10)
 lozenge(h,fire,[0,.16,.022],[.024,.032,.014],z,'glow')
 // Spear point.
 extrude(h,silver,[[0,0],[.045,.07],[.04,.2],[0,.36],[-.04,.2],[-.045,.07]],.016,[0,.13,-.008])
 link(h,trim,[0,.13,0],[0,.36,0],.007,.003)
 // Crescent blades, their edges facing out and their horns curling back.
 for(const sd of [-1,1]){
  const pts=[]
  for(let i=0;i<=12;i++){const a=(-75+150*i/12)*PI/180;pts.push([sd*(.035+.13*Math.cos(a)),.13*Math.sin(a)])}
  for(let i=12;i>=0;i--){const a=(-62+124*i/12)*PI/180;pts.push([sd*(-.005+.1*Math.cos(a)),.095*Math.sin(a)])}
  extrude(h,silver,pts,.014,[0,.2,-.007])
  link(h,trim,[0,.2,0],[sd*.07,.2,0],.013,.013)
  oval(h,gilt,[sd*.035,.2,0],[.022,.022,.022],z,'metal',6)
 }
}
/** 顾山茶's slim arming sword: rose-gold guard, a long narrow blade. */
function sword(b,trim,fire){
 link(b,0x5a2a24,[0,-.12,0],[0,.08,0],.018,.016,'leather')
 oval(b,trim,[0,-.13,0],[.026,.026,.026],z,'metal',6)
 extrude(b,trim,[[-.09,0],[.09,0],[.07,.025],[-.07,.025]],.03,[0,.08,-.015])
 extrude(b,silver,[[-.022,0],[.022,0],[.016,.62],[0,.7],[-.016,.62]],.01,[0,.1,-.005])
 link(b,fire,[0,.12,.006],[0,.55,.006],.003,.002,'glow')
}
// These ornaments are fused into the held mesh at bind time. They add no
// bones, so alternate weapons can share the painted body's skin indices.
function inlay(b,h,t,g,style){
 const swept=style%2===1
 if(style>=3&&h===3){
  // A plate behind each row of knuckles and a contrasting wrist socket.
  extrude(b,steel,[[-.117,.025],[.117,.025],[.142,-.08],[0,-.155],[-.142,-.08]],.04,[0,0,.055])
  for(const s of [-1,1]){
   tip(b,whiteGold,[s*.117,.028,.09],[s*.126,-.061,.104],[0,-.15,.108],.015)
   if(swept)for(const dx of [.034,.10])
    tip(b,t,[dx*s,-.08,.095],[dx*s,-.11,.202],[dx*s,-.23,.30-dx*.62],.033)
   else tip(b,t,[s*.09,0,.06],[s*.164,.045,.04],[s*.149,.167,0],.035)
  }
  lozenge(b,g,[0,-.06,.11],[.049,.063,.027],z,'glow')
  return
 }
 if(style>=3&&h===7){
  // Resonator, curled horns and string pins.
  extrude(b,raw,[[-.16,.166],[0,.022],[.16,.166],[.11,.234],[0,.193],[-.11,.234]],.057,[0,0,-.04])
  for(const s of [-1,1]){
   const x=s*(swept?.32:.27)
   curve(b,t,[[0,.07,0],[x*.79,.21,0],[x,.51,0],[x*.63,.66,0],[x*.58,swept?.705:.58,0]],.031)
   curve(b,whiteGold,[[0,.06,.034],[x*.64,.23,.035],[x*.79,.46,.034],[x*.51,.61,.034]],.009)
   lozenge(b,g,[x,.51,.02],[.031,.061,.022],z,'glow')
  }
  for(let j=-3;j<=3;j++)oval(b,whiteGold,[.044*j,.505+.004*j*j,.032],[.012,.019,.014],z,'metal',6)
  return
 }
 if(h===3){
  // Knuckle guard or a pair of recurved talons.
  if(swept)for(const s of [-1,1])tip(b,t,[s*.046,-.06,.045],[s*.075,-.105,.155],[s*.054,-.19,.245],.027)
  else{
   ring(b,t,[0,-.07,.094],.085,.017,z,[1.36,.84,1])
   lozenge(b,g,[0,-.07,.1],[.092,.046,.052],z,'glow')
  }
 }else if(h===7){
  for(const s of [-1,1]){
   if(swept)tip(b,t,[s*.17,.45,0],[s*.29,.55,0],[s*.23,.73,0],.033)
   else curve(b,t,[[s*.135,.53,0],[s*.094,.639,0],[0,.69,0]],.021)
  }
  if(!swept)lozenge(b,g,[0,.68,0],[.054,.099,.04],z,'glow')
 }else if(h===12){
  for(const s of [-1,1])tip(b,t,[0,.15,0],[s*.144,.16,0],[s*.222,swept?.32:.06,0],.027)
  if(!swept)extrude(b,steel,[[-.048,.41],[-.13,.64],[-.118,.86],[.005,.74]],.024,[0,0,-.012])
 }else if(h===4||h===8||h===10||h===13){
  // Frame the existing conch, shell, snowflake or butterfly bell.
  const scale=h===13?.6:1,y=h===13?.242:.692,r=.31*scale
  if(swept){
   for(const s of [-1,1])tip(b,t,[0,y-r,0],[s*r,y-.06*scale,-.036],[s*.25*scale,y+r,-.056],.029*scale)
  }else{
   ring(b,t,[0,y,-.05],r,.014*scale,[.15,.24,0])
   for(const s of [-1,1])lozenge(b,g,[s*r,y,-.05],[.034*scale,.078*scale,.034*scale],z,'glow')
  }
 }
}
function trinket(b,h,t,g,fine=false,style=0){
 if(h===7&&fine)return phoenix(b,g,style)
 if(style)inlay(b,h,t,g,style)
 if(h===8&&fine){
  // 温雪: a silver rod under a burst of ice, after her portrait.
  link(b,0xc9d6ea,[0,-.78,0],[0,.5,0],.014,.019);tip(b,0x9fd8ff,[0,-.76,0],[0,-.83,0],[0,-.92,0],.022,'glow')
  for(const y of [-.7,-.16,.14,.36,.5])pipe(b,0x8fa3c4,.025,.025,.022,[0,y,0],[1,1,1],z,'metal',10)
  for(const s of [0,PI])curve(b,0xe6eefb,Array.from({length:9},(_,i)=>[.034*Math.cos(s+i*.95),.3+i*.036,.034*Math.sin(s+i*.95)]),.007,'metal',18)
  const ice=(a,len,wide,c,k,y=.66)=>{
   const m=piece(b,new T.OctahedronGeometry(1,0),c,[Math.sin(a)*len*.5,y+Math.cos(a)*len*.5,0],[0,0,-a],[wide,len*.55,wide*.8],k);return m
  }
  ice(0,.38,.055,0x4f9fe8,'glow')
  for(const [a,l] of [[.85,.27],[-.85,.27],[1.65,.22],[-1.65,.22],[2.5,.16],[-2.5,.16]])ice(a,l,.038,l>.25?0x3f86d8:0x6fb4ee,'glow')
  for(const s of [-1,1])lozenge(b,0x9fdcff,[0,.66,s*.03],[.045,.07,.04],z,'glow')
  return
 }
 if(h===10&&fine){
  // 苏音: a silver rod held in coral, with a pearl conch lying across the top.
  const pearl=0xf3e8ee,rose=0xe9b4cf,sea=0x7fd6d2
  link(b,0xd5dcea,[0,-.80,0],[0,.46,0],.013,.018);tip(b,0xd5dcea,[0,-.78,0],[0,-.86,0],[0,-.93,0],.018)
  for(const y of [-.72,-.15,.13,.4])pipe(b,t,.024,.024,.02,[0,y,0],[1,1,1],z,'metal',10)
  curve(b,sea,Array.from({length:11},(_,i)=>[.026*Math.cos(i*1.1),.12+i*.03,.026*Math.sin(i*1.1)]),.007,'cloth',20)
  // Coral branches cup the shell.
  for(const [x,y,q] of [[-.13,.68,.03],[-.075,.62,-.05],[.12,.6,.04],[.07,.57,-.05]]){
   curve(b,t,[[0,.42,0],[x*.7,.47,q*.6],[x,y,q]],.012)
   for(const e of [.35,-.5])link(b,t,[x*.82,.44+(y-.42)*.55,q*.8],[x*(1.25+e*.3),.5+(y-.42)*.62+e*.05,q],.007,.004)
  }
  // Whorls grow from the tip to the mouth, each ring a little wider.
  for(let i=0;i<9;i++){
   const e=i/8,x=-.19+.31*e,y=.56+.15*e+.02*Math.sin(e*3),r=.018+.088*Math.pow(e,1.25)
   oval(b,i%2?rose:pearl,[x,y,0],[.034+.02*e,r,r*.92],[0,0,.42],'cloth',14)
   if(i>3)for(const a of [0,.8,-.8])tip(b,pearl,[x,y+r*.8*Math.cos(a),r*.8*Math.sin(a)],[x-.01,y+r*1.12*Math.cos(a),r*1.1*Math.sin(a)],[x-.03,y+r*1.4*Math.cos(a),r*1.3*Math.sin(a)],.014,'cloth')
  }
  oval(b,g,[.155,.715,0],[.022,.07,.062],[0,0,.42],'glow',14)
  curve(b,pearl,[[.13,.80,.02],[.19,.76,.045],[.2,.68,.04],[.15,.63,.02]],.013,'cloth',10)
  for(const [x,y,q] of [[.03,.44,.03],[-.03,.41,.025],[.015,.37,-.03]])oval(b,0xffffff,[x,y,q],[.018,.018,.018],z,'metal',8)
  return
 }
 if(h===12&&fine){
  // 裴燃: a broad Miao sabre. Dark wrapped grip, bronze guard, red tassel.
  const bronze=0xa98a58,wood=0x3a2018,red=0xb3261f
  link(b,wood,[0,-.2,0],[0,.13,0],.021,.024,'leather')
  for(const y of [-.15,-.09,.05,.1])pipe(b,bronze,.026,.026,.012,[0,y,0],[1,1,1],z,'metal',8)
  oval(b,bronze,[0,-.225,0],[.034,.03,.034],z,'metal',8)
  for(const [x,y] of [[0,-.33],[.02,-.31],[-.02,-.31]])link(b,red,[x*.4,-.24,0],[x,y-.06,.004],.012,.02,'cloth')
  pipe(b,bronze,.02,.026,.03,[0,-.262,0],[1,1,1],z,'metal',8)
  // A cupped guard whose ends turn towards the blade.
  extrude(b,bronze,[[-.105,.13],[-.07,.115],[.07,.115],[.105,.13],[.125,.185],[.085,.165],[-.085,.165],[-.125,.185]],.05,[0,0,-.025])
  lozenge(b,g,[0,.142,.03],[.022,.03,.012],z,'glow')
  // Narrow at the guard, broadest near the end, the back clipped to a point.
  extrude(b,0xc9ced8,[[-.04,.16],[.045,.16],[.055,.42],[.082,.72],[.108,.93],[.098,1.06],[.045,1.2],[-.004,1.02],[-.036,.86],[-.042,.5]],.02,[0,0,-.01])
  extrude(b,0x6c727e,[[-.034,.17],[.004,.17],[.01,.5],[.022,.84],[-.014,.9],[-.028,.84],[-.034,.5]],.028,[0,0,-.014])
  curve(b,g,[[.012,.2,.016],[.018,.5,.016],[.036,.8,.016],[.052,.98,.014]],.0055,'glow')
  curve(b,g,[[.012,.2,-.016],[.018,.5,-.016],[.036,.8,-.016],[.052,.98,-.014]],.0055,'glow')
  return
 }
 if(h===4&&fine){
  // 沈汐: a gilded sceptre, a scallop between coral branches inside a ring.
  const gold=0xc9a25a,coral=0xe58d86,pearl=0xf4ebe6,sea=0x8fd8e6
  link(b,0xa9834a,[0,-.80,0],[0,.5,0],.014,.021);tip(b,gold,[0,-.78,0],[0,-.86,0],[0,-.93,0],.02)
  for(const y of [-.7,-.16,.12,.34,.49])pipe(b,gold,.028,.028,.022,[0,y,0],[1,1,1],z,'metal',10)
  for(const s of [0,PI])curve(b,gold,Array.from({length:9},(_,i)=>[.032*Math.cos(s+i*.9),.14+i*.042,.032*Math.sin(s+i*.9)]),.0065,'metal',18)
  // A solid ring first: from the high camera it is what tells the staff apart.
  ring(b,gold,[0,.75,-.012],.185,.021,z,[1,1,1],'cloth');ring(b,0xf0d08c,[0,.75,-.012],.147,.008,z,[1,1,1],'cloth')
  for(let i=0;i<8;i++){const a=i*PI/4+.2;tip(b,gold,[.18*Math.cos(a),.75+.18*Math.sin(a),-.012],[.205*Math.cos(a),.75+.205*Math.sin(a),-.012],[.235*Math.cos(a),.75+.235*Math.sin(a),-.012],.014,'cloth')}
  // Coral grows up past the ring on both sides.
  for(const [x,y,q] of [[-.21,.86,.03],[-.13,.99,-.03],[.15,.97,.03],[.22,.82,-.03]]){
   curve(b,coral,[[0,.5,0],[x*.95,.62,q],[x,y,q]],.021,'cloth')
   for(const e of [.45,.7,-.4])link(b,coral,[x*.9,.64+(y-.64)*(.35+Math.abs(e)*.5),q],[x*(.9+e*.5)+.02*Math.sign(e),.64+(y-.64)*(.6+Math.abs(e)*.55),q+.02],.011,.005,'cloth')
  }
  // The scallop: ribs fan out from its foot, pearl over them.
  for(let i=-4;i<=4;i++){const a=i*.27;tip(b,i%2?pearl:0xf0c9b2,[0,.64,.035],[.095*Math.sin(a),.64+.11*Math.cos(a),.055],[.135*Math.sin(a),.64+.165*Math.cos(a),.035],.031,'cloth')}
  oval(b,g,[0,.65,.075],[.042,.042,.036],z,'glow',12)
  for(const [x,y,r] of [[.055,.565,.026],[-.05,.555,.021]])oval(b,sea,[x,y,.03],[r,r,r],z,'glow',10)
  return
 }
 if(h===12){
  link(b,t,[0,-.19,0],[0,.15,0],.024,.026)
  link(b,t,[-.14,.105,0],[.14,.105,0],.026)
  extrude(b,steel,[[-.046,.13],[.054,.13],[.069,.67],[.154,1.04],[-.016,.84],[-.06,.52]],.022,[0,0,-.011])
  curve(b,g,[[-.044,.13,.014],[-.044,.53,.014],[0,.83,.014],[.154,1.04,.014]],.013,'glow')
  return
 }
 if(h===13){
  link(b,t,[0,-.14,0],[0,.16,0],.015)
  ring(b,t,[0,.23,0],.089,.015,z)
  pipe(b,t,.047,.123,.155,[0,-.173,0],[1,1,1])
  oval(b,g,[0,-.265,0],[.042,.054,.042],z,'glow',8)
  return
 }
 if(h===1||h===11){
  shield(b,t,g,h===11,fine,style);return
 }
 if(h===2||h===9){
  for(const s of [-1,1]){
   // Both profiles pass through the nocks used by drawBow's two-arm solve.
   const path=style===3?[[0,.01*s,.02],[0,.24*s,.14],[0,.49*s,.021],[0,.68*s,-.307],[0,.92*s,-.235]]:
    style===4?[[0,.01*s,.02],[0,.22*s,-.105],[0,.53*s,.06],[0,.68*s,-.307],[0,.795*s,-.424]]:
    style===1?[[0,.01*s,.02],[0,.24*s,.119],[0,.47*s,.06],[0,.68*s,-.307],[0,.885*s,-.20]]:
    style===2?[[0,.01*s,.02],[0,.22*s,-.115],[0,.42*s,-.045],[0,.68*s,-.307],[0,.745*s,-.37]]:
    [[0,.01*s,.02],[0,.28*s,.03],[0,.55*s,-.119],[0,.68*s,-.307],[0,.80*s,-.268]]
   if(fine){
    // Ivory limbs, gold spine and nocks: slim enough for a painted body.
    curve(b,0xece2cf,path,.017,'cloth');curve(b,t,path.map(([x,y,z])=>[x,y,z+.014]),.008)
    link(b,0x7a4b33,[0,0,.02],[0,.085*s,.021],.021,.02,'leather')
    link(b,t,[0,.08*s,.021],[0,.115*s,.024],.026,.02)
    if(!style)tip(b,t,[0,.66*s,-.27],[0,.78*s,-.3],[0,.88*s,-.23],.018)
   }else curve(b,steel,path,.026)
   if(!fine)curve(b,t,path.map(([x,y,z])=>[x+.018,y,z]),.011)
   if(style){
    link(b,0x694330,[0,0,.02],path[1],.024,.017,'leather')
    const [x,y,q]=path[2]
    if(style>=3){
     const fin=style===3?.24:.19
     extrude(b,t,[[.24,.04],[.34,fin],[.58,fin-.03],[.44,.084],[.56,-.012],[.42,-.057]],.03,
      [-.015*s,0,0],[0,half*s,half*s])
     curve(b,whiteGold,[path[1],[0,.4*s,-.116],path[3]],.012)
     lozenge(b,g,[0,.415*s,.064],[.041,.075,.041],z,'glow')
     tip(b,whiteGold,[0,.57*s,-.116],path[3],path[4],.018)
    }else if(style===1)tip(b,t,path[1],[.025,y,q+.12],[0,.67*s,q+.057],.032)
    else{
     curve(b,t,[path[1],[.012,.37*s,-.246],path[3]],.018)
     lozenge(b,g,[x,y,q],[.049,.081,.042],z,'glow')
    }
   }else if(!fine)for(let j=0;j<3;j++)tip(b,t,[0,.22*s,.028],[s*.066,.28*s,-.02*j],[.003,(.4+j*.06)*s,.14-.069*j],.011)
   const string=bone(b,s>0?'upperString':'lowerString',0,.68*s,-.307)
   link(string,g,z,[0,-.68*s,0],.003,.003,'glow')
  }
 } else if(h===3){
  for(let j=0;j<4;j++)lozenge(b,g,[(j-1.5)*.052,-.068,.04],[.026,.07,.088],z,j===2?'glow':'metal')
 } else if(h===7){
  for(const s of [-1,1])curve(b,t,[[.014,0,0],[.14*s,.14,.01],[.199*s,.361,.01],[.137*s,.55,0],[.072*s,.63,.03]],.025)
  curve(b,t,[[-.22,.54,0],[0,.48,.02],[.225,.56,0]],.021)
  for(let i=-5;i<=5;i++)link(b,g,[.026*i,.06+Math.abs(i)*.015,.01],[.026*i,.51,.01],.002,.002,'glow')
 } else {
  link(b,0x392726,[0,-.72,0],[0,.55,0],.018,.035)
  link(b,t,[0,-.75,0],[0,-.49,0],.007,.024)
  ring(b,t,[0,.66,0],.156,.013,[.25,.4,0])
  ring(b,whiteGold,[0,.66,0],.103,.008,[.6,-.35,0])
  lozenge(b,g,[0,.66,0],[.056,.14,.072],z,'glow')
  for(const s of [-1,1])tip(b,t,[0,.374,0],[.104*s,.471,0],[.142*s,.623,0],.019)
 }
}
const heldBones=new Set(['heldL','heldR','halberdHead'])
const held=o=>{for(let p=o.parent;p;p=p.parent)if(heldBones.has(p.name))return true;return false}
/** Moves the procedural skeleton onto a painted body's joints, arms raised
 * into its A-pose; only the held props are kept from the procedural model. */
const carry=o=>{for(let p=o.parent;p;p=p.parent)if(carried.has(p.name))return true;return false}
function fitSkeleton(base,body,keep=held){
 const j=joints(body.rig,body.k),b=n=>base.getObjectByName(n)
 b('hips').position.set(0,j.hips,0);b('chest').position.set(0,j.chest,0);b('neck').position.set(0,j.neck,0)
 for(const [k,s] of [['L',-1],['R',1]]){
  if(!b('foot'+k))bone(b('calf'+k),'foot'+k)
  b('arm'+k).position.set(s*j.arm[0],j.arm[1],0);b('arm'+k).rotation.set(0,0,s*j.armTurn)
  b('fore'+k).position.set(0,-j.upper,0);b('fore'+k).rotation.set(0,0,s*j.foreTurn)
  b('hand'+k).position.set(0,-j.lower,0)
  b('thigh'+k).position.set(s*j.thigh[0],j.thigh[1],0);b('calf'+k).position.set(0,j.calf,0);b('foot'+k).position.set(0,j.foot,0)
 }
 const r=body.rig,k=body.k
 for(const s of ['L','R']){
  b('hand'+s).position.z=r.handZ*k
  b('calf'+s).position.z=r.legZ*k*.6;b('foot'+s).position.z=r.legZ*k*.4
  const side=s==='L'?-1:1
  bone(b('hips'),'skirtF'+s,side*r.hip[0]*k,(r.hip[1]+.03-r.hips)*k,.02*k)
  bone(b('hips'),'skirtB'+s,side*r.hip[0]*k,(r.hip[1]+.03-r.hips)*k,-.05*k).userData.kick=r.kick||.2
 }
 if(r.cape){
  const [ty,tz]=r.cape.top,[fy,fz]=r.cape.fold,mantle=bone(b('hips'),'mantle',0,(ty-r.hips)*k,tz*k)
  bone(mantle,'hem',0,(fy-ty)*k,(fz-tz)*k)
 }
 bone(bone(b('chest'),'hair',0,(r.neck-.03-r.chest)*k,-.05*k),'hairEnd',0,-.15*k,-.03*k)
 // Weapons sit in the closed fists measured on the mesh (see clench).
 base.updateMatrixWorld(true)
 for(const s of ['L','R']){
  const palm=body.palms[s],hand=b('hand'+s);if(!palm)continue
  hand.userData.palm=hand.worldToLocal(v(...palm)).toArray()
  b('held'+s)?.position.fromArray(hand.userData.palm)
 }
 b('heldR')?.scale.setScalar(.85)
 if(b('halberdHead')){b('heldL').scale.setScalar(.84);b('halberdHead').scale.setScalar(1.16)}
 return freezeParts(base,keep)
}
// One mask per vertex on the existing skinned mesh. Weapons and coats can
// vary per player without cloning geometry for every pair of patterns.
const enamels=[0,0x569d82,0xc3764d,0x527da9,0x78bbcf,0x9c5064,0x895fa9,0x547047,0xd8b58b,0x7c8aba,0x20788b,0xe29b3b]
const suits=[0x44c4c1,0x9264ce,0xc0372b,0xb88f69,0xb8ddfb,0x65c289,0x953049,0x41519c,0x738caa,0xff6324,0xca8735,0xebbf78]
function enamel(id){
 if(id>=32)return col(suits[id-32])
 return id<enamels.length?col(enamels[id]):new T.Color().setHSL((id*.382)%1,.61,.37)
}
function trimKit(shader,weapon,coat,depth=1){
 const tint=id=>new T.Vector4(...enamel(id).toArray(),id?depth:0)
 shader.uniforms.weaponHue={value:tint(weapon)}
 shader.uniforms.coatHue={value:tint(coat)}
 shader.vertexShader='attribute float kitPart; uniform vec4 weaponHue, coatHue;\n'+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
  if(kitPart>.5){
   vec4 hue=kitPart<1.5?weaponHue:coatHue;
   float light=dot(vColor.rgb,vec3(.32,.52,.16));
   vec3 enamel=hue.rgb*(.05+light*1.95)+.18*vColor.rgb;
   // Polished highlights keep their silver edge, and gold stays gold.
   vColor.rgb=mix(vColor.rgb,mix(enamel,vColor.rgb,smoothstep(.46,.95,light)*.63),hue.a*(1.-.9*smoothstep(.08,.28,vColor.r-vColor.b)));
  }`)
}
// The two shoulders share a single skinned draw and the weapon material.
// Reuse the bind pose and bone order without duplicating the body or cape.
const pauldrons=new WeakMap()
function shoulderKit(template,h,painted,coat){
 const swept=coat%2===0
 let cache=pauldrons.get(template)
 if(!cache)pauldrons.set(template,cache=new Map())
 if(cache.has(swept))return cache.get(swept)
 const root=template.clone(true)
 const heavy=h===1||h===11,scale=painted?(heavy?.86:.59):h===3?.84:.97
 for(const s of [-1,1]){
  const arm=root.getObjectByName(s===1?'armR':'armL')
  const offset=painted?.024:.046
  const at=(x,y,z)=>[s*(offset+x*scale),scale*y,scale*z]
  const size=(x,y,z)=>[x*scale,y*scale,z*scale]
  const bands=swept?2:3
  for(let i=0;i<bands;i++){
   const y=.022-i*.062,r=.142-i*.009
   const p=at(.029,y,0)
   oval(arm,steel,p,size(r,.105,.156),[0,0,s*.24],'metal',8).userData.kit=2
   ring(arm,i?gilt:whiteGold,at(.029,y-.012,0),r*scale,.009*scale,[half,0,-s*.24],[1,.156/r,1])
  }
  if(swept){
   for(let i=0;i<2;i++){
    const j=i*.049
    tip(arm,silver,at(.038,.055-j,.056),at(.135,.095-j,.022),at(.218,.166-1.6*j,-.067),.035*scale)
   }
  }else{
   for(let i=-1;i<=1;i++)lozenge(arm,whiteGold,at(.152,.021,i*.064),size(.021,.032,.018))
  }
  lozenge(arm,gilt,at(.067,.002,.148),size(.047,.068,.023))
  lozenge(arm,whiteGold,at(.067,.002,.164),size(.024,.042,.014))
 }
 const {geo}=freezeParts(root)
 cache.set(swept,geo)
 return geo
}
function makeHuman(h,painted=null,weapon=0){
 const [cloth,armor,trim,fire]=palettes[h],female=h===4||h===5||(h>=8&&h!==12),bulk=h===1?1.13:h===2?1.14:h===3?1.11:h===4?.91:h===11?.88:female?.811:.945
 const base=bone(null,'base'),hips=bone(base,'hips',0,.91,0),body=bone(hips,'chest',0,.10,0),neck=bone(body,'neck',0,.565,.02)
 base.userData.hero=h
 // Torso and laminated waist
 oval(hips,raw,[0,.001,0],[.2*bulk,.151,.138],z,'leather')
 pipe(body,cloth,.22*bulk,.156*bulk,.353,[0,.202,0],[1,1,.718],z,'cloth')
 pipe(body,h===7?0x755231:armor,.236*bulk,.174*bulk,.27,[0,.308,0],[1,1,.746])
 oval(body,armor,[0,.386,.003],[.235*bulk,.164,.173],z,'metal',14)
 oval(body,cloth,[0,.502,-.005],[.217,.082,.171],[.08,0,.10],'cloth')
 pipe(body,trim,.123,.142,.034,[0,.537,0],[1,1,.96])
 pipe(body,0x604032,.177*bulk,.196*bulk,.085,[0,.027,0],[1,1,.81],z,'leather')
 for(let j=0;j<3;j++){
  pipe(body,j===0?trim:armor,(.198+j*.012)*bulk,(.183+j*.014)*bulk,.054,[0,.106+j*.053,0],[1,1,.74])
  ring(body,j===0?trim:darkgold,[0,.08+.052*j,0],(.191+j*.013)*bulk,.006,[half,0,0],[1,.74,1])
 }
 for(const s of [-1,1]){
  for(let i=0;i<3;i++)curve(body,trim,[[s*.205*bulk,.426-.049*i,.083],[.113*s,.373-.057*i,.16],[0,.327-.045*i,.174]],.008)
  for(let j=0;j<3;j++){
   const x=s*(.182+.018*j)*bulk
   oval(hips,armor,[x,-j*.07+.025,-.01],[.082,.089,.164],[0,0,s*.28],'metal',9)
   curve(hips,trim,[[x,-.052-.071*j,.135],[x+.055*s,-.057-.07*j,0],[x,-.052-.07*j,-.135]],.008)
  }
 }
 lozenge(body,trim,[0,.348,.162],[.073,.094,.032]);lozenge(body,fire,[0,.349,.194],[.037,.055,.025],z,'glow')
 lozenge(body,gilt,[0,.032,.158],[.08,.07,.029])
 head(neck,h)
 for(const s of [-1,1]){
  let idx=s<0?'L':'R'
  const thigh=bone(hips,'thigh'+idx,.108*s*bulk,-.035,0),calf=bone(thigh,'calf'+idx,0,-.414,0),foot=bone(calf,'foot'+idx,0,-.391,.012)
  pipe(thigh,black,.094*bulk,.069,.39,[0,-.196,0],[1,1,1.14],z,'leather')
  pipe(thigh,armor,.095*bulk,.074,.16,[0,-.273,0],[1,1,1.23])
  for(let j=0;j<2;j++)pipe(thigh,j?armor:trim,.098,.092,.03,[0,-.189-.065*j,0],[bulk,1,1.22])
  oval(calf,armor,[0,-.006,.037],[.097,.114,.096])
  lozenge(calf,trim,[0,.028,.117],[.067,.105,.027])
  pipe(calf,h===3?black:armor,.098,.063,.335,[0,-.207,-.006],[1,1,1.13])
  link(calf,trim,[0,-.067,.109],[0,-.382,.061],.012,.005)
  for(let i=0;i<3;i++)pipe(calf,i?0x524037:trim,.083-i*.006,.079-i*.006,.022,[0,-.24-i*.047,0],[1,1,1.24])
  oval(foot,black,[0,-.011,.039],[.086,.076,.149],[.02,0,.1*s],'leather')
  oval(foot,armor,[0,-.029,.115],[.09,.052,.112],[.07,0,.06*s])
  const arm=bone(body,'arm'+idx,s*.245*bulk,.418,0),fore=bone(arm,'fore'+idx,0,-.311,0),hand=bone(fore,'hand'+idx,0,-.302,0)
  pipe(arm,h===3?palettes[h][5]:armor,.089*bulk,.064,.279,[0,-.153,0],[1.05,1,1.16],z,h===3?'skin':'mesh')
  costume(h,body,hips,s,arm,fore,bulk)
  const wide=(h===1?1.19:h===3?.71:.83)*bulk
  for(let j=0;j<(h===3?0:2);j++){
   const radius=.131-j*.014,p=[s*.025,-.005-j*.064,0]
   oval(arm,armor,p,[radius*wide,.130,.153*bulk],[0,0,-.26*s])
   ring(arm,trim,part(p,0,-.004,.0),radius,.008,[half,0,-.21*s],[wide,1.18,1])
  }
  if(h===1||h===6)for(let j=0;j<3;j++){
   const a=(j-1)*.056
   tip(arm,h===1?trim:steel,[s*.006,.105,a],[s*.157,.122-j*.017,a-.04],[s*(.26-j*.023),.238-.038*j,a-.114],.038)
  }
  pipe(fore,h===3?0x305d4a:armor,.094*bulk,.063,.255,[0,-.158,.002],[h===3?1.36:1,1,1.14])
  oval(fore,black,[0,-.009,0],[.082,.069,.083],z,'leather')
  for(let j=0;j<3;j++)pipe(fore,j===1?darkgold:trim,.098*bulk-j*.012,.095*bulk-j*.012,.022,[0,-.065-j*.097,0],[1,1,1.16])
  oval(hand,raw,[0,-.025,.001],[.076,.099,.069],z,'leather')
  for(let i=0;i<4;i++)oval(hand,steel,[s*.045,-.052+i*.025,.033],[.043,.018,.057],z,'metal',7)
  const guard=h===1||h===11,archer=h===2||h===9
  if(h===3||(guard||archer?s>0:s<0)){
   const held=bone(hand,'held'+idx,guard?.08:0,guard?.085:0,guard?.065:0)
   if(guard)held.rotation.set(.09,.96,.07)
   else if(archer)held.rotation.set(.14,-.56,-.36)
   if(h===11)held.scale.setScalar(.92)
   trinket(held,h,trim,fire,!!painted,weapon)
  }
  if(h===11&&s<0){
   const grip=bone(hand,'held'+idx,0,-.06,.03)
   grip.rotation.set(-.12,0,.16)
   sword(grip,trim,fire)
  }
  if(h===1&&s<0){
   const grip=bone(hand,'held'+idx,0,-.06,.03)
   grip.rotation.set(-.12,0,.16)
   if(weapon)polearm(grip,weapon)
   else halberd(grip,trim,fire)
  }
 }
 if(h===5){
  ring(body,trim,[0,.624,-.19],.295,.019,[.16,.1,.34])
  ring(body,gilt,[0,.624,-.195],.325,.008,[.16,.1,.34])
  for(let i=0;i<6;i++)lozenge(body,fire,[.31*Math.sin(i*PI/3),.625+.31*Math.cos(i*PI/3),-.18],[.017,.041,.014],[0,0,-i*PI/3],'glow')
 }
 return painted?fitSkeleton(base,painted):freezeParts(base)
}
function cape(h,body){
 const [c,,trim]=palettes[h]
 const cx=24,cy=24,g=new T.PlaneGeometry(1,1,cx,cy),attr=g.attributes.position
 const color=new Float32Array(attr.count*3), offset=[0,1.34,.882,.45,.864,1.36,1.18,1.13,1.25,1.2,1.3,1.15,1.04,.79][h]
 const red=col(c),gold=col(trim),black=col(0x261d21)
 const fringe=Array.from({length:cx+1},(_,i)=>Math.pow(.5+Math.cos(i*2.35)*.5,2)*.07+Math.abs(i-cx/2)*.003)
 for(let y=0;y<=cy;y++)for(let x=0;x<=cx;x++){
  let u=x/cx,v=y/cy,j=y*(cx+1)+x
  const crown=Math.abs(x-cx/2),mark=y>4&&y<14&&(Math.abs(crown-Math.abs(9-y)*.87)<.72||crown===0||Math.abs(crown-(13-y))<.44&&y>8)
  const tint=(mark||x===1||x===cx-1||y===cy-2?gold:red).clone().multiplyScalar((1-v*.38)*(.85+Math.cos(u*PI*12)*.15)).lerp(black,Math.pow(v,6)*.65)
  tint.toArray(color,j*3)
 }
 g.setAttribute('color',new T.BufferAttribute(color,3))
 const m=new T.Mesh(g,cloakBase);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;body.add(m)
 return (time,amount,rate,turn,dead)=>{
  for(let y=0;y<=cy;y++){
   let t=y/cy,f=t*t,freq=time*4+rate*1.7-t*4.9
   for(let x=0;x<=cx;x++){
    let u=x/cx-.5,j=y*(cx+1)+x,fold=Math.cos(u*PI*10+t)*.032+.01*Math.sin(u*PI*26)
    let spread=(h===3?.25:.49)+(h===3?.032:.51)*t+.119*amount,tailT=offset*(1-fringe[x])
    let a=u*spread+f*(Math.sin(freq)*(.057+amount*.049)-turn*.144+.112)
    let b=.51-t*(tailT*(1-amount*.08)-dead*.24)-.23*u*u +f*.073*amount*Math.sin(freq+3*u)
    let z0=-.138-.125*Math.sin(t*3.07)-t*(.217+(.23+.18*t)*amount)*Math.min(1,offset)+fold*(1+.72*t)+Math.sin(freq+u*4)*f*.053
    attr.setXYZ(j,a,b,z0)
   }
  }
  attr.needsUpdate=true;g.computeVertexNormals()
 }
}
// A web of skin stretched over articulated ribs. Vertex heights are sampled
// from a curved surface; thin struts, scales and trailing tips are separate.
export function webbing(b,c,surface,m=12,n=9,k='sail'){
 const geo=new T.BufferGeometry(),pos=[],uv=[],idx=[]
 for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
  const u=i/m,w=j/n
  pos.push(...surface(u,w));uv.push(u,w)
  if(i&&j){const q=j*(m+1)+i;idx.push(q-m-2,q-1,q,q-m-2,q,q-m-1)}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 piece(b,geo,c,z,z,[1,1,1],k)
}
const mixPt=(A,B,q)=>A.map((a,i)=>a+(B[i]-a)*q)
export const row=(fn,m=8)=>Array.from({length:m+1},(_,i)=>fn(i/m))
function makeRay(){
 const light=0x6ff9dc,shade=0x0a2630,accent=0x267c76,accent2=0x9da883
 const root=bone(null,'base'),hips=bone(root,'hips',0,1.07,0),body=bone(hips,'chest')
 const head=bone(body,'neck',0,0,.43),tail=bone(hips,'tail',0,0,-.41)
 oval(body,shade,[0,0,.002],[.322,.17,.63],[.036,0,0],'leather',15)
 oval(body,0x738e92,[0,-.056,.061],[.313,.121,.541],[.057,0,0],'mesh',16)
 oval(head,shade,[0,.01,.009],[.263,.121,.243],[.037,0,0],'leather',16)
 lozenge(head,gilt,[0,.074,.167],[.09,.078,.15])
 curve(head,bronzeMetal,[[0,.091,-.16],[0,.286,.157],[0,.264,.378],[0,.037,.512]],.015)
 lozenge(head,light,[0,-.047,.511],[.073,.104,.077],z,'glow',1)
 ring(head,gilt,[0,-.021,.511],.113,.012,[.126,0,0])
 for(let j=0;j<8;j++){
  const v=.125-.009*j
  lozenge(body,j%2?0x173c48:0x29505b,[0,.15-j*.011,.267-.137*j],[v,.079,v*1.53],[.132,0,0],'metal',1)
  tip(body,accent2,[0,.124-j*.01,.277-.132*j],[0,.196-j*.016,.149-.12*j],[0,.228-j*.013,.103-.118*j],.022)
 }
 const pivot=(t)=>[.079*Math.sin(t*5),.035*Math.sin(t*7)-.17*t,-t*1.31]
 for(let j=0;j<10;j++){
  const size=.085-.007*j
  link(tail,j%3===1?bronzeMetal:shade,pivot(j/10),pivot((j+1)/10),size,size-.009,'metal',7)
 }
 tip(tail,light,pivot(.89),[0,-.12,-1.245],[-.04,-.064,-1.459],.031,'glow')
 for(let s of [-1,1]){
  const id=s<0?'L':'R',fin=bone(body,'fin'+id,s*.176,.065,.067)
  const leaf=(u,v)=>{
   const rim=Math.sin(u*PI),out=.36*(1-u)-.109*u+.104*rim
   const inner=-.73+.655*u+.051*Math.cos(2.51*PI*u)
   return [s*(1.156*u+.164*Math.sin(v*PI)*rim),.005+.216*rim-.029*u+.102*u*u-.128*v-.091*Math.sin(v*PI)*rim,out*(1-v)+inner*v]
  }
  webbing(fin,0x1c5961,leaf,16,12)
  curve(fin,accent2,row(t=>leaf(t,.016)),.017)
  curve(fin,shade,row(t=>leaf(t,.993)),.022)
  curve(fin,light,row(t=>leaf(t*.921,.11)),.006,'glow')
  for(let j=0;j<6;j++){
   let base=.052+j*.151
   const arr=row(t=>leaf(base+.135*t,.049+.938*t))
   curve(fin,j%2?0x5b9a9a:0x415867,arr,.012)
   if(j<4)curve(fin,light,row(t=>leaf(base+.096*t,.12+.37*t)),.006,'glow')
   if(j!==5){
    const loc=leaf(base,.224)
    oval(fin,light,loc,[.019,.014,.019],z,'glow',7)
   }
  }
  lozenge(head,light,[s*.197,.042,.111],[.047,.025,.041],[0,s*.28,-.29*s],'glow')
  tip(head,accent,[.154*s,-.041,.181],[.236*s,-.118,.307],[.326*s,.018,.467],.066,'metal')
  for(let i=0;i<6;i++){
   const zz=-.089*i+.133
   curve(body,0x91b8a9,[[s*.19,-.087,zz+.038],[s*.23,-.105,zz+.018],[s*.282,-.053,zz]],.013,'mesh')
  }
 }
 return freezeParts(root)
}
const bronzeMetal=0x8e6542


// Spine-mounted architecture and fins share bones, so both the travelling
// bell tower and the smaller lantern ray roll with the swimming gait.
function makeSwimmer(type){
 const whale=true,skin=0x273440,glow=0x67c6ea
 const root=bone(null,'base'),hips=bone(root,'hips',0,whale?.91:.84,0)
 const b=bone(hips,'chest'),head=bone(b,'neck',0,0,.42)
 const tail=bone(hips,'tail',0,0,-.41)
 oval(b,skin,[0,.01,0],[.423,.343,.798],z,'leather',16)
 oval(head,skin,[0,.013,.172],[.401,.31,.361],[.076,0,0],'leather',16)
 oval(head,0x797e7f,[0,-.141,.154],[.407,.21,.381],z,'mesh',16)
 for(let i=-6;i<=6;i++){
  const x=i*.055,y=Math.sqrt(.181-x*x)
  curve(head,i%3===0?gilt:0x3c4854,[[x,-.07,.067+y],[x,-.183,.09+y],[x,-.2-y*.32,.261],[x,-.218,.04]],.012)
 }
 for(let s of [-1,1]){
  const k=s<0?'L':'R',fin=bone(b,'fin'+k,s*.29,.012,.12)
  for(let j=0;j<3;j++){
   const p=[[0,.03],[.22,.048],[.49,-.07],[.77,-.314],[.471,-.227],[.148,-.177],[.005,-.094]]
   extrude(fin,j===0?gilt:skin,p.map(([a,b])=>[a*s*(1-.13*j),b]),.052,[0,0,-j*.06],[.56,0,0],'metal',.012)
  }
  curve(fin,glow,[[.05*s,.056,-.047],[.23*s,.045,-.008],[.492*s,-.065,-.012],[.743*s,-.25,-.091]],.009,'glow')
  oval(head,glow,[.366*s,.035,.264],[.037,.027,.039],z,'glow')
  ring(head,darkgold,[.363*s,.035,.263],.055,.013,[0,1.15*s,0])
  curve(b,gilt,[[.3*s,.177,-.41],[.406*s,.117,.056],[.403*s,.017,.33],[.332*s,-.056,.708]],.019)
  curve(b,glow,[[.318*s,.156,-.34],[.422*s,.086,.068],[.403*s,.006,.313]],.007,'glow')
  for(let j=0;j<5;j++)lozenge(b,silver,[s*(.389-.018*j),.097+j*.016,-j*.122],[.025,.035,.046],[.214,0,0],'metal',1)
  tip(tail,skin,[0,0,-.493],[s*.231,.121,-.684],[s*.587,.239,-.724],.12)
  tip(tail,gilt,[0,0,-.53],[s*.247,.132,-.677],[s*.485,.217,-.703],.025)
 }
 link(tail,skin,[0,0,.053],[0,.009,-.594],.305,.082,'leather',14)
 for(let i=0;i<3;i++)ring(tail,gilt,[0,0,-.15-i*.144],.223-i*.05,.015)
 if(whale){
  latheShell(b,darkgold,[[.344,.354,.497],[.287,.387,.523],[.259,.398,.505]],'metal',12)
  pipe(b,steel,.295,.376,.151,[0,.369,0],[1,1,1.41],z,'metal',8)
  for(let j=0;j<5;j++){
   const x=j===0?0:(j%2===1?.215:-.215), y=j===0?.783:.578,z=j===0?0:(j<3?-.22:.218),r=j===0?.175:.075
   pipe(b,0x5c544f,r,r+.017,y-.34,[x,.34+(y-.34)/2,z],[1,1,1],[0,PI/4,0],'metal',4)
   pipe(b,0x27323b,.001,r*1.4,j===0?.41:.265,[x,y+(j===0?.206:.133),z],[1,1,1],[0,PI/4,0],'metal',4)
   pipe(b,gilt,r*1.36,r*1.36,.016,[x,y,z],[1,1,1],[0,PI/4,0],'metal',4)
   for(let a=0;a<4;a++){
    const mid=a*PI/2
    lozenge(b,0xffd692,[x+Math.sin(mid)*r*.79,y-.082,z+Math.cos(mid)*r*.79],[.025,.068,.025],[0,0,0],'glow')
   }
  }
  for(let i=0;i<6;i++){
   const x=.338*Math.sin(i*PI/3),z=.477*Math.cos(i*PI/3)
   link(b,gilt,[x,.316,z],[x,.474,z],.02,.012)
   oval(b,glow,[x,.48,z],[.015,.025,.015],[0,0,0],'glow')
  }
 }else{
  curve(head,gilt,[[0,.16,.211],[0,.437,.35],[0,.495,.519],[0,.347,.712]],.013)
  ring(head,gilt,[0,.265,.706],.101,.011)
  lozenge(head,glow,[0,.25,.718],[.06,.097,.06],z,'glow',1)
  for(let i=0;i<4;i++)tip(b,steel,[0,.221,.319-i*.153],[0,.415,.235-i*.162],[0,.483,.13-i*.159],.069)
 }
 return freezeParts(root)
}
function shag(neck,rise,s,mat){
 for(let i=0;i<16;i++){
  const a=.1+i*.219,q=Math.sin(a),t=.068*Math.sin(i*7.375)
  const x=s*(.127+.074*q),y=rise*.78+.21*Math.cos(a)
  const c=i%3?mat:0x373231
  tip(neck,c,[x,y,.093],[x+s*(.064+t*.26),y+.009,-.023+t],[s*(.184+.082*q+t),y+Math.sin(i*.9)*.053-.071,-.178+t],.047,'leather')
 }
 for(let j=0;j<4;j++){
  let zz=.287-.031*j
  curve(neck,j===2?darkgold:mat,[[s*.032,rise+.135-.016*j,zz],[s*.137,rise+.101-.018*j,zz+.005],[s*.162,rise+.063-.025*j,zz-.066]],.017)
 }
}
function engraving(hips,body,shade){
 const hem=.67
 latheShell(hips,0x24303f,[[.091,.165,.147],[-.122,.244,.179,-.015],[-hem,.327,.264,-.067]],'cloth',24,.092,.068)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  const x=Math.cos(a),z=Math.sin(a)
  curve(hips,0x473d33,[[x*.15,.027,z*.13],[x*.254,-.27,z*.216-.028],[x*.354,-hem,z*.27-.064]],.009)
 }
 for(let s of [-1,1]){
  const b=body.children.find(q=>q.name===(s>0?'armR':'armL'))
  if(!b)continue
  for(let j=0;j<3;j++){
   const v=.12-j*.06
   latheShell(b,j%2?shade:0x464246,[[v,.08,.118],[v-.054,.145,.178],[v-.107,.165,.212]],'metal',9,.13,.021)
  }
 }
}

function makeWolf(){
 const mat=0x172842,accent=0x66ccff
 const root=bone(null,'base'),hips=bone(root,'hips',0,.693,0),body=bone(hips,'chest',0,.045,.245),neck=bone(body,'neck',0,.068,.258)
 oval(body,mat,[0,0,-.18],[.248,.292,.541],[.05,0,0],'leather',13)
 oval(hips,mat,[0,.025,-.327],[.212,.237,.287],z,'leather')
 oval(body,mat,[0,.065,.057],[.261,.347,.265],[.35,0,0],'leather')
 const rise=.162
 link(neck,mat,[0,.03,-.075],[0,rise,.186],.231,.14,'leather')
 oval(neck,mat,[0,rise,.241],[.166,.15,.213],[.24,0,0],'leather')
 oval(neck,mat,[0,rise-.066,.385],[.105,.102,.181],[.19,0,0],'leather')
 oval(neck,black,[0,rise-.1,.549],[.073,.044,.052],z,'skin')
 link(neck,0x2a181b,[0,rise-.119,.269],[0,rise-.146,.514],.061,.056,'leather')
 for(const s of [-1,1]){
  const id=s<0?'L':'R'
  tip(neck,mat,[s*.069,rise+.049,.133],[s*.17,rise+.154,.12],[s*.24,rise+.246,.04],.078,'leather')
  oval(neck,accent,[.108*s,rise+.022,.358],[.037,.019,.035],[0,0,.5*s],'glow')
  for(let j=0;j<5;j++)tip(body,j%2?mat:0x4a4540,[s*.12,.182,j*.085-.22],[s*.206,.187,.02+j*.074-.306],[s*.285,.11,j*.092-.48],.103,'leather')
  shag(neck,rise,s,mat)
  for(let i=0;i<3;i++)link(neck,whiteGold,[s*.078,rise-.079,.37+i*.06],[s*.08,rise-.202,.418+i*.06],.019,.002)
  for(let l=0;l<2;l++){
   const lab=(l?'f':'b')+id
   const upper=bone(l?body:hips,'thigh'+lab,.146*s,0,l?.09:-.317),lower=bone(upper,'calf'+lab,0,-.321,l?-.068:.131),foot=bone(lower,'paw'+lab,0,-.312,l?.066:-.105)
   link(upper,mat,[0,0,0],lower.position.toArray(),l?.112:.153,.072,'leather')
   oval(upper,mat,[0,-.073,0],[.11,.157,.161],z,'leather')
   link(lower,mat,[0,0,0],foot.position.toArray(),.078,.048,'leather')
   oval(foot,black,[0,-.017,.04],[.069,.059,.108],z,'leather')
  }
 }
 for(let j=0;j<9;j++)link(body,j%3===0?accent:mat,[0,.179,.079-j*.076],[0,.417-j*.012,-.099-j*.082],.066,.001,j%3===0?'glow':'metal')
 const tail=bone(hips,'tail',0,.072,-.503)
 tip(tail,mat,[0,0,0],[0,-.12,-.313],[0,-.37,-.494],.111,'leather')
 return freezeParts(root)
}
/** The bell 第八守钟人 shuts a hero under: only ribs, so the hero stays in
 * sight. The bones exist because every walker is posed the same way. */
function makeJar(){
 const root=bone(null,'base'),hips=bone(root,'hips',0,.02,0),body=bone(hips,'chest'),head=bone(body,'neck')
 for(const k of ['L','R']){const a=bone(body,'arm'+k),f=bone(a,'fore'+k);bone(f,'hand'+k);bone(bone(hips,'thigh'+k),'calf'+k)}
 const wall=[[0,.86],[.16,.77],[.46,.66],[.98,.58],[1.38,.47],[1.6,.27],[1.7,.06]],ice=0x9fc4ff
 for(let i=0;i<10;i++){const a=i*PI/5;curve(head,i%2?gilt:ice,wall.map(([y,r])=>[Math.cos(a)*r,y,Math.sin(a)*r]),i%2?.03:.017,i%2?'metal':'glow')}
 for(const [y,r,t] of [[.03,.87,.05],[.2,.76,.024],[1.0,.585,.02],[1.42,.45,.03]])ring(head,gilt,[0,y,0],r,t,[half,0,0])
 ring(head,gilt,[0,1.83,0],.12,.03);lozenge(head,ice,[0,1.83,0],[.05,.09,.05],z,'glow')
 return freezeParts(root)
}
/** The hooded ones: armour, light, robe and lining of each. */
const robes={keeper:[0x111725,0xffd98a,0x0c111d,0x6e4a1c],judge:[0x5b574f,0xbfe3ff,0x77736a,0x23304a],
 mute:[0x3c4d5a,0xbfeaff,0x8fa6b5,0x2c4256],buyer:[0x2b1c2c,0xff9d5c,0x35203a,0x7a4a24],bare:[0x2b1c2c,0xff9d5c,0x35203a,0x7a4a24],sands:[0x6a4a24,0xffc35a,0x8a6432,0x4a2a16]}
function makeFoe(type){
 if(type==='jar')return makeJar()
 const judge=type==='judge',mute=type==='mute',buyer=type==='buyer',bare=type==='bare',sands=type==='sands',host=type==='host'
 const garb=robes[type],keeper=!!garb
 const dark=garb?garb[0]:host?0x4a2f22:0x2c3849
 const a=garb?garb[1]:0xffb45e
 const root=bone(null,'base'),hips=bone(root,'hips',0,.76,0),body=bone(hips,'chest',0,.147,0)
 const head=bone(body,'neck',0,.457,.051)
 pipe(body,dark,.267,.16,.579,[0,.191,0],[1,1,.77],z,'cloth')
 if(!keeper)pipe(hips,0x212b3a,.164,.361,.642,[0,-.205,0],[1,1,.88],z,'cloth')
 for(let j=0;j<4;j++)ring(body,gilt,[0,j*.114-.025,0],.2+j*.025,.022,[half,0,0],[1,.82,1])
 {
  oval(head,dark,[0,.103,0],[.152,.186,.164],z,'cloth')
  // The watchman hides under a wide straw hat.
  if(keeper){
   // A deep hood: nobody has seen the face. A dial with one hour missing
   // stands behind him, and a child's hand bell hangs from the belt.
   const [,,cloth,lining]=garb
   latheShell(head,cloth,[[.36,.03],[.33,.12],[.24,.21,.22],[.08,.235,.25],[-.06,.25,.25],[-.2,.36,.31]],'cloth',20,.05)
   tip(head,cloth,[0,.3,-.04],[0,.36,-.17],[0,.27,-.3],.1,'cloth')
   oval(head,0x020204,[0,.075,.165],[.15,.19,.115],z,'cloth',14)
   ring(head,gilt,[0,.075,.205],.17,.017,[-.12,0,0],[.9,1.14,1])
   latheShell(body,cloth,[[.45,.2,.2],[.34,.36,.29],[.16,.42,.33],[-.05,.45,.36]],'cloth',22,.07)
   ring(body,gilt,[0,-.05,0],.45,.014,[half,0,0],[1,.8,1]);ring(body,lining,[0,.01,0],.443,.02,[half,0,0],[1,.8,1])
   latheShell(hips,cloth,[[.08,.24,.2],[-.3,.34,.3],[-.68,.47,.44,-.07]],'cloth',22,.05)
   ring(hips,gilt,[0,-.67,-.07],.47,.014,[half,0,0],[1,.94,1])
   // A stole down the front, marked like the edge of a clock.
   extrude(hips,lining,[[-.085,.1],[.085,.1],[.11,-.6],[0,-.68],[-.11,-.6]],.02,[0,0,.36],[-.17,0,0],'cloth')
   for(let i=0;i<4;i++)link(hips,i%2?gilt:a,[-.05,-.02-i*.14,.352+i*.024],[.05,-.02-i*.14,.352+i*.024],.013,.013,i%2?'metal':'glow')
   // 判钟人 has no face of his own: seven masks stand behind him, one for
   // each voice. The keeper has a dial there, with one hour missing.
   if(judge)for(let i=0;i<7;i++){
    const t=half+(i-3)*.42,x=Math.cos(t)*.62,y=.42+Math.sin(t)*.62,turn=[0,0,t-half]
    link(body,darkgold,[x*.42,.42+(y-.42)*.42,-.3],[x*.86,.42+(y-.42)*.86,-.32],.02,.014)
    oval(body,0xd9d4c4,[x,y,-.31],[.1,.135,.05],turn,'metal',12);ring(body,gilt,[x,y,-.31],.115,.013,turn,[.9,1.2,1])
    for(const k of [-1,1]){const c=Math.cos(turn[2]),n=Math.sin(turn[2]);oval(body,0x0a0d14,[x+k*.038*c-.02*n,y+k*.038*n+.02*c,-.262],[.02,.011,.012],turn)}
   }else if(mute){
    // The bell he carried off the court, roped to his back and full of snow.
    latheShell(body,0x5f7686,[[.98,.05],[.94,.17],[.78,.24],[.42,.3],[.12,.37],[.04,.41]].map(([y,r])=>[y,r,r,-.5]),'metal',20,.01)
    ring(body,gilt,[0,.08,-.5],.41,.03,[half,0,0]);ring(body,a,[0,.42,-.5],.305,.012,[half,0,0],[1,1,1],'glow')
    ring(body,0xe8f2f8,[0,.93,-.5],.15,.05,[half,0,0],[1,1,1],'cloth')
    for(const k of [-1,1])curve(body,0x6b5236,[[k*.12,.9,-.5],[k*.3,.62,-.2],[k*.24,.36,.24],[k*.1,.02,.38]],.02,'leather')
   }else if(buyer){
    // A pedlar's frame behind him, every peg of it hung with somebody's bell.
    for(const k of [-1,1])link(body,0x4a3522,[k*.34,-.2,-.34],[k*.52,1.12,-.36],.026,.02,'leather')
    for(let j=0;j<3;j++){
     const y=.24+j*.38,w=.42+j*.05
     link(body,0x4a3522,[-w,y,-.35],[w,y,-.35],.02,.02,'leather')
     for(let i=0;i<4;i++){const x=(i-1.5)*w*.52;pipe(body,(i+j)%3?gilt:0x8d98a4,.026,.075,.13,[x,y-.12,-.35]);oval(body,(i+j)%4?darkgold:a,[x,y-.2,-.35],[.022,.022,.022],z,(i+j)%4?'metal':'glow')}
    }
   }else if(sands){
    // An hourglass as tall as he is; the sand in it has almost run out.
    for(const y of [-.12,1.2])ring(body,gilt,[0,y,-.42],.36,.035,[half,0,0])
    for(let i=0;i<4;i++){const t=i*PI/2+PI/4;link(body,darkgold,[Math.cos(t)*.34,-.12,-.42+Math.sin(t)*.34],[Math.cos(t)*.34,1.2,-.42+Math.sin(t)*.34],.018,.018)}
    pipe(body,0xb7cdd2,.29,.03,.6,[0,.86,-.42],[1,1,1],z,'mesh',16);pipe(body,0xb7cdd2,.03,.29,.6,[0,.22,-.42],[1,1,1],z,'mesh',16)
    pipe(body,a,.17,.03,.3,[0,.7,-.42],[1,1,1],z,'glow',14);pipe(body,a,.02,.25,.2,[0,.0,-.42],[1,1,1],z,'glow',14)
   }else if(!bare)for(let i=0;i<2;i++)ring(body,i?gilt:darkgold,[0,.5,-.34],i?.56:.7,i?.014:.026)
   if(type==='keeper')for(let i=1;i<13;i++){const t=half+i*TAU/13,c=Math.cos(t),n=Math.sin(t);link(body,i%3?gilt:a,[c*.56,.5+n*.56,-.34],[c*.7,.5+n*.7,-.34],.02,.02,i%3?'metal':'glow')}
   pipe(hips,gilt,.016,.07,.11,[.27,-.1,.24]);oval(hips,gilt,[.27,-.17,.24],[.02,.02,.02],z,'metal')
  }else if(host){
   // An innkeeper: a round fur cap, a beard full of frost and an apron.
   oval(head,0x5b4636,[0,.235,-.01],[.21,.115,.215],z,'hair',14);ring(head,0xd8cdb8,[0,.175,0],.19,.05,[half,0,0],[1,1.05,1],'hair')
   for(let i=0;i<5;i++)tip(head,0xe9eef2,[(i-2)*.045,-.02,.15],[(i-2)*.06,-.13,.21],[(i-2)*.035,-.3+Math.abs(i-2)*.05,.17],.05,'hair')
   extrude(hips,0xc9bfa6,[[-.17,.12],[.17,.12],[.25,-.5],[-.25,-.5]],.018,[0,0,.34],[-.12,0,0],'cloth')
   ring(body,0xd8cdb8,[0,.36,0],.27,.07,[half,0,0],[1,.8,1],'hair')
  }else{latheShell(head,0x7a6138,[[.40,.012],[.345,.10],[.255,.27],[.185,.43],[.165,.425]],'cloth',22,.02);ring(head,0x3a2c1a,[0,.262,0],.262,.012,[half,0,0])}
  if(!keeper)oval(head,0x12111a,[0,.067,.123],[.113,.135,.076])
  if(!keeper)for(let s of [-1,1])oval(head,a,[s*.05,.093,.192],[.037,.011,.013],z,'glow')
 }
 lozenge(body,a,[0,.275,.198],[.059,.134,.054],z,'glow')
 for(let s of [-1,1]){
  let k=s<0?'L':'R'
  let arm=bone(body,'arm'+k,s*.235,.351,0),fore=bone(arm,'fore'+k,0,-.32,0),hand=bone(fore,'hand'+k,0,-.317,0)
  oval(arm,dark,[0,0,0],[.148,.149,.185])
  if(!keeper)for(let j=0;j<3;j++)tip(arm,j%2?dark:gilt,[0,.052,.016],[s*.168,.146,.014-j*.062],[s*(.278+j*.062),.313-.058*j,-.051-j*.075],.052)
  pipe(arm,black,.098,.085,.347,[0,-.186,0],[1,1,1],z,'mesh')
  pipe(fore,dark,.099,.057,.365,[0,-.155,0])
  for(let j=0;j<3;j++)ring(fore,j===1?a:gilt,[0,-.036-.12*j,0],.103-j*.012,.014,[half,0,0],[1,1,1],j===1?'glow':'metal')
  oval(hand,dark,[0,-.07,.041],[.073,.081,.074],z,'metal')
  if(s===1){
   link(hand,keeper?darkgold:0x4a3522,[0,-.632,0],[0,.552,0],.021,.025)
   if(judge){
    // The scale: a beam on the staff with two pans.
    link(hand,gilt,[-.36,.6,0],[.36,.6,0],.02,.02);lozenge(hand,a,[0,.68,0],[.05,.12,.05],z,'glow')
    for(const h of [-.36,.36]){
     for(const k of [-1,1])link(hand,darkgold,[h,.6,0],[h+k*.12,.27,0],.007,.007)
     pipe(hand,gilt,.15,.09,.05,[h,.25,0]);ring(hand,darkgold,[h,.275,0],.15,.013,[half,0,0])
    }
   }else if(mute){
    // A clapper without its bell.
    link(hand,0x7d93a3,[0,.55,0],[0,.8,0],.03,.05);lozenge(hand,0x8aa3b4,[0,.9,0],[.13,.17,.13],z,'metal',1);ring(hand,a,[0,.78,0],.1,.014,[half,0,0],[1,1,1],'glow')
   }else if(buyer||bare){
    // A crook with one bell on it, still ringing.
    curve(hand,0x4a3522,[[0,.55,0],[0,.76,.02],[.1,.86,.02],[.22,.8,.02],[.23,.72,.02]],.02,'leather')
    pipe(hand,gilt,.03,.1,.17,[.23,.6,.02]);oval(hand,a,[.23,.49,.02],[.035,.035,.035],z,'glow')
   }else if(sands){
    // The little glass he turns over whenever it runs dry.
    for(const h of [.58,.98])ring(hand,gilt,[0,h,0],.13,.02,[half,0,0])
    pipe(hand,a,.1,.012,.19,[0,.875,0],[1,1,1],z,'glow',12);pipe(hand,a,.012,.1,.19,[0,.685,0],[1,1,1],z,'glow',12)
    for(let i=0;i<3;i++){const t=i*TAU/3;link(hand,darkgold,[Math.cos(t)*.125,.58,Math.sin(t)*.125],[Math.cos(t)*.125,.98,Math.sin(t)*.125],.012,.012)}
   }else if(keeper){
    // The hammer of the eighth bell.
    pipe(hand,0x5d4a2c,.15,.15,.58,[0,.66,0],[1,1,1],[half,0,0],'metal',14)
    for(const h of [-.27,-.1,.1,.27])ring(hand,gilt,[0,.66,h],.152,.02)
    for(const h of [-.3,.3])oval(hand,a,[0,.66,h],[.09,.09,.02],z,'glow')
    lozenge(hand,gilt,[0,.88,0],[.05,.11,.05])
   }else{
    // A lantern on a pole in one hand, a brass gong in the other.
    link(hand,0x4a3522,[0,.552,0],[0,.60,.24],.018,.014)
    oval(hand,a,[0,.40,.24],[.12,.15,.12],z,'glow')
    for(const h of [.27,.53])ring(hand,gilt,[0,h,.24],.075,.02,[half,0,0])
   }
  }
  if(host&&s<0){
   // The ledger every guest is written into.
   piece(hand,new T.BoxGeometry(.3,.38,.07),0x5a1f1a,[-.02,-.15,.12],[-.5,0,.1],[1,1,1],'leather');piece(hand,new T.BoxGeometry(.26,.34,.075),0xe6dcc2,[-.02,-.148,.125],[-.5,0,.1],[1,1,1],'cloth')
  }else if(!keeper&&s<0){pipe(hand,0xb08a3e,.20,.20,.035,[0,-.17,.09],[1,1,1],[half,0,0],'metal',18);oval(hand,0xd9b25c,[0,-.17,.12],[.06,.06,.03],z,'metal')}
  const leg=bone(hips,'thigh'+k,s*.111,0,0),calf=bone(leg,'calf'+k,0,-.355,0)
  pipe(leg,dark,.101,.082,.333,[0,-.163,0],[1,1,1],z,'leather')
  pipe(calf,dark,.088,.056,.33,[0,-.172,0])
  oval(calf,black,[0,-.33,.035],[.091,.071,.137],z,'leather')
 }
 engraving(hips,body,dark)
 return freezeParts(root)
}
const TAU=2*Math.PI
const people=['carver','icecutter','drownling','prior','scholar','nightwatch','mender','hourman','puppet','backward'],bigger=new Set(['tally','suit','lamplighter',...people])
const mobScale={ballast:1.96,soaked:1.12,whale:2.53,ray:1.08,moon:.54,moth:.91,hound:1.05,wolf:1.12,stag:1.55,elk:1.00,wyrm:2.34,crab:1.04,warden:2.22,curator:1.68,watch:1.66,keeper:1.8,judge:1.78,host:1.62,mute:1.84,buyer:1.72,bare:1.72,sands:1.86,delver:1.8,listener:1.8,headless:1.9,taxer:1.9,pourer:1.8,tally:1.12,suit:1.12,lamplighter:1.12,...Object.fromEntries(people.map(k=>[k,1.12])),jar:1.12,wisp:1.01,scribe:1.05,soldier:1.12,moss:1.25,mirror:1.1,acolyte:1.12}
function damp(x,y,s){return x+(y-x)*s}
/** The light of a fully forged hero: the outline glows and a band of light
 * climbs the body. xyz is the colour, w the strength (0 costs nothing). Dark
 * armour gains light; white cloth has no room for more, so it takes the hue. */
function lit(shader,light,edge=3.1){
 shader.uniforms.aura=light.aura;shader.uniforms.auraTime=light.time;shader.uniforms.worn=light.worn
 // Every piece keeps its own light: gearPart says which one a point belongs to.
 shader.vertexShader='attribute float gearPart;uniform vec4 worn[6];varying vec4 piece;varying float along;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n piece=worn[int(gearPart+.5)];along=position.x*2.+position.y*3.+position.z*2.;')
 // Two soft edge reflections follow the surface, so overlapping dark
 // silhouettes separate without outlines, point lights or a screen pass.
 shader.fragmentShader='uniform vec4 aura;uniform float auraTime;varying vec4 piece;varying float along;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  float bevel=1.-clamp(abs(normal.z),0.,1.);
  vec3 skyEdge=mix(vec3(.34,.18,.064),vec3(.085,.225,.34),smoothstep(-.52,.57,normal.x));
  outgoingLight+=skyEdge*bevel*bevel*smoothstep(-.36,.64,normal.y+.45*abs(normal.x));
  #include <opaque_fragment>
  if(aura.w>0.){
   vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
   float rim=pow(1.-abs(dot(normal,eye)),${edge.toFixed(1)});
   float band=pow(.5+.5*sin(vViewPosition.y*3.6+auraTime*2.1),14.);
   float glow=aura.w*(rim*(1.05+.25*sin(auraTime*2.6))+band*.3);
   float pale=smoothstep(.12,.6,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)));
   gl_FragColor.rgb=mix(gl_FragColor.rgb+aura.rgb*glow,mix(gl_FragColor.rgb,pow(aura.rgb,vec3(1.35))*1.25,min(.85,glow*1.15)),pale);
  }
  if(piece.w>0.){
   vec3 look=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
   float rim=pow(1.-abs(dot(normal,look)),2.2),blade=step(.6,piece.w);
   float run=pow(.5+.5*sin(along*2.2-auraTime*3.1),9.),beat=.86+.14*sin(auraTime*2.4);
   float shine=piece.w*beat*(rim*mix(.8,.62,blade)+blade*(.06+.5*run));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,piece.rgb*(.35+gl_FragColor.rgb),min(.6,shine*.5))+piece.rgb*shine*.3;
  }`)
}
/** The same shape in other weather: dark tone, light tone, colour of its light,
 * how much of the old colour is left, and how much frost or dust lies on it. */
const coats={
 ice:[0x1c3a52,0xb9e2f2,0x9be9ff,.16,.55],rime:[0x5c6f7c,0xf2f7fa,0xcfeaff,.2,.8],
 sand:[0x5a3d1e,0xe9c98c,0xffb347,.22,.35],brass:[0x4a2c12,0xd79a4a,0xff8a3c,.18,.12],night:[0x15101f,0x6d5a86,0xff9d5c,.25,0],root:[0x2a1c12,0x8f9a52,0xffc35a,.2,.35],
 stone:[0x2b2a2c,0x9a9184,0xffc97a,.06,.5]
}
function dyed(shader,coat){
 const [lo,hi,glow,keep,dust]=coat
 Object.assign(shader.uniforms,{coatLo:{value:col(lo)},coatHi:{value:col(hi)},coatGlow:{value:col(glow)},coatAmt:{value:new T.Vector2(keep,dust)}})
 shader.fragmentShader='uniform vec3 coatLo,coatHi,coatGlow;uniform vec2 coatAmt;\n'+shader.fragmentShader.replace('float roughnessFactor=',`
   float coatLum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
   vec3 coatTone=mix(coatLo,coatHi,smoothstep(.0,.42,coatLum));
   coatTone=mix(coatTone,coatHi*1.12,coatAmt.y*smoothstep(.34,.62,patina)*smoothstep(.15,.9,restPt.y));
   diffuseColor.rgb=mix(mix(coatTone,diffuseColor.rgb,coatAmt.x),coatGlow,wisp);
   float roughnessFactor=`)
}
// Warm worn edges distinguish elites even with names hidden. Bosses
// pick up cooler steel along their silhouette. Reuse the baked occlusion
// and patina in forgedSurface, without a second mesh or texture fetch.
function finishFoe(shader,finish){
 shader.uniforms.foeRank=finish
 shader.uniforms.contactLight=finish.light
 shader.fragmentShader='uniform float foeRank; uniform vec4 contactLight;\n'+shader.fragmentShader
  .replace('float metalnessFactor=',`
    roughnessFactor-=.09*steel*smoothstep(.13,.67,patina);
    float metalnessFactor=`)
  .replace('outgoingLight+=edgelight*fres*edge;',`
    outgoingLight+=edgelight*fres*edge;
    vec3 metalRim=mix(vec3(1.,.53,.15),vec3(.42,.77,1.),step(1.5,foeRank));
    float bevel=smoothstep(-.58,.46,normal.y)*(.36+.64*smoothstep(.12,.53,patina));
    outgoingLight+=metalRim*min(foeRank,1.)*bevel*(1.25*fres+.29*sheen)*(1.-wisp);
    outgoingLight+=edgelight*(.06*steel+.025*step(7.5,materialID))*sheen;
    // Incoming direction is in world space, the skinned normal in view space.
    if(contactLight.w>0.){
     vec3 incoming=mat3(viewMatrix)*contactLight.xyz;
     float faced=smoothstep(-.24,.84,dot(normal,incoming));
     vec3 glint=mix(vec3(1.,.34,.067),vec3(1.,.91,.53),steel);
     outgoingLight+=contactLight.w*glint*faced*(.63+1.6*fres+.7*sheen);
    }`)
}
/** The colours a body wears its pieces in: ice, violet, gold flame. */
const pieceLight=[null,[.34,.70,.96],[.45,.36,.98],[1,.52,.14]]
const slotBone=n=>/^(held|halberd|upperString|lowerString)/.test(n)?1:/^(neck|hair)/.test(n)?2:/^(fore|hand)/.test(n)?4:/^(calf|foot)/.test(n)?5:/^(chest|hips|arm|thigh|skirt|mantle|hem)/.test(n)?3:0
/** Marks a skinned body with the piece each point is covered by. */
function pieces(geo,bones){
 if(geo.attributes.gearPart)return
 const of=bones.map(b=>{for(let p=b.parent;p;p=p.parent)if(heldBones.has(p.name))return 1;return slotBone(b.name)}),ix=geo.attributes.skinIndex,wt=geo.attributes.skinWeight,a=new Uint8Array(ix.count)
 for(let i=0;i<a.length;i++){let k=0;for(let j=1;j<4;j++)if(wt.getComponent(i,j)>wt.getComponent(i,k))k=j;a[i]=of[ix.getComponent(i,k)]||0}
 geo.setAttribute('gearPart',new T.BufferAttribute(a,1))
}
/** Soft light that clings to a held weapon and drifts off it. Points are spread
 * over the weapon once, bone by bone, and ride on the bone that holds them. */
const embers=new WeakMap()
function spread(geo,bones){
 if(embers.has(geo))return embers.get(geo)
 const pos=geo.attributes.position,ix=geo.attributes.skinIndex,part=geo.attributes.gearPart,ids=geo.index.array,a=v(),b=v(),c=v(),tris=[],out=[]
 let area=0
 for(let i=0;i<ids.length;i+=3){
  if(part.getX(ids[i])!==1)continue
  a.fromBufferAttribute(pos,ids[i]);b.fromBufferAttribute(pos,ids[i+1]);c.fromBufferAttribute(pos,ids[i+2])
  area+=b.clone().sub(a).cross(c.clone().sub(a)).length();tris.push([area,ids[i],ids[i+1],ids[i+2]])
 }
 let r=.37;const rng=()=>r=(r*997.13+.171)%1,by=new Map()
 // A small blade takes fewer points than a halberd and shield, so both shine alike.
 const many=Math.round(Math.min(66,Math.max(36,area*26)))
 for(let n=0;n<many&&tris.length;n++){
  const w=(n+rng())/many*area,t=tris.find(t=>t[0]>=w)||tris.at(-1);let p=rng(),q=rng();if(p+q>1){p=1-p;q=1-q}
  a.fromBufferAttribute(pos,t[1]);b.fromBufferAttribute(pos,t[2]).sub(a);c.fromBufferAttribute(pos,t[3]).sub(a)
  const at=a.clone().addScaledVector(b,p).addScaledVector(c,q),bone=ix.getX(t[1]);if(!by.has(bone))by.set(bone,[])
  by.get(bone).push(at.applyMatrix4(bones[bone].userData.unbind),rng())
 }
 for(const [bone,l] of by){
  const g=new T.BufferGeometry(),n=l.length/2
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(l.filter((_,i)=>!(i%2)).flatMap(p=>[p.x,p.y,p.z])),3))
  g.setAttribute('seed',new T.BufferAttribute(new Float32Array(n).map((_,i)=>l[2*i+1]),1));out.push([bone,g])
 }
 embers.set(geo,out);return out
}
const emberMat=light=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{light:{value:light.worn.value[1]},auraTime:light.time,tall:{value:400}},
 vertexShader:`attribute float seed;uniform vec4 light;uniform float auraTime,tall;varying float a;
void main(){
 // Half of them stay as a glow on the metal, the rest rise and go out.
 float k=light.w-.42,loose=step(.78-.5*k,seed),life=fract(auraTime*(.32+.3*seed)+seed*7.3),rise=loose*life;
 vec4 at=modelMatrix*vec4(position,1.);
 at.y+=rise*(.1+.17*light.w);at.x+=loose*sin(auraTime*2.+seed*40.)*.035*life;
 gl_Position=projectionMatrix*viewMatrix*at;gl_Position.z-=.0006*gl_Position.w;
 float size=mix(.40+.05*sin(auraTime*2.4+seed*20.),(.07+.07*light.w)*(1.-.55*life),loose);
 gl_PointSize=size*length(modelMatrix[1].xyz)*projectionMatrix[1][1]*tall*.5/gl_Position.w;
 a=mix(.05+.13*k,(.35+.75*k)*sin(3.1416*life),loose);
}`,
 fragmentShader:`uniform vec4 light;varying float a;
void main(){float d=length(gl_PointCoord-.5)*2.,f=max(0.,1.-d);f*=f;vec3 c=mix(light.rgb,vec3(1.),.2*f)*f*a;float m=max(.0001,max(c.r,max(c.g,c.b)));gl_FragColor=vec4(c/m,m);}`})
const lights=[[0,0,0,0],[.34,.80,1,1.05],[1,.56,.14,1.4]]
export const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Skirt panels are pushed by whichever leg reaches them: the front ones by a
// leg swinging forward, the back ones by a leg or heel going back.
const bend=q=>2*Math.atan2(q.x,q.w)
function drape(b,sec,move,stride,turn,loss){
 const alive=1-loss,air=Math.sin(sec*2.1)
 for(const s of ['L','R']){
  const g=s==='L'?-1:1,leg=shortest(bend(b['thigh'+s].quaternion)),knee=Math.max(0,shortest(bend(b['calf'+s].quaternion)))
  b['skirtF'+s].rotation.set(Math.min(.12*move,leg*.96)+.012*air,0,(.02+.05*move)*g*alive)
  b['skirtB'+s].rotation.set(Math.max(0,leg)*.92+Math.max(0,knee-.35)*b['skirtB'+s].userData.kick+(.1*move+.02*air)*alive,0,(-.05*turn+.03*g*move)*alive)
 }
 if(!b.hairEnd)return
 const lean=b.hips.rotation.x+b.chest.rotation.x
 b.hair.rotation.set((Math.max(-.1,.06*move-.35*lean)+.012*air)*alive,0,(-.09*turn-.03*stride)*alive)
 b.hairEnd.rotation.set((.12*move+.03*Math.sin(sec*2.1-.9))*alive,0,(-.09*turn-.05*stride)*alive)
}
/** False once a painted body has arrived for an actor still wearing the old one. */
export const current=a=>a.painted===undefined||a.painted===!!bodyFor(a.role||a.type)
const sole=v(),turned=new T.Quaternion(),hung=(body,s)=>{const j=joints(body.rig,body.k);return new T.Quaternion().setFromEuler(new T.Euler(0,0,(s==='L'?-1:1)*(j.armTurn+j.foreTurn)))}
/** A boss in its painted body, carrying only what was made to be carried. */
function crowned(type,body){
 let base;const b=n=>base.getObjectByName(n)
 try{loose=true;base=(wreckBodies[type]||BEASTS[type])(type).template}finally{loose=false}
 // The mask breaks along the painted one, which is smaller than the old.
 const wound=base.getObjectByName('wound'),[y,z]=body.rig.mask||[]
 if(wound&&y){const at=bone(wound.parent,'mask',0,y*body.k,z*body.k);at.scale.setScalar(.37);at.add(wound);wound.position.set(0,0,0)}
 if(body.rig.crate){const [y,z]=body.rig.crate,c=b('crate');c.position.set(0,(y-body.rig.chest)*body.k,z*body.k);c.userData.home=c.position.toArray()}
 if(body.rig.pool){const [y,z,s]=body.rig.pool,p=b('pool');p.position.set(0,(y-body.rig.neck)*body.k,z*body.k);p.scale.setScalar(s)}
 for(const s of ['L','R'])bone(b('fore'+s),'sleeve'+s,0,-.6*joints(body.rig,body.k).lower,0)
 for(const [n,v] of Object.entries(body.rig.prop||{}))b(n).scale.setScalar(v)
 return fitSkeleton(base,body,carry)
}
export function makeActor(kind,livery=0,island=0){
 if(typeof kind!=='number'||!validLivery(livery))livery=0
 const [weapon,outfit]=unpackLivery(livery)
 const type=shape(kind),coat=type!==kind&&coats[kind.slice(type.length+1)]
 if(standIn[type]&&!bodyFor(type)){const a=makeActor(standIn[type]);a.setScale(bigger.has(type)?1.15:.75);a.painted=false;return a}
 const isHuman=typeof type==='number',look=isHuman?manner(type):type,quad=['hound','wolf','stag','elk','wyrm'].includes(type)
 const aerial=['moon','moth','wisp','ray'].includes(type),swim=type==='whale'||aerial
 const f=isHuman?makeHuman:wreckBodies[type]||BEASTS[type]||(quad?makeWolf:aerial?makeRay:swim?makeSwimmer:makeFoe)
 const painted=bodyFor(kind)||null,king=isHuman||wild[type]?null:kings[type],craft=isHuman?null:wild[type],baseKey=painted?type+':painted':type
 const profiled=[1,2,3,7,9,11].includes(look)
 const blade=isHuman&&weapon?(profiled?(weapon>=32?3+weapon%2:1+weapon%4):1+weapon%2):0
 const kit=isHuman?'':islandKit(type,kind,island)
 const key=kit?'island:'+kit:blade?baseKey+':blade'+blade:baseKey
 if(!prototypes.has(key)){
  const made=craft?creature(type,painted):king&&painted?crowned(type,painted):f(look,painted,blade,kit)
  // Weapon meshes and armour materials share one bound body.
  if(painted&&painted.boundBody)made.body=painted.boundBody
  else if(painted){
   // Skin the painted body once, against the fitted skeleton in its bind pose.
   const bones=[];made.template.updateMatrixWorld(true);made.template.traverse(b=>bones.push(b))
   made.body=painted.geometry.clone();craft?skinNear(made.body,type,bones,painted.k,smooth):skin(made.body,bones,painted.rig,painted.k)
   painted.boundBody=made.body
  }
  prototypes.set(key,made)
 }
 const {geo,template,body}=prototypes.get(key)
 const space=new T.Group(),root=template.clone(true),skel=[],all={}
 root.traverse(b=>{all[b.name]=b;skel.push(b)})
 const light=isHuman?{aura:{value:new T.Vector4()},time:{value:0},worn:{value:Array.from({length:6},()=>new T.Vector4())}}:null
 const finish=isHuman?null:{value:0,light:{value:new T.Vector4(0,0,0,0)}}
 const bodyMat=mat?.clone()
 // Old brass and wood, no brighter than the painted cloth beside them.
 if(king&&painted)bodyMat?.color.setRGB(...painted.rig.iron||[.56,.52,.47])
 if(bodyMat){
  if(light)bodyMat.onBeforeCompile=shader=>{mat.onBeforeCompile(shader);trimKit(shader,weapon,outfit,painted?.2:1);lit(shader,light);cel(shader)}
  else{
   const artisan=['host','stag','whale','watch'].includes(type)
   bodyMat.customProgramCacheKey=()=>artisan?type:wreckBodies[type]&&!painted?'brine':(kit?'island-':'')+(coat?'coated-beast':'beast')
   bodyMat.onBeforeCompile=shader=>{mat.onBeforeCompile(shader);if(coat)dyed(shader,coat);if(artisan)heirloom(shader,type);if(wreckBodies[type]&&!painted)brine(shader);if(kit)tidemark(shader,kit);finishFoe(shader,finish);cel(shader,[1,.62,.42])}
  }
 }
 const props=new T.SkinnedMesh(geo,bodyMat)
 props.add(root);root.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(skel)
 if(isHuman){pieces(geo,skel);if(body)pieces(body,skel)}
 props.bind(skeleton);props.castShadow=true;props.receiveShadow=true;props.frustumCulled=false
 let mesh=props,skinMat=null
 if(body){
  skinMat=painted.material.clone()
  // Long fabric settles against the local floor after skinning. This also
  // catches boot tips and the lower edge of the cape when the body falls.
  if(outfit)skinMat.customProgramCacheKey=()=>'pattern-mail'
  skinMat.onBeforeCompile=shader=>{
   // The clothes are painted for this one person, so armour dyes them and
   // never covers them: plates (7) take a wash of the colour, cloth a breath.
   if(outfit){
    shader.uniforms.mailColor={value:enamel(outfit)}
    shader.uniforms.collar={value:painted.rig.neck*painted.k-.02}
    shader.vertexShader='attribute float _part; uniform float collar; varying float dyeing;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n dyeing=abs(_part-7.)<.5?.24:_part<.5&&position.y<collar?.08:_part>5.5&&_part<6.5?.15:0.;')
    shader.fragmentShader='uniform vec3 mailColor; varying float dyeing;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     // Gold trim and skin keep their own colour.
     float dyeLight=dot(diffuseColor.rgb,vec3(.32,.53,.15)),dyeWarm=smoothstep(.1,.3,diffuseColor.r-diffuseColor.b);
     diffuseColor.rgb=mix(diffuseColor.rgb,mailColor*(.1+dyeLight*1.8),dyeing*(1.-.8*dyeWarm));`)
   }
   shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',
    '#include <skinning_vertex>\ntransformed.y=max(.002,transformed.y);')
   // Use the authored metallic channel to sharpen glints on rivets,
   // without turning skin, cloth and hair into polished metal.
   shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    float polish=smoothstep(.04,.24,metalnessFactor);
    roughnessFactor=mix(roughnessFactor,max(.28,roughnessFactor*.69),polish);
   `)
   if(light)lit(shader,light,2.3)
   cel(shader,isHuman?undefined:[1,.62,.42])
  }
  mesh=new T.SkinnedMesh(body,skinMat)
  mesh.bind(skeleton,props.matrixWorld);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false
  space.add(mesh)
 }
 const size=(isHuman?[0,1,.98,1.02,.946,.899,1.01,1.015,.9,.93,.9,.95,1,.79][look]:mobScale[type]||1.)
 space.add(props)
 // Only the simple figure needs shoulder pieces added over its cloth.
 if(outfit&&isHuman&&!body){
  const shoulders=new T.SkinnedMesh(shoulderKit(template,look,painted,outfit),bodyMat)
  shoulders.bind(skeleton,props.bindMatrix)
  shoulders.name='pauldrons';shoulders.frustumCulled=false
  shoulders.castShadow=shoulders.receiveShadow=true
  space.add(shoulders)
 }
 const hips=all.hips,ch=all.chest,hd=all.neck,h0=hips.position.y
 // A larger head reads as drawn, and shows which friend it is on a phone.
 if(isHuman&&hd)hd.scale.setScalar(body?1.24:1.1)
 let cloth=isHuman&&!body?cape(look,ch):null
 const cloak=cloth&&ch.children.find(a=>a.material===cloakBase),cloakMat=cloak&&cloakBase.clone()
 if(cloak){cloak.material=cloakMat;cloakMat.defines={...cloakBase.defines};cloakMat.onBeforeCompile=shader=>{cloakBase.onBeforeCompile(shader);lit(shader,light);cel(shader)}}
 const clips=isHuman?motion(all,look,h0):null
 const life=isHuman?null:attention(type)
 const wet=wreckBodies[type]?wreckMotion(type,king&&painted):null
 const rates=[0,2.05,2.28,2.85,1.87,2,2,2.58,1.98,2.41,2.14,2.2,2.62,2.73]
 let braced=0,form=''
 let gait=Math.random()*6,move=0,lastYaw=null,turn=0,loss=0,broken=0
 const pose=(yaw,speed,sec,dt,action='',phase=0,dying=0,unit,flinch=0,marks,reduced=false,blow=null,bearing,bladeBeat)=>{
  let f=1-Math.exp(-dt*14)
  move=damp(move,Math.min(1,speed/50),f)
  if(lastYaw===null)lastYaw=yaw
  let spin=shortest(yaw-lastYaw)
  lastYaw+=spin*(1-Math.exp(-dt*23));turn=damp(turn,Math.sin(spin),f)
  space.rotation.y=lastYaw+(type==='backward'?PI:0)
  gait+=dt*(9.4+Math.min(1.4,speed/58)*3.3)*move*(type==='backward'?-1:1)
  if(clips){clips.step(speed,dt,size*altScale*(unit?.scale||1));move=clips.move}
  const breathing=Math.sin(sec*(rates[look]||2.36)),stride=clips?clips.sway:Math.sin(gait)*move
  const punch=phase>0?Math.sin(PI*phase):0
  const striking=!isHuman&&(action==='wind'||action==='slam')
  // Keep the selected strike across release, when the server removes its marks.
  // A cancelled cast, fracture or death must never resume a stored swing.
  if(!striking||dying||unit?.stagger)form=''
  else if(action==='wind')form=formFor(type,unit,marks)
  const beat=form?[0,0]:striking?monsterMotion(action,phase,unit):null
  if(type==='wisp')hips.position.z=0
  if(all.jaw)all.jaw.rotation.x=0
  const windup=beat?beat[0]:action==='wind'?Math.sin(half*phase):0
  // Basic swings: a short pull-back, a fast strike and a slower settle read
  // as a hit; the symmetric bell used by skills reads as a wave.
  const combo=action==='attack2'?2:action==='attack3'?3:action==='attack'?1:0
  const crack=phase<=0||phase>=1?0:phase<.3?-.42*Math.sin(half*phase/.3):phase<.44?-.42+1.52*Math.sin(half*(phase-.3)/.14):1.1-1.1*Math.pow((phase-.44)/.56,.8)
  // What walks backwards has already struck when it draws its arm.
  if(beat&&type==='backward')beat.reverse()
  let swing=beat?beat[1]:combo?(clips?strike(phase,combo===3):crack):['Q','E','R','shot','slam'].includes(action)?punch:0
  const defending=action==='W'||action==='guard'
  braced=damp(braced,defending?1:0,1-Math.exp(-dt*21))
  const block=clips?braced:defending?1:0,skill=action==='R'?punch:0,dash=action==='dodge'?punch:0
  const isArcher=look===2||look===9,guard=look===1||look===11
  // Keep the stag on its feet long enough to take the weight on its
  // foreknees. The ordinary exponential drop is over in two phone frames.
  const fallTime=type==='stag' ? .84 : (life&&unit?.foe&&!unit.boss&&!unit.dummy ? .42 : 0)
  loss=fallTime&&!reduced?(dying?Math.min(1,loss+dt/fallTime):0):damp(loss,dying?1:0,dt?Math.min(1,dt*7):1)
  hips.position.y=h0-(isHuman?.058:0)+breathing*.009+(.022-.037*Math.cos(gait*2))*move-.109*windup-.115*block-.214*dash-.18*skill-.7*loss
  hips.rotation.set(.135*move+.097*block+.38*dash+1.17*loss,-stride*.17,-turn*.13+loss*.15)
  ch.rotation.set(.105+breathing*.015+.068*move-.17*windup+.19*swing+.2*dash+(combo===3?.34*swing:0),.25*stride+.81*windup-(combo===2?-.78:.96)*swing+.34*block,-.049*stride-.048*turn)
  if(combo===3)hips.position.y-=.07*Math.max(0,swing)
  if(clips)ch.rotation.y+=.04*breathing*(1-move)
  if(craft)stir(all,type,{sec,gait,move,turn,windup,swing,loss,unit,dt,action,phase,yaw:lastYaw})
  else if(swim){
   const flight=type==='whale'?sec*1.65+move*.28:sec*3.85+move*1.91
   hips.position.y+=Math.sin(flight)*.077
   hips.rotation.y=.073*Math.cos(flight)
   hips.rotation.x=.09*Math.sin(flight)-.25*windup+.28*swing
   all.tail.rotation.x=.26*Math.cos(flight+.8)
   all.tail.rotation.y=.34*Math.sin(flight)
   const butterfly=type==='moon'||type==='moth'||type==='wisp'
   all.finL.rotation.z=butterfly?-.41+.72*Math.sin(sec*(type==='moth'?12.9:23.34)+.13*move):type==='ray'?-.14+.34*Math.sin(flight):.12+.51*Math.sin(flight)
   if(butterfly)ch.rotation.x=-.28+.18*Math.sin(flight)+.43*swing
   if(hd)hd.rotation.set(.05*Math.sin(flight)-.1*windup,0,0)
   all.finR.rotation.z=-all.finL.rotation.z
  }else if(isHuman||!quad){
   if(type==='warden'||type==='curator'&&!painted||type==='wisp')hips.position.y+=Math.sin(sec*2.89)*.056
   if(hd)hd.rotation.set(-.09-.112*move+windup*.165,-.095*stride+.15*swing,.038*breathing)
   if(type==='crab'){
    all.armL.rotation.y=-.085+stride*.31-swing*.7;all.armR.rotation.y=.084+stride*.28+swing*.7
    ch.rotation.z+=.05*Math.cos(gait*2)
   }else for(const s of [-1,1]){
    if(clips&&(look===1||look===11||look===12))continue
    const k=s<0?'L':'R',a=all['arm'+k],e=all['fore'+k],b=all['thigh'+k],j=all['calf'+k],foot=all['foot'+k],hand=all['hand'+k]
    const g=gait+(s<0?PI:0),cos=Math.cos(g),sin=Math.sin(g),left=s>0
    if(!clips){
     b.rotation.set(-.21+(.598*sin-.181)*move-.24*block-.31*dash+.18*s*(1-move),.119*s,.142*s-.09*turn)
     j.rotation.set(.339+move*(.065+.834*Math.max(0,cos))+.215*block+.287*dash,0,0)
     if(foot)foot.rotation.set(-.091+move*.27*cos,.08*s,0)
    }
    const raise=left?-.03:0
    let aa=-.192-.126*s+.026*breathing+raise+(clips?(.15*move-s*clips.arm*.62*(1-.74*punch)):(-sin*.525+.22)*move)-(left&&guard?block*1.01+1.08*swing:0)
    let ee=-.39-(isHuman?.24+.16*s:.12)-(clips?.34*move-.13*s*clips.arm:move*(.41-.22*cos))
    if(!left||!guard){aa+=-1.47*swing-2.01*windup-.62*skill-.36*block;ee+=.67*swing-.65*windup}
    if(look===3){aa-=.067;ee-=.67}
    if(isArcher){aa+=left?-.89*swing:-.294*swing;ee+=left?.52*swing:-1.02*swing}
    a.rotation.set(aa,-s*.144+.21*swing,(isHuman?.18:king&&painted?painted.rig.spread:.26)*s+s*.077*move+s*skill*.76)
    e.rotation.set(ee,0,-.055*s-.158*s*swing)
    if(hand)hand.rotation.set(isArcher?.872+move*.22:guard?.388:.679+.253*move,.11*s,.046*s)
   }
   if(all.mantle){
    // Keep the armoured shoulders above the raised arms. The two cape
    // segments trail the torso and lift progressively as speed increases.
    const force=Math.max(0,swing)
    all.mantle.rotation.set(.12+.26*move+.08*dash+.06*force+.022*Math.sin(sec*2.1),.13*ch.rotation.y,-.1*turn)
    all.hem.rotation.set(.04+.2*move+.055*Math.sin(sec*2.1-.9)+.076*stride,.09*stride+.08*force,-.07*turn+.022*Math.sin(sec*2.4))
   }
   if(clips&&!all.mantle&&look!==1&&look!==11&&look!==12){
    weaponPose(all,look,action,phase,move,clips.arm,swing,block,skill,sec,reduced)
   }
   if(clips)clips.play(sec,dt,action,phase,dying,unit,spin,reduced,bladeBeat)
   if(all.skirtFL)drape(all,sec,move,stride,turn,loss)
   if(cloth)cloth(sec,move,gait*.4,turn,loss)
  }else {
   hd.rotation.set(.081+Math.sin(sec*2.1)*.078-.42*windup+.46*swing,.052*Math.sin(sec*1.71),-.018)
   all.tail.rotation.x=0
   all.tail.rotation.y=.212*Math.sin(gait)+.117*Math.cos(sec*2.8)
   ch.rotation.y=-stride*.11+.34*windup-.48*swing
   // Hind legs load under the hips before a pounce, forelegs reach on release.
   if(striking&&!form)hips.rotation.x+=.08*windup-.09*swing
   if(type==='wyrm'){
    all.wingL.rotation.set(-.58+.25*Math.sin(sec*2.55),-.26,-.157-.28*Math.sin(sec*2.55))
    all.wingR.rotation.set(-.58+.25*Math.sin(sec*2.55),.26,.157+.28*Math.sin(sec*2.55))
   }
   for(const s of [-1,1])for(const l of ['b','f']){
    const k=l+(s<0?'L':'R'),d=l==='b'?1:-1,step=Math.sin(gait+(s<0?PI:0))*d*move
    all['thigh'+k].rotation.x=step*.588-.079-d*.117*move
    all['calf'+k].rotation.x=.12+(Math.cos(gait)*d*s*move)*.364
    all['paw'+k].rotation.x=-step*.3
    if(striking&&!form){
     const bend=l==='b'?.38*windup:.21*windup-.25*swing
     all['thigh'+k].rotation.x-=bend
     all['calf'+k].rotation.x+=1.55*bend
     all['paw'+k].rotation.x-=.55*bend
    }
   }
  }
  if(!isHuman&&!craft)habit(all,type,{sec,gait,move,turn,windup,swing,loss,unit,dt,action,phase})
  // What a painted hand holds sits in the fist measured on it.
  if(king&&painted&&all.stave)all.stave.position.fromArray(all.handR.userData.palm)
  if(king&&painted&&all.tether)all.tether.position.fromArray(all.handR.userData.palm)
  if(form)strikePose(all,form,action,phase,reduced)
  if(!isHuman&&unit?.foe){
   const weight=unit.boss ? 1 : (unit.elite||unit.chief) ? .55 : 0
   const plant=weight*windup
   broken=damp(broken,unit.stagger&&!dying?1:0,1-Math.exp(-dt*12))
   if(!reduced&&(broken>.001||loss>.001||flinch))collapse(all,type,broken,loss,flinch)
   // Recoil is local to the spine. Never carry the target off its floor mark.
   hips.position.y-=plant*.07+broken*(quad?.07:.14)
   ch.rotation.x+=.14*weight*swing+.3*broken-.19*flinch
   ch.rotation.z+=.15*broken+flinch*.22
   if(hd)hd.rotation.x+=.25*broken-.12*flinch
   if(blow&&!reduced&&!dying&&!unit.stagger)respond(all,blow,lastYaw,unit)
   if(!quad&&!swim&&!craft&&type!=='crab'){
    for(const side of ['L','R']){
     const thigh=all['thigh'+side],calf=all['calf'+side]
     const load=plant*.18+broken*.29
     thigh.rotation.x-=load;calf.rotation.x+=1.8*load
     all['arm'+side].rotation.x-=plant*.31
    }
   }
  }
  if(king&&painted){
   // However low the blow, the lower foot stands on the floor and not in it.
   let low=9;const deep=king.ankle*painted.k
   for(const s of ['L','R'])for(const z of [-.03,.1]){
    sole.set(0,-deep,z*painted.k)
    for(const n of ['foot','calf','thigh'])sole.applyQuaternion(all[n+s].quaternion).add(all[n+s].position)
    low=Math.min(low,sole.applyQuaternion(hips.quaternion).y)
   }
   hips.position.y+=(-low-hips.position.y)*(1-loss)
  }
  // Sleeves keep hanging straight down, whatever the arm in them does.
  if(king&&painted)for(const s of ['L','R']){
   turned.copy(hips.quaternion).multiply(ch.quaternion).multiply(all['arm'+s].quaternion).multiply(all['fore'+s].quaternion).invert()
   all['sleeve'+s].quaternion.identity().slerp(turned.multiply(all['sleeve'+s].userData.hang??=hung(painted,s)),.82*(1-loss))
  }
  space.scale.setScalar(size*altScale)
  const clip=unit?.study&&!dying&&study(unit)
  if(wet)wet(all,unit,action,phase,sec,gait,move,loss,flinch,reduced,marks,lastYaw)
  if(clip)perform(all,clip,reduced)
  if(life)return life(all,unit,sec,dt,lastYaw,bearing,move,reduced||!!clip||(!dying&&!!action),loss)
 }
 let altScale=1,veil=null
 return {space,pose,mesh,size,livery,finish,get attackForm(){return form},painted:!!painted,setScale(x){altScale=x},setAura(n,sec,edge=0,rich=true,bright=1){
  if(!light)return
  light.aura.value.fromArray(lights[n]||lights[0]);light.aura.value.w*=painted?.rig.aura||1;light.time.value=sec
  // The whole-set light already covers the body, so then only the weapon adds its own.
  for(let i=0;i<5;i++){const s=edgeOf(edge,i),c=pieceLight[s];if(c)light.worn.value[i+1].set(...c,i?n?0:.22+.09*s:(.7+.25*s)*bright);else light.worn.value[i+1].set(0,0,0,0)}
  const show=rich&&edgeOf(edge,0)>0
  if(show&&!veil){
   const m=emberMat(light),px=new T.Vector2();veil=[]
   skel.forEach((b,i)=>b.userData={...b.userData,unbind:skeleton.boneInverses[i]})
   for(const [i,g] of spread(geo,skel)){
    const p=new T.Points(g,m);p.frustumCulled=false;p.renderOrder=3
    p.onBeforeRender=gpu=>{const t=gpu.getRenderTarget();m.uniforms.tall.value=t?t.height:gpu.getDrawingBufferSize(px).y;m.uniformsNeedUpdate=true}
    skel[i].add(p);veil.push(p)
   }
  }
  if(veil)for(const p of veil)p.visible=show
 },dispose(){veil?.[0]?.material.dispose();clips?.dispose();skeleton.dispose();bodyMat?.dispose();skinMat?.dispose();cloakMat?.dispose();if(cloth)ch.children.filter(a=>a.isMesh).forEach(a=>a.geometry.dispose());space.removeFromParent()}}
}
export function warmModel(type){
 if(!prototypes.has(type)){const t=makeActor(type);t.dispose()}
}
