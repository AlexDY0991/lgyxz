/** 荆冠鹿王, after the approved picture: a gaunt forest god in ink green under a
 * white mask, two pines for antlers and a cracked bell hung between them.
 * Bodies here are one smooth skin along a line, toned along their length. */
import * as T from 'three'
import {bone,piece,oval,extrude,lozenge,latheShell,freezeParts,webbing,row} from './models.js'
import {beast} from './beasts.js'
const PI=Math.PI,TAU=2*PI,O=[0,0,0],sin=Math.sin,cos=Math.cos,V=a=>new T.Vector3(...a)
// Thin bronze wires are only a pixel or two wide at normal zoom.
const ring=(b,c,p,r,t,rot=O)=>piece(b,new T.TorusGeometry(r,t,4,12),c,p,rot,[1,1,1],'metal')
const curve=(b,c,pts,w,k,count)=>piece(b,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)),Math.ceil(count*.61),w,4),c,O,O,[1,1,1],k)
const at=(list,u)=>{const x=u*(list.length-1),i=Math.min(list.length-2,x|0),f=x-i,s=f*f*(3-2*f);return list[i]+(list[i+1]-list[i])*s}
const C=h=>new T.Color(h),tone=(list,u)=>{const x=u*(list.length-1),i=Math.min(list.length-2,x|0);return C(list[i]).lerp(C(list[i+1]),x-i)}
/** A body along `path`: half widths `w` and half heights `h` at its points, tones along it,
 * and `under`, the tone of what faces the ground. */
export function loft(b,tones,path,w,h=w,{k='pelt',n=path.length*4,m=12,up=[0,1,0],under=null,amt=.6,twist=0}={}){
 // Preserve the bends and the face while reducing subdivisions on locks.
 n=Math.max(path.length-1,Math.round(n*.64))
 m=m===5?4:m>8?Math.ceil(m*.8):m
 const line=new T.CatmullRomCurve3(path.map(V)),pos=[],uv=[],idx=[],col=[],U=V(up),side=new T.Vector3(),high=new T.Vector3(),t=new T.Vector3()
 for(let i=0;i<=n;i++){
  const u=i/n,p=line.getPoint(u);line.getTangent(u,t);side.crossVectors(U,t).normalize();high.crossVectors(t,side)
  if(twist){side.applyAxisAngle(t,twist*u);high.applyAxisAngle(t,twist*u)}
  const W=at(w,u),H=at(h,u),base=tone(tones,u)
  for(let j=0;j<m;j++){
   const a=j*TAU/m,x=cos(a)*W,y=sin(a)*H
   pos.push(p.x+side.x*x+high.x*y,p.y+side.y*x+high.y*y,p.z+side.z*x+high.z*y);uv.push(j/m,u)
   const c=under===null?base.clone():base.clone().lerp(C(under),amt*Math.max(0,-sin(a)));if(k==='pelt')c.multiplyScalar(m<7?[1.2,.86,.74,.8,1.12][j%5]:1+.3*(((j*7+(i>>1)*3)%5)/5-.4));col.push(c.r,c.g,c.b)
   if(i<n){const q=i*m+j,r=i*m+(j+1)%m;idx.push(q,r,q+m,r,r+m,q+m)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const o=piece(b,g,tones[0],O,O,[1,1,1],k);o.userData.tones=new Float32Array(col);return o
}
/** One long lock, like a brush stroke: narrow root, full middle, fine end. */
const lock=(b,tones,path,w,up=[0,1,0],k='pelt',flat=.34,N=9)=>loft(b,tones,path,[w*.5,w*.86,w*.74,w*.42,.002],[w*.4,w*flat,w*flat,w*.25,.002],{k,up,m:5,n:N})
const GOLD=0x8a6530,PALEGOLD=0xc9a560,JADE=0x9ff5d6,RED=0x5a1a20
/** A cloud scroll in gold, lying on a flank: [y,z] centre, size, which way it turns. */
function scroll(b,s,x,y,z,r,turn=1,w=.012,bend=.0){
 const pts=[];for(let i=0;i<=16;i++){const u=i/16,a=turn*(u*TAU*1.25)+.5,q=r*(1-.82*u);pts.push([s*(x-bend*(q*cos(a))**2*8),y+q*sin(a),z+q*cos(a)])}
 curve(b,GOLD,pts,w,'metal',26)
}
/** A flat pad of pine, as old masters paint it: a lobed dome, dark below, lit
 * on top, with short needles that break its edge. */
function cloud(b,p,r,seed=0){
 const pos=[],col=[],nor=[],uv=[],idx=[],low=C(0x0a130d),mid=C(0x1b2f20),high=C(0x47583a),R=2,M=12
 const add=(x,y,z,n,c)=>{pos.push(x,y,z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);uv.push(0,0)}
 const spot=(t,a)=>{const e=r*t*(.86+.16*sin(3*a+seed)+.09*sin(7*a+seed*2)),bump=.05*sin(5*a+seed+t*6);return [p[0]+cos(a)*e*1.39,p[1]+r*(.16*(1-t*t)+bump*t+.19*cos(a)*t),p[2]+sin(a)*e*.53]}
 const face=(t,a)=>new T.Vector3(cos(a)*t,.95-.5*t,sin(a)*t).normalize()
 add(p[0],p[1]-r*.1,p[2],new T.Vector3(0,-1,0),low)
 for(let i=0;i<=R;i++)for(let j=0;j<M;j++){const t=1-i/R*.8,a=j*TAU/M;add(...spot(t,a),face(t,a),low.clone().lerp(i<2?mid:high,Math.min(1,.1+i*.16)))}
 add(p[0],p[1]+r*.16,p[2],new T.Vector3(0,1,0),mid);const crown=pos.length/3-1
 for(let j=0;j<M;j++){idx.push(0,1+j,1+(j+1)%M);idx.push(1+R*M+j,crown,1+R*M+(j+1)%M);for(let i=0;i<R;i++){const h=1+i*M+j,q=1+i*M+(j+1)%M;idx.push(h,h+M,q,q,h+M,q+M)}}
 for(let i=0;i<11;i++){
  const t=i<6?.95:.1+.78*((i*7)%20)/20,a=i*2.4+seed,o=spot(t,a),n=face(t,a)
  for(let j=0;j<3;j++){const e=a+(j-1)*.55,l=r*(.34+.12*((i+j)%3)),w=r*.042,up=t>.9?.18+.18*(j%2):.43,h=pos.length/3,ux=cos(e),uz=sin(e)
   add(o[0]-uz*w,o[1],o[2]+ux*w,n,mid);add(o[0]+uz*w,o[1],o[2]-ux*w,n,mid);add(o[0]+ux*l,o[1]+up*l,o[2]+uz*l,n,high);idx.push(h,h+1,h+2,h+1,h,h+2)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
 piece(b,g,0x24402a,O,O,[1,1,1],'cloth').userData.tones=new Float32Array(col)
}
/** A broad tress lying on the coat: flat, full through the middle, then gone. */
const tress=(b,tones,path,w,up,N=8)=>loft(b,tones,path,[w*.45,w,w*1.08,w*.86,w*.5,.002],[w*.2,w*.26,w*.24,w*.18,w*.1,.001],{k:'pelt',up,m:5,n:N})
export function stagKing(){
 const b=beast({hip:.78,neck:[.13,.3],spread:.155}),{hips,chest,head,tail}=b
 const ink=0x0e1916,deep=0x16302b,moss=0x2b4b42,ash=0x65766f,silver=0xa3aca3,frost=0xcfd2c6,bark=0x1f1a16,wood=0x40362b,horn=0x9c8c6c
 // One long body: heavy at the shoulder, drawn in behind the ribs.
 loft(chest,[ink,deep,deep,ink,deep,moss,deep],[[0,.0,-.76],[0,.07,-.66],[0,.075,-.42],[0,.04,-.14],[0,.09,.08],[0,.07,.27],[0,.02,.38]],[.02,.165,.19,.165,.235,.2,.03],[.03,.19,.205,.2,.31,.27,.04],{m:16,n:24,under:ink,amt:.7})
 // The neck rises, then bows: he looks down at whoever comes.
 loft(head,[deep,moss,deep,ink],[[0,-.16,-.16],[0,.1,.04],[0,.36,.2],[0,.5,.34]],[.215,.165,.115,.1],[.26,.19,.13,.1],{m:16,n:20,under:ash,amt:.85})
 // The mask, bone white, narrowing to the muzzle.
 loft(head,[0x8b8779,0xcfc9b7,0xe2dccb,0xcdc5b2,0x6f6b60],[[0,.545,.3],[0,.55,.4],[0,.47,.53],[0,.335,.655],[0,.262,.71]],[.07,.112,.093,.058,.028],[.06,.1,.082,.055,.03],{k:'skin',m:16,n:26,under:0x3a4a45,amt:.95})
 loft(head,[0x1a1f1e,0x101413],[[0,.285,.7],[0,.25,.725]],[.036,.02],[.03,.016],{k:'skin',m:8,n:4})
 // The crack down one side, light behind it.
 curve(head,0x1c3b35,[[.05,.655,.42],[.062,.6,.485],[.04,.555,.535],[.056,.49,.585],[.045,.43,.625]],.0055,'cloth',16)
 // Brow crown: a pointed crest between two rising clouds.
 extrude(head,GOLD,[[0,-.2],[.026,-.09],[.062,-.02],[.05,.07],[.02,.1],[0,.2],[-.02,.1],[-.05,.07],[-.062,-.02],[-.026,-.09]],.012,[0,.63,.475],[-.86,0,0],'metal',.008)
 lozenge(head,JADE,[0,.655,.488],[.014,.034,.012],[-.86,0,0],'glow')
 for(const s of [-1,1]){
  // Eyes: narrow slits, no pupils.
  loft(head,[0x0f2a25,0x0f2a25],[[s*.052,.545,.525],[s*.1,.555,.44]],[.03,.016],[.022,.014],{k:'cloth',m:8,n:6});loft(head,[0xe8fff6,JADE,0x4fd0a8],[[s*.06,.547,.535],[s*.085,.555,.5],[s*.113,.572,.44]],[.007,.018,.003],[.006,.013,.003],{k:'glow',m:6,n:8})
  curve(head,GOLD,[[s*.03,.61,.5],[s*.085,.635,.46],[s*.135,.66,.38],[s*.165,.74,.32],[s*.13,.79,.31],[s*.11,.75,.33]],.012,'metal',22)
  curve(head,PALEGOLD,[[s*.02,.57,.53],[s*.07,.6,.49],[s*.12,.605,.41]],.006,'metal',12)
  // Ears lie back.
  loft(head,[moss,deep,ink],[[s*.1,.57,.3],[s*.24,.585,.23],[s*.37,.53,.14]],[.02,.05,.004],[.012,.018,.004],{m:8,n:12})
  // Antlers: two old pines, wide as the clearing.
  const main=[[s*.06,.6,.32],[s*.17,.8,.25],[s*.4,.97,.16],[s*.72,1.04,.11],[s*1.03,1.17,.04],[s*1.24,1.42,-.05],[s*1.3,1.66,-.12]]
  loft(head,[bark,wood,wood,0x63543f,horn],main,[.062,.056,.05,.043,.034,.021,.003],undefined,{k:'leather',m:8,n:26})
  const limb=(p,q,r,e,w)=>loft(head,[wood,0x63543f,horn],[p,q,r,e],[w,w*.8,w*.5,.002],undefined,{k:'leather',m:6,n:11})
  limb(main[1],[s*.1,.98,.2],[s*.16,1.2,.2],[s*.27,1.36,.15],.036)
  limb(main[2],[s*.42,1.2,.13],[s*.52,1.42,.04],[s*.47,1.64,-.03],.036)
  limb(main[3],[s*.77,1.27,.06],[s*.72,1.47,-.02],[s*.83,1.68,-.1],.031)
  limb(main[2],[s*.52,.93,.3],[s*.68,.98,.42],[s*.73,1.13,.5],.028)
  limb(main[3],[s*.9,1.0,.24],[s*1.06,1.05,.33],[s*1.14,1.18,.36],.025)
  limb(main[4],[s*1.18,1.17,.1],[s*1.36,1.22,.12],[s*1.5,1.36,.08],.024)
  limb([s*.48,1.33,.09],[s*.36,1.42,.12],[s*.33,1.55,.1],[s*.37,1.66,.05],.018)
  for(const [x,y,z,r,q] of [[.27,1.36,.15,.13,1],[.47,1.64,-.03,.17,2],[.83,1.68,-.1,.19,3],[.73,1.14,.5,.14,4],[1.14,1.19,.36,.15,5],[1.5,1.37,.08,.18,6],[1.3,1.67,-.12,.2,7],[1.05,1.36,-.02,.13,8],[.37,1.67,.05,.11,9]]){
   cloud(head,[s*x,y,z],r,q*1.7)
   if(q%2===0){
    const tip=[s*(x+.147),y-.08,z+.017]
    limb([s*x,y-.06,z],[s*(x+.04),y-.132,z],[s*(x+.086),y-.126,z],tip,.014)
    cloud(head,tip,r*.69,q*2.2)
   }
  }
  // One vine climbs each; gold keeps the old wood together.
  const pine=new T.CatmullRomCurve3(main.map(V)),vine=[];for(let i=0;i<=30;i++){const u=.06+.78*i/30,p=pine.getPoint(u),a=u*30,r=.058-.026*u;vine.push([p.x+s*r*.3*cos(a),p.y+r*sin(a),p.z+r*cos(a)]);if(i%4===2)loft(head,[0x26352b,0x6d7a58],[[p.x,p.y+r*sin(a),p.z+r*cos(a)],[p.x+s*.02,p.y+(r+.035)*sin(a),p.z+(r+.035)*cos(a)],[p.x+s*.05,p.y+(r+.06)*sin(a),p.z+(r+.06)*cos(a)]],[.009,.006,.001],undefined,{k:'leather',m:5,n:4})}
  curve(head,0x2c4034,vine,.0085,'leather',46)
  for(const u of [.2,.42,.6]){const p=pine.getPoint(u),t=pine.getTangent(u),o=ring(head,GOLD,p.toArray(),.066-.03*u,.011);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),t)}
  // Silk and paper hang where people once tied them.
  const hang=bone(head,s<0?'bellL':'bellR',s*.72,1.0,.12)
  const cord=(x,z,len,c,w)=>loft(hang,c,[[x,0,z],[x+s*.012,-len*.35,z+.01],[x-s*.015,-len*.7,z-.012],[x+s*.02,-len,z+.01]],[w,w,w,w*1.1],[.003,.003,.003,.003],{k:'cloth',m:4,n:12,up:[0,0,1],twist:.5})
  const tassel=(x,z,y)=>{oval(hang,GOLD,[x,y,z],[.017,.02,.017],O,'metal',8);latheShell(hang,RED,[[y-.012,.012],[y-.05,.027],[y-.15,.022],[y-.21,.03]],'cloth',12,.12,.02,x)}
  cord(0,0,.34,[RED,0x70282a,RED],.0065);tassel(s*.02,.0,-.35);cord(s*.13,-.02,.3,[0xb9a67d,0xe5d9b4,0xc7b78e],.02);cord(-s*.17,.04,.42,[0xc7b78e,0xe5d9b4,0xb9a67d],.019);cord(s*.3,-.03,.25,[RED,0x70282a,RED],.0065);tassel(s*.32,-.02,-.26);cord(-s*.3,.05,.22,[RED,0x70282a],.0055)
  const silk=bone(head,s<0?'silkL':'silkR',s*1.236,1.405,-.036)
  const edge=(x,y)=>[s*(.068*sin(8*y)+.081*(x-.5)),y*(-.77+.07*s)+.056*x*y**5,.043*sin(PI*x)-.31*y*y]
  webbing(silk,0x8c2b20,edge,4,9,'sail')
  curve(silk,PALEGOLD,row(t=>edge(.12,t),9),.006,'metal',11)
  // The rope that carries the bell.
  curve(head,RED,[[s*.3,.92,.2],[s*.2,.86,.19],[s*.09,.9,.17],[0,.98,.16]],.009,'cloth',18)
  // Cloud armour on the shoulder over small scales.
  for(let r=0;r<4;r++)for(let i=0;i<5-(r>>1);i++){const z=.2-i*.075-(r%2)*.037,y=.19-r*.068;lozenge(chest,r%2?0x2c5a4d:0x3a6f5e,[s*(.222+.022*sin((y+.12)*5)-.35*(z-.06)**2),y,z],[.014,.042,.04],[0,0,-s*.24],'leather',1)}
  scroll(chest,s,.262,.1,.1,.115,1,.013);scroll(chest,s,.25,.21,-.05,.075,-1,.011);scroll(chest,s,.235,.0,-.09,.07,1,.01)
  curve(chest,GOLD,[[s*.05,.36,.16],[s*.17,.3,.13],[s*.25,.18,.06],[s*.25,.05,-.03],[s*.225,-.06,-.12]],.014,'metal',24)
  // Legs: strong above, dry below, feathered over the hoof.
  for(const l of ['f','b']){
   const id=l+(s<0?'L':'R'),up=b['up'+id],low=b['low'+id],paw=b['paw'+id],f=l==='f',k=low.position.toArray(),q=paw.position.toArray()
   loft(up,[deep,deep,ink],[[s*(f?.01:.0),.1,f?0:.03],[s*.012,-.08,f?.01:.045],[0,-.22,k[2]*.7],k],[f?.09:.1,f?.088:.108,.062,.05],[f?.115:.16,f?.1:.15,.075,.055],{m:12,n:18,up:[0,0,1]})
   loft(low,[ink,ink,0x2b4139],[[0,.02,0],[0,-.1,q[2]*.3],[0,-.22,q[2]*.75],q],[.052,.04,.032,.036],[.056,.042,.034,.038],{m:10,n:14,up:[0,0,1]})
   for(let i=0;i<7;i++){const a=i*TAU/7+.3,x=sin(a),z=cos(a);lock(low,[moss,ash,silver],[[x*.03,-.17,z*.03+q[2]*.6],[x*.065,-.22,z*.065+q[2]*.75],[x*.085,-.29,z*.085+q[2]],[x*.1,-.345,z*.1+q[2]-.02]],.026,[x,.2,z],'pelt',.34,5)}
   for(const e of [-1,1])loft(paw,[0x2a2723,0x14110f],[[e*.02,.03,0],[e*.026,-.02,.02],[e*.024,-.05,.055],[e*.016,-.052,.085]],[.026,.03,.026,.006],[.03,.036,.02,.006],{k:'leather',m:8,n:8})
   if(f)curve(low,GOLD,[[s*.045,-.03,.03],[s*.05,-.08,.0],[s*.03,-.12,.045],[-s*.02,-.09,.05],[-s*.04,-.04,.02]],.007,'metal',16)
  }
  // Mane: broad tresses fall from the neck over the shoulder, dark ones under
  // pale ones, and only their ends lift.
  for(let i=0;i<17;i++){
   const u=i/16,top=i%2,y=.5-.5*u,z=.27-.34*u,r=.1+.085*u,l=.17+.1*sin(i*2.1)+.12*u,lift=.05*sin(i*1.7),o=top?.03:0
   tress(head,top?[ash,silver,frost]:[deep,moss,ash],[[s*.03,y+.1,z-.04],[s*(r+.03+o),y+.07,z-.1],[s*(r+.095+o),y-.1,z-.17],[s*(r+.115+o),y-.27-l*.3,z-.25],[s*(r+.07+o),y-.38-l*.75,z-.37-l*.2],[s*(r+.15+o),y-.42-l+lift,z-.5-l*.6]],top?.05:.062,[s,.45,0])
  }
  // The crest lies along the back instead of standing on it.
  for(let i=0;i<8;i++){
   const x=s*(.018+.02*(i%4)),y=.5-.055*i,z=.24-.05*i
   tress(head,i%2?[deep,moss,ash]:[moss,ash,silver],[[x*.4,y+.07,z],[x,y+.12,z-.12],[x*1.7,y+.05,z-.27],[x*2.4,y-.09,z-.42],[x*3.2,y-.2,z-.57],[x*4.3,y-.27,z-.72]],.05,[s*.3,1,.1])
  }
  // The ruff on his breast: short pale tufts, each row over the next.
  for(let r=4;r>=0;r--)for(let i=0;i<4;i++){
   const a=(i+(r%2?.12:.55))*.4,y=.13-r*.1,q=s*sin(a),c=cos(a),d=.045*((i*3+r*2)%4),w=1-.09*r
   tress(head,r>2?[moss,ash,silver]:[ash,silver,frost],[[q*.12,y+.1,.05+c*.1],[q*.2*w,y+.04,.1+c*.155],[q*.245*w,y-.05,.09+c*.185],[q*.235*w,y-.14-d*.4,.07+c*.19],[q*.2*w,y-.22-d,.05+c*.18],[q*.21*w+s*.02,y-.28-d*1.3,.08+c*.2]],.052,[q,.12,c],6)
  }
  // From the spine the coat parts and hangs over the flanks.
  for(let i=0;i<9;i++){
   const z=.02-i*.085,h=.26-.004*i,l=.05*sin(i*2.6)
   tress(chest,i%3?[deep,moss,ash]:[moss,ash,silver],[[s*.004,h,z+.05],[s*.06,h+.022,z-.02],[s*.145,h-.03,z-.1],[s*.205,h-.13,z-.17],[s*.215,h-.23-l,z-.25],[s*.25,h-.3-l*1.5,z-.36]],.052,[s*.8,1,0],7)
  }
 }
 // The tail pours down and trails behind him; its ends curl.
 for(let i=0;i<15;i++){
  const s=(i-7)/7,l=.2*cos(s*1.4)+.09*(i%3),e=.05*sin(i*2.3),t=i%2
  tress(tail,t?[moss,ash,frost]:[deep,moss,silver],[[s*.04,.06,.1],[s*.08,.07+e*.3,-.06],[s*.14,-.08+e,-.19-l*.2],[s*.17-e,-.33,-.25-l*.5],[s*.24+e,-.52,-.38-l],[s*.42+e*2,-.5+e,-.56-l*1.5]],t?.05:.066,[s*.5,.6,-1],10)
 }
 // Red ropes and small bells round his neck, gold at the breast.
 for(const [y,r,z,c,w] of [[.12,.225,.09,RED,.014],[.055,.24,.06,0x651a21,.011]]){const pts=[];for(let i=0;i<=16;i++){const a=(i/16-.5)*4.4;pts.push([sin(a)*r,y-.12*Math.max(0,cos(a))**2,z+cos(a)*r*1.05])}curve(head,c,pts,w,'cloth',34)}
 extrude(head,GOLD,[[-.16,.06],[-.09,.03],[-.05,.05],[0,.02],[.05,.05],[.09,.03],[.16,.06],[.11,-.03],[.05,-.05],[0,-.15],[-.05,-.05],[-.11,-.03]],.014,[0,-.005,.335],[.1,0,0],'metal',.008);lozenge(head,JADE,[0,-.03,.362],[.016,.034,.014],O,'glow')
 for(const x of [-.15,-.075,.075,.15])latheShell(head,PALEGOLD,[[.0,.006],[-.012,.02],[-.04,.026],[-.055,.034]].map(([h,r])=>[h-.085+.3*Math.abs(x)*.5,r,r,.345-x*x*2.2]),'metal',10,0,0,x)
 const shrine=bone(head,'shrine',0,.98,.16)
 const start=head.children.length
 // The bell itself: old bronze, green at the lip, awake inside.
 latheShell(head,0x6a5a38,[[.985,.02],[.975,.055],[.94,.085],[.86,.098],[.77,.108],[.72,.135],[.7,.142]].map(([h,r])=>[h,r,r,.16]),'metal',24);latheShell(head,0x3f7a66,[[.722,.137],[.7,.146],[.692,.14]].map(([h,r])=>[h,r,r,.16]),'metal',24)
 for(const y of [.925,.83])ring(head,GOLD,[0,y,.16],y>.9?.092:.103,.007,[PI/2,0,0]);for(let i=0;i<8;i++){const a=i*TAU/8;oval(head,PALEGOLD,[sin(a)*.099,.88,.16+cos(a)*.099],[.011,.011,.011],O,'metal',6)}
 ring(head,GOLD,[0,1.0,.16],.026,.009);oval(head,JADE,[0,.705,.16],[.1,.03,.1],O,'glow',14);curve(head,JADE,[[.05,.93,.236],[.075,.87,.226],[.05,.81,.254],[.082,.75,.24]],.0055,'glow',12)
 // Keep all bronze parts together when the chime swings on its cord.
 for(const part of head.children.slice(start)){
  part.position.sub(shrine.position)
  shrine.add(part)
 }
 // Half his strength gone, the light in the bell climbs the wood.
 const wound=bone(head,'wound',0,.6,.32)
 for(const s of [-1,1]){curve(wound,JADE,[[s*.06,.03,.05],[s*.17,.235,-.02],[s*.4,.41,-.11],[s*.72,.485,-.165],[s*1.03,.61,-.24],[s*1.24,.86,-.34]],.0095,'glow',40);curve(wound,JADE,[[s*.4,.41,-.1],[s*.42,.62,-.15],[s*.52,.84,-.24],[s*.47,1.03,-.31]],.007,'glow',18);curve(wound,JADE,[[s*.72,.485,-.16],[s*.77,.69,-.2],[s*.72,.89,-.28]],.006,'glow',14)}
 return freezeParts(b.root)
}
