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
import {bone,piece,oval,pipe,ring,link,curve,extrude,lozenge,latheShell,webbing,row,freezeParts} from './models.js'
import {walker,beast,leaf,lock,wash,mantle} from './beasts.js'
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
/** Skin between two fingers: hollowed along its free edge, filled by the air. */
const web=(b,c,a0,a1,e0,e1,cut=.16,belly=.07,reach=1,lift=0)=>webbing(b,c,(u,w)=>{
 const s=mix(a0,a1,u),e=mix(mix(e0,e1,u),s,cut*sin(PI*u)),p=mix(s,e,w*reach);p[2]+=lift-belly*sin(PI*u)*w*reach;return p
},7,3,'sail')

function wyrm(){
 const b=beast({spread:.2,neck:[.1,.22]}),{hips,chest,head,tail}=b,hide=0x2c2f3b,dark=0x1b1d27,plate=0x474a57,belly=0xc79a5c,mane=0x9c2a22,wine=0x6d1d1c,skin=0x6e2119,deep=0x241a20,ember=0xff8a2e
 oval(hips,hide,[0,.02,-.28],[.23,.25,.33],O,'leather',14);oval(chest,hide,[0,.02,-.17],[.27,.29,.42],[.06,0,0],'leather',14);oval(chest,hide,[0,.05,.09],[.31,.36,.27],[.32,0,0],'leather',16)
 for(let i=0;i<5;i++)oval(chest,i%2?belly:0xb18146,[0,-.1-i*.05,.3-i*.11],[.2-i*.012,.07,.11],[.6-i*.12,0,0],'leather',10)
 // The sun it swallowed.
 const at=(r,a,q=0)=>[sin(a)*r,.03+cos(a)*r*.96,.455-q-cos(a)*r*.22]
 oval(chest,INK,at(0,0),[.1,.1,.04],[-.22,0,0],'cloth',14);ring(chest,ember,at(0,0),.112,.022,[-.22,0,0],[1,1,1],'glow')
 for(let i=0;i<10;i++){const a=i*TAU/10;tip(chest,GOLD,at(.125,a,.01),at(.17,a,.02),at(i%2?.2:.235,a,.05),.026,'metal')}
 // Neck, and a mane that burns at the ends.
 const spine=limb(head,hide,[[0,-.16,-.1],[0,.14,.06],[0,.4,.06],[0,.6,.2]],[.25,.185,.145,.13],'leather',10,12)
 for(let i=0;i<7;i++){const p=spine(.16+i*.115);oval(head,i%2?belly:0xb18146,[0,p[1]-.015,p[2]+.13-i*.006],[.125-i*.006,.055,.07],[-.25+i*.03,0,0],'leather',9)}
 for(let i=0;i<8;i++){
  const p=spine(.08+i*.125);for(const s of [-1,0,1]){const l=.3+.05*(i%3)-.05*Math.abs(s);tip(head,(i+s)&1?mane:wine,[s*.09,p[1]+.06,p[2]-.08],[s*.15,p[1]+.12,p[2]-.08-l*.5],[s*.17,p[1]+.16-.05*Math.abs(s),p[2]-.12-l],.075,'pelt')}
 }
 // Head: long and level, brows like drawn swords, horns swept back like antlers.
 oval(head,hide,[0,.64,.27],[.155,.13,.2],[.1,0,0],'leather',14);limb(head,hide,[[0,.65,.3],[0,.635,.48],[0,.61,.72]],[.125,.1,.078],'leather',6,10);oval(head,plate,[0,.665,.7],[.085,.055,.07],O,'leather',10)
 limb(head,plate,[[0,.74,.2],[0,.725,.42],[0,.675,.66]],[.05,.045,.02],'leather',6,8);tip(head,PALE,[0,.69,.66],[0,.75,.69],[0,.82,.66],.03,'metal')
 const jaw=bone(head,'jaw',0,.575,.3)
 limb(jaw,plate,[[0,0,-.02],[0,-.03,.18],[0,-.015,.38]],[.095,.075,.045],'leather',4,8);oval(jaw,ember,[0,.03,.2],[.05,.02,.15],O,'glow',8)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){link(jaw,PALE,[s*.055,.03,.16+i*.06],[s*.052,.1-i*.006,.17+i*.06],.018,.002);link(head,PALE,[s*(.09-i*.006),.6,.42+i*.085],[s*(.088-i*.006),.51+.01*i,.43+i*.085],.02,.002)}
  tip(jaw,mane,[s*.03,-.04,.3],[s*.05,-.16,.32],[s*.03,-.3,.24],.04,'pelt');oval(head,INK,[s*.045,.68,.765],[.018,.014,.012],O,'cloth',6)
  tip(head,plate,[s*.045,.73,.5],[s*.13,.775,.36],[s*.23,.8,.17],.055,'leather');oval(head,ember,[s*.118,.695,.41],[.03,.032,.05],[0,.25*s,.35*s],'glow',10);oval(head,INK,[s*.14,.697,.425],[.008,.028,.013],[0,.25*s,0],'cloth',6)
  limb(head,PALE,[[s*.08,.74,.2],[s*.19,.9,.04],[s*.27,.98,-.2],[s*.25,1.2,-.38]],[.062,.052,.036,.004],'metal',9,8);tip(head,PALE,[s*.215,.93,-.02],[s*.32,1.05,-.03],[s*.38,1.2,-.1],.036,'metal');ring(head,GOLD,[s*.1,.77,.175],.066,.017,[1.1,0,-.5*s])
  for(let i=0;i<3;i++)tip(head,i===1?mane:wine,[s*.13,.64-i*.05,.22],[s*.25,.65-i*.075,.1],[s*.36,.6-i*.1,-.08],.06,'pelt')
  limb(head,PALE,[[s*.075,.63,.7],[s*.17,.6,.8],[s*.25,.47,.76],[s*.31,.33,.6],[s*.42,.27,.46],[s*.5,.33,.36]],[.014,.012,.01,.008,.005,.001],'cloth',12,5)
 }
 for(const s of [-1,1]){
  // The wing breaks at the wrist, so the outer half beats after the inner.
  const k=s<0?'L':'R',wing=bone(chest,'wing'+k,s*.2,.22,-.1),W=[s*.92,.72,0],outer=bone(wing,'span'+k,...W),E=[s*.42,.4,.02],low=[s*.1,-.34,-.06],F=[[s*.86,.1,-.05],[s*.8,-.34,-.06],[s*.48,-.8,-.04]],end=W.map((x,i)=>x+F[2][i])
  web(wing,skin,[0,0,0],E,low,mix(low,end,.45),.05);web(wing,skin,E,W,mix(low,end,.45),end,.12);web(wing,deep,[0,0,.012],E,low,mix(low,end,.45),.05,.07,.46,.012);web(wing,deep,E,W,mix(low,end,.45),end,.12,.07,.46,.012)
  for(let i=0;i<2;i++){web(outer,skin,O,O,F[i],F[i+1]);web(outer,deep,O,O,F[i],F[i+1],.16,.07,.42,.012)}
  limb(wing,plate,[[0,-.02,.02],E,W],[.085,.06,.045],'leather',7,8);limb(wing,plate,[W,mix(W,end,.5),end],[.032,.024,.006],'leather',5,6);limb(wing,plate,[E,mix(low,end,.45)],[.028,.005],'leather',3,6)
  for(const f of F)limb(outer,plate,[O,mix(O,f,.5).map((x,i)=>i===1?x+.05:x),f],[.036,.024,.004],'leather',5,6)
  for(let i=0;i<2;i++){const at=(u,w)=>{const p=mix(F[i],F[i+1],u).map(x=>x*w*(1-.16*sin(PI*u)));p[2]-=.07*sin(PI*u)*w;return p};curve(outer,ember,row(u=>at(u,1),6),.011,'glow',9);curve(outer,ember,[at(.5,.24),at(.46,.5),at(.52,.8)].map(p=>[p[0],p[1],p[2]+.016]),.007,'glow',4)}
  tip(outer,PALE,[0,.02,0],[s*.03,.14,.05],[s*.1,.24,.06],.04,'metal');oval(outer,GOLD,O,[.055,.055,.05])
  oval(chest,plate,[s*.24,.12,.06],[.1,.2,.2],[.2,0,-.3*s],'leather',10);oval(hips,plate,[s*.19,.02,-.3],[.09,.2,.22],[0,0,-.2*s],'leather',10)
  for(const l of ['f','b']){
   const id=l+k,up=b['up'+id],lo=b['low'+id],paw=b['paw'+id],f=l==='f'
   limb(up,hide,[[0,.05,0],[0,-.16,.02],lo.position.toArray()],f?[.125,.12,.075]:[.17,.15,.08],'leather',5,9);limb(lo,dark,[O,mix(O,paw.position.toArray(),.5),paw.position.toArray()],[.08,.062,.055],'leather',4,8);oval(paw,dark,[0,-.012,.05],[.095,.06,.13],O,'leather',9)
   for(let i=-1;i<2;i++)tip(paw,PALE,[i*.05,0,.13],[i*.062,.005,.2],[i*.066,-.05,.26],.03,'metal');tip(lo,plate,[0,-.04,-.05],[0,-.03,-.15],[0,.04,-.24],.04,'leather')
  }
 }
 // A row of blades down the back, then the tail with its own bush of fire.
 for(let i=0;i<5;i++)leaf(chest,i%2?mane:wine,[0,.27-i*.012,.1-i*.14],.13,.24-.02*i,half,0,'leather',-.5)
 limb(tail,hide,[[0,0,.14],[0,-.05,-.2],[0,-.13,-.5],[0,-.15,-.72]],[.19,.15,.11,.09],'leather',7,10);for(let i=0;i<4;i++)leaf(tail,i%2?mane:wine,[0,.09-i*.055,-.02-i*.18],.11,.2,half,0,'leather',-.6)
 const whip=bone(tail,'tail2',0,-.15,-.7);limb(whip,hide,[[0,0,.05],[0,.02,-.25],[0,.14,-.5],[0,.32,-.66]],[.095,.07,.045,.02],'leather',7,8)
 for(let i=0;i<9;i++){const a=i*2.4,r=.05+.02*(i%3);tip(whip,i%3?mane:ember,[cos(a)*.02,.22+i*.012,-.56-i*.012],[cos(a)*r*2.4,.34+i*.02+sin(a)*r,-.72-i*.01],[cos(a)*r*1.6,.5+i*.028,-.78-.02*(i%4)],.055,i%3?'pelt':'glow')}
 // 日冕: shut until half its strength is gone.
 const wound=bone(chest,'wound',0,.62,-.18)
 ring(wound,ember,O,.56,.03,[-.32,0,0],[1,1,1],'glow');ring(wound,INK,[0,0,.01],.5,.03,[-.32,0,0],[1,1,1],'cloth')
 for(let i=0;i<16;i++){const a=i*TAU/16,l=i%2?.2:.36,at=r=>[sin(a)*r,cos(a)*r*.95,-cos(a)*r*.32];tip(wound,i%2?0xffc65a:ember,at(.58),at(.58+l*.5),at(.58+l),.045,'glow')}
 for(const s of [-1,1])curve(wound,0xffc65a,[[s*.05,-.62,.5],[s*.16,-.52,.46],[s*.12,-.4,.42],[s*.26,-.3,.3]],.014,'glow')
 return freezeParts(b.root)
}

function warden(){
 const b=walker({hip:.71,nz:.03,neck:.44,arm:[.52,.29]}),{chest,head}=b,bronze=0x3f7d6f,green=0x2a5a54,rock=0x9a9384,slab=0x5f5a52,silk=0xb8322e,glow=0x74ecff
 // The bell: studs in rows, as on the bells of an old court.
 latheShell(chest,bronze,[[.44,.1],[.42,.25],[.33,.35,.32],[.1,.4,.36],[-.16,.44,.39],[-.36,.52,.46],[-.47,.62,.55],[-.52,.62,.55]],'metal',26);latheShell(chest,0x10141c,[[-.5,.59,.52],[-.36,.47,.41],[0,.36,.32],[.2,.1]],'cloth',18)
 for(const [y,r,t] of [[.31,.36,.026],[.02,.415,.02],[-.2,.455,.022],[-.49,.615,.035]])ring(chest,y===-.49?PALE:GOLD,[0,y,0],r,t,[half,0,0],[1,.89,1])
 for(const s of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<3;i++){const a=s*(.4+i*.3),r=.4+(2-j)*.008,y=.22-j*.075;oval(chest,GOLD,[sin(a)*r,y,cos(a)*r*.9],[.028,.028,.045],[0,a,0],'metal',7)}
 for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;extrude(chest,green,[[-.07,0],[.07,0],[.09,-.15],[-.09,-.15]],.012,[sin(a)*.455,-.22,cos(a)*.405],[-.32*cos(a),a,0].map((x,j)=>j?x:0),'metal')}
 // The dial on its front has stopped one hour short.
 oval(chest,0x1c2230,[0,.13,.345],[.15,.15,.035],[-.1,0,0],'metal',18);ring(chest,GOLD,[0,.13,.365],.15,.02,[-.1,0,0]);for(let i=0;i<11;i++){const a=(i+1)*TAU/12;lozenge(chest,glow,[sin(a)*.115,.13+cos(a)*.115,.385],[.012,.02,.01],[0,0,-a],'glow')}
 link(chest,PALE,[0,.13,.395],[-.055,.205,.39],.013,.004);link(chest,PALE,[0,.13,.395],[.01,.05,.39],.012,.004)
 // Red silk round its shoulders, two ends left hanging.
 latheShell(chest,silk,[[.42,.27,.25],[.39,.34,.31],[.345,.37,.34],[.32,.33,.3]],'cloth',22,.04);for(const s of [-1,1]){oval(chest,silk,[s*.27,.33,.27],[.1,.075,.06],[0,.6*s,.5*s],'cloth',9);extrude(chest,s<0?0x8f2527:silk,[[-.05,0],[.05,0],[.09,-.4],[.02,-.34],[-.05,-.44]],.014,[s*.27,.32,.3],[-.12,.6*s,.12*s],'cloth')}
 const clap=bone(chest,'clapper',0,-.12,0);link(clap,GOLD,[0,0,0],[0,-.38,0],.03,.04);oval(clap,glow,[0,-.46,0],[.14,.15,.14],O,'glow',14);ring(clap,GOLD,[0,-.46,0],.145,.024,[half,0,0]);tip(clap,GOLD,[0,-.58,0],[0,-.65,0],[0,-.73,0],.05)
 // A guardian's mask of gilt bronze on a block of stone: brows like flames,
 // a square jaw, and nothing behind the eyes but light.
 latheShell(head,slab,[[.34,.03],[.32,.15],[.24,.2],[.04,.21],[-.1,.17]],'metal',8);latheShell(head,bronze,[[.37,.03],[.35,.13],[.24,.225],[.2,.24],[.17,.235]],'metal',8)
 extrude(head,0x8f6a34,[[-.2,.2],[-.08,.235],[0,.2],[.08,.235],[.2,.2],[.185,.02],[.12,-.13],[-.12,-.13],[-.185,.02]],.06,[0,0,.17],[-.06,0,0],'metal',.022)
 extrude(head,GOLD,[[-.026,.2],[.026,.2],[.045,.03],[0,-.005],[-.045,.03]],.05,[0,0,.235],[-.04,0,0],'metal',.012)
 extrude(head,INK,[[-.12,0],[.12,0],[.095,-.075],[-.095,-.075]],.02,[0,-.035,.245],[-.06,0,0],'cloth');for(let i=0;i<4;i++)extrude(head,PALE,[[-.02,0],[.02,0],[.014,-.04],[-.014,-.04]],.012,[(i-1.5)*.055,-.035,.262],[-.06,0,0],'metal',.004)
 for(const s of [-1,1]){
  tip(head,PALE,[s*.1,-.1,.25],[s*.115,-.04,.3],[s*.11,.03,.3],.024)
  extrude(head,glow,[[0,0],[.1,.045],[.095,.0],[.03,-.028]].map(([x,y])=>[x*s,y]),.012,[s*.045,.095,.25],[-.06,0,0],'glow',.006)
  for(let i=0;i<3;i++)tip(head,GOLD,[s*(.05+i*.05),.15+i*.012,.25],[s*(.13+i*.05),.2+i*.05,.24-i*.03],[s*(.17+i*.05),.3+i*.05,.18-i*.05],.036)
  extrude(head,GOLD,[[0,.14],[.09,.2],[.12,.04],[.07,-.1],[0,-.08]].map(([x,y])=>[x*s,y]),.03,[s*.19,0,.06],[0,-.5*s,0],'metal')
 }
 curve(head,GOLD,[[-.2,.18,-.08],[-.27,.42,-.1],[-.13,.63,-.1],[.13,.63,-.1],[.27,.42,-.1],[.2,.18,-.08]],.055,'metal',18);oval(head,GOLD,[0,.65,-.1],[.08,.07,.08]);for(const s of [-1,1])tip(head,GOLD,[s*.2,.56,-.1],[s*.33,.68,-.1],[s*.34,.84,-.1],.04)
 for(const s of [-1,1]){
  const k=s<0?'L':'R',arm=b['arm'+k],fore=b['fore'+k],hand=b['hand'+k],big=s>0?1.08:.96
  oval(arm,slab,O,[.17,.17,.17],O,'metal',10)
  for(const [c,q] of [[bronze,[[.27,.03],[.25,.13],[.15,.21],[0,.27],[-.06,.3]]],[GOLD,[[-.055,.3],[-.085,.315],[-.09,.29]]]])latheShell(arm,c,q.map(([h,r])=>[h*big,r*big,r*big*1.06]),'metal',18).rotation.z=-.42*s
  for(let i=0;i<4;i++){const a=i*1.7+.5;tip(arm,i%2?0x7d9a40:0x4d7230,[s*.05+cos(a)*.09,.2,sin(a)*.09],[s*.06+cos(a)*.17,.2,sin(a)*.16],[s*.07+cos(a)*.22,.1,sin(a)*.21],.05,'pelt')}
  pipe(arm,slab,.12,.1,.24,[0,-.2,0],[1,1,1],O,'metal',9)
  latheShell(fore,0x8f6a34,[[.05,.13],[.02,.17],[-.16,.205],[-.3,.235],[-.33,.23]],'metal',16);ring(fore,GOLD,[0,.02,0],.172,.022,[half,0,0]);ring(fore,glow,[0,-.14,0],.205,.014,[half,0,0],[1,1,1],'glow');ring(fore,GOLD,[0,-.31,0],.235,.026,[half,0,0])
  oval(hand,rock,[0,-.09,.02],[.2,.18,.2],O,'metal',12);for(let i=0;i<4;i++){oval(hand,rock,[(i-1.5)*.095,-.2,.13],[.052,.09,.075],[.35,0,0],'metal',8);oval(hand,slab,[(i-1.5)*.095,-.115,.18],[.045,.045,.04],O,'metal',7)};oval(hand,slab,[-s*.19,-.1,.1],[.065,.11,.075],[.3,0,.4*s],'metal',8)
 }
 // At half strength the bell itself gives way.
 const wound=bone(chest,'wound')
 for(const pts of [[[.02,.0,.385],[.09,-.09,.4],[.0,-.17,.41],[.1,-.27,.44],[.03,-.37,.49],[.12,-.48,.55]],[[.0,-.17,.41],[-.12,-.13,.39],[-.2,-.24,.39],[-.16,-.36,.45],[-.27,-.48,.5]],[[.1,-.27,.44],[.22,-.21,.36],[.31,-.31,.38],[.29,-.45,.47]]])curve(wound,0xd2faff,pts,.026,'glow',16)
 for(let i=0;i<5;i++){const a=(i-2)*.62+.1;extrude(wound,i%2?bronze:green,[[0,0],[.1,.02],[.06,.13]],.02,[sin(a)*.66,-.1+.16*(i%3),cos(a)*.6],[a,a*2,a],'metal')}
 return freezeParts(b.root)
}

// Ironback. A tilted, ribbed bronze bell over a rust-coloured shore crab.
// Pick the plating in local space. Neither the ridges nor the patina swim
// across the shell when it braces to charge.
function crab(){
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
 return freezeParts(root)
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

function wisp(){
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
 return freezeParts(b.root)
}

function moth(){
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
 return freezeParts(b.root)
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

function ray(){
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
 return freezeParts(b.root)
}

export const FAR={wyrm,warden,crab,wisp,moth,moon:moonMoth,elk,ray}
