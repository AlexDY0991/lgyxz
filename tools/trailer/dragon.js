/** The golden dragon: a sculpted head and a body that follows any path. */
import {T,NOISE,rnd,AR,px,sm} from './engine.js'
const RINGS=300,SEG=28
const LIT=`
uniform vec3 key,keyDir,rimC,hotC;uniform float t,power,fade;varying vec3 vN,vP;varying vec2 vS;varying float vG;
${NOISE}
vec3 gold(vec3 n,vec3 v,float cavity,float scale,float e){
 vec3 l=normalize(keyDir);float nd=dot(n,l),nv=max(dot(n,v),0.);vec3 hv=normalize(l+v);
 vec3 r=reflect(-v,n);float sky=smoothstep(-.3,.9,r.y),band=exp(-pow((r.y-.12)*3.4,2.));
 vec3 base=mix(vec3(.42,.17,.035),vec3(1.,.62,.20),scale);
 vec3 c=base*(vec3(.05,.035,.06)+key*max(nd,0.)*.85+vec3(.30,.16,.07)*sky*.6+rimC*band*.35);
 c+=key*vec3(1.,.74,.36)*pow(max(dot(n,hv),0.),46.)*3.2*scale;
 c+=rimC*pow(1.-nv,3.)*1.5;
 c*=mix(.25,1.,cavity);
 c+=hotC*(e*2.2+pow(1.-nv,2.2)*.55*power+(1.-cavity)*power*1.15*(.55+.45*sin(t*3.+vP.x*2.+vP.y)));
 return c;}
`
const VS=`attribute float glow;varying vec3 vN,vP;varying vec2 vS;varying float vG;void main(){vS=uv;vG=glow;vN=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`
const BODY=LIT+`void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;
 float an=vS.y;                                              // 0..1 round the body, .5 at the belly
 float belly=smoothstep(.13,.10,abs(an-.5));
 vec2 g=vec2(vS.x*190.,an*22.);float row=floor(g.x);g.y+=mod(row,2.)*.5;vec2 f=vec2(fract(g.x),fract(g.y)-.5);
 float edge=length(vec2((f.x-.12)*.92,f.y*1.15));float s=smoothstep(.0,.16,abs(edge-.62));float shade=mix(.55,1.,f.x);
 vec2 tilt=vec2(f.x-.5,f.y)*.55;
 float p=fract(vS.x*95.);float plate=smoothstep(0.,.14,p)*smoothstep(1.,.86,p);
 float cav=mix(s*shade,plate,belly);vec3 tan1=normalize(cross(n,vec3(.01,1.,.02)));n=normalize(n+(tan1*tilt.x+cross(n,tan1)*tilt.y)*(1.-belly)*.9);
 vec3 c=gold(n,v,cav,mix(.55+.45*vn(floor(g)),1.2,belly),vG);
 gl_FragColor=vec4(c*fade,1.);}`
const HEAD=LIT+`void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;
 float g=smoothstep(.02,.5,vG);vec3 c=gold(n,v,1.,.86,0.);c=mix(c,hotC*(1.1+.5*vn(vP.xy*9.+t*3.))*max(power,.35),g*.85);gl_FragColor=vec4(c*fade,1.);}`
// Fins, mane and whiskers are fire: bright at the root, torn at the tip.
const FIRE=LIT+`void main(){float y=vS.y,n=vn(vec2(vS.x*34.-t*2.2,y*3.-t*3.2))*.6+vn(vec2(vS.x*90.,y*6.-t*5.))*.4;float a=smoothstep(0.,.35,1.-y-n*.62*y*1.5)*(1.-y*.55);if(a<.02)discard;
 vec3 c=mix(vec3(2.6,1.35,.38),vec3(1.7,.36,.05),smoothstep(.05,.8,y+n*.25))*(.45+.75*power);gl_FragColor=vec4(c*a*fade*vG,a*.35*fade);}`
export class Dragon{
 async open(e){
  if(this.scene)return;const b=await (await fetch('/cache/art/dragon.bin')).arrayBuffer(),[nv,ni]=new Uint32Array(b,0,2);let at=8
  const f=(n)=>{const a=new Float32Array(b,at,n);at+=n*4;return a},g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(f(nv*3),3));g.setAttribute('normal',new T.BufferAttribute(f(nv*3),3));g.setAttribute('glow',new T.BufferAttribute(f(nv),1));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(nv*2),2));g.setIndex(new T.BufferAttribute(new Uint32Array(b,at,ni),1))
  const u=this.u={key:{value:new T.Vector3(1.5,1.1,.7)},keyDir:{value:new T.Vector3(.4,.8,.5)},rimC:{value:new T.Vector3(1.6,.6,.2)},hotC:{value:new T.Vector3(2.2,.85,.18)},t:{value:0},power:{value:1},fade:{value:1}}
  const mat=(fs,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,side:T.DoubleSide,...o}),fire={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
  this.scene=new T.Scene();this.head=new T.Mesh(g,mat(HEAD));this.head.matrixAutoUpdate=false
  const strip=(nx,ny,m)=>{const q=new T.PlaneGeometry(1,1,nx,ny);q.setAttribute('glow',new T.BufferAttribute(new Float32Array(q.attributes.position.count).fill(1),1));const mesh=new T.Mesh(q,m);mesh.frustumCulled=false;this.scene.add(mesh);return mesh}
  this.body=strip(RINGS-1,SEG,mat(BODY));this.body.geometry.attributes.glow.array.fill(0);this.fin=strip(RINGS-1,3,mat(FIRE,fire))
  this.mane=Array.from({length:18},()=>strip(16,2,mat(FIRE,fire)));this.whisk=Array.from({length:4},()=>strip(26,1,mat(FIRE,fire)))
  this.eyes=[1,-1].map(()=>{const m=new T.Mesh(new T.SphereGeometry(.085,16,12),new T.ShaderMaterial({vertexShader:VS,fragmentShader:'uniform float fade;void main(){gl_FragColor=vec4(vec3(7.,4.6,1.6)*fade,1.);}',uniforms:u}));m.geometry.setAttribute('glow',new T.BufferAttribute(new Float32Array(m.geometry.attributes.position.count),1));m.matrixAutoUpdate=false;this.scene.add(m);return m})
  this.scene.add(this.head)
 }
 /** `path(s)` gives a point s units along the way; the head is at s=head. */
 pose(path,head,{size=1,len=26,t=0,roll=0,up=[0,1,0],power=1,fade=1,key,keyDir,rim}={}){
  const u=this.u;u.t.value=t;u.power.value=power;u.fade.value=fade;if(key)u.key.value.set(...key);if(keyDir)u.keyDir.value.set(...keyDir);if(rim)u.rimC.value.set(...rim)
  const V=T.Vector3,at=s=>new V(...path(s)),U0=new V(...up),R=[]
  let ref=U0.clone();const frames=[]
  for(let i=0;i<RINGS;i++){
   const k=i/(RINGS-1),s=head-size*.42-k*len,c=at(s),d=at(s+.05).sub(at(s-.05)).normalize()
   // The spine's up-vector is carried along, leaning back toward the sky.
   ref.addScaledVector(U0,.06).addScaledVector(d,-ref.dot(d)).normalize();const side=new V().crossVectors(d,ref).normalize()
   const r=size*(.43+.12*Math.sin(Math.min(1,k*5)*Math.PI))*Math.pow(1-k,.62)*(k<.03?1:1)+.004;frames.push({c,d,n:ref.clone(),side,r,k})
  }
  const bp=this.body.geometry,P=bp.attributes.position,N=bp.attributes.normal,UV=bp.attributes.uv,v=new V()
  for(let j=0;j<=SEG;j++)for(let i=0;i<RINGS;i++){const f=frames[i],a=j/SEG*Math.PI*2,q=j*RINGS+i;v.copy(f.n).multiplyScalar(Math.cos(a)).addScaledVector(f.side,Math.sin(a)*.92);N.setXYZ(q,v.x,v.y,v.z);P.setXYZ(q,f.c.x+v.x*f.r,f.c.y+v.y*f.r,f.c.z+v.z*f.r);UV.setXY(q,f.k,j/SEG)}
  P.needsUpdate=N.needsUpdate=UV.needsUpdate=true
  const fp=this.fin.geometry,FP=fp.attributes.position,FU=fp.attributes.uv,FG=fp.attributes.glow
  for(let j=0;j<=3;j++)for(let i=0;i<RINGS;i++){const f=frames[i],q=j*RINGS+i,saw=.55+.45*Math.abs(((f.k*46)%1)*2-1),hgt=f.r*(1.15+.25*Math.sin(t*5-f.k*40))*saw*j/3,sw=Math.sin(t*4-f.k*30)*.25*j/3;v.copy(f.c).addScaledVector(f.n,f.r*.9+hgt).addScaledVector(f.d,-hgt*.7).addScaledVector(f.side,sw*f.r);FP.setXYZ(q,v.x,v.y,v.z);FU.setXY(q,f.k,j/3);FG.setX(q,1)}
  FP.needsUpdate=FU.needsUpdate=FG.needsUpdate=true
  // The head sits on the first ring and looks a little ahead along the way.
  const p0=at(head-size*.2),fd=at(head+size*1.1).sub(at(head-size*.9)).normalize(),n0=frames[0].n.clone().addScaledVector(fd,-frames[0].n.dot(fd)).normalize();if(roll){n0.applyAxisAngle(fd,roll)}
  const s0=new V().crossVectors(fd,n0),m=new T.Matrix4().makeBasis(fd,n0,s0).scale(new V(size,size,size)).setPosition(p0);this.head.matrix.copy(m);this.head.matrixWorldNeedsUpdate=true
  this.eyes.forEach((e,i)=>{e.matrix.copy(m).multiply(new T.Matrix4().makeTranslation(.545,.245,i?-.335:.335));e.matrixWorldNeedsUpdate=true})
  const flag=(mesh,root,dir,len,w,ph,nx,wave=1,ny=2)=>{const g=mesh.geometry,p=g.attributes.position,q=g.attributes.uv,gl=g.attributes.glow,A=new V(...root).applyMatrix4(m),D=new V(...dir).transformDirection(m)
   const side=new V().crossVectors(D,s0).normalize();for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const k=i/nx,lag=k*k,a=Math.sin(t*4.2-k*5+ph)*.16*wave*k*len*size,b=Math.cos(t*3.3-k*4+ph*1.7)*.13*wave*k*len*size
    v.copy(A).addScaledVector(D,len*size*k*(1-.25*lag)).addScaledVector(fd,-len*size*lag*.7).addScaledVector(side,a+(j/ny-.5)*w*size*(1-k*.85)).addScaledVector(s0,b);const o=j*(nx+1)+i;p.setXYZ(o,v.x,v.y,v.z);q.setXY(o,ph+k*.3,k);gl.setX(o,1)}p.needsUpdate=q.needsUpdate=gl.needsUpdate=true}
  this.mane.forEach((h,i)=>{const a=(i/17-.5)*4.4,y=Math.cos(a),z=Math.sin(a);flag(h,[-.42-.12*rnd(i),y*.40,z*.38],[-1,y*(.55+.4*rnd(i,2)),z*(.6+.3*rnd(i,3))],1.35+.9*rnd(i,1),.42,i*2.1,16)})
  this.whisk.forEach((h,i)=>{const s=i%2?-1:1;flag(h,i<2?[1.22,.04,.2*s]:[.95,-.62,.12*s],i<2?[.35,.45,.9*s]:[.1,-.8,.55*s],i<2?3.2:1.6,.075,i*1.9,26,1.5,1)})
 }
}
