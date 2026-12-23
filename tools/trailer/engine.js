/**
 * The trailer's renderer. Every shot draws light into one HDR frame; bloom,
 * streaks, lens and film grade are applied once at the end. Everything is a
 * function of time, so any frame can be drawn alone and in any order.
 */
import * as T from 'three'
export {T}
export const W=1920,H=816,AR=W/H
export const px=v=>Math.min(1,Math.max(0,v)),lerp=(a,b,k)=>a+(b-a)*k,sm=v=>{v=px(v);return v*v*(3-2*v)}
export const ramp=(t,a,b)=>px((t-a)/(b-a)),out=v=>1-(1-px(v))**3,out5=v=>1-(1-px(v))**5,inn=v=>px(v)**3
export const rnd=(i,s=0)=>{const v=Math.sin(i*127.1+s*311.7+3.3)*43758.5453;return v-Math.floor(v)}
export const rgb=(c,k=1)=>{const v=new T.Color(c);return new T.Vector3(v.r*k,v.g*k,v.b*k)}

export const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
`
const FS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'

export class Engine{
 constructor(canvas,{scale=1}={}){
  const w=this.w=Math.round(W*scale),h=this.h=Math.round(H*scale)
  const r=this.r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:true})
  r.setSize(w,h,false);r.autoClear=false;r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping
  const rt=(w,h,o={})=>new T.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:T.HalfFloatType,depthBuffer:false,...o})
  this.rt=rt
  this.A=rt(w,h);this.B=rt(w,h);this.S=rt(w,h,{depthBuffer:true,samples:4});this.sum=rt(w,h);this.half=rt(w/2,h/2)
  this.mip=[];for(let i=0,a=w/2,b=h/2;i<7;i++,a/=2,b/=2)this.mip.push([rt(a,b),rt(a,b)])
  this.st=[rt(w/8,h/4),rt(w/8,h/4)]
  this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.fsScene=new T.Scene()
  this.fsMesh=new T.Mesh(new T.PlaneGeometry(2,2));this.fsMesh.frustumCulled=false;this.fsScene.add(this.fsMesh)
  this.mats=new Map();this.tex=new Map()
  this.text=document.createElement('canvas');this.text.width=w;this.text.height=h;this.g=this.text.getContext('2d');this.g.scale(scale,scale)
  this.textTex=new T.CanvasTexture(this.text);this.textTex.generateMipmaps=false;this.textTex.minFilter=T.LinearFilter;this.textTex.colorSpace=T.SRGBColorSpace
 }
 async load(name,url,{srgb=true,mips=true}={}){
  const t=await new T.TextureLoader().loadAsync(url);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=mips
  t.minFilter=mips?T.LinearMipmapLinearFilter:T.LinearFilter;t.anisotropy=4;t.flipY=false;t.needsUpdate=true;this.tex.set(name,t);return t
 }
 /** Runs a full-screen shader. `u` values may be plain numbers, arrays or textures. */
 pass(key,frag,u,target,blend='none'){
  let m=this.mats.get(key+blend)
  if(!m){
   m=new T.ShaderMaterial({vertexShader:FS,fragmentShader:frag,uniforms:{},depthTest:false,depthWrite:false,transparent:blend!=='none'})
   if(blend==='add'){m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.OneFactor}
   if(blend==='over'){m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.OneMinusSrcAlphaFactor}
   if(blend==='none')m.blending=T.NoBlending
   this.mats.set(key+blend,m)
  }
  for(const [k,v] of Object.entries(u)){(m.uniforms[k]||={value:null}).value=v}
  this.fsMesh.material=m;this.r.setRenderTarget(target);this.r.render(this.fsScene,this.cam)
 }
 render(scene,cam,target){this.r.setRenderTarget(target);this.r.render(scene,cam)}
 /** Solid things are drawn apart, with smooth edges, then laid over the frame. */
 solid(scene,cam,target,k=1){this.r.setRenderTarget(this.S);this.r.setClearColor(0,0);this.r.clear(true,true,true);this.r.render(scene,cam);this.pass('lay',`varying vec2 vUv;uniform sampler2D a;uniform float k;void main(){vec4 c=texture2D(a,vUv);gl_FragColor=vec4(min(c.rgb,vec3(40.))*k,c.a*k);}`,{a:this.S.texture,k},target,'over')}
 clear(target,c=0){this.r.setRenderTarget(target);this.r.setClearColor(c,1);this.r.clear(true,true,true)}
 copy(tex,target,k=1,blend='none'){this.pass('copy',`varying vec2 vUv;uniform sampler2D a;uniform float k;void main(){gl_FragColor=texture2D(a,vUv)*k;}`,{a:tex,k},target,blend)}
 /** Type goes into the HDR frame too, so it glows like everything else. */
 letters(target,gain=1){
  this.textTex.needsUpdate=true
  this.pass('text',`varying vec2 vUv;uniform sampler2D a;uniform float k;void main(){vec4 c=texture2D(a,vUv);gl_FragColor=vec4(c.rgb*c.a*k,c.a);}`,{a:this.textTex,k:gain},target,'over')
 }
 finish(src,p={}){
  const {bloom=.55,threshold=.9,streak=.12,ca=.0012,expo=1,sat=1.06,lift=[0,0,0],gain=[1,1,1],vig=.55,grain=.035,flash=0,flashC=[1,.93,.8],black=0,t=0,streakC=[1,.72,.45],zoom=0}=p
  const M=this.mip
  this.pass('bright',`varying vec2 vUv;uniform sampler2D a;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*d;vec3 c=min(texture2D(a,vUv+o).rgb,vec3(24.));float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}s/=w;float m=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(th*.55,th*1.5,m),1.);}`,{a:src,d:[.5/this.w,.5/this.h],th:threshold},M[0][0])
  const down=`varying vec2 vUv;uniform sampler2D a;uniform vec2 d;void main(){vec3 s=texture2D(a,vUv).rgb*4.;s+=texture2D(a,vUv+d).rgb+texture2D(a,vUv-d).rgb+texture2D(a,vUv+vec2(d.x,-d.y)).rgb+texture2D(a,vUv+vec2(-d.x,d.y)).rgb;gl_FragColor=vec4(s/8.,1.);}`
  for(let i=1;i<M.length;i++)this.pass('down',down,{a:M[i-1][0].texture,d:[1/M[i-1][0].width,1/M[i-1][0].height]},M[i][0])
  const up=`varying vec2 vUv;uniform sampler2D a,b;uniform vec2 d;uniform float k;void main(){vec3 s=texture2D(b,vUv).rgb*4.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){if(x==0&&y==0)continue;s+=texture2D(b,vUv+vec2(x,y)*d).rgb*(x==0||y==0?2.:1.);}gl_FragColor=vec4(texture2D(a,vUv).rgb+s/16.*k,1.);}`
  let last=M[M.length-1][0]
  for(let i=M.length-2;i>=0;i--){this.pass('up',up,{a:M[i][0].texture,b:last.texture,d:[1/last.width,1/last.height],k:.92},M[i][1]);last=M[i][1]}
  // A wide horizontal flare, as from an anamorphic lens.
  const st=`varying vec2 vUv;uniform sampler2D a;uniform float d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/22.);s+=texture2D(a,vUv+vec2(float(i)*d,0.)).rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`
  if(streak>0){this.pass('streak',st,{a:M[1][0].texture,d:3/this.w*1.6},this.st[0]);this.pass('streak',st,{a:this.st[0].texture,d:14/this.w*1.6},this.st[1]);this.pass('streak',st,{a:this.st[1].texture,d:46/this.w*1.6},this.st[0])}
  this.pass('final',`varying vec2 vUv;uniform sampler2D a,b,s;uniform float bloom,streak,ca,expo,sat,vig,grain,flash,black,t,zoom;uniform vec3 lift,gain,flashC,streakC;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 d=vUv-.5;float r2=dot(d*vec2(1.,.55),d*vec2(1.,.55));
 vec2 o=d*(ca*(1.+r2*9.)+zoom*.02);
 vec3 c;
 if(zoom>.001){c=vec3(0.);for(int i=0;i<10;i++){vec2 v=.5+d*(1.-zoom*.13*(float(i)+h(gl_FragCoord.xy+t))/10.);c+=vec3(texture2D(a,v+o).r,texture2D(a,v).g,texture2D(a,v-o).b);}c/=10.;}
 else c=vec3(texture2D(a,vUv+o).r,texture2D(a,vUv).g,texture2D(a,vUv-o).b);
 vec3 g=texture2D(b,vUv).rgb;c+=g*bloom*.13;
 c+=texture2D(s,vUv).rgb*streak*streakC;
 c*=1.+flash*1.6;c+=flashC*flash*flash*flash*(1.4-r2*1.2);
 c*=expo*pow(1.-black,2.2);c*=1.-vig*smoothstep(.05,.42,r2);
 float l=dot(c,vec3(.25,.62,.13));c=max(mix(vec3(l),c,sat),0.);
 c=c*gain;c=aces(c*.82);
 c=c+lift*(1.-c)*(1.-c);
 c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.55);
 float n=h(gl_FragCoord.xy+fract(t*7.31)*917.)+h(gl_FragCoord.yx*1.13+fract(t*3.77)*613.)-1.;
 c+=n*grain*(.35+.65*(1.-c))*smoothstep(0.,.05,c.g+.03);
 gl_FragColor=vec4(c*min(1.,(1.-black)*4.),1.);}`,{a:src,b:last.texture,s:this.st[0].texture,bloom,streak,ca,expo,sat,lift,gain,vig,grain,flash,flashC,black,t,streakC,zoom},null)
 }
}

/* ---------------------------------------------------------------- paintings */
const RELIEF=`varying vec2 vUv;
uniform sampler2D art,deep,matte;
uniform vec2 res,cen,mid,off,face,sun;
uniform float wide,ratio,dolly,t,amb,sway,blur,fire,water,cut,gold,fogA,alpha,roll,contrast,edge,night;
uniform vec3 tint,fog;
uniform vec4 lp[4];uniform vec4 lc[4];uniform vec4 border;
${NOISE}
vec2 warp(vec2 u){
 if(sway>0.){vec2 e=(u-face)*vec2(1.,1./ratio);float w=sway*smoothstep(.12,.40,length(e));
  u+=w*vec2(sin(t*1.7+u.y*8.+u.x*5.)+.5*sin(t*2.9+u.y*17.),.6*cos(t*1.4+u.x*9.))*.0052;}
 return u;}
float dep(vec2 u){return textureLod(deep,warp(u),0.).r;}
float lumi(vec2 u,float l){return dot(textureLod(art,u,l).rgb,vec3(.3,.59,.11));}
void main(){
 vec2 s=vec2(vUv.x,1.-vUv.y);float k=res.y/res.x;
 vec2 q=(s-mid)*vec2(1.,k);q=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*q;
 vec2 base=cen+q*wide*vec2(1.,ratio),u=base;float d=1.;
 if(dolly!=0.||off!=vec2(0.)){
  for(int i=0;i<20;i++){d=1.-float(i)/19.;u=cen+(base-cen)/(1.+dolly*(d-.45))-off*(d-.45);
   if(dep(u)>=d){float lo=d,hi=min(1.,d+1./19.);for(int j=0;j<5;j++){d=(lo+hi)*.5;u=cen+(base-cen)/(1.+dolly*(d-.45))-off*(d-.45);if(dep(u)>=d)lo=d;else hi=d;}break;}}
 }
 vec2 v=warp(u);
 float a=1.;
 if(cut>.5){a=cut>1.5?1.:smoothstep(.12,.9,texture2D(matte,v).r);vec4 e=border;
  a*=smoothstep(0.,max(e.x,1e-4),v.x)*smoothstep(0.,max(e.y,1e-4),1.-v.x)*smoothstep(0.,max(e.z,1e-4),v.y)*smoothstep(0.,max(e.w,1e-4),1.-v.y);
  if(v.x<0.||v.x>1.||v.y<0.||v.y>1.)a=0.;if(a<.004)discard;}
 // Past the edge of the painting: its own reflection, going out of focus and into shade.
 vec2 past=max(max(-v,v-1.),0.);float out_=max(past.x,past.y/ratio),near_=min(min(v.x,1.-v.x),min(v.y,1.-v.y)/ratio);
 v=mix(v,-v,vec2(lessThan(v,vec2(0.))));v=mix(v,2.-v,vec2(greaterThan(v,vec2(1.))));
 float soft_=cut>.5?0.:out_>0.?1.6+min(4.4,out_*38.):1.6*smoothstep(.03,0.,near_),lod_=max(blur,soft_);
 vec3 c=lod_>0.01?textureLod(art,v,lod_).rgb:texture2D(art,v).rgb;if(cut<.5)c*=1.-.55*smoothstep(0.,.25,out_);
 c=pow(c,vec3(contrast));
 float z=textureLod(deep,v,0.).r,L=dot(c,vec3(.3,.59,.11));
 if(water>0.){float m=water*smoothstep(.0,.1,c.b-c.r*.9)*smoothstep(.01,.12,L);
  vec2 w=vec2(vn(v*vec2(70.,150.)+vec2(t*.9,t*.4)),vn(v*vec2(80.,160.)-vec2(t*.7,-t*.5)))-.5;
  c=mix(c,textureLod(art,v+w*.007,blur).rgb,m);c+=m*pow(vn(v*vec2(190.,420.)+t*vec2(1.2,.6)),9.)*1.2;}
 float hot=smoothstep(.06,.3,c.r-c.b)*smoothstep(.2,.7,c.r);
 // Relight: the depth map gives the big forms, the brushwork the small ones.
 float e=.0032,f=.0011;
 vec2 big=vec2(textureLod(deep,v+vec2(e,0.),0.).r-textureLod(deep,v-vec2(e,0.),0.).r,(textureLod(deep,v+vec2(0.,e*ratio),0.).r-textureLod(deep,v-vec2(0.,e*ratio),0.).r));
 big*=13.;big/=max(1.,length(big)/.5);
 vec2 fine=vec2(lumi(v+vec2(f,0.),1.)-lumi(v-vec2(f,0.),1.),lumi(v+vec2(0.,f*ratio),1.)-lumi(v-vec2(0.,f*ratio),1.));
 vec3 n=normalize(vec3(-big-fine*1.6,1.));
 if(night>0.){float win=smoothstep(.32,.16,c.b/max(c.r,.01))*smoothstep(.22,.5,c.r);hot=win;c=mix(vec3(pow(L,1.15)*.62),c,win);}
 if(blur>0.)hot=max(hot,smoothstep(.62,.9,L));
 vec3 lit=c*amb*tint;
 float metal=gold*smoothstep(.02,.16,c.r-c.b)*smoothstep(.02,.22,L);
 for(int i=0;i<4;i++){if(lc[i].a<=0.)continue;
  vec3 to=vec3((lp[i].xy-v)*vec2(1.,1./ratio),lp[i].z-z*.35);float r=length(to);vec3 l=to/r;
  float fall=1./(1.+pow(r/lp[i].w,2.)*3.);
  float df=max(dot(n,l),0.),sp=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),38.);
  float rimm=pow(1.-n.z,1.5)*max(dot(normalize(n.xy+1e-4),normalize(l.xy+1e-4)),0.);
  lit+=lc[i].rgb*lc[i].a*fall*(c*df*1.6+c*metal*sp*5.+c*rimm*1.8);
 }
 if(fire>0.)lit+=c*hot*fire*(.35+1.2*vn(v*9.+vec2(t*.7,-t*2.1)));
 if(night>0.)lit+=c*hot*night*vec3(1.6,.9,.35);
 float fg=fogA*(1.-z)*smoothstep(.2,.85,fbm(v*vec2(3.,5.)+vec2(t*.06,-t*.015))+.2);
 lit=mix(lit,fog,clamp(fg,0.,.95));
 if(edge>0.&&cut>.5&&cut<1.5){float m0=textureLod(matte,v+vec2(sun.x,sun.y)*.006,2.).r;lit+=tint*edge*(1.-smoothstep(.35,1.,m0))*(.25+c*2.);}
 a*=alpha;gl_FragColor=vec4(lit*a,a);
}`
const LIGHT0=[0,0,0,1]
/** Draws a painting as a set the camera can move through and light. */
export function relief(e,name,target,o={}){
 const {art=name,cam=[.5,.5,1],mid=[.5,.5],off=[0,0],dolly=0,amb=1,tint=[1,1,1],lights=[],sway=0,face=[.5,.25],blur=0,fire=0,water=0,cut=false,gold=0,fog=[0,0,0,0],alpha=1,roll=0,t=0,contrast=1,border=[0,0,0,0],edge=0,night=0,sun=[0,-1],blend='over'}=o
 const A=e.tex.get(art),D=e.tex.get('d_'+name),M=e.tex.get('m_'+name)
 if(!A||!D)throw Error('missing '+art+' / d_'+name)
 const ratio=A.image.width/A.image.height;let [x,y,w]=cam
 const lp=[],lc=[];for(let i=0;i<4;i++){const l=lights[i];lp.push(new T.Vector4(...(l?[l.x,l.y,l.z??.35,l.r??.5]:LIGHT0)));lc.push(new T.Vector4(...(l?[...l.c,l.k??1]:[0,0,0,0])))}
 e.pass('relief',RELIEF,{art:A,deep:D,matte:M||D,res:[W,H],cen:[x,y],mid,off,face,wide:w,ratio,dolly,t,amb,sway,blur,fire,water,cut:+cut,gold,fog:fog.slice(0,3),fogA:fog[3],alpha,roll,tint,contrast,border:new T.Vector4(...border),edge,night,sun,lp,lc},target,blend)
}

/* ---------------------------------------------------------------- particles */
const PV=`attribute float id;varying vec2 q;varying vec4 col;varying float soft;
uniform float t,size,stretch,spin,life,aspect,near,twinkle,gain;uniform vec3 box,vel,c0,c1,org;uniform float swirl,burst,seed;uniform vec2 pan;
float h(float n){return fract(sin(n*91.345+seed*17.13)*47453.5453);}
vec3 at(float i,float tm){
 if(burst>0.){float a=h(i+.1)*6.2832,r=pow(h(i+.2),.6);float v=(1.-exp(-tm*2.6))/2.6;vec3 dr=vec3(cos(a),sin(a)*aspect,h(i+.4)-.5);return org+dr*r*burst*v*2.6+vel*tm*tm*.5;}
 vec3 p=vec3(h(i+.1),h(i+.2),h(i+.3));vec3 v=vel*(.5+h(i+.4));
 p+=v*tm;p.x+=swirl*sin(tm*(.6+h(i+.5))+i);p.y+=swirl*.6*cos(tm*(.5+h(i+.6))+i*1.7);
 p=fract(p);return (p-.5)*box;}
void main(){
 float i=id;vec3 p=at(i,t),p2=at(i,t+.016);
 float z=1.+near*pow(h(i+.7),3.);vec2 s=p.xy*mix(1.,z,step(burst,0.))+pan*z,s2=p2.xy*mix(1.,z,step(burst,0.))+pan*z;
 vec2 d=(s2-s);if(length(d)>.2)d=vec2(0.);vec2 dir=length(d)>1e-6?normalize(d*vec2(aspect,1.)):vec2(0.,1.);
 float sz=size*(.45+h(i+.8))*z;float fo=z>2.2?1.:0.;
 vec2 c=position.xy*2.;float a=spin*(t*(h(i+.9)-.5)*5.+i);
 vec2 e;if(spin>0.){float fl=cos(t*(1.5+h(i+.33)*3.)+i);e=mat2(cos(a),-sin(a),sin(a),cos(a))*(c*vec2(1.,.25+.75*abs(fl)));}
 else e=dir*c.y*(1.+stretch*length(d)*60.)+vec2(-dir.y,dir.x)*c.x;
 s+=e*sz*vec2(1./aspect,1.);
 q=c;soft=fo;float b=1.-twinkle*(.5+.5*sin(t*(2.+5.*h(i+.55))+i*3.));
 float lf=burst>0.?pow(max(0.,1.-t/(life*(.4+.6*h(i+.65)))),1.4):1.;
 vec2 ed=abs(at(i,t).xy/box.xy)*2.;if(burst<=0.)lf*=smoothstep(1.,.9,ed.y)*smoothstep(1.,.95,ed.x);
 col=vec4(mix(c0,c1,h(i+.77)),1.)*gain*b*lf*(fo>.5?.16:1.);
 gl_Position=lf<=0.?vec4(9.):vec4(s,0.,1.);}`
const PF=`varying vec2 q;varying vec4 col;varying float soft;uniform float shape;
void main(){float r=length(q),a;
 if(shape<.5)a=soft>.5?smoothstep(1.,.75,r)*(.6+.4*smoothstep(.5,.95,r)):exp(-r*r*5.)+.9*exp(-r*r*40.);
 else if(shape<1.5){float w=abs(q.x)-.62*(1.-q.y*q.y);a=smoothstep(.06,-.06,w)*step(abs(q.y),1.);}      // petal
 else {float an=atan(q.y,q.x);float k=abs(cos(an*3.));a=exp(-r*r*3.)*smoothstep(.75,1.,k)*1.4*step(r,1.)+exp(-r*r*40.);} // flake
 if(a<.004)discard;gl_FragColor=vec4(col.rgb*a,shape>.5&&shape<1.5?a*.9:0.);}`
let quad
const pool=new Map()
/** Thousands of sparks, flakes, petals or drops, each a pure function of time. */
export function particles(e,target,key,n,o={}){
 let m=pool.get(key)
 if(!m){
  quad||=new T.PlaneGeometry(1,1)
  const g=new T.InstancedBufferGeometry();g.index=quad.index;g.attributes.position=quad.attributes.position;g.attributes.uv=quad.attributes.uv
  g.setAttribute('id',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i+1),1));g.instanceCount=n
  const mat=new T.ShaderMaterial({vertexShader:PV,fragmentShader:PF,side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{}})
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;const s=new T.Scene();s.add(mesh);m={s,mat};pool.set(key,m)
 }
 const u={t:0,size:.006,stretch:0,spin:0,life:1.5,aspect:AR,near:2,twinkle:.6,gain:1,box:[2.4,2.4,1],vel:[0,.1,0],c0:[1,.6,.25],c1:[1,.35,.1],org:[0,0,0],swirl:.02,burst:0,seed:0,shape:0,pan:[0,0],...o}
 for(const [k,v] of Object.entries(u))(m.mat.uniforms[k]||={value:null}).value=v
 e.render(m.s,e.cam,target)
}

/* -------------------------------------------------------------- sky and sea of clouds */
const SKY=`varying vec2 vUv;uniform float t,dawn,tilt,height,fov,crack,burn,yaw,fast;uniform float full;uniform sampler2D deck;uniform vec2 sunP;uniform vec2 res;
${NOISE}
uniform sampler2D nz;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 u=(i.xy+vec2(37.,17.)*i.z)+f.xy;vec2 r=textureLod(nz,(u+.5)/256.,0.).yx;return mix(r.x,r.y,f.z);}
float den(vec3 p,int o){vec3 q=p*vec3(.85,1.05,.85)+vec3(0.,0.,t*fast);float a=.5,s=0.;for(int i=0;i<5;i++){if(i>=o)break;s+=a*n3(q);q=q*2.03+vec3(0.,t*.05,t*.02);a*=.5;}
 float top=.35+.55*(n3(p*.13+vec3(4.,0.,t*fast*.24))-.3);return clamp((top-p.y*1.15)*1.1+s*3.1-1.75,0.,1.);}
vec3 sky(vec3 d,vec3 sd){
 float y=max(d.y,0.),m=max(dot(d,sd),0.);
 vec3 nightC=mix(vec3(.10,.018,.014),vec3(.006,.005,.016),smoothstep(0.,.5,y+(.35-m*.35)));
 vec3 dawnC=mix(vec3(.80,.31,.10),vec3(.035,.085,.24),smoothstep(-.04,.62,y));
 vec3 c=mix(nightC,dawnC,dawn);
 c+=mix(vec3(.50,.09,.03),vec3(.62,.27,.09),dawn)*pow(m,mix(14.,7.,dawn))*mix(.30,.6,dawn);
 float hi=fbm(vec2(d.x*3./(y+.25),1./(y+.18)*1.3)+vec2(t*.02,0.));c*=1.+.5*(hi-.5);c+=smoothstep(.55,.9,hi)*mix(vec3(.05,.010,.008),vec3(.42,.17,.09),dawn)*smoothstep(0.,.2,y);
 return c;}
void main(){
 vec2 s=(vUv-.5)*vec2(res.x/res.y,1.)*fov;vec3 d=normalize(vec3(s.x,s.y+tilt,1.));d.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*d.xz;
 vec3 sd=normalize(vec3(sunP,1.));vec3 c=sky(d,sd);
 // The eclipse, or the sun that comes out from behind it.
 vec2 e=(d.xy/d.z-sd.xy/sd.z);float r=length(e),R=.115,an=atan(e.y,e.x);
 vec2 u=e/max(r,1e-4);float f=n3(vec3(u*2.2+5.,r*7.-t*.3))*.55+n3(vec3(u*6.+9.,r*15.-t*.5))*.3+n3(vec3(u*19.+3.,r*5.-t*.2))*.35;
 float str=pow(n3(vec3(u*2.6+2.,3.+t*.03)),2.)*1.3;
 float co=smoothstep(R*.94,R*1.03,r)*exp(-(r-R)*(8.5-6.*str)/(.25+f));
 vec3 ec=(vec3(1.25,.30,.075)*co*f*f*1.35+vec3(7.,3.1,1.1)*exp(-abs(r-R*1.01)*210.)+vec3(.55,.10,.03)*exp(-max(r-R,0.)*7.)*.55)*(1.+burn);
 float disc=smoothstep(R*1.005,R*.985,r);
 vec3 dark=c*(1.-disc)*1.+ec*(1.-disc*.98);
 if(crack>0.&&r<R*1.05){float cr=fbm(vec2(an*1.6,r*18.)*1.3+e*42.);float w=abs(cr-.5);dark*=1.-disc*.6;dark+=disc*vec3(9.,4.6,1.6)*smoothstep(.075*crack,0.,w)*crack+disc*vec3(3.,1.2,.35)*crack*crack;}
 // A diamond-ring flash as the light first breaks free.
 vec3 day=c+vec3(11.,7.,3.2)*smoothstep(R*.72,R*.6,r)+vec3(1.5,.72,.25)*exp(-r*7.)*(.8+.5*f)+vec3(.34,.13,.04)*exp(-r*1.7);
 c=mix(dark,day,dawn);
 if(full>.5){vec4 k=texture2D(deck,vUv);gl_FragColor=vec4(c*k.a+k.rgb,1.);return;}
 // March through the cloud deck.
 vec3 o=vec3(0.,height,0.);float T1=1.,g=h21(gl_FragCoord.xy+fract(t)*91.);vec3 acc=vec3(0.);
 if(d.y<.32){
  float t0=.6+g*.22,st=.2;
  float lm=pow(max(dot(d,sd),0.),6.);
  for(int i=0;i<58;i++){
   vec3 p=o+d*t0;if(p.y>1.45&&d.y>0.)break;
   float de=p.y>1.5?0.:den(p,t0<9.?5:3);
   if(de>.01){
    float sh=den(p+sd*.30+vec3(0.,.10,0.),4)+.6*den(p+sd*.8+vec3(0.,.2,0.),2);float li=exp(-sh*2.7),pw=1.-exp(-de*3.);
    vec3 amb=mix(vec3(.010,.008,.020),vec3(.085,.10,.21),dawn)*(.45+.55*clamp(p.y+.5,0.,1.));
    vec3 key=mix(vec3(.55,.105,.032),vec3(1.15,.50,.19),dawn)*(.30+1.9*lm);
    vec3 cc=amb+key*li*pw*(1.+burn*.6);
    cc=mix(c*.9,cc,exp(-t0*mix(.055,.045,dawn)));
    float al=(1.-exp(-de*st*4.2))*smoothstep(.32,.10,d.y);acc+=T1*al*cc;T1*=1.-al;if(T1<.02)break;}
   t0+=st;st*=1.052;}
 }
 gl_FragColor=vec4(acc,T1);}`
/** An endless sea of clouds under the black sun, or at daybreak. */
export function heaven(e,target,o){
 if(!e.nz){const n=256,a=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++)a[i*4]=rnd(i,3)*255;for(let y=0;y<n;y++)for(let x=0;x<n;x++)a[(y*n+x)*4+1]=a[(((y-17+n)%n)*n+(x-37+n)%n)*4];e.nz=new T.DataTexture(a,n,n);e.nz.wrapS=e.nz.wrapT=T.RepeatWrapping;e.nz.magFilter=e.nz.minFilter=T.LinearFilter;e.nz.needsUpdate=true}
 const u={nz:e.nz,deck:null,full:0,t:0,dawn:0,tilt:.12,height:1.35,fov:.8,crack:0,burn:0,yaw:0,fast:.35,sunP:[0,.3],res:[W,H],...o}
 // The clouds are marched at half size; the sky and the sun's sharp edge are drawn at full size behind them.
 e.pass('deck',SKY,u,e.half);e.pass('sky',SKY,{...u,full:1,deck:e.half.texture},target)
}
/** Light shafts dragged out of whatever is bright in `src`. */
export function shafts(e,src,target,{at=[.5,.5],k=.5,len=.75,c=[1,.8,.5],th=1.2}={}){
 e.pass('shaft',`varying vec2 vUv;uniform sampler2D a;uniform vec2 at;uniform float k,len,th;uniform vec3 c;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 d=(at-vUv)*len/26.,u=vUv+d*h(gl_FragCoord.xy);vec3 s=vec3(0.);float w=1.;for(int i=0;i<26;i++){vec3 q=min(texture2D(a,u).rgb,vec3(6.));s+=max(q-th,0.)*w;w*=.95;u+=d;}gl_FragColor=vec4(s/26.*k*c,1.);}`,{a:src,at:[at[0],1-at[1]],k,len,th,c},e.half)
 e.copy(e.half.texture,target,1,'add')
}
/** Shade under lettering, so that it reads over anything. */
export function shade(e,target,{x=.5,y=.88,w=.34,h=.10,k=.6}){
 e.pass('under',`varying vec2 vUv;uniform vec2 p,s;uniform float k;void main(){vec2 d=(vec2(vUv.x,1.-vUv.y)-p)/s;float a=k*exp(-dot(d,d)*.8);gl_FragColor=vec4(vec3(.006,.004,.009)*a,a);}`,{p:[x,y],s:[w,h],k},target,'over')
}
/** A soft light, ring or beam laid over the frame. */
export function glow(e,target,{x=.5,y=.5,r=.2,c=[1,.7,.3],k=1,ring=0,w=.02,sx=1,sy=1,ray=0,t=0}){
 e.pass('glow',`varying vec2 vUv;uniform vec2 p,sc;uniform float r,k,ring,w,ray,t,ar;uniform vec3 c;${NOISE}
void main(){vec2 d=(vec2(vUv.x,1.-vUv.y)-p)*vec2(ar,1.)/sc;float l=length(d),a=0.;if(ring>0.){float n=.75+.5*vn(vec2(atan(d.y,d.x)*7.,t*2.));a=exp(-pow((l-ring)/w,2.))*n+smoothstep(0.,ring,l)*step(l,ring)*.12;}else a=exp(-l*l/(r*r))+.35*exp(-l/(r*1.6));
 if(ray>0.){vec2 n=d/max(l,1e-4);a*=1.+ray*(vn(n*5.+vec2(9.,t*.4+7.))+vn(n*15.+vec2(31.-t*.3,17.))-1.);}
 gl_FragColor=vec4(c*k*max(a,0.),0.);}`,{p:[x,y],sc:[sx,sy],r,k,ring,w,ray,t,ar:AR,c},target,'add')
}
/** Lays a picture (a skill effect, a cut-out) in screen space. */
export function sprite(e,target,name,{x=.5,y=.5,w=.3,rot=0,k=1,add=true,c=[1,1,1],sy=1,reveal=1,warp=0,t=0,flip=1}){
 const a=e.tex.get(name),ar=a.image.width/a.image.height
 e.pass('sprite',`varying vec2 vUv;uniform sampler2D a;uniform vec2 p;uniform float w,rot,k,ar,sr,sy,reveal,warp,t,ad,flip;uniform vec3 c;${NOISE}
void main(){vec2 d=(vec2(vUv.x,1.-vUv.y)-p)*vec2(sr,1.);d=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*d;vec2 u=d/(w*sr)*vec2(flip,ar/sy)+.5;
 u+=warp*(vec2(vn(u*7.+t*1.7),vn(u*7.+9.-t*1.4))-.5);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)discard;vec4 s=texture2D(a,u);
 float m=smoothstep(reveal*1.25,reveal*1.25-.25,length((u-.5)*vec2(1.6,1.2)));s.a*=m;gl_FragColor=vec4(s.rgb*s.a*c*k,ad>.5?0.:s.a*min(k,1.));}`,{a,p:[x,y],w,rot,k,ar,sr:AR,sy,reveal,warp,t,ad:add?1:0,c,flip},target,'over')
}

/** Frost that creeps in from the edges of the lens. */
export function frost(e,target,{k=0,t=0,shatter=0}){
 e.pass('frost',`varying vec2 vUv;uniform float k,t,sh;${NOISE}
vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h21(i+g),h21(i+g+37.));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return vec2(a,b);}
void main(){vec2 p=(vUv-.5)*vec2(2.353,1.);float ed=max(abs(p.x)/1.176,abs(p.y)/.5);float w=fbm(p*5.);float g=smoothstep(1.35-k*1.5,1.55-k*1.5,ed+w*.55-.1);
 vec2 q=p*9.+vec2(fbm(p*7.),fbm(p*7.+5.))*1.9;vec2 c=cell(q);float vein=smoothstep(.035,0.,c.y-c.x)*smoothstep(.35,.7,vn(p*4.+3.));float rg=1.-abs(2.*fbm(p*vec2(16.,16.)+w*6.)-1.),fine=pow(rg,14.);
 float feather=pow(abs(sin(atan(p.y,p.x)*46.+fbm(p*14.)*9.)),14.)*.5;
 float a=g*(.34+.4*w);vec3 col=vec3(.34,.62,1.05)*(a*.62)*(.55+.9*vn(q*.8))+vec3(.75,1.05,1.4)*g*(vein*.55+fine*.16+feather*.38);
 gl_FragColor=vec4(col*(1.+sh*3.),clamp(a*1.1,0.,.80));}`,{k,t,sh:shatter},target,'over')
}
/** A beam of light from one point to another. */
export function beam(e,target,{a,b,w=.004,c=[3,2.2,1],k=1,t=0,head=1}){
 e.pass('beam',`varying vec2 vUv;uniform vec2 a,b;uniform float w,k,t,head,ar;uniform vec3 c;${NOISE}
void main(){vec2 p=vec2(vUv.x*ar,1.-vUv.y),A=a*vec2(ar,1.),B=A+(b-a)*vec2(ar,1.)*head,d=B-A;float L=max(length(d),1e-4);vec2 n=d/L;float s=dot(p-A,n),y=abs(dot(p-A,vec2(-n.y,n.x)));float q=clamp(s/L,0.,1.);
 float on=smoothstep(-.01,.01,s)*smoothstep(.02,-.01,s-L);float ww=w*(.35+.65*q);float v=exp(-pow(y/ww,2.))*3.+exp(-y/(ww*5.))*.55*(.6+.8*vn(vec2(s*9.-t*26.,y*60.)));
 float h=length(p-B);v=v*on*pow(q,.6)+exp(-h*h/(w*w*16.))*2.;gl_FragColor=vec4(c*v*k,0.);}`,{a,b,w,c,k,t,head,ar:AR},target,'add')
}
