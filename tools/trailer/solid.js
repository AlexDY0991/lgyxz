/** Things built in three dimensions: the bronze bell and the golden title. */
import {T,NOISE,rnd,AR,px,sm,lerp} from './engine.js'
import glyphs from './title.json'
/** A dark studio with a few bright cards: what polished metal looks at. */
export const studio=(e,list,base=0x050507)=>{
 const s=new T.Scene();s.background=new T.Color(base)
 for(const [x,y,z,w,h,c,k] of list){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 const g=new T.PMREMGenerator(e.r),t=g.fromScene(s,.03).texture;g.dispose();return t
}
export class Bell{
 open(e){
  if(this.scene)return
  const s=this.scene=new T.Scene();s.environment=studio(e,[[0,9,-6,8,5,'#9fc4ff',9],[-9,3,4,1.6,10,'#ffb066',4],[9,2,3,1.6,10,'#5f88d8',5],[0,-8,2,12,3,'#ff7a30',.9]]);s.environmentIntensity=.75
  const p=[[0,2.62],[.30,2.60],[.62,2.50],[.86,2.30],[.97,2.02],[1.02,1.6],[1.07,1.1],[1.14,.6],[1.25,.15],[1.42,-.25],[1.66,-.58],[1.86,-.78],[1.93,-.88],[1.90,-.96],[1.80,-.97],[1.62,-.80],[1.36,-.42],[1.18,.1],[1.05,.7],[.9,1.8],[.4,2.35],[0,2.4]]
  const curve=new T.CatmullRomCurve3(p.map(([x,y])=>new T.Vector3(x,y,0)),false,'centripetal'),g=new T.LatheGeometry(curve.getPoints(220).map(v=>new T.Vector2(Math.max(0,v.x),v.y)),192)
  // Bands, studs and cloud scrolls, cast in relief.
  const c=document.createElement('canvas');c.width=4096;c.height=2048;const q=c.getContext('2d');q.fillStyle='#777';q.fillRect(0,0,4096,2048)
  const Y=v=>2048*v,band=(a,b,k='#fff')=>{q.fillStyle=k;q.fillRect(0,Y(a),4096,Y(b-a))}
  const im=q.createImageData(1,1)
  for(const v of [.125,.14,.215,.225,.385,.395,.475,.49,.505])band(v,v+.006)
  for(let i=0;i<48;i++){const x=(i+.5)*4096/48;q.fillStyle='#fff';q.beginPath();q.arc(x,Y(.178),20,0,7);q.fill();q.fillStyle='#ccc';q.beginPath();q.arc(x,Y(.437),13,0,7);q.fill()}
  q.strokeStyle='#eee';q.lineWidth=7;for(let i=0;i<32;i++){const x=i*128;for(let j=0;j<2;j++){q.beginPath();for(let a=0;a<14;a+=.2){const r=2+a*2.6;q[a?'lineTo':'moveTo'](x+64+(j?-1:1)*(r*Math.cos(a)+18),Y(.452+.0)+r*.62*Math.sin(a)*(j?-1:1))}q.stroke()}}
  q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font='250px Brush';for(let i=0;i<4;i++)[...'第十三声'].forEach((ch,j)=>{q.save();q.translate(i*1024+140+j*248,Y(.305));q.fillText(ch,0,0);q.restore()})
  for(let i=0;i<9000;i++){q.fillStyle=`rgba(${rnd(i,4)>.5?'255,255,255':'0,0,0'},.022)`;const r=3+rnd(i,3)*16;q.beginPath();q.arc(rnd(i)*4096,rnd(i,1)*2048,r,0,7);q.fill()}
  const b=new T.CanvasTexture(c);b.flipY=false;b.wrapS=T.RepeatWrapping;b.anisotropy=8
  const m=new T.MeshStandardMaterial({color:0xa8753e,metalness:1,roughness:.36,bumpMap:b,bumpScale:5,side:T.DoubleSide})
  this.hang=new T.Group();this.mesh=new T.Mesh(g,m);this.hang.add(this.mesh)
  const ring=new T.Mesh(new T.TorusGeometry(.26,.085,18,40),m);ring.position.y=2.80;this.hang.add(ring)
  const beam=new T.Mesh(new T.BoxGeometry(14,.55,.7),new T.MeshStandardMaterial({color:0x2a1c12,metalness:0,roughness:.85}));beam.position.y=3.32;s.add(beam)
  this.clap=new T.Group();const rod=new T.Mesh(new T.CylinderGeometry(.05,.07,2.9,12),m),ball=new T.Mesh(new T.SphereGeometry(.30,32,24),m);rod.position.y=-1.45;ball.position.y=-3.0;this.clap.add(rod,ball);this.clap.position.y=2.3;this.hang.add(this.clap)
  this.mesh.position.y=0;this.pivot=new T.Group();this.pivot.position.y=3.0;this.hang.position.y=-3.0;this.pivot.add(this.hang);s.add(this.pivot)
  this.key=new T.SpotLight(0xffc68a,0,0,.6,.7,0);this.key.position.set(-5,4,6);s.add(this.key,this.key.target)
  this.back=new T.DirectionalLight(0x8fb6ff,3);this.back.position.set(1,5,-5);s.add(this.back)
  this.cam=new T.PerspectiveCamera(30,AR,.1,60)
 }
}
/** Four brush characters cast in gold, each its own body so they can land one by one. */
export class Title{
 open(e){
  if(this.scene)return
  const s=this.scene=new T.Scene();this.env=studio(e,[[0,8,3,16,3,'#ffe2ae',10],[-10,1,5,2,9,'#ffb45c',7],[10,2,4,2,9,'#8fb4ff',4.5],[0,-7,5,16,2,'#ff7a26',3.5],[0,3.6,9,16,3.2,'#ffd9a0',1.5],[0,-1.2,10,16,2,'#c9742c',.55],[-3,1,10,1.2,8,'#fff1d0',3]]);s.environment=this.env
  const face=new T.MeshStandardMaterial({color:0xffc566,metalness:1,roughness:.25}),side=new T.MeshStandardMaterial({color:0x9a4a14,metalness:1,roughness:.38})
  this.face=face;this.glow={value:0};this.sweep={value:-9}
  for(const m of [face,side])m.onBeforeCompile=sh=>{
   sh.uniforms.glow=this.glow;sh.uniforms.sweep=this.sweep
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;')
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wp;uniform float glow,sweep;'+NOISE)
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n{float a=fbm(wp.xy*5.),b=fbm(wp.xy*5.+vec2(.05,0.)),c2=fbm(wp.xy*5.+vec2(0.,.05));normal=normalize(normal+vec3(a-b,a-c2,0.)*1.7);}')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat hh=fbm(wp.xy*2.+3.);totalEmissiveRadiance+=vec3(3.4,1.25,.25)*glow*(.35+1.6*hh);totalEmissiveRadiance+=vec3(2.6,1.9,1.)*exp(-pow((wp.x+wp.y*.45-sweep)*2.4,2.))*.5;')}
  this.ch=[];const gap=1.04;[...'龙哥传说'].forEach((c,i)=>{
   const path=new T.ShapePath();for(const [o,a] of glyphs[c].p){if(o==='moveTo')path.moveTo(...a[0]);else if(o==='lineTo')path.lineTo(...a[0]);else if(o==='qCurveTo')path.quadraticCurveTo(...a[0],...a[1]);else if(o==='curveTo')path.bezierCurveTo(...a[0],...a[1],...a[2])}
   // Contours by nesting: a contour inside another is a hole in it.
   const subs=path.subPaths.map(p=>p.getPoints(8)).filter(p=>p.length>2),area=p=>Math.abs(T.ShapeUtils.area(p)),inside=(q,p)=>{let k=false;for(let a=0,b=p.length-1;a<p.length;b=a++)if((p[a].y>q.y)!==(p[b].y>q.y)&&q.x<(p[b].x-p[a].x)*(q.y-p[a].y)/(p[b].y-p[a].y)+p[a].x)k=!k;return k}
   subs.sort((a,b)=>area(b)-area(a));const solid=[];for(const p of subs){const h=[...solid].reverse().find(s=>inside(p[0],s.p));if(h&&!h.hole)(h.s.holes.push(new T.Path(p)),solid.push({p,hole:true}));else solid.push({p,s:new T.Shape(p),hole:false})}
   const g=new T.ExtrudeGeometry(solid.filter(s=>!s.hole).map(s=>s.s),{depth:.10,bevelEnabled:true,bevelThickness:.035,bevelSize:.012,bevelSegments:4,curveSegments:8});g.computeBoundingBox();const b=g.boundingBox;g.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,-.08)
   const m=new T.Mesh(g,[face,side]),q=new T.Group();q.add(m);q.userData.x=(i-1.5)*gap;s.add(q);this.ch.push(q)})
  this.key=new T.DirectionalLight(0xffe6b8,2.4);this.key.position.set(-2,4,5);s.add(this.key);this.rim=new T.DirectionalLight(0xff8a3a,2);this.rim.position.set(2,-2,-3);s.add(this.rim)
  this.cam=new T.PerspectiveCamera(26,AR,.1,60)
 }
}
