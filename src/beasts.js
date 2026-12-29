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
function lock(b,root,end,spine,widths,flat=1,n=6,k='pelt'){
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
function wash(m,top,strength=.15){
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

function moss(){
 const b=walker({hip:.37,waist:.1,neck:.24,nz:.05,arm:[.37,.015],reach:[.15,.14],leg:.17,shin:.13}),{chest,head}=b
 const deep=0x243729,fern=0x58713e,lime=0xb5b95e,stone=0x313938,wood=0x4d3929
 // An old river stone. The brow is overgrown but a dark, wet face shows through.
 wash(oval(chest,stone,[0,.15,0],[.5,.46,.453],O,'leather',20),0x80846a,.35)
 wash(oval(chest,0x192525,[0,.193,.31],[.333,.25,.18],[-.35,0,0],'metal',16),0x535d4a)
 const cap=bone(chest,'cap',0,.35,-.064),bud=bone(head,'bud',-.237,.296,-.056)
 // Two fractured slabs, tilted into each other. Moss grows in pockets on
 // their sheltered side, leaving a wet ridge of bare stone on the right.
 const slab=(p,r,rot,c)=>{
  const m=oval(cap,0x293738,p,r,rot,'leather',15),g=m.geometry,v=g.attributes.position
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
   const q=1+.105*sin(5*x+3*y)*cos(4*z-y)+.04*sin(13*y+7*z)
   v.setXYZ(i,x*q,Math.min(.82,y*q+.22*x),z*q)
  }
  g.computeVertexNormals();wash(m,c,.32)
 }
 slab([.03,-.038,.008],[.485,.335,.435],[-.17,-.08,.16],0x87836a)
 slab([.188,.112,-.074],[.282,.254,.321],[.14,.41,-.32],0x778077)
 // Start with a few lopsided patches, then root blades inside each one.
 for(let i=0;i<23;i++){
  const a=i*2.39996,y=(i+.5)/23,r=Math.sqrt(1-y*y),x=sin(a)*r,z=cos(a)*r
  if(z>.66&&y<.35||x>.06&&z<.42)continue
  const pt=[.422*x-.034,.265*y-.038-.059*x,.397*z]
  const h=.103+.064*(1+sin(i*47))*.5
  wash(oval(cap,deep,pt,[h*1.23,h,h*1.21],O,'pelt',8),i%3?0x667a43:0x979453,.39)
  for(let j=0;j<9;j++){
   const u=j*2.4+i,dx=h*cos(u),dz=h*sin(u),[X,Y,Z]=pt
   const l=h*(1.07+.48*cos(7*i+5*j))
   lock(cap,deep,j%3?0x7b8e49:0xb4a052,[[X+dx*.45,Y,Z+dz*.45],[X+dx,Y+l*.67,Z+dz],[X+dx*1.27-.028,Y+l,Z+dz*1.33]],[.038,.029,.001],.56,4)
  }
 }
 // A few amber shelf fungi only on the shaded flank.
 for(const [x,y,z,w] of [[.31,.22,.163,.16],[.432,.147,.056,.12],[.41,.122,.238,.09]]){
  wash(oval(cap,0xcead75,[x,y,z],[w,.033,w*.83],[.17,-.17,-.22],'leather',9),0xa65323)
 }
 for(const s of [-1,1]){
  const k=s<0?'L':'R'
  oval(chest,0x121914,[s*.131,.247+s*.017,.47],[.072,.062,.03],[-.36,.24*s,0],'leather',9)
  oval(chest,0xffcd66,[s*.132,.254+s*.017,.495],[.032,.039,.021],[-.33,0,0],'glow',8)
  for(let i=0;i<9;i++){
   const z=.33-i*.084,x=s*(.37+.12*sin(i*.39)),h=.087+.129*sin(i*35+s)
   lock(chest,0x495e36,deep,[[x*.75,.37,z],[x,.17,z],[x*1.04,.04-h,z-.035]],[.07,.078,.005],.77,5)
  }
  const fore=b['fore'+k],calf=b['calf'+k]
  link(b['arm'+k],wood,O,[0,-.16,0],.08,.055,'leather')
  wash(oval(fore,stone,[0,-.065,.01],[.102,.143,.097],O,'leather',8),fern)
  link(b['leg'+k],wood,O,[0,-.16,0],.107,.081,'leather')
  wash(oval(calf,stone,[0,-.136,.046],[.132,.102,.167],O,'leather',9),0x776f4b)
  for(let i=-1;i<=1;i++)link(fore,wood,[i*.04,-.13,.04],[i*.064,-.217,.096],.031,.006,'leather',5)
 }
 // One rusty fiddlehead and a young fern, swaying a beat behind the stone.
 curve(bud,0xb4823b,[[0,0,0],[.05,.2,-.03],[.14,.34,-.055],[.215,.32,-.045],[.19,.267,-.025]],.017,'leather')
 for(let i=0;i<6;i++){
  const s=i%2?1:-1,h=.105+.021*i
  lock(bud,fern,i%2?lime:0xd59c49,[[.035,h,0],[.04+s*.159,h+.123,-.01],[.035+s*(.35-i*.024),h+.208,-.1]],[.011,.061,.001],.31)
 }
 return freezeParts(b.root)
}

function hound(){
 const b=beast({hip:.69,chest:[0,.255],neck:[.157,.365],spread:.137,front:.119,back:-.36}),{hips,chest,head,tail}=b
 const dark=0x1f2227,fur=0x414044,ash=0x948677,ivory=0xc3b398,coal=0x181b22
 // Tucked waist, strong shoulders, withers above a lowered muzzle.
 wash(oval(hips,dark,[0,.018,-.309],[.218,.245,.328],O,'pelt',14),0x554b42)
 wash(oval(chest,fur,[0,.004,-.222],[.212,.244,.458],[.125,0,0],'pelt',14),0x767375)
 wash(oval(chest,dark,[0,.06,.075],[.272,.324,.399],[.32,0,0],'pelt',16),ash)
 lock(head,fur,0x777574,[[0,-.045,-.23],[0,.061,-.055],[0,.054,.19],[0,.018,.29]],[.246,.244,.173,.105],1.09,13)
 // Short, overlapping fur follows the shoulder down to the elbow. On the
 // spine it lies along the back rather than radiating away from the neck.
 for(const s of [-1,1]){
  wash(oval(chest,dark,[s*.133,.033,.098],[.141,.285,.276],[.24,0,.09*s],'pelt',12),0x756959)
  for(let i=0;i<50;i++){
   const t=i/50,y=.317-t*.43,z=.048+.186*sin(i*2.4)
   const x=s*(.278-.112*Math.pow(1-t,4)-.027*cos(14*i)),l=.121+.057*sin(i*17)
   lock(chest,fur,i%4?0x71675c:0x998877,[[x*.65,y,z+.072],[x,y-.04,z],[x*1.045,y-l,z-.055],[x*.97,y-l-.071,z-.132]],[.043,.044,.028,.001],.54,4)
  }
 }
 for(let i=0;i<30;i++){
  const x=.155*sin(i*2.4),y=.367-.096*(x/.155)**2,z=.205-.009*i
  lock(chest,dark,i%5?0x473e36:0x786957,[[x,.242,z+.071],[x,y,z-.039],[x*.78,y-.026,z-.184],[x*.52,y-.119,z-.382]],[.041,.049,.041,.001],.73,5)
 }
 wash(oval(head,fur,[0,.088,.192],[.184,.167,.211],O,'pelt',13),0x49423c)
 lock(head,0x423c39,0x695d52,[[0,.066,.251],[0,.053,.359],[0,.009,.537]],[.129,.09,.069],.78,10)
 oval(head,coal,[0,.031,.539],[.071,.049,.049],O,'leather',8)
 link(head,ivory,[0,-.032,.236],[0,-.062,.49],.083,.045,'pelt')
 for(const s of [-1,1]){
  const ear=bone(head,'ear'+(s<0?'L':'R'),s*.113,.193,.104)
  lock(ear,dark,0x777572,[O,[s*.057,.112,-.032],[s*.091,.247,-.071]],[.102,.079,.002],.56,8)
  lock(ear,0x453336,0x977861,[[0,.009,.055],[s*.056,.105,.016],[s*.085,.21,-.036]],[.053,.041,.002],.2,5)
  oval(head,coal,[s*.112,.121,.316],[.065,.043,.027],[0,.51*s,.25*s],'pelt',8)
  oval(head,0xffb44a,[s*.116,.143,.349],[.043,.017,.02],[0,.47*s,.31*s],'glow',7)
  lock(head,fur,dark,[[s*.028,.217,.302],[s*.095,.205,.321],[s*.177,.173,.242]],[.033,.037,.009],.6)
  for(let i=0;i<6;i++)lock(head,ash,i%2?ivory:0x807969,[[s*.084,.098-.02*i,.296],[s*.179,.066-.02*i,.208],[s*(.287-.01*i),.072-.038*i,.062]],[.03,.052,.002],.65,5)
  for(const l of ['f','b']){
   const id=l+(s<0?'L':'R'),up=b['up'+id],low=b['low'+id],paw=b['paw'+id],f=l==='f'
   const knee=low.position.toArray()
   lock(up,fur,dark,[[0,.155,0],[0,-.09,0],knee],[.097,f?.12:.146,.062],f?1.18:1.42,9)
   lock(low,fur,coal,[O,[0,-.105,-.041],paw.position.toArray()],[.075,.055,.04],1.15,8)
   oval(paw,dark,[0,-.013,.049],[.074,.055,.113],O,'pelt',8)
   for(let i=-1;i<2;i++)oval(paw,0x555051,[i*.042,-.029,.124],[.032,.037,.05],O,'leather',6)
  }
  for(let i=0;i<16;i++){
   const z=-.48+.028*i,x=.2*s*cos(.09*i),y=.216*sin(.09*i)
   lock(hips,dark,i%3?0x686964:ash,[[x*.71,y,z],[x,y+.047,z-.056],[x*1.02,y+.057,z-.142]],[.038,.042,.001],.6,4)
  }
  // Forked winter branches caught in the coat.
  const fork=[s*.139,.493,-.234]
  link(chest,0x544235,[s*.106,.277,.103],fork,.036,.021,'leather',6)
  link(chest,0x896846,fork,[s*.13,.562,-.446],.022,.004,'leather',5)
  link(chest,0xaa8e5e,fork,[s*.231,.594,-.318],.019,.003,'leather',5)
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
 plate(head,[[.35,.016],[.3,.088],[.24,.142],[.145,.178],[.103,.219,.21,.027]],18)
 edge(head,[[.126,.207,.207,.023],[.104,.224,.222,.031],[.087,.214,.218,.031]],18)
 oval(head,ink,[0,.029,.007],[.144,.141,.14],O,'cloth',10)
 link(head,glow,[-.096,.021,.168],[.096,.021,.168],.017,.017,'glow')
 oval(head,glow,[0,.016,.165],[.019,.042,.012],O,'glow',6)
 // Remains of a rain cape behind the shoulder guards.
 for(let i=-4;i<=4;i++){
  const x=.066*i,z=-.231+.061*(i/4)**2
  lock(chest,0x423a2e,i%2?0x746446:0x574b39,[[x,.4,z],[1.33*x,.256,z-.048],[1.44*x,.086,z-.082],[1.48*x,-.096-.084*sin(4*i),z-.093]],[.036,.061,.049,.005],.22,5,'cloth')
 }
 edge(head,[[.423,.009],[.359,.047],[.327,.045],[.312,.081]],10)
 lock(head,0x9d4130,0x3e1920,[[0,.388,0],[.016,.47,-.087],[.021,.436,-.27],[.068,.28,-.47],[.093,.146,-.576]],[.016,.064,.058,.036,.001],.79,8,'hair')
 for(const s of [-1,1]){
  curve(head,bronze,[[0,.324,.036],[s*.05,.244,.129],[s*.065,.13,.195]],.009,'metal',5)
  plate(head,[[.116,.084,.125,0,.117*s],[-.023,.078,.146,-.01,.136*s],[-.132,.078,.149,-.013,.167*s]],9)
  link(head,bronze,[.078*s,.082,.146],[.126*s,-.103,.131],.012,.008)
 }
 lozenge(head,bronze,[0,.169,.183],[.038,.064,.018])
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
  const l=.407-.055*cos(2*a)
  wash(extrude(skirt,i?iron:0x522120,[[-.069,0],[.069,0],[.094,-l],[0,-l-.059],[-.094,-l]],.01,O,O,i?'metal':'cloth',.003),i?blue:red)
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
   const h=.164-i*.086,r=.151+.012*i,x=s*(.027+i*.015)
   plate(arm,[[h,r*.53,r*.7,0,x],[h-.09,r,r*1.15,0,x],[h-.123,r*1.02,r*1.17,0,x]],12)
   edge(arm,[[h-.111,r*1.02,r*1.19,0,x],[h-.132,r*1.05,r*1.2,0,x]],12)
  }
  lock(arm,iron,bronze,[[s*.088,.008,0],[s*.18,.096,-.019],[s*.246,.157,-.068]],[.072,.045,.002],.98,7,'metal')
  plate(fore,[[0,.092],[-.059,.112],[-.269,.071]],10)
  edge(fore,[[-.226,.088],[-.265,.08]],10)
  oval(hand,ink,[0,-.008,.007],[.079,.089,.083],O,'leather',8)
 }
 const bell=bone(hips,'beltBell',-.18,.075,.173)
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
