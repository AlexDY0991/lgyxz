/** The ones met further on, built like those in beasts.js: one large idea
 * each, clean masses, and the bones models.js already knows how to move.
 *
 *   wyrm    蚀日古龙  mane and whiskers of an eastern dragon, an eclipsed sun in
 *                    its breast; at half strength the corona opens behind it
 *   warden  守钟巨像  its body is a bronze court bell tied with red silk, and the
 *                    clapper still swings below
 *   crab    铁背蟹    half a broken bell for a shell, one claw twice the other
 *   wisp    针尾铃蜂  a bee whose abdomen is a hand bell and the sting its tongue
 *   moth    织星蛾    a night sky on its wings, thread trailing from its feet
 *   moon    月蛾      the same moth by daylight: 龙小月's companions
 *   elk     鸣风鹿    antlers strung like a harp; the wind plays them */
import {BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,Vector3} from 'three'
import {bone,piece,oval,pipe,ring,link,curve,extrude,lozenge,latheShell,webbing,row,freezeParts} from './models.js'
import {walker,beast,leaf} from './beasts.js'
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

function crab(){
 const root=bone(null,'base'),hips=bone(root,'hips',0,.31,0),chest=bone(hips,'chest',0,.147,0),head=bone(chest,'neck',0,.0,.34),red=0xc24a2c,deep=0x8a2c22,iron=0x55636f,cream=0xf0d2a4,glow=0xffc552
 oval(chest,red,[0,-.08,.02],[.47,.17,.4],O,'leather',16);oval(chest,cream,[0,-.13,.1],[.36,.12,.34],O,'leather',12)
 // Half a bell, worn askew, still ringed and riveted.
 latheShell(chest,iron,[[.42,.05],[.4,.16],[.3,.3,.27],[.14,.43,.38],[.0,.54,.47],[-.035,.57,.5]],'metal',22).rotation.z=.07;ring(chest,GOLD,[0,-.02,0],.565,.032,[half,.07,0],[1,.88,1]);ring(chest,GOLD,[-.01,.27,0],.33,.018,[half,.07,0],[1,.88,1])
 for(let i=0;i<9;i++){const a=(i+.5)*TAU/9;oval(chest,GOLD,[sin(a)*.49,.08-.035*sin(a),cos(a)*.43],[.035,.035,.035],O,'metal',7)}
 curve(chest,INK,[[.12,.4,.1],[.2,.28,.19],[.14,.19,.32],[.25,.08,.38],[.2,0,.45]],.016,'cloth',12);ring(chest,GOLD,[0,.44,0],.085,.026,O)
 for(const [x,y,z,r] of [[-.27,.26,.12,.05],[-.33,.2,.02,.038],[-.24,.3,.0,.034]]){pipe(chest,cream,r*.45,r,r*1.3,[x,y,z],[1,1,1],[.3,0,.7],'cloth',7)}
 for(let i=0;i<4;i++){const a=i*1.4;tip(chest,0xe8806a,[.26,.24,-.14],[.29+cos(a)*.06,.36,-.15+sin(a)*.06],[.3+cos(a)*.1,.5,-.16+sin(a)*.1],.03,'leather')}
 for(const s of [-1,1]){
  curve(head,red,[[s*.1,-.03,.04],[s*.12,.08,.11],[s*.13,.17,.12]],.028,'leather',5);oval(head,0xfff3d6,[s*.13,.21,.13],[.07,.075,.065],O,'glow',12);oval(head,INK,[s*.122,.215,.185],[.034,.042,.018],O,'cloth',8);link(head,deep,[s*.05,.285,.17],[s*.21,.31,.14],.024,.016,'leather')
  oval(head,deep,[s*.05,-.06,.1],[.05,.06,.04],[0,0,.3*s],'leather',7)
  const k=s<0?'L':'R',arm=bone(chest,'arm'+k,.43*s,-.02,.18),big=s>0?1.35:.82
  limb(arm,red,[[-s*.05,0,-.04],[s*.12,.05,.06],[s*.13,.03,.2]],[.085,.075,.07],'leather',5,8)
  oval(arm,red,[s*.12,.04,.22+.12*big],[.15*big,.14*big,.19*big],[0,-.25*s,0],'leather',14);oval(arm,deep,[s*.12,.04+.1*big,.2+.1*big],[.08*big,.055*big,.11*big],[0,-.25*s,0],'leather',9)
  const at=(x,y,z)=>[s*.12+s*x*big,.04+y*big,.22+z*big]
  limb(arm,red,[at(.06,.02,.2),at(.12,.04,.38),at(.02,.03,.56)],[.085*big,.066*big,.006],'leather',7,8);limb(arm,deep,[at(-.08,-.02,.2),at(-.12,-.02,.34),at(-.03,0,.48)],[.06*big,.045*big,.005],'leather',6,8)
  for(let i=0;i<3;i++)oval(arm,cream,at(.03-.005*i,.02,.3+i*.065),[.02*big,.02*big,.02*big],O,'metal',6)
 }
 // Two sets of legs, so it can scuttle.
 for(const n of [0,1]){const legs=bone(chest,n?'legB':'legA');for(const s of [-1,1])for(let i=0;i<4;i++)if((i+(s>0))%2===n){const z=.2-i*.17,a=.75+i*.28;limb(legs,i%2?red:deep,[[s*.32,-.08,z*.9],[s*(.44+.2*sin(a)),.08,z*1.5-.03],[s*(.52+.3*sin(a)),-.14,z*2-.05],[s*(.54+.33*sin(a)),-.44,z*2.2-.06]],[.06,.055,.042,.006],'leather',7,7)}}
 return freezeParts(root)
}

/** What flies: wings, a head, a tail. */
function flyer(){
 const root=bone(null,'base'),hips=bone(root,'hips',0,1.21,0),chest=bone(hips,'chest'),head=bone(chest,'neck',0,.02,.2),tail=bone(hips,'tail',0,0,-.17),b={root,hips,chest,head,tail}
 for(const s of [-1,1])b['fin'+(s<0?'L':'R')]=bone(chest,'fin'+(s<0?'L':'R'),s*.08,.1,.05);return b
}
const eyes=(head,c,x,y,z,r)=>{for(const s of [-1,1]){oval(head,c,[s*x,y,z],[r,r*1.12,r*.7],[0,.5*s,0],'glow',12);oval(head,INK,[s*(x+r*.05),y,z+r*.55],[r*.5,r*.72,r*.3],[0,.5*s,0],'cloth',8);oval(head,0xffffff,[s*x-r*.2,y+r*.42,z+r*.82],[r*.18,r*.2,r*.1],O,'glow',6)}}

function wisp(){
 const b=flyer(),{chest,head,tail}=b,fur=0xf0b23c,brown=0x4a2c1c,wing=0xfff1cf
 oval(chest,fur,O,[.19,.18,.21],O,'pelt',14);for(let i=0;i<12;i++){const a=i*TAU/12;tip(chest,i%2?0xffd06a:fur,[sin(a)*.12,.02+cos(a)*.12,.1],[sin(a)*.21,.02+cos(a)*.2,.13],[sin(a)*.26,cos(a)*.23,.03],.06,'pelt')}
 oval(head,brown,[0,.01,.05],[.165,.15,.14],O,'pelt',14);oval(head,fur,[0,-.03,.12],[.11,.09,.09],O,'pelt',10);eyes(head,0xfff0c4,.1,.03,.14,.066)
 for(const s of [-1,1]){curve(head,brown,[[s*.05,.13,.06],[s*.1,.28,.12],[s*.2,.33,.2]],.013,'cloth',7);oval(head,0xffc14a,[s*.2,.33,.2],[.035,.035,.035],O,'glow',8)}
 // The abdomen is a hand bell. What strikes it is the sting.
 const tilt=m=>{m.rotation.x=.42;return m}
 tilt(latheShell(tail,0xd9a032,[[.05,.06],[.0,.14],[-.12,.19],[-.26,.215],[-.36,.29],[-.385,.292]],'metal',20));tilt(latheShell(tail,brown,[[-.37,.245],[-.24,.17],[-.1,.1]],'cloth',14))
 const down=(y,r=0)=>[0,y*cos(.42)-r*sin(.42),y*sin(.42)+r*cos(.42)]
 for(const y of [-.08,-.2])ring(tail,brown,down(y),y<-.1?.208:.18,.026,[.42+half,0,0],[1,1,1],'pelt');ring(tail,PALE,down(-.365),.292,.022,[.42+half,0,0])
 link(tail,brown,down(-.15),down(-.42),.03,.045,'leather');oval(tail,0xffa62e,down(-.44),[.07,.07,.07],O,'glow',10);tip(tail,0xfff0c4,down(-.48),down(-.6),down(-.78),.035,'metal')
 for(const s of [-1,1]){
  const fin=b['fin'+(s<0?'L':'R')]
  for(let j=0;j<2;j++){const sheet=(u,v)=>{const w=Math.pow(sin(PI*Math.min(1,u*.94+.03)),.6);return [s*(.02+(j?.5:.78)*u),.05+.14*sin(u*PI)*(1-j*.4),(j?-.12:.05)+(v-.5)*w*(j?.3:.4)-(j?.24:.1)*u]};webbing(fin,wing,sheet,10,4);curve(fin,GOLD,row(u=>sheet(u,1)),.013);if(!j)curve(fin,0xffc14a,row(u=>sheet(u*.8+.05,.55)),.007,'glow')}
  for(let j=0;j<3;j++)curve(chest,brown,[[s*.1,-.1,.1-j*.08],[s*.2,-.2,.12-j*.1],[s*.15,-.32,.1-j*.1]],.018,'leather',5)
 }
 return freezeParts(b.root)
}

function moth(moon=false){
 const b=flyer(),{chest,head,tail}=b,[fur,grey,night,violet,gold]=moon?[0xf4fff2,0xb7e0c8,0x6fbf9a,0xc4efd4,0xfff2b0]:[0xf3e8ff,0xb8a6dc,0x3a2c74,0x6d5fb8,0xffdf8a]
 oval(chest,fur,O,[.16,.16,.2],O,'pelt',14);for(let r=0;r<2;r++)for(let i=0;i<11;i++){const a=i*TAU/11+r*.3;tip(chest,r?grey:fur,[sin(a)*.1,cos(a)*.1,.12-r*.12],[sin(a)*.2,cos(a)*.19,.12-r*.14],[sin(a)*.24,cos(a)*.22-.03,.0-r*.15],.055,'pelt')}
 oval(head,fur,[0,.02,.05],[.13,.125,.12],O,'pelt',14);eyes(head,0xcdb6ff,.085,.03,.11,.06)
 for(const s of [-1,1]){
  // 龙小月's moths are the long-tailed kind.
  if(moon)limb(b['fin'+(s<0?'L':'R')],0xc4efd4,[[s*.34,.13,-.62],[s*.43,.08,-.86],[s*.38,.07,-1.08],[s*.52,.1,-1.3]],[.07,.045,.035,.05],'sail',8,6)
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
 const b=beast({hip:.74,neck:[.12,.28],spread:.14}),{hips,chest,head,tail}=b,coat=0x6fa6a4,shade=0x3f6f78,cream=0xf1ead6,cloud=0xe2f4f0,glow=0x9df5dc,horn=0xc99a55
 oval(hips,coat,[0,.03,-.3],[.185,.2,.29],O,'pelt',14);oval(chest,coat,[0,0,-.17],[.19,.21,.39],[.06,0,0],'pelt',14);oval(chest,coat,[0,.02,.1],[.22,.29,.23],[.34,0,0],'pelt',14);oval(chest,cream,[0,-.12,.02],[.15,.17,.3],[.2,0,0],'pelt',12)
 limb(head,coat,[[0,-.14,-.1],[0,.12,.02],[0,.38,.08],[0,.54,.2]],[.2,.15,.115,.105],'pelt',9,11);oval(head,coat,[0,.58,.25],[.12,.125,.17],[.25,0,0],'pelt',12);limb(head,cream,[[0,.58,.3],[0,.53,.44],[0,.47,.58]],[.092,.075,.055],'pelt',5,9);oval(head,INK,[0,.475,.62],[.045,.035,.03],O,'cloth',8)
 // Its mane is a scrap of cloud, always blown the same way.
 const wind=bone(head,'mane',0,.24,-.02)
 for(let i=0;i<9;i++){const y=.3-i*.068,s=(i%3)-1,l=.3+.07*(i%2);limb(wind,i%3?cloud:0xb4dcd8,[[s*.05,y,.0-i*.012],[s*.14,y+.05,-.16-i*.01],[s*.2,y+.01,-.16-l*.7],[s*.17,y+.1,-.2-l]],[.075,.07,.045,.004],'pelt',7,7)}
 for(const s of [-1,1]){
  oval(head,INK,[s*.098,.605,.33],[.02,.032,.026],[0,.4*s,0],'cloth',8);oval(head,glow,[s*.108,.615,.342],[.012,.016,.014],O,'glow',6);tip(head,coat,[s*.09,.65,.16],[s*.22,.7,.1],[s*.33,.66,.03],.06,'pelt');tip(head,cream,[s*.1,.655,.175],[s*.21,.695,.125],[s*.29,.67,.07],.034,'pelt')
  // Two curved arms of a harp.
  limb(head,horn,[[s*.06,.68,.2],[s*.2,.86,.12],[s*.34,1.12,.06],[s*.3,1.42,.0],[s*.4,1.66,-.1]],[.045,.042,.036,.028,.004],'leather',14,8);tip(head,horn,[s*.23,.92,.1],[s*.38,.99,.16],[s*.47,1.12,.18],.03,'leather');tip(head,horn,[s*.34,1.16,.05],[s*.48,1.26,.06],[s*.56,1.42,.03],.028,'leather')
  oval(head,glow,[s*.4,1.68,-.1],[.03,.03,.03],O,'glow',8);limb(head,0x4fb8a6,[[s*.34,1.12,.05],[s*.41,1.02,-.08],[s*.38,.9,-.2],[s*.46,.8,-.34]],[.022,.028,.024,.002],'cloth',8,5)
  for(const l of ['f','b']){
   const id=l+(s<0?'L':'R'),up=b['up'+id],lo=b['low'+id],paw=b['paw'+id],f=l==='f'
   limb(up,coat,[[0,.04,0],[0,-.15,.01],lo.position.toArray()],f?[.105,.085,.055]:[.15,.115,.058],'pelt',5,9);limb(lo,shade,[O,mix(O,paw.position.toArray(),.5),paw.position.toArray()],[.052,.036,.036],'pelt',4,7);for(let i=0;i<5;i++){const a=i*TAU/5;tip(lo,cloud,[cos(a)*.03,-.19,sin(a)*.03],[cos(a)*.075,-.25,sin(a)*.075-.02],[cos(a)*.07,-.34,sin(a)*.07-.05],.032,'pelt')}
   latheShell(paw,GOLD,[[.05,.04],[0,.055,.065,.015],[-.045,.068,.085,.03]],'metal',10)
  }
  for(let i=0;i<3;i++)curve(hips,cloud,[[s*(.1+.02*i),.2-i*.05,-.12-i*.12],[s*(.185),.1-i*.05,-.18-i*.12],[s*.19,.0-i*.04,-.12-i*.12]],.014,'pelt',7)
 }
 for(let i=0;i<4;i++){const y=.9+i*.14,x=[.215,.29,.335,.32][i];link(head,glow,[-x,y,.115-i*.027],[x,y,.115-i*.027],.008,.008,'glow',5)}
 lozenge(head,glow,[0,.72,.33],[.035,.06,.025],[-.4,0,0],'glow');for(let i=0;i<5;i++){const s=(i-2)*.05;limb(tail,i%2?cloud:cream,[[s*.4,.02,.02],[s,.05,-.16],[s*1.4,-.05,-.34],[s*1.2,.03,-.5]],[.05,.055,.036,.004],'pelt',6,7)}
 return freezeParts(b.root)
}
export const FAR={wyrm,warden,crab,wisp,moth:()=>moth(),moon:()=>moth(true),elk}
