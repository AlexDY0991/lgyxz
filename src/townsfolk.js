/** People of the towns as solid, moving bodies. Every one of them was a flat
 * picture; here limbs, coats, heads and what they carry are built as round
 * parts around bones, and each part takes its paint from the place in the old
 * picture it stands for (public/folk*.webp, made by tools/folk.py). So the
 * face stays the painter's, and the body can breathe, turn, look and walk.
 *
 * All numbers are points of the 384 x 576 picture: x, y down, and z towards
 * whoever looks at it. A tube is a row of rings [x,y,z,half width,depth ratio];
 * `src` says where its paint lies when that is somewhere else. */
import * as T from 'three'
import {cel} from './toon.js'
import {NPC_HEIGHT} from './npcs.js'
const W=768,H=576,GROUND=562,K=NPC_HEIGHT/540,MID=192,IN=.92
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,k)=>a+(b-a)*k
const bell=(d,s)=>Math.exp(-d*d/(2*s*s))
const spline=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
const along=(rows,t)=>{
 const i=Math.min(rows.length-2,Math.floor(t)),f=t-i,at=j=>rows[clamp(j,0,rows.length-1)]
 return rows[i].map((_,n)=>spline(at(i-1)[n],at(i)[n],at(i+1)[n],at(i+2)[n],f))
}
class Body{
 constructor(bones){
  this.names=Object.keys(bones);this.bones=bones;this.p=[];this.uv=[];this.si=[];this.sw=[];this.glow=[];this.ix=[];this.flat=new Set()
 }
 dot(p,u,v,w,glow=0){
  this.p.push(...p);this.uv.push(u/W,1-v/H);this.glow.push(glow)
  const l=(typeof w==='string'?[[w,1]]:Object.entries(w)).filter(a=>a[1]>.001).slice(0,4),sum=l.reduce((a,b)=>a+b[1],0)
  for(let i=0;i<4;i++){this.si.push(l[i]?this.names.indexOf(l[i][0]):0);this.sw.push(l[i]?l[i][1]/sum:0)}
  return this.p.length/3-1
 }
 /** Which bones pull at ring t: names with the ring of each joint between them. */
 pull(chain,t){
  if(typeof chain==='function')return null
  if(typeof chain==='string')return {[chain]:1}
  const out={};let left=1
  for(let i=0;i<chain.length;i+=2){
   const next=chain[i+1],k=next===undefined?0:ease((t-next)/1.1+.5);out[chain[i]]=(out[chain[i]]||0)+left*(1-k);left*=k
  }
  return out
 }
 tube(o){
  const {rings,src=rings,on,n=9,sub=3,layer=0,slit,flat=false,shape,glow,jump}=o,last=rings.length-1,steps=last*sub
  const grid=[[],[],[]];let keep=[1,0,0]
  // Where the paint has to come from another part of the picture, the ring is
  // laid twice: once in the old paint, once in the new.
  const stops=Array.from({length:steps+1},(_,i)=>[i/sub,i/sub])
  if(jump!==undefined){for(const q of stops)if(q[0]>jump&&q[0]<jump+1)q[1]=q[0]<jump+.5?jump:jump+1;stops.splice(stops.findIndex(q=>q[0]>=jump+.5),0,[jump+.5,jump],[jump+.5,jump+1])}
  for(const [t,pt] of stops){
   const back=typeof o.back==='function'?o.back(t):o.back,[x,y,z,w,d=1]=along(rings.map(r=>r.length<5?[...r,1]:r),t),paint=src.map(r=>r.length===3?[r[0],r[1],0,r[2]]:r),[sx,sy,,sw]=along(paint,pt)
   const a=along(rings,Math.max(0,t-.2)),b=along(rings,Math.min(last,t+.2)),T3=flat?[0,1,0]:norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]])
   // Sideways and forward of the ring; carried along where the part points at you.
   let side=norm(cross(T3,[0,0,1]));if(Math.abs(T3[2])>.93)side=keep;if(side[0]*keep[0]+side[1]*keep[1]+side[2]*keep[2]<0)side=side.map(q=>-q);keep=side
   let fore=cross(side,T3);if(fore[2]<0||!flat&&Math.abs(T3[2])>.93&&fore[1]>0)fore=fore.map(q=>-q)
   const s0=along(src,Math.max(0,t-.2)),s1=along(src,Math.min(last,t+.2)),sl=Math.hypot(s1[0]-s0[0],s1[1]-s0[1])||1
   let ax=flat?1:Math.abs((s1[1]-s0[1])/sl),ay=flat?0:-(s1[0]-s0[0])/sl*Math.sign(s1[1]-s0[1]||1);if(!ax&&!ay)ax=1
   const cut=slit&&slit(t,y),half=(from,to,list,behind)=>{
    const row=[]
    for(let j=0;j<=n;j++){
     const q=mix(from,to,j/n),s=Math.sin(q),c=Math.cos(q)*(behind?-1:1),lift=!behind&&shape?shape(x+s*w,y,c):behind&&o.hind?o.hind(x+s*w,y):0
     const px=x+side[0]*s*w+fore[0]*(c*w*d+lift),py=y+side[1]*s*w+fore[1]*(c*w*d+lift),pz=z+side[2]*s*w+fore[2]*(c*w*d+lift)
     let u=sx+ax*s*sw*IN,v=sy+ay*s*sw*IN
     if(behind&&back){u=back.x+s*back.w;v=back.y0===undefined?v:back.waves?mix(back.y0,back.y1,.5-.5*Math.cos(t/last*Math.PI*back.waves)):mix(back.y0,back.y1,t/last)}
     row.push(this.dot([px,py,pz],u+(behind&&back?back.layer??layer:layer)*384,v,this.pull(on,t)||on(px,py,t),glow?glow(t):0))
    }
    list.push(row)
   }
   const edge=Math.PI/2
   if(cut){const l=Math.asin(clamp((cut[0]-x)/w,-1,1)),r=Math.asin(clamp((cut[1]-x)/w,-1,1));half(-edge,l,grid[0]);half(r,edge,grid[1])}else half(-edge,edge,grid[0])
   half(-edge,edge,grid[2],true)
  }
  grid.forEach((g,k)=>this.sew(g,k===2))
  return this
 }
 sew(g,flip){
  for(let i=1;i<g.length;i++)for(let j=1;j<g[i].length;j++){
   const a=g[i-1][j-1],b=g[i-1][j],c=g[i][j],d=g[i][j-1]
   flip?this.ix.push(a,b,c,a,c,d):this.ix.push(a,c,b,a,d,c)
  }
 }
 /** A closed lump: hands, boots, pouches. `box` squares it off. */
 blob({at,r,src,on,layer=0,turn=0,box=1,n=12,m=8}){
  const g=[],c=Math.cos(turn),s=Math.sin(turn),sq=x=>Math.sign(x)*Math.pow(Math.abs(x),1/box)
  for(let i=0;i<=m;i++){
   const row=[],a=Math.PI*i/m
   for(let j=0;j<=n;j++){
    const b=2*Math.PI*j/n,nx=sq(Math.sin(a))*sq(Math.sin(b)),ny=-sq(Math.cos(a)),nz=sq(Math.sin(a))*sq(Math.cos(b)),X=nx*r[0],Z=nz*r[2]
    row.push(this.dot([at[0]+X*c+Z*s,at[1]+ny*r[1],at[2]-X*s+Z*c],src[0]+(nx*.8+nz*s*.2)*src[2]*IN+layer*384,src[1]+ny*src[3]*IN,on))
   }
   g.push(row)
  }
  this.sew(g,false);return this
 }
 /** A hanging cloth: rows of [left x, y, right x, y, z]; `bow` rounds it. */
 cloth({rows,on,bow=8,n=6,layer=0,thick=3,sub=3}){
  for(const f of [0,1]){
   const g=[]
   for(let i=0;i<=(rows.length-1)*sub;i++){
    const t=i/sub,[xl,yl,xr,yr,z]=along(rows,t),row=[]
    for(let j=0;j<=n;j++){const q=j/n,x=mix(xl,xr,q),y=mix(yl,yr,q),e=2*q-1;row.push(this.dot([x,y,z-bow*e*e-f*thick],mix(xl+1.5,xr-1.5,q)+layer*384,y,this.pull(on,t)||on(x,y,t)))}
    g.push(row)
   }
   this.sew(g,!!f)
  }
  return this
 }
 /** A squared block along a direction: hammer heads. */
 block({at,dir,r,src,on}){
  const a=norm(dir),up=norm([-a[1]*a[0],1-a[1]*a[1],-a[1]*a[2]]),c=cross(a,up),axes=[a,up,c]
  for(let f=0;f<3;f++)for(const s of [-1,1]){
   const p=axes[f],q=axes[(f+1)%3],w=axes[(f+2)%3],ids=[]
   for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const at3=[0,1,2].map(n=>at[n]+p[n]*r[f]*s+q[n]*r[(f+1)%3]*i*.94+w[n]*r[(f+2)%3]*j*.94)
    const id=this.dot(at3,src[0]+i*src[2],src[1]+j*src[3],on);this.flat.add(id);ids.push(id)
   }
   s>0?this.ix.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]):this.ix.push(ids[0],ids[2],ids[1],ids[0],ids[3],ids[2])
  }
  return this
 }
 finish(){
  const n=this.p.length/3,pos=new Float32Array(n*3),nor=new Float32Array(n*3)
  for(let i=0;i<n;i++){pos[i*3]=(this.p[i*3]-MID)*K;pos[i*3+1]=(GROUND-this.p[i*3+1])*K;pos[i*3+2]=this.p[i*3+2]*K}
  // Points that share a place share a light, so no part shows where it was sewn.
  const sum=new Map(),key=i=>this.flat.has(i)?'f'+(i>>2):Math.round(pos[i*3]*2e3)+','+Math.round(pos[i*3+1]*2e3)+','+Math.round(pos[i*3+2]*2e3)
  const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3()
  for(let i=0;i<this.ix.length;i+=3){
   const t=this.ix.slice(i,i+3);A.fromArray(pos,t[0]*3);B.fromArray(pos,t[1]*3).sub(A);C.fromArray(pos,t[2]*3).sub(A);B.cross(C)
   for(const j of t){const k=key(j),v=sum.get(k)||sum.set(k,new T.Vector3()).get(k);v.add(B)}
  }
  for(let i=0;i<n;i++)A.copy(sum.get(key(i))||C.set(0,1,0)).normalize().toArray(nor,i*3)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('glow',new T.Float32BufferAttribute(this.glow,1))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.sw,4));g.setIndex(this.ix)
  return g
 }
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)}

const PEOPLE={
 /** 阿芯, the boy who lights the lamps. */
 npcwick:{
  bones:{base:[0,192,562,0],hips:['base',205,290,0],chest:['hips',204,266,0],neck:['chest',204,188,-2],
   armR:['chest',177,208,0],foreR:['armR',162,266,-2],handR:['foreR',144,247,22],armL:['chest',236,208,0],foreL:['armL',256,264,-2],handL:['foreL',257,324,5],
   thighR:['hips',189,300,0],calfR:['thighR',187,424,0],footR:['calfR',185,530,0],thighL:['hips',226,300,0],calfL:['thighL',237,424,0],footL:['calfL',243,530,0],
   skirtR:['hips',180,300,0],skirtL:['hips',230,300,0],tail1:['chest',229,212,22],tail2:['tail1',234,300,28],bell:['hips',210,296,32],pole:['base',144,250,24],lamp:['pole',122,54,24]},
  build(b){
   const coat={x:250,w:9}
   // Legs first, then boots, coat, arms, scarf, head and lamp.
   for(const [s,x,X,lift] of [['R',189,186,14],['L',226,241,0]]){
    const at=(y,w)=>[mix(x,X,ease((y-300)/150)),y+lift*(y-300)/248,0,w]
    b.tube({rings:[at(296,17),at(340,17),at(400,16),at(445,15),at(465,14.5),at(469,18),at(485,17.5),at(491,13),at(512,12),at(534,13.5)],
     src:[[187,392,9],[187,400,9],[187,415,10],[X,446,14],[X,462,13],[X,470,17],[X,483,17],[X+1,492,12],[X+1,512,11.5],[X+1,528,12]],on:['thigh'+s,2.5,'calf'+s,8.4,'foot'+s],n:6,sub:2})
    b.blob({at:s==='R'?[181,545,13]:[245,545,14],r:[14.5,16,28],src:s==='R'?[176,533,20,14]:[244,541,14,16],on:'foot'+s,turn:s==='R'?-.45:.12})
   }
   const open=y=>[mix(186,168,ease((y-292)/148)),mix(186,203,ease((y-292)/148))]
   const swing=(x,y)=>{const k=ease((y-288)/60),l=ease((x-188)/34);return {hips:1-k,skirtR:k*(1-l),skirtL:k*l}}
   b.tube({flat:true,layer:1,n:11,back:t=>t<5.7?coat:{x:222,w:13},rings:[[205,186,-2,9,.8],[206,195,-2,23,.8],[206,205,-1,34,.6],[206,222,0,37,.6],[205,245,0,33,.66],[204,268,0,30,.7],[204,284,0,31,.72],[205,302,-1,37,.72],[206,340,-2,46,.72],[206,380,-3,54,.72],[206,415,-4,60,.72],[205,440,-4,65,.72]],
    on:(x,y)=>y>288?swing(x,y):{chest:ease((284-y)/22),hips:1-ease((284-y)/22)},slit:(t,y)=>y>291?open(y):null})
   b.tube({flat:true,layer:1,back:{x:212,w:5},rings:[[204,275,0,31.5,.73],[204,283,0,33,.74],[204,291,0,33,.74]],on:'hips'})
   b.blob({at:[169,314,20],r:[14,22,9],src:[167,309,13,21],on:'hips',box:2.2,turn:-.5})
   b.blob({at:[212,318,37],r:[9.5,12,9],src:[212,317,9,11],on:'bell'}).blob({at:[216,347,37],r:[6.5,17,5.5],src:[216,347,6,16],on:'bell'})
   b.tube({rings:[[233,203,0,8],[240,212,0,13],[247,236,0,15],[254,260,-1,14.5],[258,284,1,14.5],[258,302,3,16.5],[258,322,4,17],[258,324,4,9]],src:[[236,206,8],[244,215,11],[251,238,12],[256,262,12],[258,284,12.5],[259,304,15],[259,322,16],[258,323,9]],on:['chest',.6,'armL',3.1,'foreL'],n:7})
   b.blob({at:[253,338,6],r:[10,17,9],src:[251,342,9,14],on:'handL'})
   b.tube({rings:[[180,203,0,8],[174,212,0,13],[169,232,-1,14.5],[163,256,-2,14.5],[161,268,1,14]],src:[[236,206,8],[244,215,11],[251,238,12],[256,262,12],[258,284,12]],on:['chest',.6,'armR',3.6,'foreR'],n:7})
   b.tube({rings:[[163,266,-4,12],[159,264,6,14],[153,257,13,16],[148,252,18,16.5],[147,251,19,9]],src:[[256,262,11],[258,280,12],[259,303,15],[259,322,16],[258,323,9]],on:['armR',.3,'foreR'],n:7})
   b.blob({at:[143,246,24],r:[10,12,10],src:[142,245,9,12],on:'handR'})
   b.tube({flat:true,layer:1,back:coat,rings:[[205,198,-2,26,.85],[205,186,-3,28,.85],[206,174,-5,33,.85]],slit:()=>[188,222],on:'chest',sub:2})
   b.tube({flat:true,back:{x:206,w:24,y0:199,y1:214},rings:[[207,184,0,23,.9],[208,189,1,31,.88],[209,198,2,36,.86],[208,208,2,35,.84],[207,217,1,27,.8]],on:'chest'})
   b.cloth({rows:[[218,206,241,206,29],[219,250,243,250,29],[224,290,244,290,33],[232,330,253,330,40],[241,360,272,358,42],[250,384,277,376,42],[254,400,271,396,42]],bow:3,on:['chest',.2,'tail1',2.4,'tail2']})
   // Hair, brow, a small nose; the rest of the face is the painter's.
   b.tube({flat:true,n:14,sub:4,back:{x:202,w:24,y0:112,y1:132,waves:4},rings:[[203,101,-5,4,1],[203,104,-5,20,1.06],[203,113,-5,32,1.06],[203,126,-4,38,1.03],[202,139,-3,39,.98],[202,150,-2,36,.96],[202,160,-1,31,.96],[203,169,0,25,.98],[204,176,1,17,1],[204,182,1,7,1]],
    src:[[203,113,4],[203,114,18],[203,118,30],[203,127,37],[202,139,39],[202,150,36],[202,160,31],[203,169,25],[204,176,17],[204,182,7]],on:'neck',
    shape:(x,y,c)=>3.4*bell(x-204,2.6)*bell(y-160,4.5)-1.6*(bell(x-194,6)+bell(x-215,6))*bell(y-152,5)+3*ease((146-y)/7)*ease(c*2)-1.5*ease((y-146)/8)})
   // Loose hair: broad locks that lie along the skull and lift at the ends.
   const lock=[]
   for(const [a,ring] of [[0,0],[1,1],[2,2]].flatMap(([k,m])=>Array.from({length:[5,8,8][m]},(_,i)=>[(i+.5*(k%2))/[5,8,8][m]*2*Math.PI,m]))){
    const sx=Math.sin(a),cz=Math.cos(a),wild=Math.sin(a*7+ring*3);if(ring===2&&cz>.35)continue
    const [r0,y0,r1,y1,lift]=[[4,102,30,109,2],[24,106,40,132,1.2],[37,124,39,160,1]][ring]
    lock.push([203+sx*r0,y0,-6+cz*r0,203+sx*(r1+2+wild*2.5),y1+wild*4,-6+cz*(r1+2+wild*1.5)*(cz>0?.93:1.02),lift+wild,ring===2?10.5:11.5])
   }
   for(const [x,y,z,X,Y,Z,l,w] of lock)b.tube({rings:[[x,y,z,2,.5],[mix(x,X,.35)+(X-203)*.05,mix(y,Y,.3)-l,mix(z,Z,.35)+(Z+6)*.05,w,.42],[mix(x,X,.75)+(X-203)*.06,mix(y,Y,.72)-l*.5,mix(z,Z,.75)+(Z+6)*.06,w*.8,.42],[X,Y,Z,.5,.5]],
    src:[[200,112,14],[200,117,14],[202,124,14],[204,132,8]],on:'neck',n:4,sub:2})
   b.tube({rings:[[140,74,24,4],[142,200,24,4],[145,340,24,4],[146,350,24,5.5],[148,520,24,4.5],[148,528,24,6],[148,556,24,6]],on:'pole',n:5,sub:2})
   b.tube({rings:[[140,78,24,3.4],[139,48,24,2.8],[130,28,24,2.8],[119,34,24,2.8],[121,46,24,2.4]],src:[[139,74,3],[139,48,2],[130,29,2],[120,34,2],[121,44,2]],on:'pole',n:4,sub:4})
   b.tube({flat:true,rings:[[122,48,24,2],[122,72,24,2.5],[122,79,24,8],[122,92,24,17],[122,98,24,17],[122,101,24,12],[122,108,24,13.5],[122,124,24,15],[122,140,24,13],[122,145,24,11],[122,152,24,17],[122,161,24,18],[122,162,24,3]],on:'lamp',n:8,sub:2,glow:t=>t>5.4&&t<8.4?1.2:0})
  },
  // Small, and looking up at everybody.
  tilt:-.34,lamp:['lamp',122,122,24]
 },
 /** 老铁, the smith, with his hammer across the shoulder. */
 npc1:{
  tone:.95,head:1.2,
  bones:{base:[0,192,562,0],hips:['base',197,290,0],chest:['hips',197,268,0],neck:['chest',199,108,-3],
   armR:['chest',146,130,0],foreR:['armR',96,206,6],handR:['foreR',106,144,25],hammer:['handR',113,125,17],armL:['chest',274,128,0],foreL:['armL',301,242,2],handL:['foreL',281,306,7],
   thighR:['hips',166,300,0],calfR:['thighR',160,430,0],footR:['calfR',157,528,0],thighL:['hips',230,300,0],calfL:['thighL',261,430,0],footL:['calfL',267,528,0],
   apron1:['hips',184,282,44],apron2:['apron1',184,356,50],tongs:['hips',238,272,38]},
  build(b){
   b.tube({rings:[[172,288,-2,28],[166,340,-1,33],[161,395,0,31],[160,430,0,27],[160,468,0,24],[159,505,0,22],[157,534,0,21]],src:[[262,340,18],[264,360,19],[264,395,22],[162,446,18],[164,464,18],[164,482,19],[160,495,19]],jump:2,layer:1,on:['thighR',2.8,'calfR',5.4,'footR']})
   b.tube({rings:[[226,288,-2,30],[244,340,-1,35],[256,392,0,32],[262,430,0,27],[266,468,0,23],[267,500,0,20.5],[267,532,0,21]],src:[[262,340,18],[264,360,19],[260,392,26],[264,430,23],[267,468,20],[267,500,19],[268,524,20]],layer:1,on:['thighL',2.8,'calfL',5.4,'footL']})
   b.blob({at:[147,541,12],r:[22,21,40],src:[143,500,36,16],on:'footR',turn:-.75}).blob({at:[268,540,15],r:[22,22,40],src:[268,534,22,26],on:'footL',turn:.12})
   const leather={x:252,w:7,y0:300,y1:300}
   b.tube({flat:true,layer:1,n:11,back:{x:274,w:13,y0:118,y1:232},rings:[[200,100,-5,15,.9],[200,106,-5,32,.75],[201,113,-5,54,.56],[201,126,-4,69,.5],[200,158,0,70,.57],[199,200,2,65,.67],[198,235,3,63,.74],[197,262,3,62,.74]],on:(x,y)=>({chest:ease((290-y)/40),hips:1-ease((290-y)/40)}),
    shape:(x,y,c)=>5*c*bell(y-150,22)*(bell(x-172,20)+bell(x-230,20))})
   b.tube({flat:true,layer:1,n:11,back:{x:268,w:10,y0:345,y1:400},rings:[[197,258,3,62.5,.74],[197,268,3,62.5,.75],[198,290,2,63,.74],[199,306,0,62,.7],[200,322,-2,50,.6],[200,328,-2,12,.6]],on:'hips'})
   b.tube({flat:true,layer:1,back:{x:215,w:14,y0:268,y1:284},rings:[[197,254,3,64,.76],[197,262,3,66,.77],[197,276,3,66,.77],[197,284,3,64,.76]],src:[[197,257,62],[197,264,62],[197,276,62],[197,283,62]],on:'hips',sub:2})
   for(const s of [-1,1])b.tube({rings:[[200+s*42,104,-14,6,.4],[200+s*30,125,-38,6.5,.4],[200-s*4,190,-46,6.5,.4],[200-s*28,258,-46,6.5,.4]],src:[[236,110,5],[236,125,5],[234,140,5],[150,260,5]],on:'chest',n:4})
   b.blob({at:[132,283,20],r:[17,30,14],src:[130,284,14,29],on:'hips',box:1.9,turn:-.6})
   for(const [x,X,u] of [[233,239,229],[241,254,239]])b.tube({rings:[[x,264,48,3.2],[(x+246)/2,300,49,3.4],[246,336,49,4]],src:[[244,331,3],[244,334,3],[244,337,3]],on:'tongs',n:4,sub:2}).tube({rings:[[246,332,49,4],[mix(246,X,.8),350,49,3.4],[X,416,46,2.6]],src:[[244,331,3],[244,334,3],[244,337,3]],on:'tongs',n:4,sub:2})
   b.cloth({layer:1,n:9,rows:[[141,270,227,274,50],[139,305,228,305,51],[138,350,227,350,54],[136,395,227,400,57],[136,411,226,438,58]],bow:19,on:['hips',.3,'apron1',2,'apron2']})
   b.tube({rings:[[244,122,-4,12],[264,124,-2,24],[285,148,0,29],[300,190,0,28.5],[304,222,1,29],[303,246,2,28],[302,250,2,21]],src:[[268,116,12],[278,126,17],[288,152,23],[297,190,25],[298,222,26],[297,243,25],[297,250,18]],on:['chest',.7,'armL',4.8,'foreL']})
   b.tube({rings:[[302,240,2,20],[298,266,3,21],[290,285,5,18.5],[285,296,6,19],[281,310,7,18],[279,316,8,13]],src:[[297,252,18],[293,268,18],[288,284,16],[284,294,17],[280,306,17],[277,316,14]],on:['armL',.2,'foreL',4,'handL']})
   b.blob({at:[273,333,10],r:[18,27,14],src:[272,333,17,24],on:'handL',turn:.3})
   b.tube({rings:[[164,122,-4,12],[148,124,-2,24],[127,152,2,28],[108,182,4,27.5],[98,200,6,25],[94,206,6,16]],src:[[268,116,12],[278,126,17],[288,152,23],[297,190,25],[298,222,26],[297,240,22]],on:['chest',.7,'armR',3.8,'foreR']})
   b.tube({rings:[[95,210,2,12],[95,206,8,20],[96,192,17,20.5],[98,176,22,20],[100,160,25,19.5],[104,148,25,16],[107,140,25,13]],src:[[98,208,14],[98,202,17],[97,192,17],[98,178,17],[99,162,17],[102,150,15],[106,142,13]],on:['armR',.4,'foreR',5,'handR']})
   b.blob({at:[113,125,18],r:[22,18,17],src:[113,124,20,16],on:'handR'})
   b.tube({flat:true,rings:[[200,122,2,24,.8],[200,108,0,20,.95],[200,90,0,19,.95]],src:[[198,124,16],[198,118,14],[198,116,12]],on:['chest',1,'neck'],sub:2})
   for(const s of [-1,1])b.cloth({rows:s<0?[[168,112,180,96,8],[176,122,186,106,22]]:[[226,98,240,96,6],[222,116,238,122,24]],bow:1,n:3,on:'chest'})
   b.tube({flat:true,n:14,sub:4,back:{x:200,w:17,y0:19,y1:28,waves:6},rings:[[198,14,-6,4,1],[198,17,-6,17,1.05],[198,26,-5,25,1.08],[198,40,-4,28,1.08],[198,55,-3,28.5,1.05],[198,70,-1,27.5,1.03],[198,82,1,25,1.04],[199,94,3,21,1.08],[200,105,5,14,1.1],[200,112,4,5,1]],
    src:[[198,24,4],[198,25,14],[198,30,23],[198,41,27],[198,55,28.5],[198,70,27.5],[198,82,25],[199,94,21],[200,105,14],[200,112,5]],on:'neck',hind:(x,y)=>1.3*Math.sin(x*.9)*Math.sin(y*.8)*(y<92?1:0),
    shape:(x,y,c)=>4.6*bell(x-200,3.4)*bell(y-71,6)-2*(bell(x-186,6)+bell(x-211,6))*bell(y-62,4)+1.8*bell(y-54,4)+3*bell(y-94,9)*ease(c*2)})
   for(const [x,s] of [[169,-1],[227,1]])b.blob({at:[x,65,-4],r:[4,10,6],src:[x+s*-1,66,3,9],on:'neck',n:8,m:6})
   // Close grey curls over the crown and down the back of the head.
   for(let i=0;i<46;i++){
    const h=1-i/45*1.05,a=i*2.4,q=Math.sqrt(Math.max(0,1-h*h)),sx=Math.sin(a)*q,cz=Math.cos(a)*q;if(cz>.2&&h<.62||h<-.02&&cz>-.3)continue
    b.blob({at:[198+sx*27,43-h*28+(cz<0?-cz*8:0),-5+cz*29],r:[6.6,5.4,6.6],src:[194+5*Math.sin(i*5),25+3*Math.cos(i*3),7,5],on:'neck',n:6,m:4,turn:i})
   }
   const hand=[113,125,17],far=[256,84,-78],dir=far.map((v,i)=>v-hand[i]),at=k=>hand.map((v,i)=>v+dir[i]*k)
   b.tube({rings:[-.36,-.33,0,.5,.93].map((k,i)=>[...at(k),i?7.4:2]),src:[[64,152,8],[68,150,8],[112,128,7],[150,106,7],[170,95,7]],on:'hammer',n:6,sub:2})
   b.block({at:far,dir,r:[18,29,18],src:[262,62,10,20],on:'hammer'})
  }
 }
}
let warm
function halo(){
 if(warm)return warm
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),a=g.createRadialGradient(32,32,1,32,32,31)
 a.addColorStop(0,'rgba(255,196,110,.6)');a.addColorStop(.25,'rgba(255,150,60,.2)');a.addColorStop(1,'rgba(255,130,40,0)');g.fillStyle=a;g.fillRect(0,0,64,64)
 return warm=new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,transparent:true,depthWrite:false})
}
export const solid=art=>!!PEOPLE[art]
const built=new Map(),skins=new Map()
function prepare(art){
 if(!built.has(art)){const p=PEOPLE[art],b=new Body(p.bones);p.build(b);built.set(art,b.finish())}
 return built.get(art)
}
function skin(art,link){
 if(!skins.has(art)){
  const q={};q.ready=new Promise(done=>{q.map=new T.TextureLoader().load(link('folk'+art.slice(3)),done,undefined,()=>{q.lost=true;skins.delete(art);done(null)})})
  q.map.colorSpace=T.SRGBColorSpace;q.map.anisotropy=8;skins.set(art,q)
 }
 return skins.get(art)
}
export const askSkin=(art,link)=>skin(art,link).ready
/** One person. `pose(dt,t,{yaw,moving,pace,look})`: yaw where the body faces,
 * look where the eyes would like to be (both around the upright, 0 = at you). */
export function makeFolk(art,link){
 const p=PEOPLE[art],geometry=prepare(art),bones={},list=[],rest={}
 for(const [name,at] of Object.entries(p.bones)){
  const b=new T.Bone(),[parent,x,y,z]=at,up=parent&&p.bones[parent].slice(1);b.name=name
  b.position.set((x-(up?up[0]:MID))*K,((up?up[1]:GROUND)-y)*K,(z-(up?up[2]:0))*K);if(parent)bones[parent].add(b)
  bones[name]=b;list.push(b);rest[name]=b.position.clone()
 }
 const material=new T.MeshStandardMaterial({map:skin(art,link).map,roughness:.86,metalness:0,side:T.DoubleSide})
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute float glow;varying float vGlow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGlow=glow;')
  s.fragmentShader='varying float vGlow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,.78,.36)*vGlow;')
  cel(s)
  // The paint already has its light and shade in it: full sun must not bleach
  // it, and night must not grey it.
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{
   vec3 W=vec3(.3,.59,.11);float P=max(.02,dot(diffuseColor.rgb,W)),L=dot(max(outgoingLight-totalEmissiveRadiance,vec3(0.)),W)/P;
   float k=L<1.?L:1.+.34*(1.-exp(-(L-1.)*1.4));vec3 kept=diffuseColor.rgb*k;
   kept=mix(vec3(dot(kept,W)),kept,1.12);
   outgoingLight=mix(outgoingLight*k/max(L,.01),kept,.6)+totalEmissiveRadiance*.8;
  }
  #include <opaque_fragment>`)
 }
 material.customProgramCacheKey=()=>'townsfolk'
 const mesh=new T.SkinnedMesh(geometry,material),space=new T.Group()
 mesh.add(bones.base);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(list));mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;space.add(mesh)
 bones.neck.scale.setScalar(p.head||1.12)
 if(p.lamp){
  // The warm air round a lamp that is carried about.
  const [on,x,y,z]=p.lamp,at=p.bones[on],glow=new T.Sprite(halo());glow.position.set((x-at[1])*K,(at[2]-y)*K,(z-at[3])*K);glow.scale.setScalar(.95);glow.renderOrder=3;bones[on].add(glow);space.halo=glow
 }
 let yaw=null,head=0,stride=0,go=0,own=Math.random()*9
 const turn=(n,x=0,y=0,z=0)=>bones[n]?.rotation.set(x,y,z)
 const pose=(dt,t,{yaw:want=0,moving=false,pace=62,look=null}={})=>{
  t+=own;const near=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
  if(yaw===null)yaw=want;yaw+=near(yaw,want)*(1-Math.exp(-dt*(moving?9:3.2)))
  go+=((moving?1:0)-go)*(1-Math.exp(-dt*8));stride+=dt*pace*.145*(moving?1:.4)
  const eyes=look===null?.22*Math.sin(t*.31)*Math.max(0,Math.sin(t*.17)):clamp(near(yaw,look),-.85,.85)
  head+=(eyes-head)*(1-Math.exp(-dt*4))
  const breath=Math.sin(t*1.75),sway=Math.sin(t*.62)*(1-go),s=Math.sin(stride),c=Math.cos(stride)
  space.rotation.y=yaw
  bones.hips.position.copy(rest.hips);bones.hips.position.y+=.022*Math.abs(c)*go-.012*go;bones.hips.position.x+=.014*sway
  turn('hips',.03*go,.07*s*go,.012*sway);turn('chest',.045*go+.012*breath,-.12*s*go+.03*Math.sin(t*.47)*(1-go),-.02*sway)
  turn('neck',(p.tilt??-.24)-.03*go-.014*breath+.03*Math.sin(t*.53),head*.72,.035*Math.sin(t*.39)*(1-go));bones.chest.rotation.y+=head*.2
  for(const [k,d] of [['R',1],['L',-1]]){
   const q=d*s,lift=Math.max(0,d*c)
   turn('thigh'+k,-.42*q*go,0,-.014*sway);turn('calf'+k,(.14+.62*lift)*go,0,0);turn('foot'+k,(.36*q-.3*lift)*go,0,0)
   turn('skirt'+k,Math.min(.1,-.34*q)*go+.012*breath,0,-d*(.03*go+.006*breath))
  }
  p.act?p.act({turn,bones,rest,t,go,s,c,breath,sway,dt}):0
 }
 return {skin:skin(art,link),tone:p.tone||1,space,mesh,material,bones,pose,height:NPC_HEIGHT,dispose(){material.dispose()}}
}
/** What each does with their hands, on top of standing and walking. */
PEOPLE.npcwick.act=({turn,bones,rest,t,go,s,breath})=>{
 turn('armL',.42*s*go+.03*breath,0,.03+.02*breath);turn('foreL',-.3*go-.06,0,0)
 // The free end of the scarf and the little bell are always a beat behind.
 turn('tail1',.05*Math.sin(t*1.3)+.22*go+.1*s*go,0,.05*Math.sin(t*.9));turn('tail2',.09*Math.sin(t*1.3-.8)+.2*go,0,.07*Math.sin(t*.9-.7))
 turn('bell',.08*Math.sin(t*2.1)+.35*Math.sin(t*9)*go,0,.07*Math.sin(t*1.7)+.2*s*go)
 bones.pole.position.copy(rest.pole);bones.pole.position.y+=go*(.05+.03*Math.abs(s));turn('pole',.05*s*go,0,.012*Math.sin(t*.62))
 turn('armR',-.07*go-.04*s*go,0,0);turn('foreR',-.05*go,0,.012*breath)
 turn('lamp',.07*Math.sin(t*1.45)+.2*s*go,0,.09*Math.sin(t*1.1)+.1*s*go)
}
PEOPLE.npc1.act=({turn,t,go,s,breath})=>{
 turn('armL',.4*s*go,0,.02+.014*breath);turn('foreL',-.22*go-.05,0,0)
 turn('apron1',.02*breath-.16*Math.abs(s)*go,0,.02*Math.sin(t*.8));turn('apron2',.03*Math.sin(t*1.2)+.1*go,0,0);turn('tongs',.05*Math.sin(t*1.6)-.2*Math.abs(s)*go,0,.05*Math.sin(t*1.3))
 // Every few breaths he bounces the hammer on his shoulder.
 const k=(t%7.5)/7.5,hop=k<.16?Math.sin(k/.16*Math.PI*2)*(1-k/.16):0
 turn('armR',-.05*hop,0,.012*breath);turn('foreR',.03*breath,0,-.02*breath);turn('hammer',.02*Math.sin(t*.9),0,.13*Math.max(0,hop)+.015*breath)
}
