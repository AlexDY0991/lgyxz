/** Painted hero bodies made with an image-to-3D tool, bound onto the game's
 * own hero skeleton so every existing pose, swing and skill keeps working.
 *
 * Each body is one textured mesh standing in an A-pose, facing +Z, feet on
 * y = 0. `rigs` says, in the mesh's own units, where its joints are; makeHuman
 * moves its bones there, and `skin` gives every vertex weights for the
 * nearest bones. Held props (shield, halberd) stay procedural, on hand bones. */
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { kings } from './kings.js'

const S=Math.sin,C=Math.cos
export const linkModel=n=>globalThis.CHIME_FILES?.['model:'+n]||'public/models/'+n+'.glb'

/** Joints of each body in its source units; x is the +X (shield) side. */
export const rigs={
 // The part tags written by tools/heroes.py keep cloth, hair and limbs apart;
 // the joints here are the ones it measures with.
 // `split`: half the width over which the left skirt panel hands over to the right.
 // A `cape` hangs on two bones of its own: where each pivots, and how far back.
 1:{live:true,file:'drake',height:1.114,stand:1.9,
  hips:.58,chest:.68,neck:.945,crown:1.114,
  shoulder:[.13,.885],elbow:[.205,.745],wrist:[.29,.595],fingers:[.325,.498],
  hip:[.105,.55],knee:.31,ankle:.085,toe:.06,
  tint:.92,metal:.2,grips:'LR',handZ:.06,legZ:0,split:.07,waist:.69,armpit:[.105,.15],seam:[-.13,.17],
  // Dark armour shows added light most.
  aura:.5,cape:{top:[.8,-.085],fold:[.45,-.095]}},
 7:{live:true,file:'lark',height:1.136,stand:1.9,
  hips:.61,chest:.71,neck:.975,crown:1.136,
  shoulder:[.125,.91],elbow:[.205,.79],wrist:[.285,.66],fingers:[.35,.565],
  hip:[.085,.57],knee:.33,ankle:.085,toe:.05,
  tint:.86,grips:'L',handZ:.05,legZ:.01,split:.07,waist:.735,armpit:[.1,.145],seam:[-.05,.1]},
 8:{live:true,file:'winter',height:1.129,stand:1.86,
  hips:.63,chest:.73,neck:.965,crown:1.129,
  shoulder:[.11,.905],elbow:[.195,.775],wrist:[.275,.645],fingers:[.335,.56],
  hip:[.095,.6],knee:.34,ankle:.09,toe:.05,
  // The short cape rises with the arms, down to its fur hem.
  tint:.84,grips:'L',handZ:.015,legZ:.008,split:.07,waist:.75,armpit:[.085,.15],yoke:[.745,.765],seam:[-.05,.1]},
 9:{live:true,file:'dawn',height:1.139,stand:1.86,
  hips:.65,chest:.75,neck:.985,crown:1.139,
  shoulder:[.1,.92],elbow:[.185,.775],wrist:[.255,.655],fingers:[.295,.565],
  hip:[.075,.61],knee:.34,ankle:.1,toe:.05,
  tint:.84,grips:'R',handZ:.055,legZ:.028,split:.07,waist:.775,armpit:[.075,.12],seam:[-.07,.12]},
 10:{live:true,file:'melody',height:1.14,stand:1.92,
  hips:.62,chest:.72,neck:.95,crown:1.14,
  shoulder:[.095,.9],elbow:[.175,.775],wrist:[.25,.67],fingers:[.318,.588],
  hip:[.075,.6],knee:.335,ankle:.1,toe:.05,
  tint:.84,grips:'L',handZ:.018,legZ:.027,split:.07,waist:.72,armpit:[.07,.115],seam:[-.05,.1]},
 11:{live:true,file:'camellia',height:1.14,stand:1.88,
  hips:.62,chest:.72,neck:.965,crown:1.14,
  shoulder:[.11,.92],elbow:[.185,.775],wrist:[.25,.64],fingers:[.297,.545],
  hip:[.095,.59],knee:.33,ankle:.09,toe:.05,
  tint:.84,metal:.15,grips:'LR',handZ:.03,legZ:.035,split:.07,waist:.745,armpit:[.085,.13],seam:[-.1,.14]},
 12:{live:true,file:'blaze',height:1.126,stand:1.88,
  hips:.57,chest:.67,neck:.93,crown:1.126,
  shoulder:[.11,.88],elbow:[.18,.725],wrist:[.25,.575],fingers:[.28,.49],
  hip:[.09,.55],knee:.31,ankle:.08,toe:.05,
  tint:.95,metal:.15,grips:'L',handZ:.02,legZ:.01,split:.07,waist:.67,armpit:[.09,.135],seam:[-.05,.1],aura:.6,cape:{top:[.84,-.075],fold:[.68,-.1]}},
 // A child: her head is a larger part of her height, and she stands shorter.
 13:{live:true,file:'luna',height:1.153,stand:1.62,
  hips:.57,chest:.67,neck:.925,crown:1.153,
  shoulder:[.1,.85],elbow:[.195,.745],wrist:[.285,.645],fingers:[.35,.568],
  hip:[.08,.5],knee:.28,ankle:.09,toe:.045,
  tint:.86,grips:'L',handZ:.06,legZ:.006,waist:.7,armpit:[.08,.135],yoke:[.72,.745],collar:[.925,.945],seam:[-.05,.1],cape:{top:[.78,-.07],fold:[.45,-.09]}},
 // 沈汐 joins later and still wears her earlier body (tools/body.py).
 4:{live:true,file:'cuimin',height:1.161,stand:1.86,
  hips:.63,chest:.74,neck:.985,crown:1.161,
  shoulder:[.105,.93],elbow:[.172,.80],wrist:[.236,.674],fingers:[.272,.57],
  hip:[.065,.62],knee:.35,ankle:.10,toe:.05,
  tint:.66,metal:.2,grips:'L',handZ:.02,legZ:-.03,waist:.76,armpit:[.085,.13],seam:[-.07,.15]},
}
const bodies=new Map()
export const bodyFor=type=>bodies.get(type)

// `live` bodies are in the game for everybody; the others wait behind ?hd.
export const wantBodies=()=>/[?&]hd\b/.test(globalThis.location?.search||'')
const asked=new Map()
/** Fetches one hero's body the first time that hero is seen. Until it arrives,
 * and whenever it cannot, the hero is drawn with the simple model. */
export function askBody(type,preview=false){
 const r=rigs[type]||kings[type]
 if(!r||typeof document==='undefined'||(!preview&&!r.live&&!wantBodies()))return null
 if(!asked.has(type))asked.set(type,fetchBody(type,r).catch(e=>{
  console.warn('body',r.file,e)
  setTimeout(()=>asked.delete(type),20000)
 }))
 return asked.get(type)
}
export const loadBodies=preview=>Promise.all(Object.keys(rigs).map(type=>askBody(Number(type),preview)))
async function fetchBody(type,r){
 const g=await new GLTFLoader().loadAsync(linkModel(r.file))
 let mesh=null;g.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o})
 if(!mesh)throw Error('no mesh')
 const k=r.stand/r.height,geometry=mesh.geometry.clone()
 // Files store normals, tags and texture coordinates in small numbers.
 for(const [name,a] of Object.entries(geometry.attributes))if(!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute){
  const w=a.itemSize,out=new Float32Array(a.count*w);for(let i=0;i<a.count;i++)for(let j=0;j<w;j++)out[i*w+j]=a.getComponent(i,j)
  geometry.setAttribute(name,new T.BufferAttribute(out,w))
 }
 geometry.applyMatrix4(new T.Matrix4().makeScale(k,k,k))
 const material=mesh.material
 // Without an environment map fully metallic armour renders near black.
 const tune=globalThis.BODY_TUNE||{metal:r.metal??.85,tint:r.tint||.78}
 material.metalness=Math.min(material.metalness,tune.metal);material.color.multiplyScalar(tune.tint);if(r.dye){const [a,b,c]=r.dye,q=material.color;q.setRGB(q.r*a,q.g*b,q.b*c)}
 bodies.set(type,{geometry,material,rig:r,k,palms:r.wild?{}:clench(geometry,r,k)})
}

/** Bone placement for makeHuman, in game units, from a rig. */
export function joints(r,k){
 const y=v=>v*k,dx=(a,b)=>(b[0]-a[0])*k,dy=(a,b)=>(b[1]-a[1])*k
 const up=Math.atan2(dx(r.shoulder,r.elbow),-dy(r.shoulder,r.elbow))
 const low=Math.atan2(dx(r.elbow,r.wrist),-dy(r.elbow,r.wrist))
 return {hips:y(r.hips),chest:y(r.chest-r.hips),neck:y(r.neck-r.chest),
  arm:[r.shoulder[0]*k,y(r.shoulder[1]-r.chest)],armTurn:up,upper:Math.hypot(dx(r.shoulder,r.elbow),dy(r.shoulder,r.elbow)),
  foreTurn:low-up,lower:Math.hypot(dx(r.elbow,r.wrist),dy(r.elbow,r.wrist)),
  thigh:[r.hip[0]*k,y(r.hip[1]-r.hips)],calf:y(r.knee-r.hip[1]),foot:y(r.ankle-r.knee)}
}

/** Averages weights over mesh neighbours a few times, keeping four per vertex. */
export function smooth(geometry,idx,wt,nb){
 const n=geometry.attributes.position.count,ix=geometry.index?.array
 if(!ix)return
 // Vertices split at UV seams share a position: treat them as one. Plain
 // numbers and short lists: this runs while friends walk into view.
 const key=new Map(),rep=new Int32Array(n),pos=geometry.attributes.position,at=v=>Math.round(v*2e3)+8192
 for(let i=0;i<n;i++){const h=(at(pos.getX(i))*16384+at(pos.getY(i)))*16384+at(pos.getZ(i)),r=key.get(h)??i;if(r===i)key.set(h,i);rep[i]=r}
 const adj=Array.from({length:n},()=>[]),join=(u,w)=>{if(!adj[u].includes(w))adj[u].push(w)}
 for(let t=0;t<ix.length;t+=3)for(let e=0;e<3;e++){const u=rep[ix[t+e]],w=rep[ix[t+(e+1)%3]];if(u!==w){join(u,w);join(w,u)}}
 let W=new Float32Array(n*nb)
 for(let i=0;i<n;i++)for(let j=0;j<4;j++)if(wt[i*4+j])W[rep[i]*nb+idx[i*4+j]]+=wt[i*4+j]
 for(let i=0;i<n;i++)if(rep[i]===i){let s=0;for(let b=0;b<nb;b++)s+=W[i*nb+b];if(s>0)for(let b=0;b<nb;b++)W[i*nb+b]/=s}
 for(let it=0;it<3;it++){
  const N=new Float32Array(W.length)
  for(let i=0;i<n;i++){
   if(rep[i]!==i)continue
   const list=adj[i],m=list.length,o=i*nb
   if(!m){for(let b=0;b<nb;b++)N[o+b]=W[o+b];continue}
   for(let b=0;b<nb;b++)N[o+b]=W[o+b]*.5
   for(let j=0;j<m;j++){const q=list[j]*nb;for(let b=0;b<nb;b++)N[o+b]+=W[q+b]*.5/m}
  }
  W=N
 }
 for(let i=0;i<n;i++){
  const r=rep[i],top=[]
  for(let b=0;b<nb;b++){const w=W[r*nb+b];if(w>.01)top.push([w,b])}
  top.sort((a,b)=>b[0]-a[0]);top.length=Math.min(4,top.length)
  const s=top.reduce((a,x)=>a+x[0],0)||1
  for(let j=0;j<4;j++){idx[i*4+j]=top[j]?.[1]||0;wt[i*4+j]=top[j]?top[j][0]/s:0}
 }
}

/** The generated hands are flat and open. Rolls the four fingers around an
 * upright bar in the palm, so a held weapon sits inside a fist, and returns
 * where that bar is: {L:[x,y,z],R:[x,y,z]} in game units. Everything is measured
 * on the mesh, so each new body closes its own hands. Source models stand with
 * their palms towards the thighs and their thumbs in front. */
export function clench(geometry,r,k){
 const pos=geometry.attributes.position,nor=geometry.attributes.normal,tag=geometry.attributes._part,n=pos.count,out={}
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
 for(const [side,s] of [['L',-1],['R',1]]){
  const wx=r.wrist[0],wy=r.wrist[1],fx=r.fingers[0]-wx,fy=r.fingers[1]-wy,far=Math.hypot(fx,fy)
  // d runs from wrist to fingertips, h from the back of the hand into the palm.
  const f=[fx/far,fy/far],p=[f[1],-f[0]],hand=[]
  for(let i=0;i<n;i++){
   if(Math.round(tag.getX(i))!==4||pos.getX(i)*s<=0)continue
   const x=pos.getX(i)*s/k-wx,y=pos.getY(i)/k-wy,d=x*f[0]+y*f[1]
   if(d>0)hand.push({i,d,h:x*p[0]+y*p[1],z:pos.getZ(i)/k})
  }
  if(hand.length<20)continue
  const long=Math.max(...hand.map(v=>v.d)),knuckle=.42*long
  // Past the end of the thumb only fingers are left: they tell its height apart.
  const tips=hand.filter(v=>v.d>.72*long),edge=Math.max(...tips.map(v=>v.h))+.09*long
  const finger=hand.filter(v=>v.d>knuckle&&v.h<edge),level=mean(finger.map(v=>v.h)),middle=mean(finger.map(v=>v.z))
  // The bow or staff hand closes fully; a free hand only relaxes.
  const tight=(r.grips||'LR').includes(side),radius=long*(tight?.17:.42),most=tight?2.9:1.5
  // Fingers held apart (usually the index) come back in line as they close.
  const row=z=>{let a=0,b=0;for(const v of finger){const w=Math.exp(-(((v.z-z)/(.06*long))**2));a+=w*v.h;b+=w}return b?a/b:level}
  for(const v of hand){
   let {i,d,h,z}=v,turn=0
   if(d>knuckle&&h<edge){
    h-=(row(z)-level)*T.MathUtils.smoothstep(d,knuckle,knuckle+.2*long)
    turn=Math.min(most,(d-knuckle)/radius)
    const arm=radius-(h-level),rest=d-knuckle-turn*radius
    d=knuckle+arm*Math.sin(turn)+rest*Math.cos(turn);h=level+radius-arm*Math.cos(turn)+rest*Math.sin(turn)
   }else if(tight&&h>=edge){
    // The thumb folds over the bar from the other side.
    const w=T.MathUtils.smoothstep(d,.12*long,.5*long);h+=.1*long*w;z+=(middle-z)*.45*w
   }else continue
   pos.setXYZ(i,s*(wx+d*f[0]+h*p[0])*k,(wy+d*f[1]+h*p[1])*k,z*k)
   if(turn){
    const nx=nor.getX(i)*s,ny=nor.getY(i),a=nx*f[0]+ny*f[1],b=nx*p[0]+ny*p[1],c=C(turn),q=S(turn),a2=a*c-b*q,b2=a*q+b*c
    nor.setXYZ(i,s*(a2*f[0]+b2*p[0]),a2*f[1]+b2*p[1],nor.getZ(i))
   }
  }
  out[side]=[s*(wx+knuckle*f[0]+(level+radius)*p[0])*k,(wy+knuckle*f[1]+(level+radius)*p[1])*k,middle*k]
 }
 return out
}

/** Adds skinIndex / skinWeight to a body geometry for the given bones (in
 * skeleton order, posed at bind and with world matrices updated).
 * Parts tagged by tools/heroes.py: torso 0, legs 1, hair 2, skirt 3, arms 4,
 * head and locks over the chest 5, wide cuffs 6, shoulder plates 7, cape 8.
 * The tags keep a skirt off the legs inside it and long hair off the back. */
export function skin(geometry,bones,r,k){
 const id=Object.fromEntries(bones.map((b,i)=>[b.name,i]))
 const pos=geometry.attributes.position,tag=geometry.attributes._part,n=pos.count
 const idx=new Uint16Array(n*4),wt=new Float32Array(n*4)
 const ramp=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
 // How far past a joint a point is, across the line that halves its angle.
 const across=(a,b,c)=>{
  const u=new T.Vector2(b[0]-a[0],b[1]-a[1]).normalize(),v=new T.Vector2(c[0]-b[0],c[1]-b[1]).normalize()
  const d=u.add(v).normalize();return (x,y)=>(x-b[0])*d.x+(y-b[1])*d.y
 }
 const elbow=across(r.shoulder,r.elbow,r.wrist),wrist=across(r.elbow,r.wrist,r.fingers)
 for(let i=0;i<n;i++){
  const x=pos.getX(i)/k,y=pos.getY(i)/k,z=pos.getZ(i)/k,u=Math.abs(x),s=x<0?'L':'R',part=Math.round(tag.getX(i))
  let m=0
  const put=(name,w)=>{if(w>.004&&m<4){idx[4*i+m]=id[name];wt[4*i+m]=w;m++}}
  const limb=(w,cuff)=>{
   const e=ramp(elbow(u,y),-.03,.03),h=cuff?0:ramp(wrist(u,y),-.018,.018)
   put('arm'+s,w*(1-e));put('fore'+s,w*e*(1-h));put('hand'+s,w*e*h)
  }
  if(r.crate&&part===7)put('crate',1)
  else if(part===1){
   const a=ramp(y,r.ankle-.02,r.ankle+.03),b=ramp(y,r.knee-.045,r.knee+.045),c=ramp(y,r.hip[1]-.05,r.hip[1]+.05)
   const e=Math.max(c,r.cape?1-ramp(u,.01,.05):0)
   put('foot'+s,1-a);put('calf'+s,a*(1-b));put('thigh'+s,b*(1-e));put('hips',b*e)
  }else if(part===2){
   const a=ramp(y,r.neck-.05,r.neck+.02),b=ramp(y,r.waist-.02,r.neck-.08)
   put('neck',a);put('hair',(1-a)*b);put('hairEnd',(1-a)*(1-b))
  }else if(part===3&&r.keel){
   const a=ramp(y,...r.keel);put('keel',1-a);put('hips',a)
  }else if(part===3){
   const a=ramp(y,r.hips-.03,r.waist),side=ramp(x,-(r.split||.03),r.split||.03),back=ramp(-z,...r.seam||[-.02,.045])
   put('hips',a)
   const f=side>.5?'R':'L',near=Math.max(side,1-side),w=1-a
   put('skirtF'+f,w*(1-back)*near);put('skirtB'+f,w*back*near)
   put((back>.5?'skirtB':'skirtF')+(f==='R'?'L':'R'),w*(1-near))
  }else if(part===5){
   const a=ramp(y,r.neck-.06,r.neck+.03);put('neck',a);put('chest',1-a)
  }else if(part===4||part===6){
   // A wide sleeve hangs from the forearm by its own weight.
   const [a,b]=u<r.elbow[0]?[r.shoulder,r.elbow]:[r.elbow,r.wrist],w=part===6&&id['sleeve'+s]?.95*ramp(a[1]+(b[1]-a[1])*Math.min(1.3,(u-a[0])/(b[0]-a[0]))-y,.03,.13):0
   put('sleeve'+s,w);limb(1-w,part===6)
  }
  // Plates ride between the chest and the arm in one piece, never bending.
  else if(part===7){put('chest',.55);put('arm'+s,.45)}
  else if(part===8){
   const [t]=r.cape.top,[f]=r.cape.fold,a=ramp(y,t-.02,t+.1),b=ramp(y,f-.16,f+.14)
   put('chest',a);put('mantle',(1-a)*b);put('hem',(1-a)*(1-b))
  }
  else{
   const a=ramp(u,...r.armpit)*ramp(y,...r.yoke||[.77,.80])*(1-ramp(y,...r.collar||[.985,1.0])),c=ramp(y,r.neck-.03,r.neck+.015)*(1-ramp(u,.06,.09)),h=ramp(y,r.hips+.03,r.chest+.08)
   if(c>.01){put('neck',c);put('chest',1-c)}
   else if(a>.01){put('chest',1-a);limb(a)}
   else{put('hips',1-h);put('chest',h)}
  }
  let sum=0;for(let j=0;j<4;j++)sum+=wt[4*i+j]
  if(!sum){idx[4*i]=id.chest;wt[4*i]=sum=1}
  for(let j=0;j<4;j++)wt[4*i+j]/=sum
 }
 smooth(geometry,idx,wt,bones.length)
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
}
