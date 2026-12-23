/** 云冠港 at Christmas: snow on the painted plate, a real tree standing in the
 * frozen fountain, strings of lamps over the square and falling snow. All of
 * it is drawn here; the walking grid is untouched, and when the holiday ends
 * (season.js) the harbour is the old harbour again. */
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {S,U,seedRng} from './core.js'
import {tau,PI,sin,cos,wrap,shade,glowAt,dot,makeCanvas} from './ink.js'

export const GRADE={key:0xc9d6ff,sky:0x9db6ea,earth:0x4a4148,power:1.55}
const TREE=[302,339],TALL=8.1,SIZE=.84
/** Lamps that warm the snow round them: x, y, radius, strength; the last
 * mark says no open flame. */
export const LAMPS=[[302,362,74,.74,1],[317,416,21,.42,1],[242,434,21,.4,1],[436,241,19,.38,1],[476,209,19,.36,1],[389,262,26,.34,1]]
const RED='#ff5a48',WARM='#ffcf7d',GREEN='#7fe08e',BLUE='#8fd0ff'
// Added to the plate shader (terrain.js): snow lies on what snow08 marks, lit
// by the plate's own light, and the whole scene goes to blue dusk but for the
// windows and lamps.
export const winterGLSL=`
 if(yule>.5){
  vec3 lay=texture2D(snow,u).rgb;
  float grain=hash21(floor(m*7.))*.05;
  float relief=(l-lay.b)*1.25;
  float deep=smoothstep(.1,.62,lay.r),thin=smoothstep(.16,.74,lay.g)*.84;
  float fire=smoothstep(.2,.5,albedo.r-albedo.b);
  vec3 white=vec3(1.06,1.08,1.10)*clamp(.80+relief+grain,.34,1.05);
  vec3 dust=vec3(.98,1.,1.03)*clamp(.70+relief*1.7+grain,.2,1.05);
  color=mix(color,dust,thin*(1.-fire));
  color=mix(color,white,deep*(1.-fire*.8));
  float sparkle=step(.9965,hash21(floor(m*3.1)))*max(deep,thin)*(.5+.5*sin(t*2.3+m.x*3.+m.y*5.));
  color*=mix(vec3(.66,.74,.90),vec3(1.12,.98,.86),fire);
  color+=albedo*fire*vec3(.42,.2,.05)+sparkle*vec3(.5,.55,.62);
 }`

const V=(x,y,z)=>new T.Vector3(x,y,z)
const matte=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.86,side:T.DoubleSide,envMapIntensity:.42})
const shiny=new T.MeshStandardMaterial({vertexColors:true,metalness:.7,roughness:.26,envMapIntensity:.9})
const lit=new T.MeshBasicMaterial({vertexColors:true})
/** Collects coloured shapes and merges them into one mesh per material. */
function kit(){
 const bins=new Map()
 return {
  add(shape,c,p,r=[0,0,0],s=[1,1,1],m=matte,top){
   if(shape.index)shape=shape.toNonIndexed()
   shape.deleteAttribute('uv')
   const pos=shape.attributes.position,n=pos.count,data=new Float32Array(3*n),a=new T.Color(c),b=top!=null?new T.Color(top):a,q=new T.Color()
   shape.computeBoundingBox()
   const {min,max}=shape.boundingBox
   for(let i=0;i<n;i++)q.copy(a).lerp(b,(pos.getY(i)-min.y)/(max.y-min.y||1)).toArray(data,i*3)
   shape.setAttribute('color',new T.BufferAttribute(data,3))
   shape.applyMatrix4(new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r,'YXZ')),V(...s)))
   if(!bins.has(m))bins.set(m,[])
   bins.get(m).push(shape)
  },
  done(){
   const g=new T.Group()
   for(const [m,list] of bins){
    const mesh=new T.Mesh(mergeGeometries(list,false),m)
    list.forEach(q=>q.dispose())
    mesh.castShadow=m!==lit;mesh.receiveShadow=m===matte;g.add(mesh)
   }
   return g
  }
 }
}
/** Fir sprigs painted needle by needle: three green, one laden with snow. */
function sprigs(){
 const W=160,H=256,c=makeCanvas(W*4,H),g=c.getContext('2d'),r=seedRng(2412)
 g.lineCap='round'
 for(let k=0;k<4;k++){
  const snowy=k===3,X=W*(k+.5)
  const twig=(x,y,a,len,wide)=>{
   const dx=Math.sin(a),dy=-Math.cos(a)
   g.strokeStyle='#2a1d13';g.lineWidth=2.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx*len,y+dy*len);g.stroke()
   for(let i=0;i<len*.85;i++){
    const f=i/(len*.85),px=x+dx*len*f,py=y+dy*len*f,n=wide*(1.05-.62*f)*(.7+.5*r())
    for(const e of [-1,1]){
     const b=a+e*(.72+.35*r()),v=r()
     g.strokeStyle=v<.24?'#0f3320':v<.56?'#1f5a37':v<.86?'#348050':'#63ab72';g.lineWidth=1.5+r()*.9
     g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.sin(b)*n,py-Math.cos(b)*n);g.stroke()
    }
   }
  }
  for(let i=0;i<6;i++)for(const e of [-1,1]){const f=.06+i*.135;twig(X,H-6-f*(H-24),e*(.78-.05*i),(66-9.2*i)*(.86+.24*r()),19-1.4*i)}
  twig(X,H-4,0,H-34,20)
  // Snow rests along the middle of each sprig, not on its edges.
  if(snowy||k===1)for(let i=0;i<(snowy?210:46);i++){
   const f=.1+.86*r(),w=(1-f)*46+5,x=X+(r()+r()-1)*w,y=H-6-f*(H-26)
   g.fillStyle=['#f4f8ff','#dfe8f7','#c6d3e8'][r()*3|0];g.beginPath();g.ellipse(x,y,2+3.6*r(),1.6+2.2*r(),r()*3,0,tau);g.fill()
  }
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
/** Every bough is a drooping strip of one sprig; all of them are one mesh. */
function foliage(){
 const pos=[],uv=[],col=[],r=seedRng(99),v=V(0,0,0),e=new T.Euler(0,0,0,'YXZ')
 const strip=(y,a,len,wide,drop,pitch,roll,kind,tone)=>{
  e.set(pitch,a,roll,'YXZ')
  const at=(i,s)=>{const f=i/4;v.set(s*wide/2,-drop*f*f-.05*Math.abs(s),len*f).applyEuler(e);return [[v.x,v.y+y,v.z],[(kind+.5+s*.5)/4,f],tone*(.42+.58*f)]}
  for(let i=0;i<4;i++)for(const q of [at(i,-1),at(i,1),at(i+1,-1),at(i,1),at(i+1,1),at(i+1,-1)]){pos.push(...q[0]);uv.push(...q[1]);col.push(q[2],q[2],q[2])}
 }
 const tiers=17
 for(let i=0;i<tiers;i++){
  const f=i/(tiers-1),y=1.25+f*(TALL-1.75),R=2.46*(1-f)**.88+.26,n=Math.round(9+15*(1-f))
  for(let j=0;j<n;j++){
   const a=(j+(i%2)*.5+(r()-.5)*.5)/n*tau,len=R*(.84+.3*r()),kind=r()<.34?3:r()*3|0
   strip(y+r()*.22,a,len,Math.min(1.25,.42+len*.38),.3+.34*(1-f),.1+.14*r(),(r()-.5)*.5,kind,.8+.35*r())
  }
 }
 for(let j=0;j<5;j++)strip(TALL-.75,j*tau/5,.8,.5,-.1,-1.05,0,j%3,1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 // Lit as one round body, so the strips do not flicker between light and dark.
 const n=[];for(let i=0;i<pos.length;i+=3){v.set(pos[i],1.5,pos[i+2]).normalize();n.push(v.x,v.y,v.z)}
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 const map=sprigs(),m=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true,alphaTest:.42,side:T.DoubleSide,roughness:.95,metalness:0,envMapIntensity:.95}))
 m.castShadow=true;m.receiveShadow=true;return m
}
const bulbs=[]
function tree(){
 const k=kit(),r=seedRng(1225)
 k.add(new T.CylinderGeometry(.2,.3,2.2,8),0x2c1c14,[0,1.1,0])
 // A dark core, so nothing shows through between the boughs.
 k.add(new T.ConeGeometry(1.5,TALL-1.5,16,1,true),0x030c07,[0,(TALL+.9)/2,0],[0,0,0],[1,1,1],matte,0x06180f)
 for(let i=0;i<64;i++){
  const f=1-Math.sqrt(i+.5)/8,a=i*2.399,R=(2.3*(1-f)**.9+.2)*(.9+.12*r()),y=1.0+f*(TALL-2.1),c=[0x9c1420,0xb8842a,0x9c1420,0xaab4c8,0xb8842a][i%5]
  k.add(new T.SphereGeometry(.095+.045*r(),14,10),c,[Math.sin(a)*R,y,Math.cos(a)*R],[0,0,0],[1,1,1],shiny)
 }
 // A gold garland winds down from the star.
 const turns=6.4,steps=230,pts=[]
 for(let i=0;i<=steps;i++){
  const f=i/steps,a=f*turns*tau,R=.22+2.12*f**.93
  pts.push(V(Math.sin(a)*R,TALL-.75-f*(TALL-2.15)-.09*Math.abs(Math.sin(f*105)),Math.cos(a)*R))
  if(i%4===2&&Math.cos(a)>-.35)bulbs.push([pts[i].x*1.03,pts[i].y-.02,pts[i].z*1.03,[WARM,RED,WARM,GREEN,WARM,BLUE][(i>>2)%6],r()*tau])
 }
 k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),460,.026,5),0xa8772a,[0,0,0],[0,0,0],[1,1,1],shiny)
 for(const [x,y,z,c] of bulbs)k.add(new T.SphereGeometry(.05,7,5),c,[x,y,z],[0,0,0],[1,1,1],lit)
 // The star: five folded points, both faces.
 const star=[]
 for(let i=0;i<10;i++){
  const p=j=>{const a=j*PI/5,R=j%2?.2:.52;return [Math.sin(a)*R,Math.cos(a)*R,0]}
  for(const z of [.13,-.13])star.push(...p(i),...p(i+1),0,0,z)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(star,3));g.computeVertexNormals()
 k.add(g,0xffc85a,[0,TALL+.06,0],[-.35,0,0],[1,1,1],new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0xfff1bd)
 // A drift over the frozen basin.
 k.add(new T.SphereGeometry(1,22,8,0,tau,0,PI/2),0x9fb2cf,[0,.62,0],[0,0,0],[1.72,.42,1.72],matte,0xdfe8f6)
 const all=k.done();all.add(foliage());return all
}
function presents(){
 const k=kit(),r=seedRng(77)
 const wrap=[[0x861620,0xc79d4a],[0x153f2f,0xb98a35],[0xaaa79f,0x861620],[0x1c335f,0xb4bfd6],[0x8f6620,0x64121b]]
 for(const [x,y,w,h,c] of [[272,353,.62,.5,0],[285,357,.5,.72,1],[297,359,.74,.42,2],[311,360,.52,.6,3],[324,357,.66,.46,4],[336,352,.5,.54,0],[290,360.5,.36,.3,4],[318,361,.34,.3,1],[304,356,.5,.86,0],[262,347,.44,.4,3],[345,346,.42,.38,2]]){
  const a=(r()-.5)*1.1,[box,band]=wrap[c],X=x/U,Z=y/(U*S),d=w*(.8+.3*r())
  const spin=(dx,dz)=>[X+dx*Math.cos(a)+dz*Math.sin(a),Z-dx*Math.sin(a)+dz*Math.cos(a)]
  k.add(new T.BoxGeometry(w,h,d),box,[X,h/2+.12,Z],[0,a,0])
  k.add(new T.BoxGeometry(w*1.05,h*.1,d*1.05),box,[X,h*.97+.12,Z],[0,a,0])
  k.add(new T.BoxGeometry(w*.15,h*1.035,d*1.07),band,[X,h/2+.125,Z],[0,a,0])
  k.add(new T.BoxGeometry(w*1.07,h*1.035,d*.15),band,[X,h/2+.125,Z],[0,a,0])
  for(const s of [-1,1]){const [bx,bz]=spin(s*w*.13,0);k.add(new T.TorusGeometry(w*.13,w*.035,5,12),band,[bx,h+.19,bz],[0,a,s*.6],[1,.8,1])}
 }
 return k.done()
}
/** Two on the wall's lee, where nobody walks. */
function snowman(x,y,s,turn,scarf){
 const k=kit(),snow=0x8fa3c4,top=0xc6d1e2,ball=(R,Y)=>k.add(new T.SphereGeometry(R,18,13),snow,[0,Y,0],[0,0,0],[1,.94,1],matte,top)
 ball(.52,.42);ball(.38,1.04);ball(.28,1.52)
 for(const e of [-1,1]){
  k.add(new T.SphereGeometry(.036,7,5),0x14161c,[e*.1,1.6,.25])
  k.add(new T.CylinderGeometry(.02,.032,.62,5),0x4b3020,[e*.58,1.2,0],[0,0,-e*1.05])
  k.add(new T.CylinderGeometry(.012,.018,.2,4),0x4b3020,[e*.82,1.4,.03],[.4,0,-e*.35])
 }
 k.add(new T.ConeGeometry(.045,.3,7),0xe37a2c,[0,1.52,.38],[PI/2,0,0])
 for(const Y of [.92,1.08,1.22])k.add(new T.SphereGeometry(.034,7,5),0x1a1c22,[0,Y,.37-(Y-1.04)**2])
 k.add(new T.TorusGeometry(.27,.075,7,18),scarf,[0,1.31,0],[PI/2,0,0])
 k.add(new T.BoxGeometry(.14,.44,.06),scarf,[.15,1.1,.35],[-.12,0,.12])
 k.add(new T.CylinderGeometry(.33,.33,.035,16),0x20232c,[0,1.75,0],[0,0,-.1])
 k.add(new T.CylinderGeometry(.2,.21,.32,16),0x20232c,[.02,1.92,0],[0,0,-.1])
 k.add(new T.CylinderGeometry(.214,.216,.07,16),scarf,[.004,1.8,0],[0,0,-.1])
 const g=k.done();g.position.set(x/U,0,y/(U*S));g.rotation.y=turn;g.scale.setScalar(s);return g
}
function cane(x,y,s,turn){
 const k=kit(),pts=[]
 for(let i=0;i<=26;i++){
  const f=i/26,a=Math.max(0,(f-.62)/.38)*PI
  pts.push(V(a?.26-.26*Math.cos(a):0,f<.62?f/.62*1.35:1.35+.26*Math.sin(a),0))
 }
 const curve=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(curve,60,.075,8).toNonIndexed(),q=g.attributes.uv,c=[]
 for(let i=0;i<q.count;i+=3){const w=(q.getX(i)+q.getX(i+1)+q.getX(i+2))/3*17+(q.getY(i)+q.getY(i+1)+q.getY(i+2))/3;c.push((w|0)%2)}
 for(const side of [0,1]){
  const p=[];for(let i=0;i<c.length;i++)if(c[i]===side)for(let j=0;j<9;j++)p.push(g.attributes.position.array[i*9+j])
  const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.computeVertexNormals()
  k.add(h,side?0xa01724:0xd9d8d8,[0,0,0])
 }
 const o=k.done();o.position.set(x/U,0,y/(U*S));o.rotation.set(0,turn,.06);o.scale.setScalar(s);return o
}
// Strings of lamps, by the plate: x0, y0, x1, y1, sag. Over the square they
// hang above people; along the eaves they belong to the houses.
const OVER=[[408,212,574,214,30],[188,262,317,411,22],[317,411,404,389,12],[404,389,474,350,11],[242,430,317,411,13],[408,226,476,204,8],[186,262,242,430,16]]
const EAVES=[[191,148,232,168],[262,176,320,202],[413,127,457,140],[516,136,552,120],[574,228,622,246],[100,260,122,280],[146,229,189,258],[22,317,104,352],[146,229,122,280],[495,96,516,136],[495,96,466,122],[232,168,253,122],[320,202,344,159],[628,28,715,41],[572,101,598,91],[346,81,375,88],[375,88,392,83]]
const WREATHS=[[389,217,6.4],[152,251,5.4],[606,247,4.6],[533,148,4.6],[86,331,0],[40,366,6],[309,212,5],[437,157,4.4]]
const hang=([a,b,c,d,sag=0],f)=>[a+(c-a)*f,b+(d-b)*f+sag*4*f*(1-f)]

export class Yuletide{
 constructor(scene){
  this.root=new T.Group()
  const t=tree();t.position.set(TREE[0]/U,0,TREE[1]/(U*S));t.scale.setScalar(SIZE)
  this.root.add(t,presents(),snowman(420,265,.84,-.5,0xb3222d),snowman(489,352,.84,-.7,0x1f6a4c),snowman(301,425,.76,.5,0x274a86),
   cane(262,357,1,.2),cane(342,355,1,PI-.2),cane(380,276,1.05,.3),cane(405,263,1.05,PI-.3))
  // The tree lights the snow and whoever stands by it.
  this.lamp=new T.PointLight(0xffb765,30,11,1.6);this.lamp.position.set(TREE[0]/U,2.1,TREE[1]/(U*S)+2.7);this.root.add(this.lamp)
  scene.add(this.root)
 }
 dispose(){
  this.root.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose()});this.root.removeFromParent();bulbs.length=0
 }
 /** On the plate, under everyone: eaves, wreaths, the pool of light. */
 floor(d,g){
  const s=d.scale,t=d.reduced?0:d.time
  g.save();g.globalCompositeOperation='lighter'
  const [x,y]=d.screen({x:TREE[0],y:TREE[1]+14})
  g.save();g.translate(x,y);g.scale(1,S);glowAt(g,'#ffb35e',0,0,s*78,.2+.02*sin(t*2.1));g.restore()
  g.restore()
  for(const e of EAVES)this.string(d,g,e,t,3.1,.8,true)
  for(const [X,Y,r] of WREATHS)if(r)this.wreath(d,g,X,Y,r*s,t)
 }
 string(d,g,e,t,gap,size,plain){
  const s=d.scale,len=Math.hypot(e[2]-e[0],e[3]-e[1]),n=Math.round(len/gap),a=d.screen({x:e[0],y:e[1]}),b=d.screen({x:e[2],y:e[3]})
  if(Math.max(a[0],b[0])<-30||Math.min(a[0],b[0])>d.W+30||Math.max(a[1],b[1])+50*s<0||Math.min(a[1],b[1])>d.H+30)return
  if(!plain){
   g.beginPath();g.lineWidth=Math.max(.8,s*.24);g.strokeStyle='#141a24d9'
   for(let i=0;i<=16;i++){const p=hang(e,i/16),q=d.screen({x:p[0],y:p[1]+(d.reduced?0:sin(t*.9+e[0])*1.1*sin(PI*i/16))});g[i?'lineTo':'moveTo'](...q)}
   g.stroke()
  }
  g.save();g.globalCompositeOperation='lighter'
  for(let i=plain?0:1;i<(plain?n+1:n);i++){
   const f=i/n,p=hang(e,f),[X,Y]=d.screen({x:p[0],y:p[1]+(plain?0:.9+(d.reduced?0:sin(t*.9+e[0])*1.1*sin(PI*f)))})
   if(X<-9||Y<-9||X>d.W+9||Y>d.H+9)continue
   const c=plain?'#ffd896':[WARM,RED,WARM,GREEN,WARM,BLUE][i%6],k=.72+.28*sin(t*(1.6+(i%5)*.37)+i*2.4)
   glowAt(g,c,X,Y,s*(plain?2.5:4.6)*size,k*(plain?.6:.72));dot(g,X,Y,s*(plain?.36:.62)*size,shade(plain?'#fff0cf':c,.6+.4*k));if(!plain)dot(g,X,Y,s*.26,'#fff8e4')
  }
  g.restore()
 }
 wreath(d,g,X,Y,r,t){
  const [x,y]=d.screen({x:X,y:Y})
  if(x<-r*2||y<-r*2||x>d.W+r*2||y>d.H+r*2)return
  g.save();g.translate(x,y);g.scale(.86,1)
  for(let i=0;i<34;i++){
   const a=i*2.399,q=r*(.72+.17*sin(i*5.1))
   g.save();g.translate(cos(a)*q,sin(a)*q);g.rotate(a+1.1);g.fillStyle=['#174b32','#22633f','#123b29','#2d7a4d'][i%4]
   g.beginPath();g.ellipse(0,0,r*.31,r*.11,0,0,tau);g.fill();g.restore()
  }
  for(let i=0;i<9;i++){const a=i*tau/9+.3;dot(g,cos(a)*r*.72,sin(a)*r*.72,r*.095,i%3?'#d4283a':'#ffd98d');if(i%3===0)glowAt(g,WARM,cos(a)*r*.72,sin(a)*r*.72,r*.5,.35+.2*sin(t*2+i))}
  g.fillStyle='#c81f2e'
  for(const e of [-1,1]){
   g.beginPath();g.moveTo(0,r*.72);g.quadraticCurveTo(e*r*.55,r*.35,e*r*.5,r*.8);g.quadraticCurveTo(e*r*.3,r*.95,0,r*.72);g.fill()
   g.beginPath();g.moveTo(0,r*.74);g.lineTo(e*r*.34,r*1.36);g.lineTo(e*r*.12,r*1.3);g.fill()
  }
  dot(g,0,r*.73,r*.13,'#8d1420');g.restore()
 }
 /** Over everyone: the strings, the tree's own lamps and its star. */
 air(d,g){
  const s=d.scale,t=d.reduced?0:d.time
  for(const e of OVER)this.string(d,g,e,t,7.4,1)
  const lift=U*Math.sqrt(1-S*S),at=(x,y,z)=>d.screen({x:TREE[0]+x*U*SIZE,y:TREE[1]+z*U*S*SIZE},y*lift*SIZE)
  g.save();g.globalCompositeOperation='lighter'
  for(const [x,y,z,c,o] of bulbs){
   const [X,Y]=at(x,y,z),k=.5+.5*sin(t*1.9+o)
   if(X>-20&&X<d.W+20&&Y>-20&&Y<d.H+20){glowAt(g,c,X,Y,s*(3.6+2.2*k),.42+.5*k);dot(g,X,Y,s*.36,shade('#fff6df',.45+.55*k))}
  }
  const [X,Y]=at(0,TALL+.06,0),k=1+.08*sin(t*2.4)
  glowAt(g,'#ffcf70',X,Y,s*24*k,.6);glowAt(g,'#fff3cf',X,Y,s*9*k,.66)
  for(const a of [0,PI/2]){g.save();g.translate(X,Y);g.rotate(a);const q=g.createLinearGradient(-s*19*k,0,s*19*k,0);q.addColorStop(0,'rgba(255,226,150,0)');q.addColorStop(.5,'rgba(255,240,200,.75)');q.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=q;g.fillRect(-s*19*k,-s*.28,s*38*k,s*.56);g.restore()}
  g.restore()
 }
 /** Snow in three depths; the nearest flakes are large and soft. */
 snow(d,g,view,count){
  const w=d.W,h=d.H,s=d.scale,t=d.reduced?d.time*.4:d.time
  for(let i=0;i<count;i++){
   const q=d.air[i],near=i%19===0,k=near?1.5:.45+q.z*.75
   const x=wrap(q.x*w+sin(t*(.5+q.s*.5)+q.t)*(near?26:13)-view.x*s*k*.92-t*9*k,w+60)-30
   const y=wrap(q.y*h-view.y*s*k*.92+t*(near?74:24+38*q.z),h+60)-30
   const r=near?5.5+4*q.s:.7+1.9*q.z*q.z
   if(near){g.globalAlpha=.3;g.drawImage(flake(),x-r,y-r,r*2,r*2);g.globalAlpha=1}
   else if(r>1.35){g.globalAlpha=.5+.42*q.z;g.drawImage(flake(),x-r*1.5,y-r*1.5,r*3,r*3);g.globalAlpha=1}
   else dot(g,x,y,r,shade('#f3f8ff',.42+.45*q.z))
  }
 }
}
let soft
function flake(){
 if(!soft){
  soft=makeCanvas(32,32);const g=soft.getContext('2d'),r=g.createRadialGradient(16,16,1,16,16,16)
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.42,'rgba(244,249,255,.86)');r.addColorStop(1,'rgba(230,240,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32)
 }
 return soft
}
/** Santa hats for the townsfolk whose heads are free: brim centre, brim width
 * and tilt on the 384 x 576 sheet. */
const HATS={npc1:[187,47,66,-.06],npc2:[195,33,54,.05],npc4:[176,62,104,.03],npc5:[174,50,66,.12],npc7:[208,70,84,.1],npc8:[214,137,66,0]}
export function hatted(art,image){
 const H=HATS[art]
 if(!H||!image)return image
 // Room above the head for the hat; the feet stay where they were.
 const c=makeCanvas(image.width,image.height),g=c.getContext('2d'),k=image.width/384
 g.drawImage(image,0,0);g.scale(k,k);g.translate(H[0],H[1]);g.rotate(H[3]);const w=H[2]/2,up=Math.min(w*1.75,H[1]-2)
 const red=g.createLinearGradient(-w,0,w,0);red.addColorStop(0,'#8e1420');red.addColorStop(.45,'#d92a37');red.addColorStop(1,'#7c0f1b')
 g.fillStyle=red;g.beginPath();g.moveTo(-w*.95,0);g.bezierCurveTo(-w*.9,-up*.75,-w*.1,-up*1.12,w*.55,-up*.8);g.bezierCurveTo(w*1.15,-up*.6,w*1.5,-up*.2,w*1.42,up*.1);g.bezierCurveTo(w*1.25,-up*.12,w*1.02,-up*.32,w*.78,-up*.36);g.quadraticCurveTo(w*.98,-up*.15,w*.95,0);g.closePath();g.fill()
 g.strokeStyle='#5f0a14';g.lineWidth=1.2;g.beginPath();g.moveTo(-w*.1,-up*.62);g.quadraticCurveTo(w*.5,-up*.66,w*.78,-up*.36);g.stroke()
 const puff=(x,y,r)=>{const q=g.createRadialGradient(x-r*.3,y-r*.35,r*.1,x,y,r);q.addColorStop(0,'#ffffff');q.addColorStop(.7,'#e6e9f0');q.addColorStop(1,'#aeb6c6');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
 for(let i=0;i<=9;i++){const f=i/9*2-1;puff(f*w*1.04,w*.17*(1-f*f)*.6+(i%2)*1.2,w*.225)}
 puff(w*1.42,up*.16,w*.27)
 return c
}
