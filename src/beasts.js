/** The first foes. Each silhouette has to read at normal gameplay distance.
 *
 *   moss     苔团      a damp walking stone with a fern
 *   hound    暮林狼    a winter wolf with twigs in its mane
 *   soldier  失声巡守  an empty suit of lamellar armour with a split bell
 *   mirror   镜仆      a butler with a mirror where the face should be
 *   scribe   影书吏    a hood over nothing, a quill, and pages that follow it
 *   acolyte  龙侍      a warrior under a dragon's skull
 *   stag     荆冠鹿王  a white stag crowned with thorns; broken bells hang in it
 *   curator  无面馆长  a blank porcelain mask before a fan of torn-out pages
 *
 * Bones carry the names models.js poses, so all of them walk and strike with
 * the motions that are there. +Z is forward, +X the weapon hand. */
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Color,Vector3} from 'three'
import {bone,piece,oval,pipe,ring,link,curve,extrude,tip,lozenge,latheShell,freezeParts} from './models.js'
import {FAR} from './beasts-far.js'
const PI=Math.PI,half=PI/2,TAU=2*PI,O=[0,0,0],sin=Math.sin,cos=Math.cos
/** What the right hand holds leans away from the face, or the camera above
 * would see the weapon and not the one who carries it. */
export const held=(b,out=-.4,back=-.2)=>{const h=bone(b.handR,'stave');h.rotation.set(back,0,out);return h}
const box=(w,h,d)=>new BoxGeometry(w,h,d)
const GOLD=0xb98436,PALE=0xf0d79c,INK=0x17141c

/** Two arms, two legs. arm: [how far out, how high], reach: arm lengths. */
export function walker({hip=.76,waist=.147,neck=.457,nz=.03,arm=[.25,.351],reach=[.32,.317],leg=.115,shin=.355}={}){
 const root=bone(null,'base'),hips=bone(root,'hips',0,hip,0),chest=bone(hips,'chest',0,waist,0),head=bone(chest,'neck',0,neck,nz),b={root,hips,chest,head}
 for(const s of [-1,1]){
  const k=s<0?'L':'R'
  b['arm'+k]=bone(chest,'arm'+k,s*arm[0],arm[1],0);b['fore'+k]=bone(b['arm'+k],'fore'+k,0,-reach[0],0);b['hand'+k]=bone(b['fore'+k],'hand'+k,0,-reach[1],0)
  b['leg'+k]=bone(hips,'thigh'+k,s*leg,0,0);b['calf'+k]=bone(b['leg'+k],'calf'+k,0,-shin,0)
 }
 return b
}
/** Four legs, as models.js builds them. */
export function beast({hip=.693,chest=[.045,.245],neck=[.068,.258],spread=.15,front=.09,back=-.317}={}){
 const root=bone(null,'base'),hips=bone(root,'hips',0,hip,0),body=bone(hips,'chest',0,...chest),head=bone(body,'neck',0,...neck),b={root,hips,chest:body,head}
 for(const s of [-1,1])for(const l of ['f','b']){
  const id=l+(s<0?'L':'R'),f=l==='f'
  const up=b['up'+id]=bone(f?body:hips,'thigh'+id,spread*s,0,f?front:back),low=b['low'+id]=bone(up,'calf'+id,0,-.321,f?-.068:.131)
  b['paw'+id]=bone(low,'paw'+id,0,-.312,f?.066:-.105)
 }
 b.tail=bone(hips,'tail',0,.072,-.503);return b
}
const boots=(b,cloth,boot,wide=1)=>{for(const k of ['L','R']){
 pipe(b['leg'+k],cloth,.105*wide,.08*wide,.34,[0,-.165,0],[1,1,1],O,'leather');pipe(b['calf'+k],boot,.1*wide,.07*wide,.31,[0,-.165,0],[1,1,1],O,'leather')
 oval(b['calf'+k],boot,[0,-.335,.045],[.095*wide,.065,.155*wide],O,'leather');ring(b['calf'+k],GOLD,[0,-.03,0],.1*wide,.02,[half,0,0])
}}
/** A flat leaf, blade or sheet standing at p, `a` round the vertical axis. */
export const leaf=(b,c,p,w,h,a=0,lean=0,k='cloth',roll=0)=>extrude(b,c,[[0,0],[w*.5,h*.38],[w*.36,h*.72],[0,h],[-w*.36,h*.72],[-w*.5,h*.38]],.014,p,[lean,a,roll],k,.006)

// A brush stroke in space. Sweep an elliptical section along the spine, shading
// the roots into the coat. Share ring vertices so the normal crosses the seam.
export function lock(b,root,end,spine,widths,flat=1,n=6,k='pelt'){
 const vs=[],uv=[],indices=[],tones=[],a=new Color(root),c=new Color(end)
 const path=spine.map(p=>new Vector3(...p))
 let side=new Vector3(1,0,0)
 for(let i=0;i<path.length;i++){
  const t=i/(path.length-1),axis=path[Math.min(path.length-1,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize()
  if(Math.abs(side.dot(axis))>.99)side.set(0,1,0)
  const up=axis.clone().cross(side).normalize()
  side=up.clone().cross(axis)
  for(let j=0;j<n;j++){
   const angle=j*TAU/n,r=widths[i],h=i*n+j,next=i*n+(j+1)%n
   vs.push(...path[i].clone().addScaledVector(side,r*cos(angle)).addScaledVector(up,r*flat*sin(angle)).toArray())
   uv.push(j/n,t)
   tones.push(...a.clone().lerp(c,t*t).multiplyScalar(.88+.12*sin(angle)).toArray())
   if(i)indices.push(h-n,next-n,h,h,next-n,next)
  }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(vs,3))
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 piece(b,g,root,O,O,[1,1,1],k).userData.tones=tones
}
// Stable speckling on damp stone, lichen, fur and old bronze. Sample in local
// space so that the colour meets around the back and stays on a moving part.
export function wash(m,top,strength=.15){
 const g=m.geometry,p=g.attributes.position,shades=[],base=new Color(m.userData.c),high=new Color(top)
 g.computeBoundingBox()
 const {min,max}=g.boundingBox
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=(y-min.y)/(max.y-min.y||1)
  const grain=sin(19*x+13*z+sin(25*y))*cos(23*z-16*y)
  shades.push(...base.clone().lerp(high,Math.min(1,Math.max(0,h+grain*strength))).multiplyScalar(1+grain*strength).toArray())
 }
 m.userData.tones=shades
}

// A closed ring grid. The callback paints each point in linear colour and
// returns its position. Rows run from crown to chin or from muzzle to nape.
export function mantle(b,k,rings,n,point){
 const pos=[],uv=[],tri=[],colors=[]
 for(let i=0;i<=rings;i++){
  for(let j=0;j<n;j++){
   const a=TAU*j/n,h=i*n+j,next=i*n+(j+1)%n
   const [x,y,z,c]=point(i,sin(a),cos(a),a)
   pos.push(x,y,z);colors.push(c.r,c.g,c.b);uv.push(j/n,i/rings)
   if(i)tri.push(h-n,h,next-n,h,next,next-n)
  }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setIndex(tri);g.computeVertexNormals()
 piece(b,g,0xffffff,O,O,[1,1,1],k).userData.tones=colors
}
const saturate=x=>Math.max(0,Math.min(1,x))

function moss(){
 const b=walker({hip:.37,waist:.1,neck:.24,nz:.05,arm:[.37,.015],reach:[.15,.14],leg:.17,shin:.13}),{chest,head}=b
 const deep=0x213228,fern=0x59713a,lime=0xb9bb64,stone=0x313938,wood=0x4d3929
 const cap=bone(chest,'cap',0,.31,-.05),bud=bone(head,'bud',-.186,.281,-.108)
 // One water-worn boulder. A recessed brow shields the eyes, while a broken
 // quartz seam follows the strata diagonally over the exposed right flank.
 const slate=new Color(0x202926),vein=new Color(0xaf9666),lichen=new Color(0x9caa58)
 function surface(t,x,z){
  const band=sin(6*x+z*3+t*8)+.48*cos(13*z-3*x+17*t)
  const grain=sin(34*x+27*z+42*t)*cos(21*z+35*t)
  const r=Math.sqrt(Math.max(.00001,1-t*t))*(1+.072*band+.024*grain)
  const h=.41*t+.037*band+.012*grain+.057*x*r
  const cover=saturate(2.7*(t-.255-.72*x*r+.21*band+.28*grain))
  return [.535*r*x,h-.09,.515*r*z,cover,grain,band]
 }
 mantle(cap,'leather',25,36,(i,s,c)=>{
  const t=cos(PI*i/25)
  const [x,y,z,cover,grain,band]=surface(t,s,c)
  const seam=saturate(1-21*Math.abs(y-.135+.4*z+.017*band))
  const col=slate.clone().lerp(vein,.58*seam+.14*saturate(t+.23))
  col.lerp(lichen,.64*cover).multiplyScalar(.76+.32*grain+.19*band)
  return [x,y,z,col]
 })
 wash(oval(chest,0x121d1b,[0,.159,.29],[.343,.208,.238],[-.29,0,0],'leather',14),0x45493a)
 // Thousands of separate objects would be expensive. Bind low swept fronds
 // to the same cap, then freeze them into the actor's one indexed mesh.
 for(let i=0;i<231;i++){
  const a=i*2.39996+.072*sin(9*i),t=(i+.5+.41*cos(i*17))/231
  const [x,y,z,cover,g]=surface(t,sin(a),cos(a))
  if(cover<.17||z>.28&&t<.49)continue
  const dx=.043*sin(a),dz=.043*cos(a),l=.024+.048*cover+.032*g
  lock(cap,deep,g>.18?0xc4b95c:i%3?0x788f48:0x465d2f,
   [[x-dx,y-.047,z-dz],[x+dx*.34,y+.022*t,z+dz*.23],[x+dx*1.3-.045+.031*sin(i),y+l*(1.21*t-.38),z+dz*1.15-.043]],
   [.041,.027,.004],.41,4)
 }
 // Tiny caps at the wet edge of the seam, graduated from amber to ivory.
 for(const [x,y,z,w] of [[.385,.092,.146,.125],[.455,.034,.04,.094],[.398,.011,.241,.081]]){
  wash(oval(cap,0xddbc81,[x,y,z],[w,.026,w*.84],[.19,-.14,-.19],'leather',8),0xb26030)
 }
 for(const s of [-1,1]){
  const k=s<0?'L':'R'
  oval(chest,0x151917,[s*.122,.212,.502],[.068,.056,.034],[-.46,.24*s,0],'leather',9)
  oval(chest,0xffcc71,[s*.122,.226,.526],[.03,.034,.022],[-.49,0,-.19*s],'glow',8)
  for(let i=0;i<9;i++){
   const z=.29-i*.076,x=s*(.376+.127*sin(i*.39)),h=.077+.113*sin(i*35+s)
   lock(chest,0x50643c,deep,[[x*.78,.349,z],[x,.17,z],[x*1.04,.041-h,z-.042]],[.062,.072,.004],.75,5)
  }
  const fore=b['fore'+k],calf=b['calf'+k]
  link(b['arm'+k],wood,O,[0,-.16,0],.08,.055,'leather')
  wash(oval(fore,stone,[0,-.065,.01],[.102,.143,.097],O,'leather',8),fern)
  link(b['leg'+k],wood,O,[0,-.16,0],.107,.081,'leather')
  wash(oval(calf,stone,[0,-.136,.046],[.132,.102,.167],O,'leather',9),0x776f4b)
  for(let i=-1;i<=1;i++)link(fore,wood,[i*.04,-.13,.04],[i*.064,-.217,.096],.031,.006,'leather',5)
 }
 // Delicate arching fern. The pale unopened tip is visible against dark ground.
 const stem=t=>[-.36*t,.37*sin(t*2.04),-.19*t]
 curve(bud,0x819042,[O,stem(.26),stem(.54),stem(.81),stem(1)],.013,'leather')
 for(let i=0;i<11;i++){
  const t=.29+.066*i,[x,y,z]=stem(t),s=i%2?1:-1,w=.228-.127*t
  lock(bud,fern,i%3?lime:0xdbaf4f,[[x,y,z],[x-.053,y+.04,z+s*w*.56],[x-.126,y+.046,z+s*w]],[.013,.041,.001],.32,5)
 }
 for(const [x,h,z] of [[.18,.344,-.091],[.273,.285,-.209]]){
  const p=[x,h,z]
  link(bud,wood,O,p,.014,.008,'leather',5)
  oval(bud,0xeeb958,p,[.036,.052,.036],O,'glow',7)
 }
 return freezeParts(b.root)
}

function hound(){
 const b=beast({hip:.69,chest:[0,.265],neck:[.166,.341],spread:.147,front:.152,back:-.395}),{hips,chest,head,tail}=b
 const dark=0x1c232c,fur=0x373d46,ash=0x9c9383,ivory=0xdbc9ae,coal=0x14161c
 const smoke=new Color(0x343943),silver=new Color(0x9e9b8f),boneWhite=new Color(ivory)
 // Longitudinal sections [z, centre height, width, depth]. At the saddle the
 // belly tucks up. The bridge of the nose is kept narrow between the eyes.
 function coat(part,profile,face=false){
  mantle(part,'pelt',profile.length-1,18,(i,s,c,a)=>{
   const [z,h,w,d]=profile[i],fleck=sin(a*7+.3*i)*cos(19*z+2*c)
   const y=h+c*d
   const blaze=face?saturate(1-6*Math.abs(s))*.7:0
   const mask=face?saturate(1-5*Math.abs(c-.26))*saturate((z-.144)*8):0
   const col=smoke.clone().lerp(silver,.061+.176*saturate(c)+blaze*.53)
   col.lerp(boneWhite,saturate(.14-c+.17*fleck)).multiplyScalar((1-.64*mask)*(.96+.33*fleck))
   return [s*w*(1+.033*fleck),y,z,col]
  })
 }
 coat(hips,[[-.646,.063,.004,.003],[-.587,.046,.15,.177],[-.491,.036,.216,.225],[-.32,.033,.221,.239],[-.181,.05,.189,.19],[-.038,.057,.156,.167],[.02,.05,.001,.001]])
 coat(chest,[[-.586,.031,.004,.003],[-.45,.047,.164,.19],[-.292,.063,.207,.211],[-.187,.052,.218,.239],[-.051,.061,.222,.281],[.079,.071,.252,.319],[.211,.082,.262,.336],[.334,.109,.226,.277],[.422,.119,.196,.201],[.49,.153,.051,.042]])
 coat(head,[[-.247,-.027,.065,.084],[-.155,.014,.211,.207],[-.051,.058,.23,.225],[.054,.074,.241,.232],[.147,.068,.234,.22],[.22,.059,.213,.203],[.289,.05,.191,.165],[.337,.044,.162,.142],[.378,.026,.131,.105],[.418,.012,.121,.094],[.518,-.009,.106,.09],[.575,-.015,.081,.061],[.592,-.013,.041,.029]],true)
 // A lower jaw pivots behind the cheek, exposing the canines on release.
 const jaw=bone(head,'mandible',0,-.042,.224)
 lock(jaw,0x624949,0x291e21,[O,[0,-.034,.149],[0,-.049,.319]],[.109,.098,.06],.47,8,'leather')
 lock(jaw,ash,ivory,[[0,-.021,0],[0,-.082,.136],[0,-.077,.256],[0,-.06,.33]],[.108,.092,.081,.039],.59,9)
 oval(head,coal,[0,.003,.573],[.089,.062,.058],O,'leather',9)
 for(const s of [-1,1]){
  const side=s<0?'L':'R',ear=bone(head,'ear'+side,s*.133,.188,.108)
  lock(ear,fur,coal,[O,[s*.061,.114,-.026],[s*.11,.314,-.116]],[.119,.097,.004],.57,9)
  lock(ear,0x907c66,dark,[[0,.008,.064],[s*.061,.111,.035],[s*.1,.266,-.077]],[.073,.06,.003],.19,6)
  // Pale cheek ruff, dark tear line and slanting amber eye.
  lock(head,coal,dark,[[s*.07,.096,.402],[s*.151,.127,.308],[s*.216,.153,.207]],[.025,.051,.015],.7)
  oval(head,0xf6b04c,[s*.145,.128,.341],[.049,.021,.026],[0,.72*s,.3*s],'glow',8)
  lock(head,ash,fur,[[s*.055,.184,.355],[s*.137,.187,.317],[s*.226,.203,.178]],[.017,.042,.011],.78)
  for(let i=0;i<7;i++){
   const z=.277-i*.033
   lock(head,ash,i%3?ivory:0x8e8b7e,[[s*.135,.042,z+.061],[s*.223,.014,z],[s*(.305+.016*sin(4*i)),.024-.022*i,z-.145]],[.049,.059,.001],.7,5)
  }
  link(head,ivory,[s*.092,-.033,.493],[s*.081,-.161,.474],.025,.001,'leather',6)
  // Outer ruff follows the shoulders and tapers into the dark legs.
  for(let i=0;i<40;i++){
   const t=i/40,y=.357-t*.477,z=.134+.186*sin(i*2.4)
   const x=s*(.29-.128*Math.pow(1-t,3)-.022*cos(14*i)),l=.137+.046*sin(i*17)
   lock(chest,fur,i%4?0x878882:0xada797,[[x*.62,y,z+.071],[x,y-.041,z],[x*1.04,y-l,z-.072],[x*.87,y-l-.085,z-.161]],[.046,.049,.035,.001],.58,4)
  }
  for(const l of ['f','b']){
   const id=l+side,up=b['up'+id],low=b['low'+id],paw=b['paw'+id],f=l==='f'
   const knee=low.position.toArray()
   lock(up,fur,dark,[[0,.17,0],[0,-.038,0],[0,-.174,f?-.022:.074],knee],[.094,f?.115:.137,.092,.062],f?1.19:1.37,9)
   lock(low,dark,ash,[O,[0,-.104,-.041],paw.position.toArray()],[.074,.055,.048],1.15,8)
   oval(paw,fur,[0,-.013,.048],[.081,.055,.122],O,'pelt',8)
   for(let i=-1;i<2;i++)oval(paw,ash,[i*.045,-.029,.123],[.035,.037,.059],O,'leather',6)
  }
  // Follow the haunch with streaks of silver. The near edge of the
  // shoulder ruff now covers the skin joint at full stride.
  for(let i=0;i<24;i++){
   const z=-.388+.013*i,a=.16+1.51*(.5+.5*sin(2.4*i)),x=s*.208*sin(a),y=.201*cos(a)
   lock(hips,fur,i%4?0x66676c:0x998c7a,[[x*.74,.042+y*.84,z+.051],[x*1.05,.054+y,z-.046],[x*1.037,.035+y-.04*sin(i*16),z-.173]],[.027,.042,.001],.59,4)
  }
  // Wind-blown, broken shoots on the withers.
  const fork=[s*.117,.47,-.182]
  link(chest,0x514231,[s*.09,.314,.115],fork,.032,.02,'leather',6)
  link(chest,0x997d54,fork,[s*.105,.503,-.409],.02,.003,'leather',5)
  link(chest,0x9c8459,fork,[s*.182,.557,-.282],.017,.002,'leather',5)
 }
 for(let i=0;i<32;i++){
  const x=.163*sin(i*2.4),y=.389-.119*(x/.163)**2,z=.273-.01*i
  lock(chest,dark,i%4?0x555864:0x888b87,[[x,.225,z+.065],[x,y,z-.039],[x*.78,y-.023,z-.183],[x*.52,y-.141,z-.392]],[.041,.049,.041,.001],.73,5)
 }
 // A single drooping brush with a pale, uneven tip.
 lock(tail,dark,ash,[[0,0,.081],[0,-.049,-.147],[.02,-.162,-.39],[.081,-.224,-.604],[.153,-.184,-.825]],[.079,.128,.142,.094,.001],1.04,12)
 for(let i=0;i<12;i++){
  const x=.089*sin(i*2.4),y=.09*cos(i*2.4)
  lock(tail,fur,i%3?0x988771:ivory,[[x,-.038+y,-.16],[x*1.39+.02,-.162+y*1.36,-.4],[.085+x,-.238+y*.9,-.611],[.14+x*.59,-.21+y*.43,-.769-.065*sin(i)]],[.056,.047,.039,.001],.7,5)
 }
 return freezeParts(b.root)
}

function soldier(){
 const b=walker({neck:.49,arm:[.268,.348]}),{hips,chest,head}=b
 const iron=0x23272a,blue=0x505758,rust=0x79502c,bronze=0xbf9b60,jade=0x598481
 const ink=0x161d22,red=0x782d28,glow=0x88f5df
 const plate=(node,rows,n=14)=>wash(latheShell(node,iron,rows,'metal',n),blue,.32)
 const edge=(node,rows,n=14)=>wash(latheShell(node,rust,rows,'metal',n),bronze,.35)
 // A flared iron war helmet. The cold glow sits *inside* the hollow visor.
 plate(head,[[.35,.016],[.298,.094],[.214,.16],[.145,.168],[.108,.186,.174,.012]],18)
 edge(head,[[.13,.184,.182,.008],[.119,.204,.191,.02],[.105,.2,.185,.02]],18)
 oval(head,0x0a1216,[0,.039,.02],[.151,.138,.145],O,'cloth',10)
 link(head,glow,[-.096,.032,.187],[.096,.032,.187],.014,.014,'glow')
 oval(head,glow,[0,.036,.188],[.014,.033,.013],O,'glow',6)
 // Remains of a rain cape behind the shoulder guards.
 for(let i=-4;i<=4;i++){
  const x=.066*i,z=-.231+.061*(i/4)**2
  lock(chest,0x423a2e,i%2?0x746446:0x574b39,[[x,.4,z],[1.33*x,.256,z-.048],[1.44*x,.086,z-.082],[1.48*x,-.096-.084*sin(4*i),z-.093]],[.036,.061,.049,.005],.22,5,'cloth')
 }
 edge(head,[[.423,.009],[.359,.047],[.327,.045],[.312,.081]],10)
 // Coarse horsehair secured by a bronze ferrule. Strands spread only
 // beyond the tie, so the crest reads as cloth even in silhouette.
 const plume=bone(head,'crest',0,.385,0)
 for(let i=0;i<11;i++){
  const x=.061*cos(i*2.4),y=.042*sin(i*2.4)
  lock(plume,i%2?0x973e2c:0x5c251f,0x371923,[O,[x*.69,.104+y,-.084],[x,.1+y,-.209],[x+.016,.013+y,-.355],[x+.06,-.087+y*1.6,-.484],[x+.074,-.181+y*1.48,-.542-.073*cos(i)]],[.014,.025,.027,.021,.014,.001],.8,5,'hair')
 }
 for(const s of [-1,1]){
  // A paired bronze brow curls up from the visor into the crown.
  lock(head,rust,0xe3bf7c,[[0,.123,.203],[s*.094,.16,.175],[s*.182,.202,.1],[s*.233,.296,.041]],[.021,.036,.024,.002],.63,6,'metal')
  curve(head,bronze,[[0,.324,.036],[s*.05,.244,.129],[s*.065,.13,.195]],.009,'metal',5)
  plate(head,[[.116,.084,.125,0,.117*s],[-.023,.078,.146,-.01,.136*s],[-.132,.078,.149,-.013,.167*s]],9)
  link(head,bronze,[.078*s,.082,.146],[.126*s,-.103,.131],.012,.008)
 }
 lozenge(head,bronze,[0,.174,.185],[.041,.072,.02])
 lozenge(head,jade,[0,.176,.201],[.024,.042,.013])
 // Cuirass, rows of riveted lamellae with worn edges, and a faded sash.
 plate(chest,[[.433,.123],[.336,.289,.209],[.198,.267,.199],[.008,.21,.159],[-.123,.218,.176]])
 for(let i=0;i<3;i++){
  const y=.234-i*.089,r=.27-.018*i
  plate(chest,[[y,r,.204-i*.012],[y-.072,r+.008,.212-i*.012]])
  edge(chest,[[y-.069,r+.011,.215-i*.012],[y-.084,r+.008,.215-i*.012]])
 }
 edge(chest,[[.391,.19,.141],[.31,.278,.229],[.283,.287,.232]])
 wash(latheShell(chest,0x361921,[[.468,.136],[.43,.213,.193],[.372,.258,.216],[.322,.27,.218]],'cloth',16,.07,.048),0x77382c)
 const scarf=bone(chest,'scarf',-.039,.422,-.191)
 for(const s of [-1,1])lock(scarf,red,0x391c22,[O,[.09*s,-.23,-.12],[.215*s,-.44,-.145],[.28*s,-.65+s*.09,-.196]],[.064,.083,.066,.006],.14,6,'cloth')
 lozenge(chest,bronze,[0,.239,.211],[.083,.094,.032])
 lozenge(chest,jade,[0,.241,.233],[.048,.063,.023])
 for(const sign of [-1,1])for(let i=0;i<3;i++){
  const x=sign*(.09+i*.04)
  for(let j=0;j<3;j++)lozenge(chest,bronze,[x,.197-.087*j,.215-.012*j-.047*i/2],[.009,.011,.009])
 }
 latheShell(hips,red,[[.128,.227,.194],[.053,.248,.211],[-.033,.241,.214]],'cloth',16,.04)
 edge(hips,[[.069,.255,.218],[.041,.26,.22]],16)
 wash(latheShell(hips,ink,[[.05,.213,.19],[-.24,.301,.241],[-.49,.36,.302]],'cloth',20,.059,.048),0x314147)
 for(let i=0;i<10;i++){
  const a=i*TAU/10
  const p=[.23*sin(a),.02,.204*cos(a)]
  const skirt=bone(hips,'lappet'+i,...p)
  skirt.rotation.order='YXZ';skirt.rotation.set(-.29,a,0)
  const l=.414-.061*cos(2*a)+.046*cos(5*a)
  wash(extrude(skirt,i?iron:0x522120,[[-.069,0],[.069,0],[.094,-l],[0,-l-.059],[-.094,-l]],.01,O,O,i?'metal':'cloth',.003),i?blue:red)
  if(i===0||i===1||i===9){
   lozenge(skirt,bronze,[0,-l*.42,.019],[.04,.064,.01])
   lozenge(skirt,ink,[0,-l*.42,.026],[.028,.046,.01])
   link(skirt,rust,[0,-l*.57,.018],[0,-l-.045,.018],.011,.006,'metal',5)
  }
  for(let j=1;j<=3;j++)link(skirt,j===3?bronze:0x727467,[-.081,-l*j*.32,.015],[.081,-l*j*.32,.015],.006,.006,'metal',4)
 }
 for(const s of [-1,1]){
  const k=s<0?'L':'R',arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k]
  const shin=b['calf'+k]
  link(b['leg'+k],ink,O,[0,-.354,0],.112,.091,'cloth')
  plate(shin,[[0,.082],[-.113,.093],[-.31,.068]],10)
  edge(shin,[[-.229,.084],[-.252,.081]],10)
  oval(shin,0x302923,[0,-.337,.038],[.091,.069,.153],O,'leather',8)
  link(arm,ink,O,[0,-.332,0],.106,.075,'mesh')
  // Three overlapping shoulder scales rise towards the outer tips.
  for(let i=0;i<3;i++){
   const h=.16-i*.087,r=.142+.014*i,x=s*(.024+i*.015)
   plate(arm,[[h,r*.53,r*.7,0,x],[h-.09,r,r*1.15,0,x],[h-.123,r*1.02,r*1.17,0,x]],12)
   edge(arm,[[h-.111,r*1.02,r*1.19,0,x],[h-.132,r*1.05,r*1.2,0,x]],12)
  }
  // Swept shoulder ridges and a narrow copper binding over the dark iron.
  const scale=s<0?1.15:.93
  for(let j=-1;j<=1;j++){
   const z=.089*j
   lock(arm,iron,0xb99958,[[s*.037,.082,z],[s*.116*scale,.11,z],[s*.218*scale,.142,z-.039],[s*(.249-.029*j)*scale,.228-.031*j,z-.115]],[.051,.061,.033,.001],.62,7,'metal')
  }
  curve(arm,bronze,[[s*.023,.096,.109],[s*.117,.073,.152],[s*.198,.078,.102],[s*.263,.144,.009]],.013,'metal',7)
  plate(fore,[[0,.092],[-.059,.112],[-.269,.071]],10)
  edge(fore,[[-.226,.088],[-.265,.08]],10)
  oval(hand,ink,[0,-.008,.007],[.079,.089,.083],O,'leather',8)
 }
 // A single long strip hangs from the unclasped side of the belt.
 const sash=bone(hips,'cord',.182,.06,.166)
 lock(sash,0x892e22,0x421721,[O,[.077,-.181,.051],[.137,-.314,.123],[.187,-.495,.147],[.202,-.643,.107]],[.039,.061,.063,.055,.003],.18,6,'cloth')
 const bell=bone(hips,'beltBell',-.205,.075,.187)
 bell.scale.setScalar(1.18)
 link(bell,red,O,[0,-.107,.065],.017,.011,'cloth')
 edge(bell,[[-.086,.024,.023,.061],[-.112,.066,.065,.061],[-.188,.078,.076,.061],[-.222,.102,.101,.061]],13)
 link(bell,glow,[-.014,-.133,.133],[.012,-.168,.142],.013,.011,'glow')
 link(bell,glow,[.012,-.168,.142],[-.022,-.222,.162],.008,.012,'glow')
 oval(bell,jade,[0,-.229,.063],[.027,.039,.027],O,'metal',7)
 // Long-handled single-edged blade, its hooked tip catching the key light.
 const h=held(b)
 link(h,0x492f25,[0,-.591,0],[0,.77,0],.027,.025,'leather')
 for(const y of [-.584,.59,.711])link(h,bronze,[0,y-.041,0],[0,y+.029,0],.037,.041)
 wash(extrude(h,blue,[[-.04,.68],[.061,.665],[.125,.784],[.139,.99],[.067,1.26],[-.021,1.041],[-.053,.878],[-.114,.923]],.018,[0,0,-.009]),0xb0bec0)
 extrude(h,0xd9d8c9,[[.069,.701],[.128,.78],[.14,.996],[.065,1.269],[.11,.99],[.094,.81]],.028,[0,0,-.014],O,'metal',.002)
 curve(h,bronze,[[.036,.721,.028],[.02,.844,.028],[.034,.99,.028],[.056,1.125,.029]],.009,'metal',6)
 lozenge(h,bronze,[.033,.824,.034],[.045,.065,.015])
 lozenge(h,jade,[.033,.824,.047],[.023,.039,.009])
 lock(h,red,0xb25131,[[0,.677,0],[-.108,.611,0],[-.174,.415,.046],[-.151,.333,.072]],[.036,.056,.039,.001],.45,6,'cloth')
 return freezeParts(b.root)
}

function mirror(){
 const b=walker({neck:.47,arm:[.215,.36]}),{hips,chest,head}=b,coat=0x242f49,edge=0x5d7fb8,shirt=0xf0ecf6,glass=0xa9dcff,frame=0xd9a944
 // Where a face would be: an oval mirror, taller than any head.
 for(const [r,c,z,k] of [[.265,frame,.02,'metal'],[.225,0x5c7fb0,.05,'metal']])oval(head,c,[0,.26,z],[r*.86,r*1.22,.05],O,k,20)
 oval(head,glass,[0,.26,.075],[.175,.255,.035],O,'glow',20);for(const [x,w] of [[-.06,.03],[.0,.014]])extrude(head,0xffffff,[[x-w,.12],[x+w,.12],[x+w+.12,.42],[x-w+.12,.42]],.006,[0,0,.108],O,'glow',.001)
 oval(head,0x2a2650,[0,.26,-.035],[.2,.28,.05],O,'metal',16)
 for(let i=0;i<14;i++){const a=i*TAU/14;oval(head,PALE,[sin(a)*.238,.26+cos(a)*.336,.03],[.026,.026,.03],O,'metal',7)}
 for(const s of [-1,1]){curve(head,frame,[[0,.58,.02],[s*.1,.66,.02],[s*.2,.62,.02],[s*.17,.54,.02],[s*.11,.57,.02]],.022);curve(head,frame,[[0,-.05,.02],[s*.09,-.09,.02],[s*.13,-.02,.02]],.02)}
 lozenge(head,0x9be9ff,[0,.67,.03],[.04,.075,.035],O,'glow')
 // Ruff, bow, shirt front, tail coat.
 for(const [y,r] of [[.46,.15],[.425,.2],[.39,.235]])latheShell(chest,shirt,[[y+.02,r*.5],[y,r],[y-.03,r*.55]],'cloth',26,.16)
 latheShell(chest,coat,[[.39,.12],[.33,.23,.17],[.15,.215,.175],[-.04,.155,.135],[-.12,.18,.155]],'cloth',18);extrude(chest,shirt,[[-.095,.36],[.095,.36],[.03,-.06],[-.03,-.06]],.02,[0,0,.155],[-.05,0,0],'cloth')
 for(const s of [-1,1]){extrude(chest,edge,[[0,0],[s*.13,.05],[s*.15,-.1],[s*.02,-.36]],.018,[s*.035,.31,.165],[-.05,s*.2,0],'cloth');tip(chest,0xc93a52,[0,.33,.2],[s*.07,.355,.2],[s*.125,.33,.19],.045,'cloth');oval(chest,frame,[s*.075,.02,.165],[.016,.016,.012],O,'metal',7)}
 oval(chest,0xc93a52,[0,.33,.205],[.028,.032,.025],O,'cloth')
 const tails=bone(hips,'tails',0,.02,-.12)
 for(const s of [-1,1]){extrude(tails,coat,[[-.13,.1],[.12,.1],[.13,-.3],[.05,-.74],[-.07,-.5]],.02,[s*.1,0,0],[.17,PI+.25*s,0],'cloth');extrude(tails,edge,[[.1,.1],[.125,.1],[.14,-.3],[.055,-.75],[.035,-.7],[.11,-.3]],.022,[s*.1,0,-.005],[.17,PI+.25*s,0],'cloth')}
 latheShell(hips,0x1c2236,[[.08,.165,.14],[-.06,.19,.16],[-.14,.17,.15]],'cloth',14)
 for(const k of ['L','R']){
  const s=k==='L'?-1:1,arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k]
  pipe(b['leg'+k],0x1c2236,.085,.06,.34,[0,-.165,0],[1,1,1],O,'cloth');pipe(b['calf'+k],0x1c2236,.062,.04,.3,[0,-.15,0],[1,1,1],O,'cloth');tip(b['calf'+k],INK,[0,-.33,-.03],[0,-.34,.1],[0,-.31,.22],.055,'leather')
  oval(arm,edge,[s*.02,.01,0],[.12,.1,.12],O,'cloth',12);for(let i=0;i<5;i++){const a=i*TAU/5;link(arm,frame,[s*.02+cos(a)*.08,-.01,sin(a)*.08],[s*.02+cos(a)*.11,-.09,sin(a)*.11],.012,.008)}
  pipe(arm,coat,.08,.062,.32,[0,-.16,0],[1,1,1],O,'cloth');pipe(fore,coat,.065,.085,.25,[0,-.13,0],[1,1,1],O,'cloth');latheShell(fore,shirt,[[-.24,.06],[-.265,.1],[-.29,.07]],'cloth',16,.12);oval(hand,shirt,[0,-.05,.015],[.055,.085,.05],O,'cloth')
 }
 // A tray's worth of broken glass on a long silver stem.
 const h=held(b);link(h,0xaab6d6,[0,-.6,0],[0,.62,0],.018,.018);for(const y of [-.58,.3,.6])oval(h,frame,[0,y,0],[.035,.025,.035]);oval(h,frame,[0,.8,0],[.16,.2,.03],O,'metal',16);oval(h,glass,[0,.8,.018],[.125,.16,.022],O,'glow',16);oval(h,glass,[0,.8,-.018],[.125,.16,.022],O,'glow',16)
 for(let i=0;i<5;i++){const a=(i-2)*.62;tip(h,0xd6f0ff,[sin(a)*.14,.8+cos(a)*.18,0],[sin(a)*.24,.8+cos(a)*.3,0],[sin(a)*(.3+.06*(i%2)),.8+cos(a)*(.42+.08*(i%2)),0],.045)}
 return freezeParts(b.root)
}

function scribe(){
 const b=walker({hip:.86,neck:.44,arm:[.22,.33]}),{hips,chest,head}=b,robe=0x2c2b49,deep=0x1a1830,trim=0x7a69b4,paper=0xf2e6c4,glow=0xd6a4ff
 // No legs: the robe narrows to a wisp of ink and never touches the floor.
 latheShell(hips,robe,[[.12,.19,.16],[-.08,.27,.23],[-.3,.31,.27,-.02],[-.48,.24,.21,-.06],[-.62,.12,.11,-.13],[-.72,.02,.02,-.22]],'cloth',22,.05)
 for(let i=0;i<7;i++){const a=i*TAU/7;tip(hips,i%2?deep:trim,[sin(a)*.24,-.3,cos(a)*.2-.03],[sin(a)*.27,-.52,cos(a)*.22-.08],[sin(a)*.17,-.72-.05*(i%3),cos(a)*.13-.2],.065,'cloth')}
 latheShell(chest,robe,[[.44,.13,.12],[.34,.25,.2],[.14,.23,.19],[-.05,.18,.155]],'cloth',18,.03);extrude(chest,trim,[[-.05,.4],[.05,.4],[.075,-.2],[0,-.3],[-.075,-.2]],.02,[0,0,.18],[-.05,0,0],'cloth');for(let i=0;i<3;i++)link(chest,PALE,[-.03,.26-i*.13,.215-i*.004],[.03,.26-i*.13,.215-i*.004],.01,.01,'metal')
 latheShell(chest,deep,[[.47,.17],[.41,.3,.25],[.31,.36,.29],[.24,.34,.28]],'cloth',20,.06);ring(chest,GOLD,[0,.25,0],.345,.014,[half,0,0],[1,.82,1])
 // The hood: wide at the mouth, its long point folded over behind.
 latheShell(head,robe,[[.36,.05,.05,-.1],[.31,.15,.14,-.05],[.2,.225,.215],[.05,.25,.235],[-.08,.235,.22]],'cloth',20,.02);curve(head,robe,[[0,.33,-.08],[0,.46,-.16],[0,.46,-.33],[0,.33,-.46]],.075,'cloth');oval(head,GOLD,[0,.29,-.48],[.045,.055,.045])
 oval(head,0x0b0814,[0,.1,.13],[.185,.21,.125],O,'cloth',16);ring(head,trim,[0,.1,.17],.195,.03,[-.08,0,0],[.96,1.12,1],'cloth')
 for(const s of [-1,1])extrude(head,glow,[[0,0],[s*.085,.05],[s*.075,-.012],[s*.03,-.03]],.016,[s*.028,.105,.248],[0,s*.2,0],'glow',.003)
 for(const s of [-1,1]){
  const k=s<0?'L':'R',arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k]
  // Sleeves much too long, dark inside.
  pipe(arm,robe,.1,.1,.33,[0,-.15,0],[1,1,1],O,'cloth');latheShell(fore,robe,[[.03,.09],[-.12,.13],[-.27,.2,.18,-.03],[-.36,.23,.2,-.07]],'cloth',16,.04);latheShell(fore,0x120d22,[[-.355,.22,.19,-.07],[-.2,.1]],'cloth',14);ring(fore,trim,[0,-.35,-.065],.225,.017,[half,0,0],[1,.88,1],'cloth');oval(hand,0x8b7fae,[0,-.07,.02],[.045,.075,.04],O,'cloth')
  for(let i=-1;i<2;i++)link(hand,0x8b7fae,[i*.022,-.12,.03],[i*.03,-.2,.05],.014,.005,'cloth')
 }
 // A quill as long as a spear, wet at the point.
 const h=held(b);link(h,0xe9dcc0,[0,-.5,0],[0,.9,.0],.017,.012,'cloth');extrude(h,paper,[[0,.12],[.12,.3],[.17,.6],[.13,.9],[.02,1.12],[-.05,.95],[-.1,.7],[-.09,.62],[-.13,.52],[-.09,.3]],.016,[0,0,-.008],O,'cloth',.005);extrude(h,trim,[[.03,.62],[.165,.62],[.13,.9],[.02,1.12],[.0,.9]],.02,[0,0,-.01],O,'cloth',.004);tip(h,GOLD,[0,-.46,0],[0,-.58,0],[0,-.72,0],.026);oval(h,glow,[0,-.72,0],[.028,.04,.028],O,'glow',8)
 // The open book, and the pages that have left it.
 for(const s of [-1,1]){extrude(b.handL,0x7c2f45,[[0,0],[s*.23,.02],[s*.23,.32],[0,.3]],.02,[0,-.14,.16],[-1.05,s*-.22,0],'leather');extrude(b.handL,paper,[[0,.012],[s*.21,.03],[s*.21,.3],[0,.285]],.026,[0,-.125,.165],[-1.05,s*-.3,0],'cloth')}
 const pages=bone(chest,'pages',0,.28,0)
 for(let i=0;i<6;i++){const a=PI+(i-2.5)*.56,r=.5+.05*(i%2),y=.16*sin(i*2.1);piece(pages,box(.15,.21,.006),i%3===1?0xfffaf0:paper,[sin(a)*r,y,cos(a)*r*.8],[.3*cos(i*2),a+.3*sin(i),.4*sin(i*1.7)],[1,1,1],'cloth')}
 return freezeParts(b.root)
}

function acolyte(){
 const b=walker({neck:.44,arm:[.27,.35]}),{hips,chest,head}=b,scale=0x9c3428,deep=0x4c1f24,bone0=0xf0dcb0,glow=0xffb03a,iron=0x3b3136
 // A dragon's skull worn as a helmet: snout over the brow, horns behind.
 oval(head,deep,[0,.1,0],[.17,.2,.17],O,'cloth',12);oval(head,INK,[0,.07,.115],[.12,.13,.075],O,'cloth',10)
 latheShell(head,bone0,[[.34,.03,.04,-.02],[.31,.14,.16,-.02],[.21,.205,.22],[.13,.2,.215,.01]],'cloth',18);link(head,bone0,[0,.22,.12],[0,.17,.4],.135,.075,'cloth',10);oval(head,bone0,[0,.185,.4],[.082,.05,.06],O,'cloth',10)
 for(const s of [-1,1]){
  oval(head,INK,[s*.034,.2,.45],[.013,.018,.012],O,'cloth',6);oval(head,glow,[s*.105,.2,.19],[.042,.028,.04],[0,.4*s,.5*s],'glow',9);tip(head,bone0,[s*.06,.26,.24],[s*.13,.265,.18],[s*.22,.3,.04],.045,'cloth')
  for(let i=0;i<4;i++)link(head,0xfff6e0,[s*(.1-i*.012),.15,.2+i*.065],[s*(.1-i*.012),.055,.215+i*.065],.021,.002,'cloth')
  curve(head,bone0,[[s*.11,.28,.0],[s*.27,.4,-.12],[s*.36,.5,-.34],[s*.33,.66,-.56]],.052,'cloth');tip(head,0x6d4a33,[s*.336,.63,-.52],[s*.31,.74,-.63],[s*.25,.87,-.7],.048,'cloth');tip(head,bone0,[s*.17,.12,.0],[s*.27,.09,-.09],[s*.35,.12,-.22],.05,'cloth');curve(head,GOLD,[[s*.2,.33,-.05],[s*.235,.355,-.075]],.062)
 }
 for(let i=0;i<4;i++)tip(head,i%2?scale:bone0,[0,.31-i*.02,.12-i*.1],[0,.42-i*.02,.03-i*.11],[0,.47-i*.03,-.1-i*.12],.042,'cloth')
 // Scales in rows across the shoulders and down the back.
 latheShell(chest,deep,[[.4,.15],[.31,.28,.23],[.12,.255,.215],[-.04,.2,.17],[-.1,.215,.18]],'metal',18)
 for(let r=0;r<4;r++)for(let i=0;i<6-(r%2);i++){const a=(i-(5-(r%2))/2)*.36;for(const back of [0,PI])leaf(chest,(i+r)%2?scale:0xc2492f,[sin(a+back)*(.25-.018*r),.34-r*.115,cos(a+back)*(.205-.012*r)],.13,.17,a+back,PI,'metal')}
 lozenge(chest,glow,[0,.22,.235],[.055,.08,.03],O,'glow');ring(chest,GOLD,[0,.22,.225],.085,.014)
 latheShell(chest,0xc93b2b,[[.5,.27,.25,-.05],[.42,.2,.18],[.36,.23,.2]],'cloth',18,.07)
 ring(hips,GOLD,[0,.06,0],.215,.03,[half,0,0],[1,.86,1]);lozenge(hips,GOLD,[0,.05,.2],[.07,.085,.03])
 for(let i=0;i<6;i++){const a=(i+.5)*TAU/6,back=cos(a)<-.2;extrude(hips,i%2?0xb23429:0x8b2826,[[-.13,.05],[.13,.05],[.15,back?-.55:-.38],[0,back?-.68:-.5],[-.15,back?-.55:-.38]],.016,[sin(a)*.17,.03,cos(a)*.145],[0,a,0],'cloth')}
 // A tail, with a spade of bone at the end of it.
 const tail=bone(hips,'tail',0,0,-.14)
 curve(tail,deep,[[0,0,0],[0,-.22,-.22],[0,-.36,-.48],[.06,-.28,-.72]],.055,'leather',14);leaf(tail,bone0,[.06,-.3,-.7],.16,.26,PI,-1.0)
 boots(b,deep,iron,1.05)
 for(const s of [-1,1]){
  const k=s<0?'L':'R',arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k]
  for(let j=0;j<3;j++)latheShell(arm,j%2?0xc2492f:scale,[[.15-j*.075,.05],[.11-j*.075,.15+j*.012],[.02-j*.075,.205+j*.01],[-.01-j*.075,.2+j*.01]].map(([h,r])=>[h,r,r,0,s*(.05+.01*j)]),'metal',12,.06)
  tip(arm,bone0,[s*.1,.1,0],[s*.23,.2,-.02],[s*.31,.36,-.08],.055,'cloth');pipe(arm,0x7a3a30,.088,.08,.3,[0,-.18,0],[1,1,1],O,'leather')
  pipe(fore,iron,.105,.075,.28,[0,-.15,0]);for(let i=0;i<3;i++)tip(fore,bone0,[s*.07,-.06-i*.08,-.03],[s*.14,-.05-i*.08,-.07],[s*.19,.0-i*.08,-.12],.028,'cloth');ring(fore,GOLD,[0,-.27,0],.08,.015,[half,0,0]);oval(hand,deep,[0,-.05,.02],[.085,.095,.085],O,'leather')
 }
 // The glaive: a long curved blade that still smoulders along its edge.
 const h=held(b);link(h,0x3a2320,[0,-.64,0],[0,.5,0],.026,.026,'leather');for(const y of [-.3,0,.3])ring(h,GOLD,[0,y,0],.032,.01,[half,0,0]);lozenge(h,GOLD,[0,.52,0],[.075,.06,.05])
 extrude(h,0x8a8078,[[-.04,.54],[.07,.54],[.16,.78],[.15,1.02],[.03,1.24],[.045,1.0],[.0,.78]],.026,[0,0,-.013]);extrude(h,glow,[[.07,.54],[.185,.78],[.175,1.03],[.03,1.25],[.135,1.0],[.14,.79]],.016,[0,0,-.008],O,'glow',.003);tip(h,bone0,[-.02,.6,0],[-.13,.68,0],[-.17,.82,0],.035,'cloth')
 return freezeParts(b.root)
}

function stag(){
 const b=beast({hip:.74,neck:[.12,.3],spread:.15}),{hips,chest,head,tail}=b,hide=0xd8ccb4,shade=0xa8967c,mane=0x3f5230,moss1=0x5f7238,thorn=0x3a2530,glow=0xffcf5e,rose=0xd8384a
 // A pale coat, deep in the chest and narrow behind.
 oval(hips,hide,[0,.03,-.3],[.2,.22,.3],O,'pelt',14);oval(chest,hide,[0,0,-.17],[.21,.24,.4],[.06,0,0],'pelt',14);oval(chest,hide,[0,.02,.1],[.25,.34,.25],[.34,0,0],'pelt',14);oval(chest,shade,[0,-.16,-.2],[.15,.13,.42],O,'pelt',12)
 link(head,hide,[0,-.12,-.1],[0,.5,.17],.21,.115,'pelt',12)
 oval(head,hide,[0,.57,.24],[.13,.135,.18],[.25,0,0],'pelt',12);link(head,hide,[0,.56,.32],[0,.45,.56],.092,.058,'pelt',10);oval(head,thorn,[0,.455,.575],[.058,.045,.045],O,'cloth',9)
 // Moss and old leaves for a mane.
 for(const [y,z,r,n,h] of [[.36,.13,.15,8,.24],[.2,.07,.2,9,.27]])for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*4.6;tip(head,(i+n)%3?mane:moss1,[sin(a)*r*.7,y,z+cos(a)*r*.7],[sin(a)*(r+.06),y-h*.4,z+cos(a)*(r+.05)],[sin(a)*(r+.05),y-h,z+cos(a)*(r+.07)-.03],.085,'pelt')}
 for(let i=0;i<7;i++){const a=(i-3)*.4;leaf(chest,i%2?mane:moss1,[sin(a)*.2,.23+.07*cos(a),.0],.17,.5+.08*(i%2),PI+a*.35,-1.32,'cloth',a*.25)}
 for(const s of [-1,1]){
  oval(head,glow,[s*.092,.6,.35],[.034,.024,.03],[0,.3*s,.4*s],'glow',8);tip(head,shade,[s*.1,.62,.16],[s*.23,.64,.12],[s*.34,.57,.08],.06,'pelt')
  // Antlers like two bare trees, with thorns, and a broken bell in each.
  const main=[[s*.07,.67,.2],[s*.2,.9,.12],[s*.42,1.06,.1],[s*.62,1.25,.0],[s*.68,1.5,-.13],[s*.58,1.7,-.24]]
  curve(head,0x8a5b2e,main,.046,'leather',16);for(let i=1;i<5;i++){const [x,y,q]=main[i];tip(head,0x8a5b2e,[x,y,q],[x+s*(.1+.03*i),y+.13,q+.13],[x+s*(.08+.04*i),y+.33,q+.2],.04,'leather');tip(head,PALE,[x+s*(.09+.034*i),y+.25,q+.17],[x+s*(.085+.04*i),y+.33,q+.2],[x+s*(.075+.042*i),y+.42,q+.2],.018,'glow')}
  tip(head,PALE,main[4],[s*.6,1.66,-.22],[s*.5,1.86,-.3],.03,'glow');tip(head,0x8a5b2e,main[1],[s*.1,1.06,.26],[s*.13,1.26,.34],.036,'leather')
  const bell=bone(head,s<0?'bellL':'bellR',s*.53,1.15,.04)
  link(bell,GOLD,[0,0,0],[0,-.15,0],.007,.007);latheShell(bell,GOLD,[[.13,.02],[.11,.055],[.04,.075],[-.03,.105]].map(([h,r])=>[h-.25,r,r,0,0]),'metal',14);oval(bell,glow,[0,-.29,0],[.032,.036,.032],O,'glow',8)
  for(const l of ['f','b']){
   const id=l+(s<0?'L':'R'),up=b['up'+id],low=b['low'+id],paw=b['paw'+id],f=l==='f'
   link(up,hide,[0,.04,0],low.position.toArray(),f?.115:.165,.06,'pelt',10);link(low,shade,[0,0,0],paw.position.toArray(),.056,.038,'pelt');for(let i=0;i<5;i++){const a=i*TAU/5;tip(low,moss1,[cos(a)*.04,-.2,sin(a)*.04],[cos(a)*.075,-.27,sin(a)*.075],[cos(a)*.08,-.36,sin(a)*.08],.035,'pelt')}
   latheShell(paw,thorn,[[.05,.042],[0,.06,.07,.015],[-.045,.075,.095,.03]],'leather',10)
  }
 }
 // 鹿角裂开一道缝，里面有光: folded away until half his strength is gone.
 const wound=bone(head,'wound',0,.67,.2)
 for(const s of [-1,1]){curve(wound,0xfff0a0,[[s*.1,.06,.045],[s*.22,.25,-.03],[s*.36,.35,-.05],[s*.5,.47,-.13],[s*.6,.66,-.27],[s*.62,.86,-.36]],.034,'glow',16);for(let i=0;i<4;i++){const x=s*(.2+i*.13),y=.24+i*.15;tip(wound,0xffd75e,[x,y,-.02-.06*i],[x+s*.05,y+.12,.03-.06*i],[x+s*.02,y+.27,.05-.06*i],.045,'glow')}}
 // The crown of thorns, and what it has drawn.
 for(let i=0;i<2;i++)curve(head,thorn,Array.from({length:13},(_,j)=>{const a=j*TAU/12+i*.26;return [sin(a)*(.165+.015*(j%2)),.665+.03*sin(j*2+i*3)+i*.025,.17+cos(a)*(.17+.015*(j%2))]}),.022,'leather',26)
 for(let i=0;i<11;i++){const a=i*TAU/11;tip(head,thorn,[sin(a)*.17,.68,.17+cos(a)*.17],[sin(a)*.215,.74,.17+cos(a)*.215],[sin(a)*.25,.85+.05*(i%2),.17+cos(a)*.25],.026,'leather')}
 for(const a of [-.55,0,.55])oval(head,rose,[sin(a)*.19,.675,.17+cos(a)*.19],[.042,.038,.03],[0,a,0],'cloth',8)
 // His heart shows between the ribs.
 lozenge(chest,glow,[0,-.02,.355],[.05,.1,.04],[.2,0,0],'glow');for(const s of [-1,1])for(let i=0;i<3;i++)curve(chest,thorn,[[s*.02,.12-i*.12,.355-i*.01],[s*.13,.1-i*.12,.33],[s*.235,.02-i*.11,.18]],.015,'leather')
 for(let i=0;i<5;i++)tip(tail,i%2?hide:shade,[0,.02,.02],[(i-2)*.05,-.05,-.14],[(i-2)*.04,-.26,-.24],.055,'pelt')
 return freezeParts(b.root)
}

function curator(){
 const b=walker({hip:.92,waist:.16,neck:.52,arm:[.25,.4],reach:[.36,.34]}),{hips,chest,head}=b,robe=0x1d3f4e,deep=0x10262f,lining=0xb9863a,porc=0xf7f1e6,paper=0xefe0bc,glow=0x8fe6ff
 // A mask of porcelain with nothing painted on it, and one long crack.
 latheShell(head,deep,[[.38,.05,.05,-.05],[.33,.15,.15,-.04],[.2,.205,.2,-.02],[.03,.21,.205],[-.1,.17,.17]],'cloth',18);oval(head,porc,[0,.12,.09],[.165,.235,.13],O,'cloth',20)
 curve(head,0x2a5670,[[.03,.35,.115],[.055,.25,.2],[.01,.17,.222],[.045,.07,.215],[.02,-.02,.19]],.007,'cloth');for(const [x,y] of [[.055,.25],[.045,.07]])link(head,0x2a5670,[x,y,.205],[x+.055,y+.03,.175],.005,.002,'cloth')
 ring(head,GOLD,[0,.12,.075],.19,.024,O,[.94,1.3,1]);lozenge(head,glow,[0,.42,.1],[.04,.085,.035],O,'glow')
 // At half strength the mask gives way: the cracks run on and light comes out.
 const wound=bone(head,'wound',0,.12,.13)
 curve(wound,0xc8f6ff,[[.03,.23,.03],[.055,.13,.09],[.01,.05,.105],[.045,-.05,.1],[.02,-.16,.07]],.016,'glow');for(const [x,y,u,v] of [[.055,.13,.13,.17],[.01,.05,-.11,.09],[.045,-.05,.13,-.09],[.03,-.1,-.07,-.17],[-.05,.07,-.09,.18]])link(wound,0xc8f6ff,[x,y,.095],[u,v,.045],.012,.004,'glow')
 for(let i=0;i<5;i++){const a=i*1.3+.4;extrude(wound,porc,[[0,0],[.06,.02],[.03,.08]],.012,[sin(a)*.3,cos(a)*.34,.06+.02*i],[a,a*2,a],'cloth')}
 // Quills stuck through the bun like a crown.
 for(let i=0;i<7;i++){const a=(i-3)*.34;link(head,GOLD,[sin(a)*.1,.28,-.1],[sin(a)*.32,.28+cos(a)*.42,-.17],.011,.008);leaf(head,i%2?0xffffff:0x9db8d0,[sin(a)*.2,.3+cos(a)*.17,-.15],.1,.44,0,-.1,'cloth',-a)}
 // Behind him, a fan of pages torn from every book he could not finish.
 const fan=bone(chest,'fan',0,.42,0)
 for(let row=0;row<2;row++)for(let i=0;i<(row?9:7);i++){const n=row?9:7,a=(i-(n-1)/2)*(row?.31:.34),r=row?.62:.38;piece(fan,box(.19,row?.4:.32,.008),(i+row)%3?paper:0xfffaf0,[sin(a)*r,cos(a)*r,-.27-row*.05],[.05,0,-a],[1,1,1],'cloth');if(row&&i%2===0)oval(fan,glow,[sin(a)*(r+.25),cos(a)*(r+.25),-.32],[.026,.026,.02],O,'glow',7);for(let j=0;j<3;j++)link(fan,0x8f7a58,[sin(a)*r-cos(a)*.06+sin(a)*(j-1)*.07,cos(a)*r+sin(a)*.06+cos(a)*(j-1)*.07,-.262-row*.05],[sin(a)*r+cos(a)*.06+sin(a)*(j-1)*.07,cos(a)*r-sin(a)*.06+cos(a)*(j-1)*.07,-.262-row*.05],.006,.006,'cloth')}
 curve(fan,GOLD,Array.from({length:9},(_,i)=>{const a=(i-4)*.36;return [sin(a)*.3,cos(a)*.3,-.24]}),.02)
 // A narrow robe with a train; gold down the front.
 latheShell(chest,robe,[[.5,.09],[.42,.2,.16],[.34,.27,.2],[.14,.215,.18],[-.05,.165,.145]],'cloth',20);latheShell(chest,0xf4ead2,[[.56,.24,.22,-.03],[.47,.1],[.44,.14]],'cloth',24,.09)
 for(const s of [-1,1])extrude(chest,lining,[[0,0],[s*.05,.0],[s*.17,.34],[s*.09,.36]],.018,[0,.05,.165],[-.09,0,0],'cloth');lozenge(chest,glow,[0,.1,.2],[.045,.075,.025],O,'glow')
 latheShell(hips,robe,[[.12,.165,.145],[-.1,.23,.2],[-.45,.33,.3,-.03],[-.8,.45,.42,-.09],[-.9,.53,.52,-.13]],'cloth',26,.05);latheShell(hips,lining,[[-.8,.455,.425,-.09],[-.85,.5,.48,-.11]],'cloth',26,.05);latheShell(hips,deep,[[.13,.17,.15],[-.05,.25,.23,-.03],[-.4,.36,.34,-.08],[-.58,.4,.4,-.12]].map(q=>[q[0],q[1],q[2],(q[3]||0)-.035]),'cloth',22,.07)
 extrude(hips,0xf4ead2,[[-.07,.1],[.07,.1],[.13,-.78],[0,-.88],[-.13,-.78]],.018,[0,0,.17],[-.21,0,0],'cloth');for(let i=0;i<5;i++)lozenge(hips,i%2?GOLD:glow,[0,-.02-i*.16,.2+i*.034],[.032,.05,.014],[-.21,0,0],i%2?'metal':'glow')
 // On his back, a clock face with every hour filled in and no hands.
 const back=bone(hips,'dial',0,-.36,-.452);back.rotation.set(.44,PI,0)
 ring(back,GOLD,O,.215,.016);ring(back,GOLD,O,.15,.009);for(let i=0;i<12;i++){const a=i*TAU/12;link(back,i%3?GOLD:glow,[sin(a)*.165,cos(a)*.165,0],[sin(a)*(i%3?.195:.205),cos(a)*(i%3?.195:.205),0],.011,.011,i%3?'metal':'glow')}
 for(const s of [-1,1])curve(back,GOLD,[[s*.05,.22,.0],[s*.1,.36,.07],[s*.05,.5,.15]],.011);lozenge(back,GOLD,O,[.035,.055,.012])
 for(const s of [-1,1]){
  const k=s<0?'L':'R',arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k]
  latheShell(arm,robe,[[.09,.03],[.06,.11],[-.05,.13],[-.35,.09]],'cloth',14);tip(arm,lining,[s*.03,.05,0],[s*.16,.14,-.02],[s*.27,.3,-.08],.06,'cloth')
  latheShell(fore,robe,[[.02,.09],[-.14,.12],[-.3,.2,.18,-.05],[-.42,.27,.23,-.12]],'cloth',16,.05);latheShell(fore,lining,[[-.38,.255,.22,-.1],[-.425,.275,.235,-.12]],'cloth',16,.05);latheShell(fore,deep,[[-.415,.26,.22,-.12],[-.2,.1]],'cloth',14)
  oval(hand,porc,[0,-.06,.02],[.045,.08,.035],O,'cloth');for(let i=-1;i<2;i++)link(hand,porc,[i*.024,-.11,.025],[i*.036,-.24,.05],.014,.005,'cloth')
 }
 // The key to the library, taller than its door.
 const h=held(b);link(h,GOLD,[0,-.8,0],[0,.78,0],.024,.024);for(const [y,w] of [[-.76,.17],[-.62,.12]])link(h,GOLD,[0,y,0],[w,y,0],.026,.02);for(const y of [-.45,.2,.68])ring(h,PALE,[0,y,0],.036,.016,[half,0,0])
 for(let i=0;i<3;i++){const a=(i-1)*1.25;ring(h,GOLD,[sin(a)*.15,.95+cos(a)*.13,0],.125,.026)}oval(h,glow,[0,.95,0],[.07,.07,.05],O,'glow',10)
 return freezeParts(b.root)
}
export const BEASTS={moss,hound,soldier,mirror,scribe,acolyte,stag,curator,...FAR}
