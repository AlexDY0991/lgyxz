/** The first foes. Each silhouette has to read at normal gameplay distance.
 *
 *   moss     苔团      a damp walking stone with a fern
 *   hound    暮林狼    a winter wolf with twigs in its mane
 *   soldier  失声巡守  an empty suit of lamellar armour with a split bell
 *   mirror   镜仆      bronze mirror guard with a shattered halberd
 *   scribe   影书吏    a sealed face, an ink brush, a floating scroll
 *   acolyte  龙侍      a warrior under a dragon's skull
 *   stag     荆冠鹿王  a white stag crowned with thorns; broken bells hang in it
 *   curator  无面馆长  a porcelain mask between two open books
 *
 * Bones carry the names models.js poses, so all of them walk and strike with
 * the motions that are there. +Z is forward, +X the weapon hand. */
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Color,Vector3} from 'three'
import {bone,piece,oval,pipe,ring,link,curve,extrude,tip,lozenge,latheShell,webbing,row,freezeParts} from './models.js'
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

// The archive. A layer of ink silk shared by all three uniforms.
// Each row is height, radius, colour, centre Z. Folds taper at the waist.
const bronze=0xb89054,verdigris=0x407c78,parchment=0xe8ce98,cinnabar=0xa1412d
function brocade(b,rows,depth=.84,n=24){
 mantle(b,'cloth',rows.length-1,n,(i,x,z,a)=>{
  const [y,r,tone,dz=0]=rows[i],fold=sin(7*a+i*.21),w=r*(1+.056*fold)
  const shade=new Color(tone).multiplyScalar(.87+.32*fold+.145*cos(3*a-i*.38)+.074*sin(13*a+i)*cos(17*a-i))
  return [w*x,y+.021*fold*i/rows.length,w*z*depth+dz,shade]
 })
}
function archiveCoat(b,top,hem,wide=false){
 const {hips,chest}=b
 brocade(chest,[[.47,.111,hem],[.37,.26,top],[.29,.256,top],[.14,.216,top],[-.027,.168,hem],[-.08,.175,hem]])
 for(const s of [-1,1]){
  const k=s<0?'L':'R',arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k]
  const edge=[[s*.087,.452,.08],[s*.173,.332,.164],[s*.099,.225,.201],[-s*.109,.038,.139]]
  lock(chest,parchment,bronze,edge,[.043,.039,.029,.015],.3,7,'sail')
  curve(chest,bronze,edge,.011,'metal',6)
  brocade(arm,[[.079,.048,hem],[.026,.122,top],[-.172,.113,top],[-.34,.084,hem]],1,12)
  const r=wide?(s>0?.151:.21):.108
  brocade(fore,[[.044,.083,top],[-.113,r*.87,top],[-.211,r,hem],[-.23,r,bronze],[-.245,r,hem],[-.29,r*1.07,top],[-.298,r*1.05,bronze],[-.303,.041,INK]],1,14)
  oval(hand,0x393539,[0,-.039,.026],[.067,.095,.064],O,'leather',8)
  for(let j=-1;j<=1;j++)link(hand,0x88745d,[j*.025,-.074,.061],[j*.022,-.127,.03],.018,.009,'leather',5)
 }
 latheShell(hips,0x563232,[[.177,.189,.16],[.083,.198,.174]],'leather',16)
 for(const y of [.182,.115])latheShell(hips,bronze,[[y,.199,.18],[y-.012,.199,.18]],'metal',16)
 lozenge(hips,bronze,[0,.142,.183],[.087,.067,.025])
 lozenge(hips,verdigris,[0,.142,.204],[.042,.043,.015],O,'glow')
}

function mirror(){
 const b=walker({neck:.45,arm:[.244,.358]}),{hips,chest,head}=b,coat=0x225455,hem=0x192832
 archiveCoat(b,coat,hem)
 // Scaled lames over a robe, with the old glass peeking out between.
 for(let i=0;i<9;i++){
  const a=(i-4)*.636
  const plate=(u,v)=>{
   const t=a+(u-.5)*.669,r=.209+v*.12
   return [r*sin(t),.092-.41*v+.025*cos(PI*u*2)*v,r*cos(t)*.88-.027*v]
  }
  webbing(hips,i%2?0x182f35:0x24494b,plate,5,4,'leather')
  curve(hips,bronze,row(u=>plate(u,.916),4),.009,'metal',4)
  curve(hips,0x628882,row(v=>plate(.94,v),4),.009,'metal',4)
  lozenge(hips,bronze,plate(.5,.692),[.021,.034,.023])
 }
 // A polished convex bronze mirror. The highlight and tarnish are part of
 // the surface, including on the reverse. The bright split is filled with gold.
 const plate=[[-.075,.01],[-.057,.65],[0,.98],[.054,1],[.07,.93],[.065,.86],[.089,.79],[.109,.6],[.122,.38],[.132,.2],[.134,.004]]
 mantle(head,'metal',plate.length-1,32,(i,x,y,a)=>{
  const [z,r]=plate[i],line=x*r-.58*y*r
  const c=i<6?new Color(i===3||i===5?bronze:0x453e34).multiplyScalar(.9+.29*cos(8*a)):new Color(0x193341)
   .lerp(new Color(0xa1dcdb),.48+.46*y*r)
   .lerp(new Color(0xe5f6e6),Math.exp(-45*(line+.26)**2)*.93)
  return [.259*x*r,.211+.268*y*r,z,c]
 })
 curve(head,0x373337,[[.097,.45,.079],[.046,.345,.126],[.083,.263,.135],[-.021,.217,.136],[.013,.144,.136],[-.061,.005,.094]],.012,'metal',10)
 curve(head,PALE,[[.079,.27,.138],[.169,.237,.109],[.222,.281,.077]],.007,'metal',5)
 for(let j=0;j<12;j++){
  const a=j*PI/6
  lozenge(head,j%3?bronze:PALE,[sin(a)*.254,.211+cos(a)*.264,.053],[.026,j%3?.031:.067,.025],[0,0,-a])
 }
 const tails=bone(hips,'tails',0,.046,-.104)
 for(const s of [-1,1]){
  const id=s<0?'L':'R',leg=b['leg'+id],boot=b['calf'+id]
  lock(head,0x4c3b31,bronze,[[s*.21,.299,0],[s*.301,.381,-.046],[s*.316,.499,-.079],[s*.284,.569,-.103]],[.027,.035,.024,.001],.56,7,'metal')
  curve(head,bronze,[[s*.233,.134,0],[s*.306,.066,0],[s*.304,-.064,-.013]],.01,'metal',5)
  lozenge(head,0x8ae1d6,[s*.304,-.083,-.013],[.028,.067,.028],O,'glow')
  lock(chest,hem,verdigris,[[s*.08,.38,0],[s*.214,.397,0],[s*.327,.398,-.029],[s*.398,.442,-.058]],[.09,.133,.099,.002],.57,8,'metal')
  curve(chest,bronze,[[s*.094,.441,.031],[s*.24,.439,.094],[s*.386,.445,-.033]],.016,'metal',6)
  lock(tails,coat,hem,[[s*.09,.073,0],[s*.171,-.16,-.062],[s*.198,-.408,-.142],[s*.323,-.622,-.289],[s*.28,-.711,-.344]],[.101,.129,.086,.048,.002],.32,7,'sail')
  brocade(leg,[[.084,.093,hem],[-.154,.11,coat],[-.322,.077,hem],[-.37,.069,hem]],1,12)
  latheShell(boot,0x322928,[[.026,.074],[-.18,.056],[-.323,.059]],'leather',10)
  latheShell(boot,bronze,[[-.03,.079],[-.055,.077]],'metal',10)
  oval(boot,0x221e21,[0,-.344,.045],[.069,.059,.139],O,'leather',10)
 }
 brocade(hips,[[.101,.192,coat],[-.081,.216,hem],[-.208,.235,coat],[-.224,.242,bronze],[-.257,.25,hem]])
 // A halberd of mirror shards for the actual cone-shaped sweep.
 const h=held(b)
 link(h,0x593825,[0,-.59,0],[0,.831,0],.021,.026,'leather')
 for(const y of [-.58,.38,.66,.771])link(h,bronze,[0,y,0],[0,y+.06,0],.034,.034)
 for(const s of [-1,1]){
  lock(h,verdigris,PALE,[[0,.666,0],[s*.088,.718,0],[s*.139,.838,0],[s*.128,.958,0]],[.028,.043,.034,.002],.52,6,'metal')
 }
 lock(h,0x2c5662,0xe9ffdd,[[0,.733,0],[0,.923,0],[.031,1.215,0]],[.038,.079,.003],.55,6,'metal')
 const tassel=bone(h,'knot',0,.682,0)
 lock(tassel,cinnabar,0x70221b,[O,[.076,-.073,0],[.109,-.18,-.055],[.145,-.298,-.028]],[.041,.023,.053,.008],.55,6,'sail')
 return freezeParts(b.root)
}

// Vertical ink columns, a cinnabar seal and a reinforced edge. Reuse the
// curved paper surface to place the lettering, never a flat decal.
function manuscript(b,shape,cols){
 const paper=(u,v)=>{const [x,y,z]=shape(u,v);return [x,y,z+.005]}
 webbing(b,parchment,shape,8,6,'sail')
 for(let i=0;i<cols;i++){
  const u=(i+1)/(cols+1)
  for(const [a,z] of [[.17,.46],[.51,.83-.05*(i%3)]])curve(b,0x503d30,[paper(u,a),paper(u,(a+z)/2),paper(u,z)],.004,'cloth',2)
 }
 const p=paper(.19,.84)
 piece(b,box(.036,.039,.009),cinnabar,p,O,[1,1,1],'cloth')
}
function scribe(){
 const b=walker({hip:.926,neck:.435,arm:[.239,.332]}),{hips,head,chest}=b,robe=0x41405a,deep=0x191927
 archiveCoat(b,robe,deep,true)
 brocade(hips,[[.116,.194,deep],[-.155,.27,robe],[-.389,.303,deep,-.048],[-.604,.209,0x313443,-.115],[-.744,.087,deep,-.214],[-.806,.005,INK,-.39]])
 for(let i=0;i<11;i++){
  const a=i*TAU/11,p=(r,y,z)=>[sin(a)*r,y,z+cos(a)*r*.84]
  lock(hips,0x4e4959,i%4?INK:bronze,[p(.217,-.201,0),p(.316,-.373,-.046),p(.242,-.631,-.159),p(.19,-.783-.055*sin(4*a),-.48)],[.054,.084,.047,.002],.48,6,'sail')
 }
 // The face is a sealed slip hanging from a folded scholar's cap.
 wash(oval(head,0x110f1b,[0,.112,0],[.193,.211,.202],O,'cloth',14),0x3e3850)
 brocade(head,[[.483,.001,deep,-.087],[.464,.09,deep,-.087],[.401,.163,robe,-.064],[.282,.187,deep],[.25,.216,bronze],[.231,.221,deep],[.201,.228,deep]],.97,16)
 const slip=(u,v)=>[(u-.5)*.161+.027*sin(5*v),.272-.369*v,.22+.042*sin(PI*v)]
 const writ=bone(head,'writ')
 manuscript(writ,slip,2)
 lozenge(head,bronze,[0,.275,.231],[.052,.048,.022])
 for(const s of [-1,1]){
  lock(head,deep,0x81716a,[[s*.14,.236,0],[s*.227,.269,-.067],[s*.322,.312,-.181],[s*.403,.41,-.27]],[.055,.047,.054,.002],.44,6,'sail')
  oval(head,0xb1e4de,[s*.101,.135,.17],[.039,.011,.022],[0,.48*s,.23*s],'glow',7)
  lock(chest,0x7b6866,deep,[[s*.077,.445,-.015],[s*.242,.381,-.032],[s*.332,.217,-.17],[s*.318,.169,-.391]],[.111,.139,.102,.002],.61,7,'pelt')
 }
 // Silk cords streaming back from the seal.
 for(const side of [-1,1]){
  for(let j=0;j<2;j++)lock(head,j?cinnabar:bronze,j?0x4a1815:parchment,[[side*.162,.227,0],[side*.256,.172,-.075],[side*.301,.121,-.24],[side*(.38+.045*j),.17-.061*j,-.454],[side*.349,.068-.081*j,-.657]],[.018,.039,.025,.037,.001],.34,6,'sail')
  lock(chest,0x3e3538,bronze,[[side*.092,.415,.041],[side*.171,.426,.141],[side*.296,.326,.135],[side*.374,.287,.051]],[.039,.054,.038,.01],.55,8,'metal')
 }
 // Long brush with a split, ink-wet point.
 const h=held(b)
 link(h,0x673822,[0,-.53,0],[0,.746,0],.022,.044,'leather')
 for(const y of [-.53,.31,.643])link(h,bronze,[0,y,0],[0,y+.093,0],.051,.049)
 const brush=bone(h,'brush')
 lock(brush,0xeee0bd,INK,[[0,.74,0],[0,.799,0],[0,.934,0],[.042,1.029,0],[.047,1.166,0]],[.041,.088,.083,.043,.002],1,10)
 lozenge(brush,0x91dbc9,[.049,1.228,0],[.019,.041,.018],O,'glow')
 // A bamboo scroll that unfurls over the off hand.
 const scroll=bone(b.handL,'scroll',-.06,.079,.214)
 const leaf=(u,v)=>[(u-.5)*.483,.202-.43*v,.04*cos(u*TAU)+.062*sin(v*PI)]
 manuscript(scroll,leaf,6)
 for(const v of [0,1]){
  const y=.202-v*.43
  link(scroll,bronze,[-.293,y,.038],[.293,y,.038],.021,.021)
  link(scroll,parchment,[-.244,y,.038],[.244,y,.038],.041,.041,'cloth')
 }
 const pages=bone(chest,'pages',0,.28,0)
 for(let i=0;i<5;i++){
  const a=PI+(i-2)*.731,y=.217*sin(i*2.02),r=.572
  const tile=(u,v)=>[sin(a)*r+(u-.5)*.129+.06*v,y+.154-.323*v,cos(a)*r+.064*sin(v*PI)]
  manuscript(pages,tile,1)
 }
 // A common body, detachable regalia. All toggles are local to the pose;
 // the pooled mesh, bind matrices and encounter names stay immutable.
 const hat=bone(head,'reedHat',0,.265,-.021)
 brocade(hat,[[.236,.004,deep],[.172,.146,0x746147],[.066,.334,0x463834],[-.014,.437,0xab7641],[-.023,.451,0x221d23]],.96,24)
 for(let j=0;j<10;j++){
  const a=j*TAU/10
  link(hat,0xb49963,[.073*sin(a),.203,.071*cos(a)],[.43*sin(a),0,.416*cos(a)],.008,.006,'leather',4)
 }
 const veil=bone(head,'veil',0,.118,.181)
 wash(oval(veil,0x274044,O,[.159,.186,.075],O,'metal',11),0x91d5ce)
 for(const s of [-1,1]){
  curve(veil,bronze,[[0,.185,0],[s*.126,.11,.017],[s*.158,-.021,.01],[s*.086,-.151,.03],[0,-.188,0]],.014,'metal',6)
  lozenge(veil,deep,[s*.067,.012,.069],[.052,.018,.01],[0,0,s*.26])
 }
 const wave=bone(head,'tide',0,.214,-.042)
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const y=.38-i*.119,x=.309+.122*sin(i*.773)
  lock(wave,0x134044,i%2?0x70cab6:0xa8d8ce,[[s*.093,0,0],[s*.209,y*.28,-.055],[s*x,y,-.233],[s*x*.94,y+.083,-.381]],[.084,.074,.042,.001],.38,5,'sail')
 }
 const chimes=bone(chest,'chimes',0,.347,-.207)
 for(const s of [-1,1]){
  const x=s*.467
  curve(chimes,bronze,[[0,.28,0],[s*.339,.39,0],[x,.34,0],[x,.21,0]],.016,'metal',5)
  latheShell(chimes,bronze,[[.239,.009,.009,0,x],[.196,.086,.086,0,x],[.063,.099,.099,0,x],[.033,.144,.144,0,x]],'metal',9)
  lozenge(chimes,0xffc371,[x,.009,0],[.042,.063,.042],O,'glow')
 }
 const trident=bone(h,'fork',0,.691,0)
 for(const s of [-1,0,1]){
  lock(trident,0x3e716a,PALE,[O,[s*.156,.087,0],[s*.19,.198,0],[s*.137,s?.362:.56,0]],[.045,.038,.029,.001],.61,6,'metal')
 }
 const staff=bone(h,'edict',0,.741,0)
 ring(staff,bronze,[0,.171,0],.17,.021)
 lozenge(staff,0xe5c47b,[0,.171,0],[.073,.148,.044],O,'metal')
 const tablet=bone(b.handL,'tablet',-.089,.031,.148)
 piece(tablet,box(.263,.496,.057),0x782d25,O,[-.37,0,0],[1,1,1],'leather')
 for(let i=-1;i<=1;i++)lozenge(tablet,PALE,[0,i*.124,.042-i*.046],[.051,.055,.012],O,'metal')
 return freezeParts(b.root)
}

function acolyte(){
 const b=walker({neck:.44,arm:[.253,.361]}),{hips,chest,head}=b
 const bone0=0xe3c99c,iron=0x2e2d35,ox=0x802f23,ember=0xffaa4c,leather=0x452124
 // The acolyte wears a weathered skull over a visor, antlers worn to
 // different widths. Nothing under the snout but two narrow embers.
 wash(oval(head,INK,[0,.111,.012],[.169,.206,.174],O,'leather',12),leather)
 const snout=[[-.207,.016,.021,.192],[-.142,.163,.116,.211],[.041,.209,.122,.231],[.16,.191,.108,.206],[.229,.113,.09,.181],[.354,.095,.072,.136],[.412,.112,.066,.127],[.433,.015,.009,.119]]
 mantle(head,'leather',snout.length-1,16,(i,x,y,a)=>{
  const [z,w,h,mid]=snout[i]
  const t=.53+.32*y+.116*cos(7*a+i)+.026*i
  return [x*w,mid+y*h,z,new Color(0x6c4833).lerp(new Color(bone0),saturate(t))]
 })
 for(const s of [-1,1]){
  oval(head,INK,[s*.052,.154,.406],[.017,.028,.019],[0,.23*s,-.42*s],'cloth',7)
  oval(head,INK,[s*.141,.193,.18],[.056,.053,.067],[0,-.42*s,0],'cloth',9)
  oval(head,ember,[s*.156,.067,.151],[.047,.016,.024],[0,s*.58,.42*s],'glow',8)
  for(let j=0;j<3;j++)lock(head,0x91704c,bone0,[[s*.092,.127,.251+j*.06],[s*.099,.083,.249+j*.06],[s*.076,.049-.042*(j===2),.229+j*.06]],[.021,.016,.001],.83,5,'leather')
  lock(head,0xb7935c,bone0,[[s*.064,.271,.171],[s*.211,.302,.072],[s*.332,.309,-.033]],[.045,.049,.002],.6,7,'leather')
  curve(head,0x673c26,[[0,.348,.064],[s*.065,.327,.128],[s*.046,.288,.199],[s*.018,.278,.204]],.008,'metal',5)
  const antler=[[s*.112,.26,-.02],[s*.21,.352,-.105],[s*.291,.406,-.291],[s*.39,.49,-.372],[s*.41,.633,-.547],[s*.356,.758,-.581]]
  lock(head,0x997552,bone0,antler,s<0?[.081,.067,.049,.033,.025,.002]:[.081,.068,.049,.033,.023,.006],.96,9,'leather')
  lock(head,0x987252,bone0,[antler[2],[s*.351,.578,-.194],[s*.327,.642,-.165]],[.039,.023,.002],1,7,'leather')
  link(head,bronze,antler[1],[s*.237,.37,-.165],.074,.069)
  for(let i=0;i<4;i++)lock(head,leather,0xc84e2b,[[s*.131,.246-i*.054,-.055],[s*.24,.176-i*.054,-.232],[s*(.265+.028*i),.286-i*.103,-.495]],[.072,.077,.002],.6)
 }
 // Offset rows of lacquer scales, bound to the torso rather than the skirt.
 brocade(chest,[[.465,.094,iron],[.369,.241,ox],[.209,.256,iron],[.116,.209,leather],[-.119,.173,leather]])
 for(let j=0;j<3;j++)for(let i=-4;i<=4;i++){
  const a=i*.433+.091*(j%2),r=.223+.042*sin(1.38+j*.9),y=.349-j*.118
  const pos=(u,v)=>[sin(a+.229*u)*(r+.013*v),y-.147*v+.031*u*u*v,cos(a+.229*u)*(r+.014*v)*.9]
  webbing(chest,(i+j)%2?ox:0x592724,(u,v)=>pos(u*2-1,v),5,3,'metal')
  curve(chest,(i+j)%3?0x9a6136:bronze,[-1,0,1].map(u=>pos(u,1)),.007,'metal',3)
 }
 brocade(hips,[[.188,.183,iron],[.11,.207,bronze],[.071,.209,leather],[-.267,.301,ox],[-.362,.315,leather]])
 lozenge(hips,bronze,[0,.101,.187],[.094,.078,.021])
 const tail=bone(hips,'tail',0,0,-.143)
 lock(tail,leather,ox,[O,[0,-.174,-.192],[0,-.321,-.41],[.068,-.354,-.648],[.081,-.275,-.815]],[.083,.071,.048,.036,.013],1,8,'leather')
 lock(tail,bronze,bone0,[[.064,-.337,-.637],[.082,-.285,-.793],[.069,-.178,-.901]],[.032,.073,.001],.46,7,'metal')
 boots(b,leather,iron)
 for(const s of [-1,1]){
  const k=s<0?'L':'R',arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k]
  const flap=bone(hips,'flap'+k,s*.172,.085,.112)
  lock(flap,0xa13620,leather,[O,[s*.072,-.198,.048],[s*.141,-.344,.086],[s*.183,-.501,.038],[s*.119,-.549,-.047]],[.089,.108,.113,.056,.001],.42,7,'sail')
  for(let j=0;j<3;j++){
   const p=(r,y,z)=>[s*(r+j*.03),y-.064*j,z]
   lock(arm,iron,j%2?bronze:ox,[p(-.139,.041,0),p(.022,.076,0),p(.154,.045,-.034),p(.296,.121,-.132)],[.096,.163,.134,.003],.61,8,'metal')
  }
  lock(arm,0x8a5a34,bone0,[[s*.074,.063,0],[s*.177,.203,-.067],[s*.21,.282,-.155]],[.058,.035,.002],.93,7,'leather')
  pipe(arm,leather,.1,.078,.263,[0,-.201,0],[1,1,1],O,'leather',9)
  brocade(fore,[[.033,.096,iron],[-.04,.119,bronze],[-.069,.116,iron],[-.22,.092,iron],[-.269,.084,bronze],[-.292,.08,leather]],1,12)
  for(let i=0;i<3;i++)lock(fore,iron,bronze,[[s*.077,-.055-i*.072,-.038],[s*.145,-.044-i*.07,-.073],[s*.19,-.003-i*.071,-.112]],[.037,.029,.001],.59,5,'metal')
  wash(oval(hand,INK,[0,-.046,.019],[.081,.094,.081],O,'leather',8),leather)
 }
 const h=held(b)
 link(h,0x482b20,[0,-.637,0],[0,.543,0],.027,.023,'leather')
 for(const y of [-.623,-.218,.328,.489])link(h,bronze,[0,y,0],[0,y+.071,0],.035,.035)
 lock(h,0x453d3b,0xffdfa6,[[0,.523,0],[.068,.764,0],[.121,.931,0],[.105,1.086,0],[.012,1.261,0]],[.05,.093,.084,.052,.002],.23,8,'metal')
 curve(h,ember,[[.032,.54,0],[.166,.773,0],[.207,.93,0],[.164,1.086,0],[.012,1.261,0]],.011,'glow',9)
 lock(h,bronze,bone0,[[0,.531,0],[-.113,.621,0],[-.127,.767,0]],[.047,.029,.002],.69,7,'metal')
 return freezeParts(b.root)
}

function stag(){
 const b=beast({hip:.72,neck:[.136,.218],spread:.177}),{hips,chest,head,tail}=b
 const pine=0x102428,lichen=0x37615a,ash=0x8b9983,bark=0x372921,heart=0xffb04d,jade=0x99ffdf
 // Barrel, loin and folded shoulder muscles under an uneven winter coat.
 wash(oval(hips,pine,[0,.041,-.291],[.266,.309,.384],O,'pelt',20),lichen)
 wash(oval(chest,pine,[0,.012,-.185],[.293,.31,.565],O,'pelt',20),0x556454)
 wash(oval(chest,pine,[0,.057,.072],[.331,.413,.335],O,'pelt',18),lichen)
 lock(head,pine,ash,[[0,-.14,-.101],[0,.203,.048],[0,.459,.178],[0,.6,.211]],[.259,.231,.163,.103],.96,16)
 // Long porcelain nasal bridge and the dark seams of the eye sockets.
 const mask=[[.761,.042,.061,.198],[.685,.144,.142,.218],[.582,.157,.183,.247],[.511,.127,.154,.325],[.423,.095,.117,.424],[.349,.073,.08,.497],[.318,.047,.047,.497]]
 mantle(head,'leather',mask.length-1,24,(i,x,z,a)=>{
  const [y,w,d,f]=mask[i]
  return [w*x,y+.02*z,f+d*z,new Color(0x615b4d).lerp(new Color(0xfff1ca),saturate(.34+z*.72+.09*sin(a*7)))]
 })
 oval(head,INK,[0,.359,.554],[.077,.048,.045],[.42,0,0],'leather',10)
 lozenge(head,jade,[0,.679,.365],[.034,.101,.03],[.41,0,0],'glow')
 const wound=bone(head,'wound',0,.67,.2)
 for(const s of [-1,1]){
  const side=s<0?'L':'R'
  const stroke=(c,t,ps,r,f=.66,n=7,k='pelt')=>lock(head,c,t,ps.map(([x,y,z])=>[x*s,y,z]),r,f,n,k)
  stroke(INK,bark,[[.046,.632,.392],[.132,.596,.362],[.18,.652,.223]],[.017,.046,.009])
  stroke(jade,0xfff4ae,[[.075,.592,.404],[.122,.593,.393],[.154,.609,.35]],[.002,.019,.002],.81,7,'glow')
  stroke(bronze,PALE,[[.034,.409,.54],[.076,.52,.462],[.044,.602,.422],[.119,.704,.322],[.187,.812,.192]],[.004,.012,.014,.023,.003],.84,7,'metal')
  stroke(pine,ash,[[.085,.609,.21],[.266,.656,.107],[.423,.767,.041]],[.036,.077,.002],.53)
  // Coarse outer guard hairs and finer windswept strands at the shoulder.
  for(let i=0;i<23;i++){
   const t=i/22,a=.08+t*2.82,r=.12+.053*sin(7*i),x=sin(a),z=cos(a)
   const y=.501-.13*(i%3)+.04*sin(i),p=[s*.117*x,y,.127+.14*z]
   const l=.29+.21*(i%3)/2+.102*cos(i*1.94)
   lock(head,i%3?pine:0x273d39,i%5?lichen:ash,[p,[s*.27*x,y-.045,.09+.24*z],[s*(.32+r)*x,y-.177,.019+.349*z],[s*(.37+r)*x,y-l,-.176+.451*z]],[.048,.096,.059,.001],.49,7)
  }
  for(let i=0;i<12;i++){
   const f=i/11,y=.27-.118*(i%3),z=.19-.671*f
   lock(chest,pine,i%4?lichen:0x687766,[[s*.132,y,z],[s*.289,y+.032,z-.09],[s*.366,y-.135,z-.185],[s*(.394+.07*sin(4*i)),y-.302-.15*sin(i),z-.358]],[.048,.118,.084,.002],.54,6)
  }
  // Asymmetric old boughs. Side shoots turn in depth, with a broken gilded tip.
  const h=s>0?.06:0
  const limb=(p,w)=>stroke(bark,0xbc9454,p,w,.88,9,'leather')
  const branch=[[.097,.674,.201],[.221,.804,.163],[.372,.883,.059],[.618,1.033,.074],[.809,1.108+h,-.087],[.954,1.352,-.137],[1.173,1.479+h,-.121]]
  limb(branch,[.086,.092,.071,.06,.048,.036,.004])
  limb([branch[2],[.293,1.119,.058],[.434,1.298+h,-.079],[.414,1.48,-.212],[.274,1.625+h,-.135]],[.054,.052,.031,.019,.002])
  limb([branch[4],[.705,1.31+h,-.141],[.672,1.543,-.047],[.804,1.686-h,.017]],[.036,.036,.021,.003])
  limb([branch[3],[.641,1.187,.236],[.849,1.301,.336],[.932,1.478-h,.376]],[.041,.032,.022,.002])
  limb([branch[5],[1.13,1.33,-.24],[1.281,1.39,-.317]],[.025,.02,.002])
  for(let i=0;i<6;i++){
   const [x,y,z]=branch[i+1],a=i*1.7
   limb([[x,y,z],[x+.042*cos(a),y+.114,z+.065*sin(a)],[x+.124*cos(a),y+.221,z+.117*sin(a)]],[.028,.018,.001])
   for(let j=0;j<3;j++){
    const k=i+3*j+s
    stroke(0x21382b,j===1?0xadb26b:0x658761,[[x,y,z],[x+.061*sin(k),y+.035,z+.084*cos(k)],[x+.157*sin(k),y+.124+.067*cos(k*3),z+.147*cos(k)]],[.021,.053,.002],.31,5)
   }
  }
  curve(wound,heart,branch.slice(0,5).map(([x,y,z])=>[s*x,y-.67,z-.144]),.017,'glow',10)
  const bell=bone(head,'bell'+side,.811*s,1.108+h,-.087)
  link(bell,bronze,O,[0,-.195,0],.009,.009)
  latheShell(bell,bronze,[[-.155,.026],[-.181,.06],[-.264,.076],[-.299,.11],[-.319,.107]],'metal',16)
  lozenge(bell,jade,[0,-.336,0],[.033,.058,.035],O,'glow')
  const silk=bone(head,'silk'+side,.959*s,1.349,-.131)
  const tie=(u,v)=>[s*(.058*sin(7*v)+.089*(u-.5)),v*(-.67+.09*s)+.052*u*v**5,.034*sin(PI*u)-.24*v*v]
  webbing(silk,0x932e23,tie,5,12,'sail')
  curve(silk,bronze,row(t=>tie(.116,t),10),.006,'metal',8)
  for(const l of ['f','b']){
   const id=l+side,up=b['up'+id],low=b['low'+id],paw=b['paw'+id],f=l==='f'
   wash(oval(up,pine,[0,-.09,0],[.152,.246,.167],O,'pelt',12),lichen)
   link(up,lichen,[0,-.044,0],low.position.toArray(),f?.132:.159,.069,'pelt',10)
   link(low,bark,O,paw.position.toArray(),.072,.046,'leather')
   for(let i=0;i<3;i++)ring(low,bronze,[0,-.106-.035*i,f?.026:-.044],.066,.011,[half,0,0])
   latheShell(paw,INK,[[.081,.046],[0,.073,.087,.014],[f?-.132:-.087,.086,.119,.028]],'leather',10)
  }
 }
 // Suspended temple chime between the two antlers.
 const shrine=bone(head,'shrine',0,1.464,-.117)
 for(const s of [-1,1])curve(head,bronze,[[s*.407,1.478,-.212],[s*.191,1.426,-.172],[0,1.464,-.117]],.012,'metal',9)
 latheShell(shrine,0x3b6059,[[-.05,.07],[-.143,.136],[-.307,.145],[-.363,.184]],'metal',16)
 latheShell(shrine,bronze,[[.047,.017],[-.064,.107],[-.101,.195],[-.112,.184]],'metal',16)
 for(const y of [-.151,-.33,-.362])ring(shrine,bronze,[0,y,0],y===-.151?.134:.169,.014,[half,0,0])
 lozenge(shrine,jade,[0,-.408,0],[.068,.099,.063],O,'glow')
 for(let i=0;i<7;i++)lock(tail,pine,ash,[O,[(i-3)*.048,.089,-.219],[(i-3)*.102,-.129,-.427],[(i-3)*.133,-.384,-.513+.075*sin(i)]],[.047,.084,.057,.004],.63)
 return freezeParts(b.root)
}

function curator(){
 const b=walker({hip:.92,waist:.16,neck:.52,arm:[.25,.4],reach:[.36,.34]}),{hips,chest,head}=b
 const ink=0x14202a,teal=0x254856,porcelain=0xf0e6d2,light=0xa9f2e6
 archiveCoat(b,teal,ink,true)
 // Fluted robe, split mantle and the keeper's long embroidered stole.
 brocade(hips,[[.102,.198,ink],[-.209,.266,teal],[-.53,.384,ink,-.048],[-.729,.411,teal,-.081],[-.761,.439,bronze,-.089],[-.79,.451,ink,-.104],[-.863,.486,teal,-.118],[-.887,.514,bronze,-.12]],.92,28)
 for(const s of [-1,1]){
  const side=s<0?'L':'R'
  const stole=bone(hips,'stole'+side,s*.078,.097,.198)
  const seam=(u,v)=>[s*(.067*v+.084*v*v+.147*(u-.5)),.01-.876*v+.057*cos(PI*u)*v**4,.178*v+.056*sin(v*PI)]
  webbing(stole,0x762c2c,seam,5,8,'sail')
  for(const edge of [0,1])curve(stole,bronze,row(t=>seam(edge,t),6),.009,'metal',6)
  for(let i=0;i<4;i++)lozenge(stole,i===2?0xa6bfa7:bronze,seam(.5,.168+i*.22),[.038,.057,.019])
  // Carved pauldrons sweep back in layers. No separate cape over the books.
  for(let i=0;i<3;i++){
   const y=.358-i*.059
   lock(chest,i===1?bronze:ink,i===1?PALE:verdigris,[[s*.067,y,.039],[s*.223,y+.054,.015],[s*.328,y+.046,-.014],[s*(.55-.041*i),y+.215-i*.03,-.147]],[.112,.139,.113,.001],.5,7,'metal')
  }
  lock(head,0x222633,ink,[[s*.092,.233,-.023],[s*.189,.076,-.025],[s*.199,-.137,-.066],[s*.231,-.397,-.277]],[.064,.101,.064,.002],.75)
 }
 // The white face has no eyes. A fired seam continues into bright branches
 // at half health. The smaller reflections never get this signal.
 wash(oval(head,ink,[0,.132,-.056],[.203,.252,.211],O,'cloth',12),teal)
 const mask=[[.369,.021,.023],[.331,.13,.096],[.24,.174,.136],[.137,.166,.157],[.036,.142,.149],[-.059,.087,.104],[-.115,.019,.044]]
 mantle(head,'cloth',mask.length-1,18,(i,x,z)=>{
  const [y,w,d]=mask[i]
  return [w*x,y,.128+d*z,new Color(0x957d67).lerp(new Color(porcelain),Math.max(0,z))]
 })
 const fracture=[[-.036,.336,.224],[.022,.238,.268],[-.021,.165,.283],[.057,.089,.276],[.03,.042,.281],[.062,-.019,.23]]
 curve(head,0x513532,fracture,.01,'cloth',9)
 const wound=bone(head,'wound',0,.139,.21)
 curve(wound,light,fracture.map(([x,y,z])=>[x,y-.139,z-.193]),.016,'glow',9)
 for(const s of [-1,1]){
  link(wound,light,[-.021,.026,.09],[s*.134,.085,.031],.014,.005,'glow')
  for(let i=0;i<3;i++)lozenge(wound,porcelain,[s*(.226+.044*sin(i*4)),.148-.138*i,.141+i*.013],[.027,.061,.02],[.47,s*i,.3+i])
  curve(head,bronze,[[s*.052,.36,.134],[s*.183,.269,.102],[s*.191,.074,.1],[s*.099,-.064,.131],[0,-.134,.151]],.014,'metal',9)
 }
 // A black crown held by a jade pin. Five narrow gilt ribs above the face.
 brocade(head,[[.612,.001,ink,-.055],[.591,.132,ink,-.055],[.56,.133,bronze,-.046],[.417,.099,teal,-.042],[.346,.167,ink,-.023],[.309,.172,bronze,-.015]],.89,12)
 link(head,bronze,[-.311,.471,0],[.311,.471,0],.012,.012)
 for(let i=-2;i<=2;i++){
  const x=.064*i
  lock(head,bronze,PALE,[[x,.259,.151],[x*1.17,.359,.157],[x*1.51,.455-.032*Math.abs(i),.112]],[.026,.022,.001],.47,5,'metal')
 }
 lozenge(head,light,[0,.364,.16],[.038,.069,.019],O,'glow')
 // The old catalogue travels with him. An incomplete brass arch and two
 // suspended volumes open out as the caster borrows the player's spell.
 const fan=bone(chest,'fan',0,.384,-.252)
 const arc=(a,r)=>[sin(a)*r,.116+cos(a)*r,-.098]
 for(const r of [.63,.689])curve(fan,r>.66?bronze:0x57847d,row(u=>arc((u-.5)*3.97,r),22),.013,'metal',22)
 for(let i=-8;i<=8;i++){
  const a=i*.233
  link(fan,bronze,arc(a,.612),arc(a,i%2?.677:.745),.012,.008,'metal',5)
  if(!(i%2))lozenge(fan,i%4?bronze:light,arc(a,.752),[.029,.053,.017],[0,0,-a],i%4?'metal':'glow')
 }
 for(const s of [-1,1]){
  const volume=bone(fan,'volume'+(s<0?'L':'R'),s*.641,.298,.053)
  for(const j of [-1,1]){
   const shape=(u,v)=>[j*(.012+.177*u),.158-.31*v,.101*sin(2.43*u)+.017*v]
   const cover=(u,v)=>[j*.218*u,.18-.36*v,-.017+.069*u]
   webbing(volume,0x672d23,cover,3,3,'leather')
   manuscript(volume,shape,3)
  }
  link(volume,bronze,[0,-.209,-.006],[0,.193,-.006],.018,.018)
  lozenge(volume,light,[0,-.243,0],[.029,.062,.025],O,'glow')
  for(let i=0;i<3;i++){
   const a=s*(.398+.286*i),r=.539
   const [x,y,z]=arc(a,r)
   const slip=(u,v)=>[x+.096*(u-.5)+sin(a)*(.153-.32*v),y+cos(a)*(.153-.32*v),z+.073+.051*sin(PI*v)]
   manuscript(fan,slip,1)
  }
 }
 // A patinated key, with a square hole and asymmetric teeth.
 const h=held(b)
 link(h,0x785030,[0,-.73,0],[0,.776,0],.034,.036)
 for(const y of [-.68,-.571,-.469])link(h,bronze,[0,y,0],[y===-.571?.084:.161,y,0],.033,.034)
 for(const y of [-.364,.319,.617])link(h,bronze,[0,y,0],[0,y+.069,0],.046,.046)
 const corners=[[0,.66,0],[.208,.868,0],[0,1.073,0],[-.208,.868,0],[0,.66,0]]
 for(let i=0;i<4;i++){
  link(h,bronze,corners[i],corners[i+1],.032,.032,'metal',6)
  lozenge(h,PALE,corners[i],[.045,.052,.038])
 }
 lozenge(h,light,[0,.868,0],[.046,.093,.035],O,'glow')
 return freezeParts(b.root)
}
// The three officers of the isles. Retain hand, calf and chest pivots from
// walker for the existing clips. Necklaces, banners and scales hang from
// their own pivots, never from a player-facing damage or targeting anchor.
function officer(coat,hem,lining){
 const b=walker({hip:.884,waist:.154,neck:.518,arm:[.268,.402],reach:[.346,.344]})
 const {hips,chest,head}=b
 archiveCoat(b,coat,hem,true)
 brocade(hips,[[.126,.178,hem],[.029,.207,coat],[-.264,.291,coat],[-.548,.355,hem,-.048],[-.677,.418,coat,-.086],[-.706,.436,bronze,-.094],[-.745,.439,hem,-.098],[-.79,.467,coat,-.104],[-.818,.469,bronze,-.106]],.876,32)
 // The overlapping tabard follows the bell-shaped robe.
 for(const s of [-1,1]){
  const flap=bone(hips,s<0?'trainL':'trainR',s*.093,.137,.199)
  const panel=(u,v)=>[s*(.061*v+.176*(u-.5)+.127*v*v),-.938*v+.058*v**3*sin(PI*u),v*.121+.091*sin(PI*v)]
  webbing(flap,lining,panel,8,12,'sail')
  for(const u of [.032,.933])curve(flap,bronze,row(t=>panel(u,t),9),.009,'metal',9)
  for(let j=1;j<=4;j++){
   const p=panel(.5,j*.19)
   lozenge(flap,bronze,p,[.057,.081,.009])
   lozenge(flap,hem,[p[0],p[1],p[2]+.011],[.032,.061,.007])
  }
  const boot=b[s<0?'calfL':'calfR']
  link(boot,hem,O,[0,-.451,0],.085,.056,'leather')
  oval(boot,0x241f26,[0,-.464,.042],[.079,.065,.159],O,'leather',10)
 }
 wash(oval(head,INK,[0,.112,0],[.184,.234,.187],O,'cloth',16),hem)
 brocade(chest,[[.544,.138,hem],[.508,.148,bronze],[.423,.31,coat],[.349,.374,hem],[.31,.401,bronze]],.81,28)
 for(const s of [-1,1]){
  const arm=b[s<0?'armL':'armR']
  for(let j=0;j<3;j++){
   const h=.112-.078*j,x=s*(.29-j*.021)
   lock(arm,hem,j===1?bronze:coat,[[0,h,.019],[x*.52,h-.042,.03],[x*.87,h-.049,-.041],[x,h+.031,-.138]],[.127,.178,.129,.002],.47,8,'metal')
  }
 }
 return b
}
function lantern(b,r){
 const metal=0x664228
 wash(oval(b,0xcf5622,O,[r,r*1.17,r],O,'glow',12),0xffea9e)
 for(const s of [-1,1])latheShell(b,metal,[[s*r*1.33,r*.44],[s*r*1.01,r*.71]],'metal',12)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  curve(b,metal,[[.56,-1.06],[1.02,0],[.56,1.06]].map(([w,y])=>[sin(a)*r*w,r*y,cos(a)*r*w]),.008,'metal',5)
 }
 lock(b,cinnabar,0x711c1d,[[0,-1.17*r,0],[0,-1.65*r,0],[.018,-2.39*r,.019]],[.018,.043,.009],.61,7,'sail')
}
function watch(){
 const coat=0x304443,deep=0x151f27
 const b=officer(coat,deep,0x732a1b),{head,chest}=b
 // A weathered rain hat. Raised splits of cane radiate over the pleats.
 const hat=bone(head,'hat',0,.221,-.023)
 const straw=[[.291,.004],[.257,.079],[.189,.168],[.105,.293],[.043,.447],[0,.56],[-.019,.564],[-.03,.54],[-.008,.37]]
 mantle(hat,'sail',straw.length-1,64,(i,s,c,a)=>{
  const [h,r]=straw[i],grain=.53+.22*sin(26*a)+.12*cos(17*a+i)+.09*sin(i*21-a)
  const tint=new Color(0x4a3121).lerp(new Color(0xd0a96c),grain).multiplyScalar(i===6?.39:.94)
  return [r*s,h+.021*r*sin(a*5)-r*.066*c,r*c*.968,tint]
 })
 for(let i=0;i<18;i++){
  const a=i*TAU/18
  curve(hat,0x85613b,straw.slice(1,6).map(([h,r])=>[r*sin(a),h+.006+.021*r*sin(a*5)-r*.066*cos(a),r*cos(a)*.968]),.008,'leather',6)
 }
 ring(hat,0x4e3025,[0,.109,0],.302,.015,[half,0,0])
 for(const s of [-1,1]){
  oval(head,0xffae4c,[s*.063,.086,.179],[.041,.012,.011],[0,.23*s,.15*s],'glow',8)
  for(let j=0;j<9;j++){
   const a=s*(.71+j*.29),x=sin(a),z=cos(a)
   lock(chest,0x513f2f,j%2?0x89704d:0xba945e,[[x*.133,.47,z*.133],[x*.317,.401,z*.26],[x*.415,.247,z*.388],[x*.54,.038+.112*sin(5*a),z*.471]],[.041,.057,.057,.002],.6,5,'sail')
  }
 }
 brocade(chest,[[.54,.151,cinnabar],[.517,.221,0x973728],[.473,.261,0x6d271c],[.432,.222,cinnabar]],.98,24)
 // A bronze hand gong with an off-centre boss, and a lantern on the crook.
 const gong=bone(b.handL,'gong',-.027,-.14,.141)
 oval(gong,0x6c4029,O,[.227,.24,.036],O,'metal',18)
 ring(gong,bronze,O,.228,.02)
 ring(gong,0xd7a05b,[0,0,.042],.137,.007)
 wash(oval(gong,0x713621,[0,0,.044],[.089,.09,.041],O,'metal',10),PALE)
 const h=held(b)
 curve(h,0x483125,[[0,-.617,0],[0,.284,0],[.021,.846,0],[.141,1.023,0],[.323,.955,0],[.364,.82,.036]],.032,'leather',17)
 for(const y of [-.62,.32,.634])link(h,bronze,[0,y,0],[0,y+.083,0],.042,.042)
 const hook=bone(h,'hook',.364,.824,.039)
 link(hook,bronze,O,[0,-.118,0],.009,.013)
 lantern(bone(hook,'lamp',0,-.276,0),.133)
 return freezeParts(b.root)
}
function keeper(){
 const b=officer(0x244d5b,0x152434,0x34746c),{chest,head}=b,lit=0x9ce4d7
 // Twelve luminous teeth around a missing thirteenth. The hands advance
 // independently of the swing; this dial never replaces the floor clock.
 const dial=bone(chest,'dial',0,.432,-.392)
 for(const [r,c,t] of [[.719,bronze,.033],[.656,0x5e3d29,.026],[.598,bronze,.009]])ring(dial,c,O,r,t)
 for(let j=1;j<=12;j++){
  const a=j*TAU/13,p=r=>[sin(a)*r,cos(a)*r,.009]
  lock(dial,0x5c3929,bronze,[p(.586),p(.729),p(j%3?.819:.901)],[.027,.051,.002],.68,7,'metal')
  lozenge(dial,lit,[sin(a)*.717,cos(a)*.717,.051],[.028,.047,.02],[0,0,-a],'glow')
 }
 const needle=bone(dial,'needle',0,0,.061)
 lock(needle,bronze,lit,[[0,-.27,0],[0,.32,0],[0,.602,0],[0,.775,0]],[.04,.023,.069,.001],.43,7,'metal')
 // A faceless helmet with a single hourglass slit.
 brocade(head,[[.436,.002,0x2c4552,-.027],[.372,.122,0x233642],[.258,.207,0x20313c],[.186,.229,bronze],[.15,.223,0x1a2d36]],1,20)
 for(const s of [-1,1]){
  lock(head,0x47312a,bronze,[[s*.031,-.074,.126],[s*.166,.079,.162],[s*.212,.31,.038],[s*.164,.525,-.142]],[.04,.059,.053,.002],.72,8,'metal')
  lock(head,0x396566,lit,[[s*.076,.219,.207],[0,.103,.218],[s*.067,-.023,.184]],[.019,.012,.002],.6,6,'glow')
  for(let i=0;i<3;i++){
   const x=.291+.087*i
   lock(chest,0x31474c,i===1?bronze:0x5a997e,[[s*.124,.406,.053],[s*.285,.44-i*.073,.061],[s*x,.537-i*.074,-.041],[s*(x+.076),.749-i*.101,-.187]],[.086,.101,.061,.002],.58,7,'metal')
  }
 }
 const hammer=held(b)
 link(hammer,0x492922,[0,-.379,0],[0,.878,0],.029,.034)
 for(const y of [-.404,-.221,.341,.525])link(hammer,bronze,[0,y,0],[0,y+.083,0],.042,.042)
 for(const s of [-1,1]){
  const p=t=>[s*t,.738,0]
  link(hammer,0x233843,p(0),p(.251),.159,.201,'metal',10)
  for(const t of [.079,.216])link(hammer,bronze,p(t),p(t+.035),.204,.206,'metal',10)
  lozenge(hammer,lit,p(.259),[.041,.119,.091],O,'glow')
 }
 lozenge(hammer,bronze,[0,.946,0],[.104,.146,.09])
 const weight=bone(b.handL,'weight',0,-.072,.082)
 link(weight,bronze,O,[0,-.191,0],.009,.009)
 latheShell(weight,bronze,[[-.172,.02],[-.257,.103],[-.387,.114],[-.424,.162],[-.44,.159]],'metal',16)
 lozenge(weight,lit,[0,-.447,0],[.044,.066,.047],O,'glow')
 return freezeParts(b.root)
}
function judge(){
 const ink=0x242333,white=0xe7ddbd,black=0x302227
 const b=officer(0xc9bfa8,ink,0x6d2428),{chest,head}=b
 // Seven distinct porcelain silhouettes on a semicircular court screen.
 const bench=bone(chest,'bench',0,.44,-.271)
 for(let j=-3;j<=3;j++){
  const a=.401*j,x=sin(a),y=cos(a),r=.807+.039*cos(j*PI)
  const seat=bone(bench,'seat'+(j+3),x*r,y*r,0)
  seat.rotation.z=-a*.49
  curve(bench,bronze,[[x*.14,y*.12,0],[x*.434,y*.46,-.073],[x*r,y*r,0]],.018,'metal',6)
  wash(oval(seat,0x6d442c,O,[.148,.188,.049],O,'metal',12),bronze)
  wash(oval(seat,0x938270,[0,-.006,.034],[.13,.167,.051],O,'cloth',12),white)
  for(const s of [-1,1]){
   oval(seat,black,[s*.052,.008,.084],[.039,.012,.011],[0,.17*s,.13*j*s],'cloth',7)
   lock(seat,bronze,PALE,[[s*.062,.116,0],[s*.115,.192,-.013],[s*.135,.225+.038*cos(j*2),-.021]],[.025,.019,.001],.73,5,'metal')
  }
  lozenge(seat,cinnabar,[0,.084,.084],[.012,.038,.008])
 }
 // The magistrate wears a lacquer court cap. Beads obscure the face.
 brocade(head,[[.438,.008,ink],[.392,.156,black],[.198,.201,ink],[.17,.202,bronze]],.97,16)
 piece(head,box(.438,.046,.531),black,[0,.388,0],[.129,0,0],[1,1,1],'leather')
 for(let i=-3;i<=3;i++){
  const x=i*.059,y=.04+.021*Math.abs(i)
  link(head,bronze,[x,.374,.263],[x,y,.238],.008,.006)
  lozenge(head,i?parchment:cinnabar,[x,y,.238],[.016,.033,.018])
 }
 for(const s of [-1,1]){
  curve(chest,bronze,[[s*.09,.532,.06],[s*.153,.426,.214],[s*.127,.321,.244],[0,.12,.212]],.022,'metal',8)
  lock(chest,0x792421,cinnabar,[[s*.081,.349,-.094],[s*.343,.319,-.249],[s*.487,.124,-.466],[s*.606,-.221,-.556],[s*.661,-.29,-.733]],[.088,.099,.076,.053,.004],.36,7,'sail')
 }
 const h=held(b)
 link(h,0x513523,[0,-.526,0],[0,.821,0],.029,.027,'leather')
 const beam=bone(h,'beam',0,.781,.066)
 for(const s of [-1,1]){
  curve(beam,bronze,[O,[s*.162,.066,0],[s*.352,.102,0],[s*.463,.084,0]],.026,'metal',8)
  const pan=bone(beam,s<0?'panL':'panR',s*.456,.083,0)
  for(let i=0;i<3;i++)link(pan,bronze,O,[sin(i*TAU/3)*.144,-.276,cos(i*TAU/3)*.144],.007,.005)
  latheShell(pan,s<0?0x996836:0x546972,[[-.274,.159],[-.323,.111],[-.351,.024]],'metal',16)
  ring(pan,bronze,[0,-.276,0],.158,.014,[half,0,0])
 }
 lozenge(beam,bronze,[0,.103,0],[.063,.148,.037])
 const decree=bone(b.handL,'decree',-.093,.051,.14)
 piece(decree,box(.254,.466,.05),0x662527,O,[-.24,0,0],[1,1,1],'leather')
 for(let i=-1;i<=1;i++)lozenge(decree,PALE,[0,i*.126,.039-i*.03],[.048,.057,.021])
 return freezeParts(b.root)
}

export const BEASTS={watch,keeper,judge,moss,hound,soldier,mirror,scribe,acolyte,stag,curator,...FAR}
