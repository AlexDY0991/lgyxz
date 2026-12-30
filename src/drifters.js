/** The snow pass and the desert. Only the hands and frame are shared. */
import {bone,piece,oval,ring,link,lozenge,latheShell,webbing,curve,row,freezeParts} from './models.js'
import {walker,brocade,archiveCoat,held,lock,wash} from './beasts.js'
import {BoxGeometry} from 'three'
const PI=Math.PI,flat=[PI/2,0,0],O=[0,0,0],{sin,cos}=Math
const iron=0x293742,old=0x654635,gold=0xbd9053,straw=0xc1a17a,red=0x8e3928,ink=0x18171c
const frost=0xe4e7da,ice=0x94e9fc,fire=0xffb548
const slab=(b,c,p,[w,h,d],r=O,k='leather')=>piece(b,new BoxGeometry(w,h,d),c,p,r,[1,1,1],k)
function frame(cloth,hem,wide=false){
 const b=walker({hip:.835,waist:.14,neck:.47,arm:[.275,.37],reach:[.353,.356],leg:.148})
 archiveCoat(b,cloth,hem,wide)
 for(const side of ['L','R']){
  const leg=b['leg'+side],shoe=b['calf'+side]
  link(leg,cloth,O,[0,-.374,0],.14,.102,'cloth')
  brocade(shoe,[[.026,.112,hem],[-.045,.106,gold],[-.112,.099,hem],[-.42,.08,old]],1,12)
  oval(shoe,ink,[0,-.404,.043],[.104,.076,.173],O,'leather')
 }
 wash(oval(b.head,ink,[0,.128,0],[.174,.222,.173],O,'cloth',12),hem)
 return b
}
function hood(b,color,edge,light){
 brocade(b.head,[[.459,.011,edge,-.162],[.372,.156,color,-.102],[.263,.21,color],[.188,.223,edge],[.162,.224,gold],[.14,.225,color]],1.1,22)
 for(const s of [-1,1]){
  oval(b.head,light,[.056*s,.093,.165],[.034,.011,.009],[0,.32*s,.2*s],'glow',8)
  lock(b.head,edge,color,[[s*.115,.276,.09],[s*.196,.141,.076],[s*.226,-.056,.082],[s*.365,-.254,-.137]],[.096,.079,.107,.012],.94,9,'cloth')
 }
}
function host(){
 const b=frame(0x23444a,0x192431,true),{head,chest,hips}=b
 // An indigo crossover jacket, brass key belt and the counting house apron.
 brocade(hips,[[.18,.198,old],[.02,.312,iron],[-.21,.381,0x265058],[-.311,.4,ink],[-.366,.423,straw],[-.412,.417,old]],.93,32)
 wash(oval(chest,0x183039,[0,.153,0],[.352,.337,.341],O,'cloth',22),0x38736d)
 webbing(hips,0x483431,(u,v)=>[(u-.5)*(.339+.137*v),.151-.791*v+.026*sin(u*8),.327+.049*sin(PI*v)-.091*v*v],8,10)
 for(let i=0;i<4;i++){
  const x=(i-1)*.059-.129,y=.05-.033*i
  ring(hips,gold,[x,.11,.358],.031,.008)
  link(hips,gold,[x,.08,.358],[x,y-.111,.38],.009,.009)
  slab(hips,gold,[x+.016,y-.097,.38],[.042,.026,.019])
 }
 // Crossed lapels with an asymmetric brass clasp. The narrow rectangular
 // cap and long hairpin keep their silhouette from the overhead camera.
 for(const side of [-1,1]){
  const path=[[.15*side,.468,.094],[.131*side,.387,.236],[.018*side,.247,.341],[-.19*side,.065,.323]]
  curve(chest,ink,path,.047,'cloth',15)
  curve(chest,straw,path.map(([x,y,z])=>[x,y,z+.043]),.008,'metal',15)
  lock(head,ink,0x423737,[[side*.132,.226,.068],[side*.173,.126,.107],[side*.145,-.011,.156]],[.034,.046,.003],.73)
 }
 for(let j=0;j<3;j++)link(chest,gold,[.088,.155-j*.061,.352],[.164,.169-j*.061,.322],.009,.016)
 const skin=0xa66444
 wash(oval(head,0x613828,[0,.102,.046],[.159,.189,.165],O,'skin',16),skin)
 oval(head,skin,[0,.077,.197],[.035,.046,.037],O,'skin')
 for(const s of [-1,1]){
  oval(head,ink,[s*.063,.115,.192],[.05,.015,.013],[0,0,s*.16],'skin')
  oval(head,fire,[s*.058,.113,.204],[.021,.008,.007],O,'glow',7)
  lock(head,ink,0x594238,[[s*.017,.133,.207],[s*.069,.16,.193],[s*.133,.168,.151]],[.012,.019,.001],.77)
  lock(head,ink,0x4e3424,[[s*.008,.034,.213],[s*.095,.013,.194],[s*.151,-.035,.221]],[.019,.024,.002],.6)
 }
 lock(head,ink,0x4b382b,[[0,-.016,.162],[.011,-.077,.202],[.065,-.172,.28]],[.065,.05,.003],.57)
 slab(head,ink,[0,.284,-.015],[.39,.186,.361],[.12,0,0],'cloth')
 slab(head,0x234245,[0,.398,-.055],[.297,.109,.277],[.24,0,0],'cloth')
 slab(head,old,[0,.221,.003],[.412,.055,.379],O,'cloth')
 slab(head,gold,[0,.232,.201],[.071,.071,.023],[0,0,.785])
 slab(head,0x489c86,[0,.232,.216],[.045,.045,.012],[0,0,.785])
 link(head,gold,[-.341,.389,0],[.306,.367,0],.014,.009)
 ring(head,gold,[-.349,.39,0],.033,.011)
 for(let i=0;i<4;i++)link(head,red,[-.35,.368,0],[-.364+i*.01,.193,.034],.008,.004,'cloth')
 // Gilt piping and a square seal on top of the cap, visible from above.
 const cap=(x,z)=>[x,.454-.238*z,-.042+z]
 for(const side of [-1,1]){
  const x=side*.128
  link(head,old,cap(x,-.115),cap(x,.115),.009,.008)
  link(head,gold,cap(-.128,side*.115),cap(.128,side*.115),.006,.005)
  curve(head,straw,[cap(0,-.077),cap(.069*side,0),cap(0,.077)],.005,'metal',6)
  // Gold stitch along the shoulder and a worn line of smaller stitches.
  const seam=[[.103*side,.442,.092],[.223*side,.387,.117],[.286*side,.296,.146],[.33*side,.197,.091]]
  curve(chest,old,seam,.016,'cloth',10)
  curve(chest,gold,seam.map(([x,y,z])=>[x,y+.008,z+.008]),.006,'metal',10)
 }
 slab(head,red,cap(0,0),[.069,.014,.069],[.24,.785,0],'cloth')
 ring(head,gold,cap(0,0),.019,.006,[PI/2+.24,0,0])
 const book=bone(b.handL,'ledger',0,0,.132)
 for(const s of [-1,1]){
  const page=bone(book,'folio'+(s<0?'L':'R'))
  slab(page,red,[s*.158,0,0],[.324,.439,.041])
  slab(page,straw,[s*.151,0,.034],[.29,.399,.043],O,'cloth')
  for(let i=0;i<6;i++)slab(page,old,[s*(.04+.039*i),.026,.061],[.007,.267+.054*sin(5*i),.007])
  slab(page,red,[s*.225,-.115,.062],[.056,.057,.008])
 }
 const pen=held(b)
 link(pen,old,[0,-.35,0],[0,.69,0],.033,.054,'leather')
 link(pen,gold,[0,.57,0],[0,.684,0],.058,.057)
 for(let j=0;j<5;j++)ring(pen,j===2?red:gold,[0,.545-j*.023,0],.05,.008,flat)
 for(let j=0;j<3;j++)link(pen,0x976342,[.031*Math.sin(j*2),-.13,.031*Math.cos(j*2)],[.05*Math.sin(j*2),.49,.05*Math.cos(j*2)],.005,.002,'leather')
 lock(pen,straw,ink,[[0,.675,0],[0,.754,0],[.022,.826,0],[.081,.941,0]],[.048,.084,.063,.001],.86,12)
 return freezeParts(b.root)
}
function mute(){
 const b=frame(0x496274,iron),{hips,chest}=b
 hood(b,0x597688,iron,ice)
 brocade(hips,[[.148,.211,iron],[-.236,.287,0x466375],[-.591,.357,iron],[-.679,.381,0x779495],[-.748,.4,iron]],.81)
 // A massive bronze bell with a blocked mouth, bound to his back in ice.
 const bell=bone(chest,'snowBell',0,.287,-.548)
 latheShell(bell,0x405565,[[.779,.03],[.732,.214],[.559,.339],[.062,.448],[-.332,.492],[-.493,.581],[-.551,.594]],'metal',28)
 for(const [y,r] of [[.581,.341],[.465,.375],[-.291,.504],[-.485,.581]])ring(bell,gold,[0,y,0],r,.023,flat)
 for(let j=0;j<18;j++){
  const a=j*PI/9,x=sin(a),z=cos(a)
  wash(oval(bell,0x7e9ca3,[.234*x,.693+.036*sin(j),.234*z],[.124,.107,.127],O,'pelt',8),frost)
  lozenge(bell,j%3?0x748991:ice,[.444*x,.104,.444*z],[.043,.172,.036],[0,a,0],j%3?'metal':'glow')
  link(bell,0xabcfd8,[.552*x,-.517,.552*z],[.582*x,-.682-.14*sin(j),.582*z],.054,.001)
 }
 for(const s of [-1,1]){
  curve(chest,old,[[s*.321,.641,-.54],[s*.265,.48,-.183],[s*.221,.412,.144],[-s*.161,.024,.204]],.038,'leather',14)
  for(let i=0;i<6;i++)lock(chest,iron,frost,[[s*.191,.422,0],[s*.354,.421-i*.041,.074],[s*(.595-.041*i),.588-.111*i,.025]],[.112,.117,.002],.7,7,'metal')
 }
 const staff=held(b)
 link(staff,iron,[0,-.52,0],[0,.839,0],.038,.058)
 ring(staff,gold,[0,.779,0],.206,.033)
 lozenge(staff,ice,[0,.807,0],[.089,.334,.088],O,'glow')
 return freezeParts(b.root)
}
function merchant(full){
 const b=frame(0x443242,ink),{chest,hips}=b
 hood(b,0x503644,ink,fire)
 brocade(hips,[[.164,.198,old],[-.129,.279,0x392335],[-.276,.331,red],[-.309,.337,gold],[-.459,.354,ink]],.86)
 for(let j=0;j<10;j++){
  const a=j*PI/5
  lock(hips,ink,old,[[.2*sin(a),.1,.2*cos(a)],[.322*sin(a),-.236,.322*cos(a)],[.412*sin(a),-.524-.129*cos(4*a),.423*cos(a)]],[.058,.114,.016],.36,6,'sail')
 }
 if(full){
  const rack=bone(chest,'rack',0,0,-.41)
  for(const s of [-1,1])link(rack,old,[s*.32,-.234,0],[s*.593,1.273,0],.041,.024,'leather')
  for(let j=0;j<3;j++){
   const y=.364+j*.412,w=.412+j*.078
   curve(rack,old,[[-w-.13,y+.087,0],[-w,y,0],[0,y-.044,0],[w,y,0],[w+.13,y+.087,0]],.033,'leather',12)
   const bar=bone(rack,'row'+j,0,y,0)
   for(let i=-2;i<=2;i++){
    const x=i*w*.48,l=.12+.053*cos(i*4+j)
    link(bar,gold,[x,-.018,0],[x,-l,0],.007,.007)
    latheShell(bar,(i+j)%2?gold:0x427474,[[-l,.024],[-l-.063,.063],[-l-.154,.093],[-l-.169,.097]].map(([v,r])=>[v,r,r,0,x]),'metal',10)
    lozenge(bar,fire,[x,-l-.182,0],[.022,.041,.022],O,'glow')
   }
  }
 }
 const pole=held(b)
 link(pole,old,[0,-.41,0],[0,.74,0],.024,.036,'leather')
 curve(pole,gold,[[0,.74,0],[.066,.914,0],[.258,.852,0],[.181,.71,0]],.03,'metal',12)
 return freezeParts(b.root)
}
function sands(){
 const b=frame(0x824032,0x362433,true),{hips,chest}=b
 hood(b,0x7a3229,old,fire)
 brocade(hips,[[.142,.217,old],[-.087,.251,red],[-.553,.377,0x792f1c],[-.62,.405,old],[-.711,.428,gold],[-.764,.462,ink]],.94)
 const glass=bone(chest,'glass',0,.581,-.583)
 for(const s of [-1,1]){
  ring(glass,gold,[0,.673*s,0],.358,.041,flat)
  latheShell(glass,0x46666a,[[.631,.312],[.48,.293],[.232,.178],[.042,.038]].map(([y,r])=>[s*y,r]),'metal',22)
  for(let j=0;j<8;j++){
   const a=j*PI/4,x=sin(a),z=cos(a)
   curve(glass,j%2?gold:fire,[[x*.31,s*.62,z*.31],[x*.26,s*.361,z*.26],[x*.039,s*.021,z*.039]],.009,j%2?'metal':'glow',7)
  }
  for(let i=0;i<5;i++){
   const x=s*(.246+i*.077)
   lock(chest,0x844227,gold,[[s*.17,.39,0],[x,.576,-.154],[x*1.51,.826-i*.113,-.341]],[.063,.092,.003],.43,7,'metal')
  }
 }
 for(let j=0;j<4;j++){
  const a=j*PI/2+PI/4,x=.359*cos(a),z=.359*sin(a)
  link(glass,old,[x,-.664,z],[x,.664,z],.032,.032)
 }
 const staff=held(b)
 link(staff,old,[0,-.43,0],[0,.902,0],.029,.047)
 for(const s of [-1,1])lock(staff,old,gold,[[0,.626,0],[s*.17,.807,0],[s*.231,.974,0],[s*.159,1.141,0]],[.029,.071,.061,.003],.52,9,'metal')
 lozenge(staff,fire,[0,.913,0],[.086,.198,.086],O,'glow')
 return freezeParts(b.root)
}
// Open cage ribs leave the trapped hero visible from every azimuth.
function jar(){
 const b=walker({hip:.059,waist:0,neck:0}),dome=b.head
 for(let j=0;j<12;j++){
  const a=j*PI/6,x=sin(a),z=cos(a)
  const edge=[[0,.884],[.275,.738],[.734,.623],[1.262,.538],[1.541,.382],[1.701,.07]]
  curve(dome,j%2?gold:0x528494,edge.map(([y,r])=>[x*r,y,z*r]),.029,'metal',10)
  lozenge(dome,ice,[x*.738,.29,z*.738],[.052,.175,.052],[0,a,0],'glow')
  lock(dome,iron,gold,[[x*.474,1.432,z*.474],[x*.493,1.588,z*.493],[x*.6,1.68,z*.6]],[.019,.062,.002],.67,6,'metal')
 }
 for(const [y,r] of [[0,.881],[.24,.776],[1.25,.549],[1.44,.461]])ring(dome,gold,[0,y,0],r,.037,flat)
 ring(dome,gold,[0,1.814,0],.137,.026)
 lozenge(dome,ice,[0,1.787,0],[.071,.105,.064],O,'glow')
 return freezeParts(b.root)
}
export const WINTER={jar,host,mute,buyer:()=>merchant(true),bare:()=>merchant(false),sands}
