import {fittings} from './isle-craft.js'
/** The ones met further on, built like those in beasts.js: one large idea
 * each, clean masses, and the bones models.js already knows how to move.
 *
 *   wyrm    蚀日古龙  mane and whiskers of an eastern dragon, an eclipsed sun in
 *                    its breast; at half strength the corona opens behind it
 *   warden  守钟巨像  its body is a bronze court bell tied with red silk, and the
 *                    clapper still swings below
 *   crab    铁背蟹    half a broken bell for a shell, asymmetric claws
 *   wisp    针尾铃蜂  a bee whose abdomen is a hand bell and the sting its tongue
 *   moth    织星蛾    a night sky on its wings, thread trailing from its feet
 *   moon    月蛾      龙小月's companions, kept separate from the enemy
 *   elk     鸣风鹿    spotted coat, wind ribbons and wind chimes
 *   ray     灯鳐      a gliding lantern fish */
import {Color,BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,Vector3} from 'three'
import {bone,piece,oval,ring,link,curve,lozenge,latheShell,webbing,row,freezeParts} from './models.js'
import {walker,beast,lock,wash,mantle} from './beasts.js'
const PI=Math.PI,half=PI/2,TAU=2*PI,O=[0,0,0],sin=Math.sin,cos=Math.cos
const GOLD=0xb98436,PALE=0xf0d79c,INK=0x17141c
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)

/** One smooth limb through the points, as thick at each as `r` says. */
function limb(b,c,pts,r,k='leather',rows=12,n=10){
 const line=new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),pos=[],uv=[],idx=[],side=new Vector3(),fore=new Vector3(),along=new Vector3()
 side.set(1,0,0);line.getTangent(0,along);if(Math.abs(along.x)>.8)side.set(0,0,1)
 for(let i=0;i<=rows;i++){
  const t=i/rows,p=line.getPoint(t);line.getTangent(t,along)
  fore.crossVectors(along,side).normalize();side.crossVectors(fore,along).normalize()
  const q=t*(r.length-1),j=Math.min(r.length-2,q|0),w=r[j]+(r[j+1]-r[j])*(q-j)
  for(let a=0;a<=n;a++){
   const x=cos(a*TAU/n)*w,y=sin(a*TAU/n)*w
   pos.push(p.x+side.x*x+fore.x*y,p.y+side.y*x+fore.y*y,p.z+side.z*x+fore.z*y);uv.push(a/n,t)
   if(i&&a){const h=i*(n+1)+a;idx.push(h-n-2,h,h-1,h-n-2,h-n-1,h)}
  }
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals();piece(b,g,c,O,O,[1,1,1],k);return t=>line.getPoint(t).toArray()
}
/** A horn, claw or lock of hair: one bent cone. */
const tip=(b,c,A,B,C,r,k='metal')=>limb(b,c,[A,B,C],[r,r*.64,.001],k,3,6)
// A single membrane per bay. Colour and veins follow the scalloped edge
// across the wrist so the silhouettes survive the second half of a beat.
function dragonWing(b,start,end,low,high,cut){
 const shape=(u,v)=>{
  const a=mix(start,end,u),p=mix(a,mix(low,high,u),v*(1-cut*sin(PI*u)))
  p[2]-=.084*v*sin(PI*u)
  return p
 }
 panel(b,shape,9,6,(u,v)=>{
  const t=.48+.29*sin(PI*u)+.16*cos(6*PI*u+v*2)
  return new Color(0x231928).lerp(new Color(0x94352a),v*t).lerp(new Color(0xe49742),v===1?.54:.0)
 })
 curve(b,0xd98839,row(u=>shape(u,1),6),.009,'metal',6)
 for(const t of [.33,.67])curve(b,0x753424,[shape(t,.08),shape(t-.034,.5),shape(t,1)],.007,'leather',4)
}
function wyrm(_look,_painted,_blade,kit){
 const b=beast({spread:.2,neck:[.1,.22]}),{hips,chest,head,tail}=b
 const hide=0x1d202a,slate=0x48525d,bronze=0x9e6741,flame=0xec6728,ember=0xffb147
 const torso=[[.382,.079,.092],[.303,.234,.307],[.169,.319,.353],[.044,.295,.322],[-.12,.26,.249],[-.297,.205,.226],[-.49,.176,.171],[-.61,.018,.048]]
 mantle(chest,'leather',torso.length-1,22,(i,s,c,a)=>{
  const [z,w,h]=torso[i]
  const shade=new Color(hide).lerp(new Color(slate),.31+.29*c+.11*cos(6*a+i)).lerp(new Color(bronze),Math.max(0,-c-.5))
  return [w*s,c*h+.04,z,shade]
 })
 wash(oval(hips,hide,[0,.009,-.289],[.239,.26,.349],O,'leather',12),slate)
 // An eclipsed sun set in the breast and the overlapping throat plates.
 oval(chest,INK,[0,.036,.407],[.117,.119,.051],O,'metal',9)
 ring(chest,ember,[0,.036,.429],.103,.014,[-.236,0,0],[1,1,1],'glow')
 const neck=[[0,-.134,-.141],[0,.087,.013],[0,.255,.021],[0,.439,.091],[0,.588,.194]]
 lock(head,slate,hide,neck,[.26,.206,.161,.141,.132],1,12,'leather')
 for(let i=0;i<6;i++){
  const y=.089+i*.079,z=.167+.019*i+.004*i*i,r=.149-.009*i
  lock(head,0x54392e,bronze,[[-r,y+.052,z-.043],[0,y-.01,z+.024],[r,y+.052,z-.043]],[.025,.064,.019],.74,6,'metal')
 }
 // Long lacquer-red mane. Vary the angle and length of each tuft.
 for(let i=0;i<9;i++){
  const y=.08+i*.071,z=.035*i-.179
  for(const s of [-1,0,1]){
   const x=s*.116,l=.233+.077*cos(3*i+s)+.064*(s===0)
   lock(head,0x421d26,s?0xb74327:flame,[[x,y,z+.044],[x*1.52,y+.059,z-.069],[x*1.87,y+.061,z-l*.71],[x*2.31,y+.151+.037*cos(i),z-l]],[.052,.074,.043,.002],.63,5)
  }
 }
 const jaw=bone(head,'jaw',0,.575,.3)
 lock(jaw,hide,slate,[[0,0,-.074],[0,-.028,.125],[0,-.039,.294],[0,-.01,.432]],[.117,.104,.073,.024],.5,9,'leather')
 oval(jaw,flame,[0,.009,.205],[.054,.017,.169],O,'glow',7)
 const skull=[[.075,.039,.058],[.198,.185,.146],[.327,.176,.128],[.417,.141,.094],[.537,.093,.076],[.691,.112,.073],[.758,.082,.039],[.776,.014,.009]]
 mantle(head,'leather',skull.length-1,14,(i,s,c)=>{
  const [z,w,h]=skull[i]
  return [w*s,.663-.035*i/7+c*h,z,new Color(hide).lerp(new Color(slate),.54+.43*c)]
 })
 for(const s of [-1,1]){
  oval(head,INK,[s*.049,.681,.728],[.017,.011,.031],O,'cloth',6)
  oval(head,ember,[s*.129,.696,.423],[.029,.021,.063],[.13,.326*s,s*.47],'glow',8)
  lock(head,bronze,PALE,[[s*.056,.704,.516],[s*.165,.766,.361],[s*.252,.805,.122]],[.022,.057,.003],.56,7,'metal')
  for(let i=0;i<3;i++){
   const x=s*(.091-.013*i),z=.47+.093*i
   link(head,PALE,[x,.6,z],[x*.93,.507+.019*i,z-.018],.023,.001,'metal',5)
  }
  lock(head,0x5b3c32,PALE,[[s*.077,.748,.217],[s*.158,.876,.076],[s*.222,.931,-.133],[s*.343,1.046,-.233],[s*.349,1.219,-.411]],[.069,.055,.041,.029,.002],1,7,'metal')
  lock(head,bronze,PALE,[[s*.214,.934,-.084],[s*.238,1.136,-.04],[s*.294,1.207,.048]],[.036,.021,.002],1,6,'metal')
  lock(head,bronze,PALE,[[s*.087,.647,.721],[s*.172,.619,.857],[s*.338,.489,.81],[s*.411,.335,.583],[s*.497,.354,.446],[s*.487,.43,.379]],[.018,.015,.013,.01,.008,.001],1,5,'sail')
  lock(jaw,0x6d241e,flame,[[s*.04,-.029,.249],[s*.058,-.149,.291],[s*.042,-.271,.149]],[.043,.052,.001],.59)
  const k=s<0?'L':'R',wing=bone(chest,'wing'+k,s*.2,.22,-.1),w=[s*.92,.72,0],outer=bone(wing,'span'+k,...w)
  const elbow=[s*.42,.4,.02],low=[s*.1,-.34,-.06],tips=[[s*.926,.13,-.063],[s*.838,-.397,-.122],[s*.471,-.833,-.075]]
  const end=w.map((x,i)=>x+tips[2][i]),mid=mix(low,end,.43)
  dragonWing(wing,O,elbow,low,mid,.054)
  dragonWing(wing,elbow,w,mid,end,.13)
  for(let i=0;i<2;i++)dragonWing(outer,O,O,tips[i],tips[i+1],.211)
  lock(wing,hide,slate,[O,elbow,w],[.091,.063,.044],1,8,'leather')
  for(const [root,to] of [[elbow,mid],[w,end]])lock(wing,slate,bronze,[root,mix(root,to,.48),to],[.032,.026,.006],1,6,'leather')
  for(const p of tips)lock(outer,slate,bronze,[O,mix(O,p,.55),p],[.039,.024,.004],1,6,'leather')
  lock(outer,bronze,PALE,[O,[s*.03,.14,.054],[s*.111,.242,.069]],[.059,.038,.001],1,7,'metal')
  for(const l of ['f','b']){
   const id=l+k,up=b['up'+id],lo=b['low'+id],paw=b['paw'+id],knee=lo.position.toArray(),ankle=paw.position.toArray()
   lock(up,slate,hide,[[0,.134,0],[0,-.058,.003],mix(O,knee,.67),knee],[.062,.147,.112,.071],1.26,8,'leather')
   lock(lo,slate,hide,[O,mix(O,ankle,.52),ankle],[.084,.059,.061],1,7,'leather')
   oval(paw,hide,[0,-.006,.059],[.095,.055,.13],O,'leather',8)
   for(let i=-1;i<2;i++)lock(paw,bronze,PALE,[[i*.05,.009,.108],[i*.067,.002,.191],[i*.075,-.049,.245]],[.034,.021,.001],1,5,'metal')
   lock(up,bronze,slate,[[0,.052,.054],[s*.152,.003,.032],[s*.17,.087,-.101]],[.111,.105,.003],.68,6,'metal')
  }
 }
 lock(tail,slate,hide,[[0,0,.184],[0,-.044,-.147],[0,-.112,-.402],[0,-.15,-.704]],[.183,.163,.119,.079],1,10,'leather')
 const whip=bone(tail,'tail2',0,-.15,-.7)
 lock(whip,hide,slate,[O,[0,.019,-.224],[0,.133,-.499],[0,.326,-.669]],[.087,.072,.047,.024],1,8,'leather')
 for(let i=0;i<8;i++){
  const a=i*2.4,x=.115*cos(a),y=.1*sin(a)
  lock(whip,0x742925,i%3?flame:ember,[[0,.19,-.54],[x,.321+y,-.726],[x*.83,.549+y,-.791],[x*.3,.683+y,-.937]],[.036,.063,.039,.001],.67,5)
 }
 // Overlapping dorsal scutes break up the join from the shoulders into the
 // moving hips. Their long axis points along the spine through the turn.
 for(let i=0;i<9;i++){
  const base=i<4?chest:i<6?hips:tail,z=i<4?.01-i*.136:i<6?-.347-(i-4)*.12:-.102-(i-6)*.205
  const y=[.329,.286,.237,.216,.251,.213,.125,.037,-.028][i],r=.092-i*.006
  lock(base,hide,i%3?0x87432c:bronze,[[0,y-.042,z],[0,y+.074,z-.048],[0,y+.122,z-.15]],[r,r*.72,.002],.71,6,'metal')
  for(const s of [-1,1])lock(base,hide,slate,[[0,y-.022,z],[s*r,y-.009,z-.057],[s*1.74*r,y-r*.4,z-.163]],[r*.72,r*.58,.002],.46,5,'leather')
 }
 // Only the boss reveals the torn corona at half health.
 const wound=bone(chest,'wound',0,.62,-.18)
 ring(wound,ember,O,.56,.025,[-.32,0,0],[1,1,1],'glow')
 for(let i=0;i<16;i++){
  const a=i*TAU/16,l=i%2?.17:.344,p=(t,r)=>[sin(t)*r,cos(t)*r*.95,-cos(t)*r*.32]
  lock(wound,flame,ember,[p(a,.548),p(a+.071,.57+l*.55),p(a,.58+l)],[.046,.035,.002],.65,5,'glow')
 }
 return freezeParts(kit?fittings(b.root,kit):b.root)
}

// One resonant bronze shell. The lipped rim, cast channels and oxidation
// share vertices. The giant and the six smaller guards use the same rig.
function warden(_look,_painted,_blade,kit){
 const b=walker({hip:.71,nz:.03,neck:.44,arm:[.52,.29]}),{chest,head}=b
 const stone=0x383338,rust=0x623a25,sea=0x34655e,brass=0xb6884c,light=0x9ce1cc
 const alloy=new Color(0x392f2b),green=new Color(sea),warm=new Color(brass)
 const profile=[[.456,.043],[.411,.284],[.339,.35],[.287,.38],[.241,.38],[.011,.417],[-.036,.432],[-.152,.448],[-.19,.477],[-.311,.503],[-.408,.555],[-.454,.614],[-.502,.632],[-.52,.607],[-.486,.568],[-.31,.453],[.184,.28]]
 mantle(chest,'metal',profile.length-1,40,(i,s,c,a)=>{
  const [y,r]=profile[i],flute=(.5+.5*cos(10*a))**5,age=sin(i*1.74+7*a)*cos(19*a-i*.43)
  const rim=[3,6,8,11,13].includes(i),w=r*(1+.047*flute)
  const pigment=alloy.clone().lerp(green,.46+.34*age).lerp(warm,rim?.76:.46*flute+.041)
  return [s*w,y-.048*cos(5*a)*Math.max(0,1-Math.abs(13-i)/5),c*w*.896,pigment.multiplyScalar(i>13?.36:.89+.27*age)]
 })
 for(let j=0;j<10;j++){
  const a=j*TAU/10,p=(r,y)=>[sin(a)*r,y,cos(a)*r*.896]
  for(const y of [.153,.074,-.108])lozenge(chest,brass,p(.434-.16*y,y),[.028,.036,.034])
  const Y=-.382-.026*cos(5*a)
  lock(chest,0x735232,brass,[p(.478,-.19),p(.532,-.311),p(.592,Y)],[.017,.039,.003],.61,6,'metal')
 }
 // Clock set one tick short, surrounded by a rim of hammered gilt.
 oval(chest,0x17262c,[0,.087,.374],[.156,.162,.043],O,'metal',10)
 ring(chest,brass,[0,.087,.39],.157,.014,O)
 for(let i=1;i<12;i++){
  const a=i*TAU/12
  lozenge(chest,i%3?brass:light,[sin(a)*.124,.087+cos(a)*.124,.409],[.011,.023,.012],[0,0,-a],i%3?'metal':'glow')
 }
 link(chest,PALE,[0,.086,.426],[-.062,.178,.414],.011,.004)
 link(chest,PALE,[0,.086,.426],[.013,.029,.424],.011,.004)
 const clap=bone(chest,'clapper',0,-.12,0)
 link(clap,rust,O,[0,-.41,0],.035,.045)
 wash(oval(clap,0x376658,[0,-.462,0],[.131,.145,.128],O,'metal',10),light)
 // A carved temple guardian under a peaked, fluted helmet.
 wash(oval(head,stone,[0,.102,-.024],[.237,.283,.25],O,'leather',12),sea)
 const mask=[[.287,.024,.041],[.224,.141,.115],[.159,.218,.127],[.082,.184,.124],[.011,.173,.129],[-.036,.139,.094],[-.106,.116,.083],[-.171,.031,.037]]
 mantle(head,'metal',mask.length-1,14,(i,x,z,a)=>{
  const [y,w,r]=mask[i]
  return [x*w,y,.151+r*z,alloy.clone().lerp(warm,.45+.25*cos(4*a+i*.6))]
 })
 lock(head,rust,brass,[[0,.203,.233],[0,.083,.304],[0,.016,.321],[0,-.022,.292]],[.027,.034,.048,.002],.57,6,'metal')
 lock(head,sea,PALE,[[0,.212,.012],[0,.303,.079],[0,.417,.063],[0,.532,-.051]],[.123,.103,.061,.001],.7,8,'metal')
 curve(head,brass,[[-.189,.13,-.117],[-.283,.392,-.149],[-.162,.563,-.159],[0,.606,-.166],[.162,.563,-.159],[.283,.392,-.149],[.189,.13,-.117]],.039,'metal',16)
 for(const s of [-1,1]){
  const k=s<0?'L':'R',arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k]
  oval(head,INK,[s*.106,.107,.254],[.09,.047,.026],[0,s*.36,.33*s],'cloth',8)
  oval(head,light,[s*.107,.108,.276],[.069,.019,.021],[0,s*.36,.33*s],'glow',7)
  lock(head,rust,PALE,[[s*.028,.121,.306],[s*.138,.209,.256],[s*.269,.256,.179],[s*.331,.387,-.021]],[.041,.064,.034,.001],.84,8,'metal')
  lock(head,sea,brass,[[s*.114,.014,.19],[s*.231,.081,.176],[s*.324,.113,.12]],[.052,.059,.003],.64,6,'metal')
  lock(head,brass,PALE,[[s*.092,-.109,.197],[s*.109,-.04,.26],[s*.109,.039,.278]],[.033,.021,.001],1,6,'metal')
  // Knotted silk hangs independently of the punching arm.
  const cord=bone(chest,'sash'+k,s*.29,.306,.246)
  lock(cord,0x8f291d,0xbe633a,[O,[s*.051,-.147,.045],[s*.095,-.319,.089],[s*.104,-.492,.071],[s*.139,-.594,.046]],[.052,.076,.052,.069,.003],.34,7,'sail')
  lozenge(cord,brass,O,[.076,.077,.042])
  curve(chest,0x752420,[[0,.408,-.211],[s*.274,.367,-.226],[s*.379,.293,.053],[s*.29,.306,.241],[s*.181,.326,.322],[0,.372,.269]],.049,'sail',11)
  // Hipped roof plates guard the shoulders. Ends curl up like old eaves.
  for(let j=0;j<3;j++){
   const r=.244+.037*j,h=.224-.111*j
   const plate=(u,v)=>{
    const a=(u-.5)*PI*1.36,w=r*(.58+.45*v)
    return [s*(w*cos(a)+.009),h-.171*v+.133*v**3*cos(a)**4,w*sin(a)]
   }
   webbing(arm,j===1?0x745139:sea,plate,16,4,'metal')
   curve(arm,brass,row(t=>plate(t,1),13),.017,'metal',13)
  }
  wash(oval(arm,stone,[0,.029,0],[.218,.206,.232],O,'metal',10),sea)
  // Seal the collar above the first plate with a gilt fitting.
  wash(oval(arm,rust,[0,.218,0],[.137,.044,.139],O,'metal',8),brass)
  lozenge(arm,sea,[0,.266,0],[.074,.058,.074])
  lock(arm,stone,rust,[O,[0,-.184,.013],[0,-.32,0]],[.149,.125,.104],1,8,'leather')
  const wrist=[[.032,.139,stone],[-.007,.194,brass],[-.049,.184,sea],[-.123,.189,stone],[-.146,.209,light],[-.165,.207,stone],[-.258,.219,sea],[-.292,.232,brass],[-.333,.196,rust]]
  mantle(fore,'metal',wrist.length-1,14,(i,x,z,a)=>{
   const [y,r,c]=wrist[i]
   return [r*x,y,r*z,new Color(c).multiplyScalar(.87+.26*cos(7*a+i*.3))]
  })
  wash(oval(hand,stone,[0,-.087,0],[.198,.162,.204],O,'leather',10),0x74675a)
  for(let j=-1.5;j<2;j++){
   const x=j*.091
   lock(hand,0x796c55,stone,[[x,-.067,.126],[x,-.166,.155],[x,-.243,.104],[x,-.236,.037]],[.051,.058,.05,.022],1,6,'metal')
  }
 }
 const wound=bone(chest,'wound')
 for(const pts of [[[0,.013,.421],[.067,-.091,.405],[.011,-.172,.433],[.099,-.276,.464],[.031,-.369,.512],[.12,-.487,.593]],[[.011,-.172,.433],[-.113,-.125,.405],[-.161,-.27,.442],[-.267,-.448,.51]],[[.099,-.276,.464],[.224,-.193,.387],[.307,-.365,.411]]])curve(wound,light,pts,.01,'glow',9)
 for(let i=-3;i<=3;i++)lozenge(wound,i%2?brass:sea,[sin(i*.341)*.663,-.122+.057*sin(i*3),cos(i*.341)*.615],[.039,.069,.027],[i*.27,0,i*.77])
 return freezeParts(kit?fittings(b.root,kit):b.root)
}

// Ironback. A tilted, ribbed bronze bell over a rust-coloured shore crab.
// Pick the plating in local space. Neither the ridges nor the patina swim
// across the shell when it braces to charge.
function crab(_look,_painted,_blade,kit){
 const root=bone(null,'base'),hips=bone(root,'hips',0,.31,0),chest=bone(hips,'chest',0,.147,0),head=bone(chest,'neck',0,0,.34)
 const shell=bone(chest,'shell',0,0,-.042),red=0x943e24,deep=0x442728,rim=0xac8349,horn=0xd4bc88
 const oxide=new Color(0x3d6c68),iron=new Color(0x24323b),brass=new Color(rim)
 shell.rotation.z=.091
 wash(oval(chest,deep,[0,-.074,.015],[.512,.188,.433],O,'leather',14),red,.3)
 const profile=[[.466,.013],[.457,.167],[.408,.23],[.361,.259],[.278,.311],[.195,.395],[.101,.475],[.012,.547],[-.013,.562],[-.059,.554],[-.08,.421]]
 mantle(shell,'metal',profile.length-1,36,(i,s,c,a)=>{
  const [h,r]=profile[i],flute=Math.pow(.5+.5*cos(9*a),4),g=sin(17*a+i)*cos(i*2.6-a)
  const w=r*(1+flute*.043+.014*g)
  const color=iron.clone().lerp(oxide,.23+.22*g).lerp(brass,i===8||i===2?.88:.11+.35*flute)
  return [s*w,h-.042*c*r+.009*g,c*w*.88,color.multiplyScalar(1+.25*g)]
 })
 for(let j=0;j<9;j++){
  const a=j*TAU/9,s=sin(a),c=cos(a)
  curve(shell,0x957448,[[.241,.399],[.321,.28],[.411,.199],[.504,.106],[.565,.017]].map(([r,h])=>[s*r,h-.04*c*r,c*r*.88]),.011,'metal',6)
  lozenge(shell,horn,[s*.509,.087-c*.026,c*.45],[.034,.037,.037])
 }
 // The broken suspension loop, a seam in the bell and a scattering of limpets.
 curve(shell,rim,[[-.119,.46,0],[-.09,.56,0],[.016,.594,0],[.078,.553,0]],.031,'metal',8)
 curve(shell,0x121c22,[[.07,.446,.153],[.14,.364,.201],[.1,.303,.26],[.25,.194,.285],[.22,.1,.389],[.343,.008,.403]],.016,'cloth',12)
 for(let i=0;i<9;i++){
  const a=.66*sin(i*2.4)-1.26,r=.041+.012*cos(i),h=.125+.022*i,d=.57-.81*h
  const p=[d*sin(a),h,.88*d*cos(a)]
  wash(oval(shell,0x3b504d,p,[r,r*.93,r],O,'leather',7),0xb5af88)
 }
 for(const s of [-1,1]){
  const k=s<0?'L':'R'
  // Small glints nested under pointed brow plates.
  lock(head,deep,red,[[s*.077,-.058,.029],[s*.19,.025,.132],[s*.292,.115,.147]],[.085,.086,.003],.73,7,'leather')
  oval(head,0xe6a24e,[s*.163,.018,.191],[.052,.026,.039],[0,s*.22,s*.26],'glow',8)
  tip(head,horn,[s*.113,-.062,.132],[s*.062,-.113,.204],[s*.017,-.127,.183],.032,'leather')
  const arm=bone(chest,'arm'+k,.435*s,-.032,.147),q=s>0?1.26:.88
  const p=(x,y,z)=>[s*(.176+x*q),.052+y*q,.248+z*q]
  lock(arm,deep,red,[O,[s*.158,.074,.026],p(.056,0,.01)],[.082,.093,.087],1.09,8,'leather')
  // Broad palm, a fixed outer claw, and a thumb that can snap shut.
  lock(arm,deep,0xb3552f,[p(.032,0,-.098),p(.008,.006,.069),p(0,.03,.191),p(.042,.02,.269),p(.086,.019,.302)],[.061,.17,.178,.117,.043],.83,12,'leather')
  lock(arm,red,horn,[p(.086,.016,.191),p(.123,.029,.33),p(.082,.016,.484),p(-.026,0,.572)],[.103,.084,.05,.002],.89,9,'leather')
  const jaw=bone(arm,'thumb'+k,...p(-.068,.002,.207))
  lock(jaw,deep,0xdec59c,[O,[-s*.072*q,.02,.125*q],[-s*.072*q,.019,.216*q],[-s*.039*q,.012,.307*q]],[.083*q,.064*q,.031*q,.002],.94,8,'leather')
  for(let i=0;i<3;i++)lozenge(arm,horn,p(.058-.015*i,.017,.322+.056*i),[.025*q,.025*q,.031*q])
  for(let i=0;i<4;i++){
   const x=.057*i-.059
   lock(arm,0x402e2b,0xca7842,[p(x,.095,.177),p(x+.021,.148,.105),p(x+.067,.175,-.005)],[.038,.052,.002],.66,5,'leather')
  }
 }
 for(const n of [0,1]){
  const legs=bone(chest,n?'legB':'legA')
  for(const s of [-1,1])for(let i=0;i<4;i++)if((i+(s>0))%2===n){
   const z=.203-i*.17,w=.25*sin(.71+i*.33)
   const a=[s*.323,-.084,z*.88],b=[s*(.446+w),.082,z*1.51-.04],c=[s*(.535+w),-.181,z*1.97-.06]
   lock(legs,deep,red,[a,mix(a,b,.71),b,c],[.075,.079,.056,.043],.82,7,'leather')
   lock(legs,deep,0x241f1e,[c,[s*(.587+w),-.298,z*2.11-.064],[s*(.565+w),-.457,z*2.24-.06]],[.055,.042,.002],.82,6,'leather')
   tip(legs,0xac6740,mix(a,b,.69),b,[b[0]+s*.045,b[1]+.063,b[2]-.021],.045,'leather')
  }
 }
 return freezeParts(kit?fittings(root,kit):root)
}

/** What flies: wings, a head, a tail. */
function flyer(){
 const root=bone(null,'base'),hips=bone(root,'hips',0,1.21,0),chest=bone(hips,'chest'),head=bone(chest,'neck',0,.02,.2),tail=bone(hips,'tail',0,0,-.17),b={root,hips,chest,head,tail}
 for(const s of [-1,1])b['fin'+(s<0?'L':'R')]=bone(chest,'fin'+(s<0?'L':'R'),s*.08,.1,.05);return b
}
const eyes=(head,c,x,y,z,r)=>{for(const s of [-1,1]){oval(head,c,[s*x,y,z],[r,r*1.12,r*.7],[0,.5*s,0],'glow',12);oval(head,INK,[s*(x+r*.05),y,z+r*.55],[r*.5,r*.72,r*.3],[0,.5*s,0],'cloth',8);oval(head,0xffffff,[s*x-r*.2,y+r*.42,z+r*.82],[r*.18,r*.2,r*.1],O,'glow',6)}}

// Bake the markings into the same grid as the wing. No overlay or texture
// lookup, even when seen from below at the top of a wingbeat.
function panel(fin,shape,m,n,paint){
 webbing(fin,0xffffff,shape,m,n)
 const tones=[]
 for(let j=0;j<=n;j++)for(let i=0;i<=m;i++)tones.push(...paint(i/m,j/n).toArray())
 fin.children.at(-1).userData.tones=tones
}

function wisp(_look,_painted,_blade,kit){
 const b=flyer(),{chest,head,tail}=b,dark=0x2d2024,honey=0xdb8933,amber=0xffd181
 wash(oval(chest,dark,O,[.209,.181,.245],O,'pelt',14),honey,.29)
 wash(oval(head,dark,[0,0,.085],[.176,.153,.154],O,'leather',12),0x855135)
 for(let i=0;i<19;i++){
  const a=i*TAU/19,p=(r,z)=>[r*sin(a),r*cos(a),z]
  lock(chest,0x843919,i%3?honey:amber,[p(.112,.135),p(.199,.046),p(.231+.025*sin(4*a),-.1)],[.063,.058,.002],.7)
 }
 // The brass bell flares out behind a narrow waist. The needle follows its axis.
 const bands=[[0,.074,dark],[-.1,.113,honey],[-.14,.149,amber],[-.16,.16,dark],[-.21,.173,dark],[-.24,.174,honey],[-.3,.177,honey],[-.31,.178,dark],[-.37,.193,dark],[-.397,.23,honey],[-.43,.23,amber],[-.44,.205,dark],[-.42,0,dark]]
 mantle(tail,'metal',bands.length-1,20,(i,s,c,a)=>{
  const [z,r,color]=bands[i]
  return [s*r,c*r+z*.52,z-c*r*.52,new Color(color).multiplyScalar(.79+.17*c+.13*cos(10*a))]
 })
 lock(tail,dark,0xffd989,[[0,-.18,-.36],[0,-.247,-.492],[0,-.357,-.804]],[.089,.066,.001],1,10,'metal')
 for(const s of [-1,1]){
  wash(oval(head,0x160e1c,[s*.131,.014,.155],[.075,.107,.073],[.23,.46*s,-.29*s],'metal',10),0x645345)
  oval(head,amber,[s*.149,.047,.215],[.018,.032,.013],O,'glow',6)
  lock(head,dark,honey,[[s*.049,.116,.156],[s*.113,.292,.215],[s*.226,.35,.19]],[.021,.014,.008])
  lock(head,dark,amber,[[s*.071,-.069,.163],[s*.085,-.124,.245],[s*.018,-.138,.294]],[.044,.03,.002],.61)
  for(let j=0;j<3;j++){
   const z=.12-j*.146
   lock(chest,dark,0x67331a,[[s*.107,-.076,z],[s*.234,-.141,z*1.58],[s*(.221+.056*j),-.309,z*2.14-.029],[s*.267,-.37,z*2.41-.126]],[.033,.026,.023,.002],.87)
  }
  const fin=b[s<0?'finL':'finR']
  for(const rear of [false,true]){
   const wing=(u,v)=>{
    const w=.034+(rear?.255:.383)*Math.pow(sin(PI*u),.59)
    return [s*u*(rear?.73:1.012),.14*sin(PI*u)+.07*u-.054*v-(rear?.053:0),.038-u*(rear?.617:.14)+w*(.34-v)]
   }
   panel(fin,wing,16,8,(u,v)=>new Color(0xcc813e).lerp(new Color(0xffedc0),u*.85+.14*sin(PI*v)).multiplyScalar(.78+.1*cos(PI*v*6)))
   for(const v of [0,.48,1])curve(fin,v?0xae7949:0x774925,row(u=>wing(u,v),9),v?.007:.014,'metal',9)
   for(const t of [.31,.62])curve(fin,0x995532,row(v=>wing(t+.17*v,v),4),.009,'metal',4)
  }
 }
 return freezeParts(kit?fittings(b.root,kit):b.root)
}

function moth(_look,_painted,_blade,kit){
 const b=flyer(),{chest,head,tail}=b,silk=0xeedbb2,ink=0x23203f,sky=0x426da5,star=0xffda88
 wash(oval(chest,0x64547a,O,[.154,.154,.239],O,'pelt',12),silk)
 wash(oval(head,ink,[0,0,.06],[.141,.122,.118],O,'pelt',10),silk)
 lock(tail,ink,0xbca7bd,[O,[0,-.04,-.15],[0,-.11,-.284],[0,-.18,-.43]],[.124,.109,.08,.009],.9,10)
 for(let i=0;i<16;i++){
  const a=i*TAU/16,p=(r,z)=>[sin(a)*r,cos(a)*r,z]
  lock(chest,0x695d85,silk,[p(.13,.165),p(.189,.069),p(.2,-.123+.042*sin(3*a))],[.045,.073,.001],.62)
 }
 for(const s of [-1,1]){
  oval(head,0x211b36,[s*.102,.008,.126],[.052,.063,.053],O,'metal',9)
  lozenge(head,star,[s*.112,.023,.174],[.018,.02,.013],O,'glow')
  const stem=t=>[s*(.041+.376*t),.089+.612*t-.397*t*t,.081+.132*t]
  curve(head,silk,row(stem),.013,'pelt',8)
  for(let i=1;i<9;i++){
   const [x,y,z]=stem(i/10)
   link(head,silk,[x,y,z],[x+s*.104,y-.094*sin(PI*i/10),z+.018],.021,.001,'pelt',5)
  }
  const fin=b[s<0?'finL':'finR']
  for(const hind of [false,true]){
   const wing=(u,v)=>{
    const edge=.032*cos(8*PI*v)*u**5
    const span=hind?.79-.425*v:1.103-.231*v*v
    const width=hind?.62:.726
    return [s*(u*span+edge),.167*sin(PI*u)+.05*sin(PI*v)-.08*v-(hind?.063:0),
     (hind?-.082:.084)+u*(hind?-.18:.421)-v*(.123+width*sin(1.73*u))+edge]
   }
   panel(fin,wing,22,16,(u,v)=>{
    const sheen=sin(4*PI*v+u)**2
    return new Color(ink).lerp(new Color(hind?0x438881:sky),(.41+.45*sheen)*sin(PI*u)**2)
     .lerp(new Color(silk),u>.96?.76:u>.83&&u<.89?.31+.25*sheen:0)
   })
   curve(fin,0xba975c,row(u=>wing(u,0)),.013,'metal',8)
   for(const v of [.23,.47,.73])curve(fin,0x807195,row(u=>wing(u*.93,v),6),.006,'sail',6)
   const points=hind?[[.72,.29],[.52,.53],[.74,.79]]:[[.49,.27],[.63,.42],[.57,.66],[.77,.77]]
   curve(fin,0xd2b27e,points.map(([u,v])=>wing(u,v)),.007,'metal',7)
   for(const [i,[u,v]] of points.entries()){
    const p=wing(u,v),r=i===1?.064:.023
    lozenge(fin,star,p,[r,.028,r*1.25],O,'glow')
   }
   if(hind){
    const [x,y,z]=wing(.97,.97)
    lock(fin,ink,0xc3b7de,[[x,y,z],[x+s*.068,y-.07,z-.22],[x+s*.008,y-.04,z-.365],[x+s*.14,y+.07,z-.57]],[.054,.042,.059,.002],.27,7,'sail')
   }
  }
  const drop=[s*.143,-.629,-.75]
  curve(tail,silk,[[0,-.139,-.34],[s*.136,-.391,-.55],drop],.008,'sail',7)
  lozenge(tail,star,drop,[.026,.062,.026],O,'glow')
 }
 return freezeParts(kit?fittings(b.root,kit):b.root)
}

function moonMoth(){
 const b=flyer(),{chest,head,tail}=b,[fur,grey,night,violet,gold]=[0xf4fff2,0xb7e0c8,0x6fbf9a,0xc4efd4,0xfff2b0]
 oval(chest,fur,O,[.16,.16,.2],O,'pelt',14);for(let r=0;r<2;r++)for(let i=0;i<11;i++){const a=i*TAU/11+r*.3;tip(chest,r?grey:fur,[sin(a)*.1,cos(a)*.1,.12-r*.12],[sin(a)*.2,cos(a)*.19,.12-r*.14],[sin(a)*.24,cos(a)*.22-.03,.0-r*.15],.055,'pelt')}
 oval(head,fur,[0,.02,.05],[.13,.125,.12],O,'pelt',14);eyes(head,0xcdb6ff,.085,.03,.11,.06)
 for(const s of [-1,1]){
  // 龙小月's moths are the long-tailed kind.
  limb(b['fin'+(s<0?'L':'R')],0xc4efd4,[[s*.34,.13,-.62],[s*.43,.08,-.86],[s*.38,.07,-1.08],[s*.52,.1,-1.3]],[.07,.045,.035,.05],'sail',8,6)
  // Antennae like feathers.
  const q=[[s*.04,.12,.06],[s*.13,.28,.12],[s*.3,.36,.12],[s*.42,.3,.08]];curve(head,gold,q,.012,'cloth',10);webbing(head,fur,(u,v)=>{const x=.04+.38*u,y=.12+.62*u-.44*u*u,w=.085*Math.pow(sin(PI*Math.min(1,u*.9+.06)),.7);return [s*(x+(v-.5)*w*.9),y+(v-.5)*w*1.5,.065+.24*u*(1-u)+(v-.5)*.03]},8,2,'pelt')
  const fin=b['fin'+(s<0?'L':'R')]
  for(let j=0;j<2;j++){
   const sheet=(u,v)=>{const w=j?Math.pow(sin(PI*Math.min(1,u*.8+.12)),.7)*.52:.1+.62*Math.pow(u,.8)*(1-.32*Math.pow(u,6));return [s*(.02+(j?.66:1.02)*u*(1-.12*(1-v)*(1-v))),.04+.16*sin(u*PI)-(j?.06:0)+.03*sin(v*PI),(j?-.16-.3*u:.12+.2*u)+(v-1)*w+(j?.12:.05)]}
   webbing(fin,violet,sheet,12,6);webbing(fin,night,(u,v)=>{const p=sheet(.74+.26*u,v);p[1]+=.012;return p},4,6);webbing(fin,night,(u,v)=>{const p=sheet(u,.18*v);p[1]+=.012;return p},10,1)
   curve(fin,gold,row(u=>sheet(u,1),10),.013,'metal');curve(fin,fur,row(v=>{const p=sheet(1,v);return p},6),.012,'cloth',8)
   // A full moon on the fore wing, a thin one behind; stars along the edge.
   const m=sheet(.52,.52);oval(fin,gold,[m[0],m[1]+.015,m[2]],j?[.07,.014,.07]:[.105,.016,.105],O,'glow',14);if(j)oval(fin,violet,[m[0]+s*.03,m[1]+.022,m[2]+.02],[.058,.014,.058],O,'sail',12)
   for(let i=0;i<4;i++){const p=sheet(.86,.16+i*.23);lozenge(fin,0xfff3c4,[p[0],p[1]+.022,p[2]],[.017+.006*(i%2),.008,.017+.006*(i%2)],[0,.7,0],'glow')}
  }
 }
 for(let i=0;i<5;i++){const w=.125-.014*i;oval(tail,i%2?grey:fur,[0,-.03-i*.055,-.05-i*.075],[w,w,.085],[-.6,0,0],'pelt',10)}
 // The thread it is spinning, with three small stars on it.
 for(const s of [-1,0,1]){const l=.5+.12*(s?0:1);curve(tail,gold,[[s*.04,-.3,-.32],[s*.12,-.3-l*.5,-.36],[s*.08,-.3-l,-.3]],.006,'glow',8);lozenge(tail,0xfff3c4,[s*.08,-.33-l,-.3],[.04,.055,.03],O,'glow')}
 return freezeParts(b.root)
}

function elk(){
 const b=beast({hip:.69,chest:[0,.245],neck:[.12,.28],spread:.14}),{hips,chest,head,tail}=b
 const coat=0xab6237,shade=0x512f28,bib=0xefd6ab,horn=0xd6ad64,jade=0x417a70
 // Two soft volumes meet behind the shoulder. Spots follow the curvature
 // of the back so their silhouettes stay flat at a grazing angle.
 const body=[[.27,.018,.03],[.2,.16,.189],[.107,.215,.247],[-.021,.206,.232],[-.214,.181,.189],[-.386,.19,.206],[-.541,.18,.197],[-.657,.106,.138],[-.69,.01,.027]]
 mantle(chest,'pelt',body.length-1,26,(i,x,y,a)=>{
  const [z,w,h]=body[i],tone=new Color(bib).lerp(new Color(coat),Math.min(1,(y+1)*1.4))
  return [w*x,h*y+.027,z,tone.lerp(new Color(shade),.5*Math.max(0,y)+.09*sin(8*a+i))]
 })
 wash(oval(hips,coat,[0,.037,-.362],[.191,.207,.201],O,'pelt',12),shade)
 lock(head,coat,shade,[[0,-.124,-.152],[0,.11,-.043],[0,.362,.105],[0,.532,.194]],[.187,.157,.106,.087],1.14,12)
 lock(head,bib,0xffedcc,[[0,.501,.247],[0,.246,.188],[0,.041,.156],[0,-.191,.024]],[.063,.085,.111,.008],.74,10)
 wash(oval(head,0xb57844,[0,.528,.234],[.129,.138,.196],[.28,0,0],'pelt',12),shade)
 lock(head,coat,bib,[[0,.53,.262],[0,.482,.404],[0,.434,.517]],[.116,.078,.068],.89,10)
 oval(head,INK,[0,.451,.524],[.058,.031,.036],O,'leather',8)
 lock(tail,coat,bib,[O,[0,.096,-.113],[0,.146,-.161]],[.063,.084,.005],.72,8)
 const wind=bone(head,'mane',0,.261,-.012)
 for(let j=0;j<7;j++){
  const y=j*.064-.151,z=j*.036-.118
  lock(wind,shade,0xab7649,[[0,y,z],[0,y-.032,z-.095],[0,y-.113,z-.155-.027*sin(3*j)]],[.071,.042,.001])
 }
 for(const s of [-1,1]){
  for(let j=3;j<6;j++)for(let k=0;k<4;k++){
   const t=.14+.22*k,idx=j+1
   const [z,w,h]=mix(body[j],body[idx],t),a=.59+.33*(k%2)+.14*sin(j*2+k),r=.019+.007*cos(j*k)
   oval(chest,bib,[s*w*sin(a),h*cos(a)+.025,z],[r,.009,r*1.54],[0,0,-a*s],'pelt',6)
  }
  oval(head,INK,[s*.109,.569,.317],[.027,.029,.042],[.17,.46*s,.1],'leather',8)
  lozenge(head,0xffde99,[s*.132,.579,.335],[.008,.014,.012],O,'glow')
  lock(head,shade,bib,[[s*.086,.596,.174],[s*.216,.692,.109],[s*.333,.732,.027]],[.044,.081,.002],.56,8)
  // A young pair of forked antlers. Keep the tall crown for the stag king.
  const fork=(pts,width)=>lock(head,0x916137,horn,pts.map(([x,y,z])=>[s*x,y,z]),width,1,8,'metal')
  fork([[.061,.615,.229],[.158,.81,.163],[.298,.879,-.018],[.41,.934,-.107],[.454,1.079,-.153]],[.042,.039,.032,.023,.001])
  fork([[.129,.746,.194],[.144,.846,.326],[.114,.921,.398]],[.029,.019,.001])
  fork([[.237,.851,.056],[.307,.962,.14],[.365,1.061,.214]],[.029,.02,.001])
  lock(wind,jade,0x89c1ac,[[s*.12,-.04,-.043],[s*.216,-.01,-.261],[s*.269,-.069,-.452],[s*.356,.007,-.66],[s*.311,.082,-.825]],[.049,.062,.05,.029,.001],.32,7,'sail')
  for(const front of [false,true]){
   const id=(front?'f':'b')+(s<0?'L':'R'),up=b['up'+id],low=b['low'+id],paw=b['paw'+id]
   const knee=low.position.toArray(),heel=paw.position.toArray()
   lock(up,coat,shade,[[0,.092,0],[0,-.08,0],mix(O,knee,.72),knee],[.062,front?.081:.095,.044,.035],front?1.11:1.37,8)
   lock(low,shade,bib,[O,mix(O,heel,.23),mix(O,heel,.82),heel],[.038,.028,.024,.033],1,8)
   wash(oval(paw,INK,[0,-.018,.024],[.043,.041,.079],[.13,0,0],'leather',8),shade)
  }
 }
 const bell=bone(head,'chime',0,.161,.209)
 curve(head,jade,[[-.153,.21,-.043],[-.134,.163,.122],[0,.155,.214],[.134,.163,.122],[.153,.21,-.043]],.024,'sail',12)
 latheShell(bell,GOLD,[[0,.016],[-.061,.044],[-.095,.063],[-.106,.067]],'metal',10)
 lozenge(bell,horn,[0,-.117,0],[.024,.028,.024])
 return freezeParts(b.root)
}

function ray(_look,_painted,_blade,kit){
 const b=flyer(),{hips,chest,head,tail}=b,sea=0x1b5760,ink=0x142936,foam=0xc1d8b2,light=0xffd787
 hips.position.y=1.07;head.position.set(0,0,.43);tail.position.z=-.41
 wash(oval(chest,foam,[0,-.042,.01],[.321,.131,.568],O,'leather',16),sea)
 wash(oval(chest,sea,[0,.018,.014],[.326,.156,.548],O,'leather',15),ink)
 lock(tail,sea,0x80c2a7,[O,[0,-.012,-.23],[.021,.046,-.481],[.064,.096,-.827],[.034,.183,-1.06],[-.121,.217,-1.295]],[.126,.089,.047,.033,.024,.002],.69,10,'leather')
 for(const s of [-1,1]){
  const fin=b[s<0?'finL':'finR']
  fin.position.set(.135*s,.036,0)
  const wing=(u,v)=>{
   const edge=.046*sin(PI*5*u)*v**3
   return [s*(.018+1.152*u-.106*v*u),.087*sin(PI*v)+.066*sin(PI*1.8*u)-.109*v+.143*u**5+edge,
     .496-.513*u-.308*u**4-v*(.94*(1-u)**.76+.052)]
  }
  panel(fin,wing,24,16,(u,v)=>{
   const t=.48+.45*cos(v*22+4*sin(3*u))
   return new Color(ink).lerp(new Color(0x37938a),t*(.39+.53*u)).lerp(new Color(foam),v===1||u===1?.92:v>.89?.24:.03)
  })
  curve(fin,0xb8a777,row(u=>wing(u,0),12),.016,'metal',12)
  for(let j=0;j<2;j++){
   const path=u=>wing(.08+.78*u,.22+.38*j+.17*sin(PI*u))
   curve(fin,j?0x77bfb6:0xc6924f,row(path),.009,'metal',10)
   for(let i=0;i<6;i++){
    const p=path(.12+i*.142),r=.016+.017*sin(i*.61)
    lozenge(fin,j?foam:light,p,[r,.022,r*1.12],O,'glow')
   }
  }
  lock(head,sea,foam,[[s*.144,0,-.123],[s*.243,-.016,.099],[s*.237,.012,.209],[s*.16,.075,.312]],[.106,.077,.05,.004],.68,8,'leather')
  oval(head,ink,[s*.137,.071,.01],[.073,.048,.091],O,'leather',10)
  oval(head,light,[s*.146,.093,.064],[.037,.017,.032],O,'glow',8)
  for(let i=0;i<5;i++){
   const z=.28-i*.17
   lock(chest,ink,0x629687,[[s*.009,.127,z],[s*.067,.181-.027*i,z-.07],[s*.162,.139-.012*i,z-.189]],[.038,.049,.002],.6)
  }
 }
 // Brass lure hung ahead of the mouth. Swing from its hook, not its centre.
 curve(head,0x9f8053,[[0,.076,.024],[0,.364,.11],[0,.449,.296],[0,.372,.446]],.018,'metal',14)
 const lamp=bone(head,'lure',0,.372,.446)
 wash(oval(lamp,0xe47531,[0,-.126,0],[.096,.112,.096],O,'glow',12),0xffefb9)
 latheShell(lamp,0x755235,[[0,.017],[-.043,.039],[-.061,.098]],'metal',10)
 for(let i=0;i<6;i++){
  const a=i*TAU/6
  curve(lamp,0x99623c,[[.067,-.044],[.097,-.125],[.051,-.222]].map(([r,y])=>[sin(a)*r,y,cos(a)*r]),.008,'metal',5)
 }
 lozenge(lamp,GOLD,[0,-.238,0],[.059,.051,.059])
 return freezeParts(kit?fittings(b.root,kit):b.root)
}

// Floating bell shrine. The hull is a series of transverse sections. Pale
// grooves follow the throat, beneath a saddle that carries a two-tier belfry.
function whale(){
 const root=bone(null,'base'),hips=bone(root,'hips',0,.927,0),chest=bone(hips,'chest')
 const head=bone(chest,'neck',0,0,.417),tail=bone(hips,'tail',0,0,-.423)
 // A deep keel and a long rostrum. Keep the shrine square and the
 // flukes broad even as the back lengthens under the old foundations.
 const length=1.42
 chest.scale.set(.94,.94,length)
 tail.position.z*=length;tail.scale.set(1,.93,1.23)
 const blue=0x112d3c,turquoise=0x386b70,cream=0xa2b3a3,light=0x87b9a1,brass=0x9a7848
 const sections=[[-.701,.154,.16],[-.55,.254,.236],[-.31,.367,.291],[0,.465,.368],[.26,.471,.374],[.431,.44,.356],[.553,.377,.315],[.622,.299,.247],[.661,.051,.044]]
 const paint=(x,y,a,i)=>{
  const m=.47+.24*sin(i*1.8+4*a)+.136*cos(i*3+13*a)
  return new Color(blue).lerp(new Color(turquoise),m*.75).lerp(new Color(cream),Math.max(0,Math.min(1,-y*2.4-.31)))
 }
 mantle(chest,'leather',sections.length-1,32,(i,x,y,a)=>{
  const [z,w,h]=sections[i]
  const dent=Math.max(0,y)**4*Math.exp(-((z+.118)**2)/.052)
  return [x*w,y*h-.056*dent,z,paint(x,y,a,i).multiplyScalar(1-.37*dent)]
 })
 const brow=[[-.181,.432,.333],[.001,.453,.354],[.153,.446,.367],[.302,.422,.32],[.417,.351,.279],[.484,.232,.233],[.526,.098,.104],[.531,.008,.012]]
 mantle(head,'leather',brow.length-1,32,(i,x,y,a)=>{
  const [z,w,h]=brow[i]
  return [x*w,y*h-.014,z,paint(x,y,a,i)]
 })
 for(let i=-6;i<=6;i++){
  const x=i*.054,c=Math.sqrt(1-(x/.47)**2)
  curve(head,i%3?0x526867:brass,[[x,-.066,c*.521],[x,-.217*c,c*.452],[x,-.323*c,c*.285],[x,-.362*c,.024]],.009,'leather',9)
 }
 for(const s of [-1,1]){
  const fin=bone(chest,s<0?'finL':'finR',s*.339,-.037,.14)
  fin.scale.z=.84
  const wing=(u,v)=>[s*(.98*u+.05*v),.103*sin(PI*u)-.29*u-.082*v,.06-.57*u*u-(.043+.308*sin(PI*u)**.7)*v]
  panel(fin,wing,20,10,(u,v)=>new Color(blue).lerp(new Color(turquoise),u*.62+.19*cos(13*v)).lerp(new Color(cream),v===1?.92:0))
  curve(fin,brass,row(u=>wing(u,0),15),.012,'metal',15)
  for(let i=0;i<9;i++){
   const u=.21+i*.08
   curve(fin,i%3?0x618080:0x8ea698,row(v=>wing(u+.062*v,.28+.68*v),6),.0045,'leather',6)
  }
  // The light trailing edge is notched where the fan has torn.
  const fluke=(u,v)=>{
   const bite=Math.max(0,1-25*Math.abs(u-(s>0?.68:.52)))+.6*Math.max(0,1-21*Math.abs(u-.81))
   const w=(.12+.245*sin(PI*u)**.69)*(1-u**4)
   const edge=(v-.42)*w-.126*bite*v**3
   return [s*(.03+.93*u+.054*edge),.07+.32*u+.39*edge+.098*sin(u*PI),-.551-.284*u-.13*sin(u*PI)-edge]
  }
  panel(tail,fluke,36,9,(u,v)=>new Color(blue).lerp(new Color(turquoise),.33+.24*sin(u*58)+.19*v).lerp(new Color(cream),.73*v**7))
  for(let i=1;i<8;i++)curve(tail,0x689993,row(t=>fluke(.109*i+.034*t,.96*t),5),.006,'leather',5)
  // A salt-stained gold current sweeps along the brow. Use the same
  // cross sections as the body to keep the ornament on the surface.
  for(let j=0;j<2;j++){
   const seam=brow.slice(1,6).map(([z,w,h],i)=>{
    const a=.19+.15*j+.16*sin(i*1.57)-.025*i
    return [s*(w+.007)*sin(a),(h+.006)*cos(a)-.014,z]
   })
   curve(head,j?0x92c3b1:brass,seam,j?.005:.009,'metal',12)
  }
  // Scrimshaw scars and mineral colonies on the exposed forehead.
  for(let i=0;i<3;i++){
   const scar=t=>{
    const x=.095+.129*t+.027*i,z=.25+.153*t-.031*i
    return [s*x,.349*Math.sqrt(Math.max(.013,1-(x/.421)**2-(z/.547)**2))-.006,z]
   }
   curve(head,0xc1b18b,row(scar,7),.007,'leather',8)
  }
  for(let i=0;i<14;i++){
   const x=.261+.092*cos(i*2.4)*Math.sqrt(i/14),z=.054+.146*sin(i*2.4)*Math.sqrt(i/14)
   const y=.36*Math.sqrt(1-(x/.451)**2)-.01,r=.017+.017*(1+sin(i*7))*.5
   const axis=[s*(x+.014),y+.025,z]
   link(head,i%2?0x968d78:0x88826d,[s*(x-.014),y-.04,z],axis,r*1.55,r,'leather',7)
   link(head,0x3a4046,axis,[s*(x+.019),y+.031,z],r*.69,r*.52,'leather',7)
  }
  for(let i=0;i<7;i++){
   const a=1.75+.139*i
   const pleat=sections.slice(0,7).map(([z,w,h])=>[s*sin(a)*(w+.005),cos(a)*(h+.006),z])
   curve(chest,i%2?0x456969:0x9eaf9e,pleat,.011,'leather',10)
  }

  curve(head,0x415459,[[0,-.064,.534],[s*.256,-.064,.481],[s*.418,-.064,.279],[s*.449,-.066,.086]],.017,'leather',9)
  // A recessed, lid-covered slit under a heavy orbital ridge.
  oval(head,0x142526,[s*.422,.009,.296],[.017,.023,.059],[.1,s*.37,0],'leather',10)
  oval(head,0x966c3b,[s*.435,.011,.303],[.006,.006,.014],[.1,s*.33,0],'leather',8)
  for(let i=0;i<4;i++){
   const y=.025+i*.024
   const fold=[[s*(.369-i*.005),y-.019,.376],[s*(.411-i*.005),y+.009,.332],
    [s*(.43-i*.005),y+.021,.281],[s*(.449-i*.006),y+.007,.196],[s*(.453-i*.007),y+.046,.067]]
   curve(head,[0x223a3c,0x48696a,0x27494d,0x698481][i],fold,i===0?.019:.009,'leather',10)
  }
  curve(head,0x263b3e,[[s*.397,-.029,.344],[s*.43,-.021,.294],[s*.444,-.013,.235],[s*.452,-.019,.138]],.011,'leather',8)
  curve(head,brass,[[s*.344,.128,.364],[s*.428,.134,.232],[s*.45,.115,.029],[s*.403,.182,-.081]],.009,'metal',10)
  for(let i=0;i<6;i++)lozenge(head,i%2?cream:brass,[s*(.372-.029*i),.202+.024*i,.202-.039*i],[.014,.016,.022])
  curve(chest,brass,[[s*.264,.193,-.382],[s*.398,.171,-.19],[s*.457,.028,.031],[s*.446,-.123,.21]],.023,'metal',12)
 }
 lock(tail,blue,turquoise,[[0,0,.142],[0,0,-.129],[0,.033,-.339],[0,.082,-.601],[0,.136,-.714]],[.281,.247,.155,.122,.072],.92,12,'leather')
 // Calcified pressure folds along both edges of the buried footing.
 for(const side of [-1,1]){
  for(let j=0;j<4;j++){
   const lip=u=>{
    const z=-.37+.68*u,x=.208+.038*j+.057*sin(PI*u)
    const r=.465-.14*Math.max(0,-z/.37)
    return [side*x,.011+(.29+.09*u)*Math.sqrt(Math.max(.06,1-(x/r)**2))+.038*sin(u*PI),z]
   }
   curve(chest,[0x193336,0x667966,0x355959,0x66857d][j],row(lip,13),.039-.006*j,'leather',13)
  }
  for(let i=0;i<7;i++){
   const point=[side*(.315+.036*cos(i*2)),.26+.032*sin(i*3.3),-.22+.069*i]
   oval(chest,i%2?0x677160:0x53594b,point,[.047,.044,.054],O,'leather',6)
  }
 }
 const tower=bone(chest,'pagoda',0,.218,-.108)
 tower.scale.set(1,1,1/length)
 for(let i=0;i<2;i++){
  const r=i?.264:.385,y=i?.441:.124
  // Curved tile roofs, with a gold ridge and lifted corners.
  for(let j=0;j<4;j++){
   const a=j*half
   const roof=(u,v)=>{
    const x=(u-.5)*2*r*v,z=r*v
    return [x*cos(a)+z*sin(a),y+.234*(1-v)**2+.069*v*(2*u-1)**4,z*cos(a)-x*sin(a)]
   }
   panel(tower,roof,16,7,(u,v)=>new Color(0x19272d).lerp(new Color(0x538881),.35+.23*cos(u*TAU*8)+.27*v))
   // Distinct rows of glazed tiles with exposed bronze corner bells.
   for(let rib=1;rib<8;rib++)curve(tower,rib===4?0x81b6a6:0x215356,row(v=>{
    const q=roof(rib/8,.2+.8*v);q[1]+=.005;return q
   },6),.006,'leather',6)
   const tip=roof(1,1),bob=[tip[0],tip[1]-.087,tip[2]]
   link(tower,brass,tip,bob,.006,.005)
   lozenge(tower,0xffb363,bob,[.023,.036,.023],O,'glow')
   curve(tower,brass,row(u=>roof(u,1)),.012,'metal',8)
   curve(tower,brass,row(v=>roof(0,v)),.009,'metal',8)
   const x=(cos(a)+sin(a))*r*.592,z=(cos(a)-sin(a))*r*.592
   link(tower,0x832f21,[x,y-.176,z],[x,y+.084,z],.029,.024,'leather')
   lozenge(tower,0xffbc62,[x,y-.063,z],[.04,.061,.039],O,'glow')
  }
 }
 const bell=bone(tower,'seaBell',0,.461,.061)
 latheShell(bell,brass,[[0,.024],[-.062,.083],[-.141,.096],[-.183,.125]],'metal',15)
 lozenge(bell,light,[0,-.208,.007],[.033,.053,.033],O,'glow')
 link(tower,brass,[0,.62,0],[0,.861,0],.049,.006)
 lozenge(tower,0xc6b783,[0,.808,0],[.032,.056,.031],O,'metal')
 return freezeParts(root)
}

export const FAR={whale,wyrm,warden,crab,wisp,moth,moon:moonMoth,elk,ray}
