/** Painted hero bodies made with an image-to-3D tool, bound onto the game's
 * own hero skeleton so every existing pose, swing and skill keeps working.
 *
 * Each body is one textured mesh standing in an A-pose, facing +Z, feet on
 * y = 0. `rigs` says, in the mesh's own units, where its joints are; makeHuman
 * moves its bones there, and `skin` gives every vertex weights for the
 * nearest bones. Held props (shield, halberd) stay procedural, on hand bones. */
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const S=Math.sin,C=Math.cos
export const linkModel=n=>globalThis.CHIME_FILES?.['model:'+n]||'public/models/'+n+'.glb'

/** Joints of each body in its source units; x is the +X (shield) side. */
export const rigs={
 1:{plate:true,file:'longge',height:1.093,stand:1.86,
  hips:.44,chest:.56,neck:.93,crown:1.09,
  shoulder:[.166,.822],elbow:[.218,.708],wrist:[.282,.555],fingers:[.30,.47],
  hip:[.097,.40],knee:.215,ankle:.06,toe:.07,
  // Behind this depth, below this height, a vertex belongs to the cape.
  cape:{z:-.085,below:.66}},
 // `robe` bodies carry the part tags written by tools/body.py.
 9:{robe:true,live:true,file:'moli',height:1.156,stand:1.86,
  hips:.60,chest:.70,neck:.985,crown:1.155,
  shoulder:[.112,.93],elbow:[.166,.79],wrist:[.252,.658],fingers:[.29,.57],
  hip:[.058,.60],knee:.335,ankle:.10,toe:.05,
  tint:.62,grips:'R',handZ:.035,legZ:-.03,waist:.75,armpit:[.082,.132]},
 8:{robe:true,live:true,file:'daqi',height:1.137,stand:1.86,
  hips:.63,chest:.72,neck:.965,crown:1.137,
  shoulder:[.105,.905],elbow:[.166,.779],wrist:[.246,.641],fingers:[.286,.545],
  hip:[.06,.63],knee:.35,ankle:.09,toe:.05,
  tint:.8,grips:'L',handZ:.03,legZ:-.02,waist:.76,armpit:[.1,.15],
  // A full coat: the front and back panels share a wide strip at the sides.
  seam:[-.07,.15]}
}
const bodies=new Map()
export const bodyFor=type=>bodies.get(type)

// `live` bodies are in the game for everybody; the others wait behind ?hd.
export const wantBodies=()=>/[?&]hd\b/.test(globalThis.location?.search||'')
const asked=new Map()
/** Fetches one hero's body the first time that hero is seen. Until it arrives,
 * and whenever it cannot, the hero is drawn with the simple model. */
export function askBody(type,preview=false){
 const r=rigs[type]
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
 geometry.applyMatrix4(new T.Matrix4().makeScale(k,k,k))
 const material=mesh.material
 // Without an environment map fully metallic armour renders near black.
 const tune=globalThis.BODY_TUNE||{metal:.85,tint:r.tint||.78}
 material.metalness=Math.min(material.metalness,tune.metal);material.color.multiplyScalar(tune.tint)
 bodies.set(type,{geometry,material,rig:r,k,palms:r.robe?clench(geometry,r,k):null})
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

// Rough limb thickness, so distance is measured in "how far outside the limb".
const reach={hips:.2,chest:.24,neck:.12,arm:.1,fore:.085,hand:.075,thigh:.11,calf:.1,foot:.09}
const kind=n=>n.replace(/[LR]$/,'')

/** Adds skinIndex / skinWeight to a body geometry for the given bones (in
 * skeleton order, posed at bind and with world matrices updated). */
export function skin(geometry,bones,r,k){
 if(r.robe)return robeSkin(geometry,bones,r,k)
 if(r.plate)return plateSkin(geometry,bones,k)
 const at=b=>new T.Vector3().setFromMatrixPosition(b.matrixWorld)
 const named=Object.fromEntries(bones.map((b,i)=>[b.name,i]))
 const segs=[]
 const seg=(name,a,b)=>{if(named[name]!==undefined)segs.push({i:named[name],name,a,b,r:reach[kind(name)]||.1})}
 const P=n=>at(bones[named[n]])
 seg('hips',P('hips'),P('chest'))
 seg('chest',P('chest'),P('neck'))
 seg('neck',P('neck'),new T.Vector3(0,r.crown*k,0))
 for(const s of ['L','R']){
  const hand=P('hand'+s),f=new T.Vector3(Math.sign(hand.x)*r.fingers[0]*k,r.fingers[1]*k,0)
  seg('arm'+s,P('arm'+s),P('fore'+s));seg('fore'+s,P('fore'+s),hand);seg('hand'+s,hand,f)
  const foot=P('foot'+s)
  seg('thigh'+s,P('thigh'+s),P('calf'+s));seg('calf'+s,P('calf'+s),foot);seg('foot'+s,foot,new T.Vector3(foot.x,0,r.toe*k))
 }
 const parent=new Map(bones.map((b,i)=>[i,bones.indexOf(b.parent)]))
 const near=(i,j)=>parent.get(i)===j||parent.get(j)===i
 const pos=geometry.attributes.position,n=pos.count
 const idx=new Uint16Array(n*4),wt=new Float32Array(n*4),v=new T.Vector3(),q=new T.Vector3(),ab=new T.Vector3()
 const hips=named.hips,chest=named.chest,capeZ=r.cape.z*k,capeY=r.cape.below*k
 const dist=(s)=>{ab.subVectors(s.b,s.a);const t=Math.max(0,Math.min(1,q.subVectors(v,s.a).dot(ab)/ab.lengthSq()));return q.copy(s.a).addScaledVector(ab,t).distanceTo(v)/s.r}
 for(let i=0;i<n;i++){
  v.fromBufferAttribute(pos,i)
  if(v.z<capeZ&&v.y<capeY){
   // Cape: hangs from the back, never follows legs or arms.
   const w=Math.max(0,Math.min(1,(v.y-capeY*.55)/(capeY*.45)))
   idx[i*4]=chest;wt[i*4]=w;idx[i*4+1]=hips;wt[i*4+1]=1-w;continue
  }
  let best=null,next=null,bd=1e9,nd=1e9
  for(const s of segs){const d=dist(s);if(d<bd){next=best;nd=bd;best=s;bd=d}else if(d<nd){next=s;nd=d}}
  if(next&&near(best.i,next.i)&&nd<bd*1.8){
   const a=1/Math.pow(bd+.05,4),b=1/Math.pow(nd+.05,4)
   idx[i*4]=best.i;wt[i*4]=a/(a+b);idx[i*4+1]=next.i;wt[i*4+1]=b/(a+b)
  }else{idx[i*4]=best.i;wt[i*4]=1}
 }
 smooth(geometry,idx,wt,bones.length)
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
}

/** Averages weights over mesh neighbours a few times, keeping four per vertex. */
function smooth(geometry,idx,wt,nb){
 const n=geometry.attributes.position.count,ix=geometry.index?.array
 if(!ix)return
 // Vertices split at UV seams share a position: treat them as one.
 const key=new Map(),rep=new Int32Array(n),pos=geometry.attributes.position
 for(let i=0;i<n;i++){const h=Math.round(pos.getX(i)*2e3)+','+Math.round(pos.getY(i)*2e3)+','+Math.round(pos.getZ(i)*2e3);if(!key.has(h))key.set(h,i);rep[i]=key.get(h)}
 const adj=Array.from({length:n},()=>new Set())
 for(let t=0;t<ix.length;t+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){const u=rep[ix[t+a]],w=rep[ix[t+b]];if(u!==w){adj[u].add(w);adj[w].add(u)}}
 let W=new Float32Array(n*nb)
 for(let i=0;i<n;i++)for(let j=0;j<4;j++)if(wt[i*4+j])W[rep[i]*nb+idx[i*4+j]]+=wt[i*4+j]
 for(let i=0;i<n;i++)if(rep[i]===i){let s=0;for(let b=0;b<nb;b++)s+=W[i*nb+b];if(s>0)for(let b=0;b<nb;b++)W[i*nb+b]/=s}
 for(let it=0;it<3;it++){
  const N=new Float32Array(W.length)
  for(let i=0;i<n;i++){
   if(rep[i]!==i)continue
   const m=adj[i].size
   for(let b=0;b<nb;b++)N[i*nb+b]=W[i*nb+b]*.5
   if(!m){for(let b=0;b<nb;b++)N[i*nb+b]=W[i*nb+b];continue}
   for(const u of adj[i])for(let b=0;b<nb;b++)N[i*nb+b]+=W[u*nb+b]*.5/m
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

// Longge only. Source coordinates measured on the A-pose in longge.glb.
// Avoid distance-to-bone assignments across the gap between cape and hands.
function plateSkin(geometry,bones,k){
 const id=Object.fromEntries(bones.map((b,i)=>[b.name,i]))
 const pos=geometry.attributes.position,n=pos.count
 const idx=new Uint16Array(n*4),wt=new Float32Array(n*4)
 const blend=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
 for(let i=0;i<n;i++){
  const x=pos.getX(i)/k,y=pos.getY(i)/k,z=pos.getZ(i)/k
  const u=Math.abs(x),s=x<0?'L':'R',j=4*i
  const pair=(a,b=a,w=0)=>{
   idx[j]=id[a];idx[j+1]=id[b];wt[j]=1-w;wt[j+1]=w
  }
  if((z<-.079||z<-.041&&u>.18)&&y<.79){
   if(y<.57)pair('hem','mantle',blend(y,.26,.57))
   else pair('mantle','chest',blend(y,.57,.775))
  }else if(y>.897&&u<.092){
   pair('chest','neck',blend(y,.9,.954))
  }else if(y>.427&&y<.79&&u>T.MathUtils.clamp(.50-.48*y,.14,.203)){
   if(y<.621){
    // Fold the long, relaxed fingers inside a closed armoured grip.
    const w=blend(.552-y,0,.08)
    pos.setXYZ(i,(x*(1-w)+Math.sign(x)*.299*w)*k,(y+(.509-y)*w)*k,(z*(1-w)+.051*w)*k)
    pair('hand'+s,'fore'+s,blend(y,.54,.589))
   }else if(y<.747)pair('fore'+s,'arm'+s,blend(y,.675,.732))
   else pair('arm'+s,'pauldron'+s,blend(y,.747,.79))
  }else if(y>.745&&u>.102){
   pair('chest','pauldron'+s,blend(u,.104,.162))
  }else if(y<.536){
   if(y<.132)pair('foot'+s,'calf'+s,blend(y,.047,.108))
   else if(y<.308)pair('calf'+s,'thigh'+s,blend(y,.183,.255))
   else pair('thigh'+s,'hips',Math.max(blend(y,.324,.51),1-blend(u,.019,.065)))
  }else pair('hips','chest',blend(y,.541,.689))
 }
 smooth(geometry,idx,wt,bones.length)
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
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

/** Bodies tagged by tools/body.py: torso 0, legs 1, hair 2, skirt 3, arms 4,
 * locks over the chest 5, wide cuffs 6.
 * The tags keep a skirt off the legs inside it and long hair off the back. */
function robeSkin(geometry,bones,r,k){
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
  if(part===1){
   const a=ramp(y,r.ankle-.02,r.ankle+.03),b=ramp(y,r.knee-.045,r.knee+.045),c=ramp(y,r.hip[1]-.05,r.hip[1]+.05)
   put('foot'+s,1-a);put('calf'+s,a*(1-b));put('thigh'+s,b*(1-c));put('hips',c)
  }else if(part===2){
   const a=ramp(y,r.neck-.05,r.neck+.02),b=ramp(y,r.waist-.02,r.neck-.08)
   put('neck',a);put('hair',(1-a)*b);put('hairEnd',(1-a)*(1-b))
  }else if(part===3){
   const a=ramp(y,r.hips-.03,r.waist),side=ramp(x,-.03,.03),back=ramp(-z,...r.seam||[-.02,.045])
   put('hips',a)
   const f=side>.5?'R':'L',near=Math.max(side,1-side),w=1-a
   put('skirtF'+f,w*(1-back)*near);put('skirtB'+f,w*back*near)
   put((back>.5?'skirtB':'skirtF')+(f==='R'?'L':'R'),w*(1-near))
  }else if(part===5){
   const a=ramp(y,r.neck-.06,r.neck+.03);put('neck',a);put('chest',1-a)
  }else if(part===4||part===6)limb(1,part===6)
  else{
   const a=ramp(u,...r.armpit)*ramp(y,.77,.80)*(1-ramp(y,.985,1.0)),c=ramp(y,r.neck-.03,r.neck+.015)*(1-ramp(u,.06,.09)),h=ramp(y,r.hips+.03,r.chest+.08)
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
