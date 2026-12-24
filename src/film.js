/**
 * Films: short stories told with the paintings the game already carries.
 * A depth map beside each painting lets the camera move through it, so a
 * still becomes a set. One WebGL canvas draws the paintings; a 2D canvas over
 * it draws sparks, type and the frame. Everything follows one clock, so a
 * film can be drawn at any second, and tools/film.mjs can save it as video.
 */
import {link,clamp,lerp} from './core.js'
import {tr} from './tongue.js'
import {tau,PI,sin,cos,px,out,glowAt,shade,line,poly,star,lozenge,textFace} from './ink.js'
import {vert} from './ui/base.js'

const VERT=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`
const FRAG=`#version 300 es
precision highp float;
uniform sampler2D art,deep,wall;
uniform vec4 patch_;            // where the bare wall lies in the painting
uniform vec2 res,cen,mid,off,shockAt,light,face;
uniform vec4 box,fog;            // box: left, right, slant, feather (screen widths)
uniform vec3 lift,gain;
uniform float wide,ratio,dolly,t,fire,water,sway,swing,bloom,rays,shock,force,expo,sat,alpha,roll,blur,eye,tide,shore;
uniform vec2 sun,eyeAt;
out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
// The belfry is two layers: a wall painted without its bells, and the bells.
const vec3 BELL[3]=vec3[3](vec3(.3700,.130,.0308),vec3(.5095,.115,.0272),vec3(.4438,.175,.0420));
vec4 bell(int i,vec2 base){
 vec3 b=BELL[i];vec2 u=cen+(base-cen)/(1.+dolly*(i==2?.55:.42))-off*(i==2?.55:.42);
 u.x+=swing*sin(t*2.3+float(2-i)*1.7)*(u.y+.03);
 if(abs(u.x-b.x)>b.z||u.y>b.y||u.y<0.)return vec4(0.);
 return vec4(textureLod(art,u,0.).rgb,smoothstep(.5,.72,textureLod(deep,u,0.).r));
}
bool bare(vec2 u){vec2 p=(u-patch_.xy)/patch_.zw;return swing!=0.&&p.x>0.&&p.x<1.&&p.y<.97;}
vec2 warp(vec2 u){
 if(sway>0.){
  float w=sway*smoothstep(.13,.42,distance(u*vec2(1.,1./ratio),face*vec2(1.,1./ratio)));
  u+=w*.0062*vec2(sin(t*1.5+u.y*9.+u.x*4.),cos(t*1.15+u.x*8.)*.6);
 }
 return u;
}
float depth(vec2 u){vec2 v=warp(u);float d=textureLod(deep,v,0.).r;return bare(v)&&v.y<.18?min(d,.03):d;}
void main(){
 vec2 s=gl_FragCoord.xy/res;s.y=1.-s.y;
 float k=res.y/res.x,a=alpha;
 if(box.y>box.x){float x=s.x+box.z*(s.y-.5);a*=smoothstep(box.x,box.x+box.w,x)*(1.-smoothstep(box.y-box.w,box.y,x));if(a<=0.)discard;}
 vec2 q=(s-mid)*vec2(1.,k);q=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*q;
 vec2 base=cen+q*wide*vec2(1.,ratio);
 float ring=0.;
 if(force>0.){vec2 d=(s-shockAt)*vec2(1.,k);float r=length(d),w=.055+shock*.09;ring=exp(-pow((r-shock)/w,2.))*force;base-=normalize(d+1e-5)*ring*.02*wide*vec2(1.,ratio);}
 // Walk from the front of the set to the back until the painting is met.
 vec2 u=base;float d=1.;
 for(int i=0;i<18;i++){
  d=1.-float(i)/17.;u=cen+(base-cen)/(1.+dolly*(d-.45))-off*(d-.45);
  if(depth(u)>=d){
   // Halve the last step until the surface is met.
   float lo=d,hi=min(1.,d+1./17.);
   for(int j=0;j<6;j++){d=(lo+hi)*.5;u=cen+(base-cen)/(1.+dolly*(d-.45))-off*(d-.45);if(depth(u)>=d)lo=d;else hi=d;}
   break;
  }
 }
 vec2 v=warp(u);bool hole=bare(v);float z=depth(u);vec2 w0=(v-patch_.xy)/patch_.zw;
 vec3 c=hole?textureLod(wall,w0,0.).rgb:textureLod(art,v,blur).rgb;
 float front=0.;
 if(swing!=0.)for(int i=0;i<3;i++){vec4 b=bell(i,base);c=mix(c,b.rgb,b.a);z=mix(z,1.,b.a);front=max(front,b.a);}
 float lum=dot(c,vec3(.3,.59,.11));
 if(water>0.){
  float m=water*smoothstep(.0,.13,c.b-c.r)*smoothstep(.16,.4,lum)*(1.-smoothstep(shore,shore+.1,z));
  vec2 w=vec2(n(v*vec2(70.,150.)+vec2(t*.9,t*.4)),n(v*vec2(80.,160.)-vec2(t*.7,-t*.5)))-.5;
  c=mix(c,textureLod(art,v+w*.0055,blur).rgb*(1.+.55*w.x),m);
  c+=m*pow(n(v*vec2(190.,420.)+t*vec2(1.2,.6)),9.)*1.6;
 }
 if(fire>0.){
  // Anything that burns, breathes; lava also crawls.
  float hot=smoothstep(.12,.42,c.r-c.b)*smoothstep(.24,.62,c.r);
  vec2 w=vec2(n(v*46.+vec2(0.,t*1.3)),n(v*52.+vec2(4.,t*1.7)))-.5;
  c=mix(c,textureLod(art,v+w*.006,blur).rgb,hot*.8);
  c*=1.+fire*hot*(.25+1.1*n(v*9.+vec2(t*.7,-t*2.1)));
 }
 if(tide>0.){
  // A flood comes down the slope from the far corner. It takes whatever the
  // lamps have warmed: the street turns to water and the windows go out.
  float e=tide-(v.x+v.y)*.5-(n(v*vec2(11.,15.))-.5)*.16,m=smoothstep(0.,.035,e),warm=smoothstep(.015,.10,c.r-c.b);
  vec2 w=vec2(n(v*vec2(60.,120.)+vec2(t*.8,t*.3)),n(v*vec2(70.,140.)-vec2(t*.5,t*.6)))-.5;
  vec3 sea=vec3(.025,.085,.13)+vec3(.35,.62,.78)*lum*.42+vec3(.5,.75,.9)*pow(n(v*vec2(150.,340.)+w*3.+t*.7),7.)*.8;
  c=mix(c,sea,m*warm);c*=mix(1.,.8,m);
  c+=vec3(.55,.75,.9)*smoothstep(.035,0.,abs(e-.012))*(.25+.75*warm)*smoothstep(.35,.75,n(v*vec2(120.,190.)+t*.6))*.8;
 }
 vec3 b=hole?max(textureLod(wall,w0,3.5).rgb-.42,0.)+max(textureLod(wall,w0,5.2).rgb-.38,0.)*1.3:max(textureLod(art,v,3.5).rgb-.42,0.)+max(textureLod(art,v,5.2).rgb-.38,0.)*1.3;
 b*=1.-front*.75;
 c+=b*bloom;
 if(rays>0.){
  vec3 r=vec3(0.);vec2 g=(light-v)*.045;vec2 y=v;
  for(int i=0;i<14;i++){y+=g;r+=max(textureLod(art,y,3.).rgb-.5,0.)*(1.-float(i)/14.);}
  c+=r*rays*(.8+.35*n(v*vec2(7.,2.)+t*.25));
 }
 if(sun.x>0.){
  // The eclipse: a living corona around the black disc.
  vec2 e=(v-sun)*vec2(1.,1./ratio);float r=length(e),an=atan(e.y,e.x),R=.031;
  float f=fbm(vec2(an*2.2+3.,r*26.-t*.55))*.8+fbm(vec2(an*7.,r*60.-t*1.1))*.5;
  float co=smoothstep(R*.86,R*1.06,r)*exp(-(r-R)*15./(.35+f));
  c+=vec3(1.5,.5,.14)*co*f*1.25+vec3(1.,.36,.12)*exp(-abs(r-R)*230.)*1.4;
 }
 if(eye>0.){
  float r=length((v-eyeAt)*vec2(1.,1./ratio));
  c+=eye*(vec3(2.4,1.1,.25)*exp(-r*r*90000.)+vec3(1.5,.4,.05)*exp(-r*r*14000.)+vec3(1.,.22,.04)*exp(-r*38.)*.32*(.8+.3*n(vec2(t*4.,1.))));
 }
 float f=fog.a*(1.-z*.85)*smoothstep(.28,.8,fbm(v*vec2(3.2,5.)+vec2(t*.055,-t*.012))+.18);
 c=mix(c,fog.rgb,clamp(f,0.,.92));
 c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,sat);
 c=c*gain+lift*(1.-c);
 c+=ring*vec3(1.,.72,.36)*.34;
 c*=expo;
 c=c/(1.+max(max(c.r,c.g),c.b)*.22)*1.16;
 c+=(h(s*res+t*60.)-.5)*.022;
 o=vec4(c*a,a);
}`
const ZERO=[0,0],smooth=k=>k*k*(3-2*k),mix=(a,b,k)=>Array.isArray(a)?a.map((v,i)=>lerp(v,b[i],k)):lerp(a,b,k)
/** A setting may be a value, or [from,to] over the shot when marked. */
export const sweep=(from,to)=>({from,to})
const at=(v,k,t)=>typeof v==='function'?v(t):v&&v.from!==undefined?mix(v.from,v.to,k):v
const DEFAULT={cam:[.5,.5,1],off:ZERO,mid:[.5,.5],dolly:0,fire:0,water:0,sway:0,swing:0,bloom:.5,rays:0,light:[.5,0],
 fog:[0,0,0,0],lift:[0,0,0],gain:[1,1,1],expo:1,sat:1,roll:0,blur:0,eye:0,tide:0,shore:1,eyeAt:ZERO,sun:ZERO,face:[.5,.25],box:[0,0,0,.001]}

const picture=src=>new Promise((yes,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>yes(i);i.onerror=()=>no(Error(src));i.src=src})

/** A video that follows the film's clock: it runs on its own while in step and
 * is only moved when it has drifted. Always silent; the score carries sound. */
const early=new Map()
const download=key=>{
 const from=globalThis.CHIME_FILES?.['video:'+key];if(!from)return Promise.resolve(null)
 // On a slow line the painting plays instead of keeping the player waiting.
 const stop=new AbortController(),late=setTimeout(()=>stop.abort(),15000)
 return fetch(from,{signal:stop.signal}).then(r=>r.ok?r.blob():null).catch(()=>null).finally(()=>clearTimeout(late))
}
/** Starts fetching the videos of a reel that is about to be shown. */
export const fetchAhead=reel=>{for(const {clip} of reel.shots)if(clip&&!early.has(clip))early.set(clip,download(clip))}
const footage=async key=>{
 // Through a blob: Safari refuses plain addresses without byte ranges.
 const data=await early.get(key)||await download(key);early.delete(key);if(!data)return null
 const src=URL.createObjectURL(data.type?data:new Blob([data],{type:'video/mp4'}))
 return new Promise(yes=>{
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=src
 let ready=false;const give=ok=>{if(ready)return;ready=true;clearTimeout(late);yes(ok?{
  at(t){if(v.paused&&t<v.duration-.05){v.currentTime=t;v.play().catch(()=>{})}else if(Math.abs(v.currentTime-t)>.35&&!v.seeking&&t<v.duration)v.currentTime=t;return v.readyState>1?v:null},
  rest(){if(!v.paused)v.pause()},drop(){v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(src)}}:null)}
 const late=setTimeout(()=>give(false),12000)
 v.oncanplaythrough=()=>give(true);v.onloadeddata=()=>give(true);v.onerror=()=>give(false);v.load()
})}

export class Film{
 /** `stage` holds the two canvases; `reel` is a script from films/. */
 constructor(stage,reel,W,H,dpr=1){
  this.reel=reel;this.t=0;this.tex=new Map()
  const make=()=>{const c=document.createElement('canvas');c.className='film-layer';stage.appendChild(c);return c}
  this.canvas=make();this.over=make()
  const gl=this.gl=this.canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:!!reel.capture,powerPreference:'high-performance'})
  if(!gl)throw Error('no webgl2')
  this.g=this.over.getContext('2d')
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'shader');return s}
  const p=this.program=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,VERT));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(p);gl.useProgram(p)
  for(const [i,n] of ['art','deep','wall'].entries())gl.uniform1i(gl.getUniformLocation(p,n),i)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const slot=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,2,gl.FLOAT,false,0,0)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  this.at=new Map();this.resize(W,H,dpr)
 }
 resize(W,H,dpr=1){
  this.W=W;this.H=H
  for(const [c,k] of [[this.canvas,Math.min(dpr,this.reel.sharp||1.6)],[this.over,Math.min(Math.max(1,dpr),2)]]){c.width=Math.round(W*k);c.height=Math.round(H*k);c.style.width=W+'px';c.style.height=H+'px'}
  this.gl.viewport(0,0,this.canvas.width,this.canvas.height);this.k=this.over.width/W
 }
 /** Downloads and uploads every painting before the first frame. */
 async load(progress){
  const all=[...new Set(this.reel.shots.flatMap(s=>(s.panels||[s]).map(p=>p.art).filter(Boolean)))];let done=0
  const moving=this.reel.shots.filter(s=>s.clip),step=()=>progress?.(++done/(all.length+moving.length))
  const plate=this.reel.shots.find(s=>s.wall)?.wall;if(plate)this.wall=this.upload(await picture(link(plate)),true)
  this.cast=new Map(await Promise.all((this.reel.cast||[]).map(async k=>[k,await picture(link(k))])))
  await Promise.all([['LonggeSerif','第'],['Cinzel','A']].map(([f,s])=>document.fonts?.load('600 40px '+f,s))).catch(()=>{})
  // Moving shots are short videos; if one will not load, its painting plays.
  this.clips=new Map()
  await Promise.all(moving.map(async s=>{const c=await (this.reel.frames||footage)(s.clip);if(c)this.clips.set(s.clip,c);step()}))
  if(this.closed)return this.dropClips()
  await Promise.all(all.map(async key=>{
   const [art,deep]=await Promise.all([picture(link(key)),picture(link('deep'+key))]);if(this.closed)return
   this.tex.set(key,{art:this.upload(art,true),deep:this.upload(deep),ratio:art.width/art.height});step()
  }))
 }
 upload(img,mips){
  const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  if(mips)gl.generateMipmap(gl.TEXTURE_2D);return t
 }
 set(name,v){
  const gl=this.gl;let a=this.at.get(name);if(a===undefined)this.at.set(name,a=gl.getUniformLocation(this.program,name))
  if(a===null)return
  if(!Array.isArray(v))gl.uniform1f(a,v);else gl['uniform'+v.length+'fv'](a,v)
 }
 /** One painting, at k of its shot. */
 paint(p,k,t,alpha,shake){
  const gl=this.gl,tex=this.tex.get(p.art);if(!tex)return
  const get=n=>at(p[n]??DEFAULT[n],k,t),[x,y,w]=get('cam'),W=this.canvas.width,H=this.canvas.height
  // Never look past the edge of a painting.
  const mid=get('mid'),hw=w/2,hh=w*tex.ratio*H/W/2,full=mid[0]===.5&&!p.free
  const cen=[(full?clamp(x,hw,1-hw):x)+shake[0]*w,(full?clamp(y,Math.min(.5,hh),Math.max(.5,1-hh)):p.crown?Math.max(y,hh*.93):y)+shake[1]*w]
  // Kept even while still black: whatever is drawn on top asks for it.
  this.lens={cen,w,mid,ratio:tex.ratio,off:get('off'),dolly:get('dolly')};if(alpha<=0)return
  this.set('cen',cen)
  this.set('wide',w);this.set('ratio',tex.ratio);this.set('mid',mid);this.set('res',[W,H]);this.set('t',t+(p.phase||0));this.set('alpha',alpha)
  for(const n of ['off','dolly','fire','water','sway','swing','bloom','rays','light','fog','lift','gain','expo','sat','roll','blur','eye','tide','shore','eyeAt','sun','face','box'])this.set(n,get(n))
  const s=p.shock&&t-p.shock.at
  this.set('force',s>0&&s<1.8?p.shock.power*(1-s/1.8):0);this.set('shock',s>0?out(s/1.8)*.95:0);this.set('shockAt',p.shock?.from||[.5,.5])
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex.art);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex.deep)
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.wall||null);this.set('patch_',p.patch||[0,0,1,1]);
  // A slanted window touches only its own strip of the screen.
  const b=get('box'),cut=b[1]>b[0],lean=Math.abs(b[2])/2+.002
  if(cut){const l=Math.max(0,Math.floor((b[0]-lean)*W)),r=Math.min(W,Math.ceil((b[1]+lean)*W));if(r<=l)return;gl.enable(gl.SCISSOR_TEST);gl.scissor(l,0,r-l,H)}
  gl.drawArrays(gl.TRIANGLES,0,3);if(cut)gl.disable(gl.SCISSOR_TEST)
 }
 /** Where a point of the painting just drawn is on the screen, and how many
  * pixels one painting is wide there; d is how near it stands, 0 to 1. */
 place(u,v,d=.5){
  const {cen,w,mid,ratio,off,dolly}=this.lens,m=1+dolly*(d-.45),{W,H}=this
  return [(((u+off[0]*(d-.45)-cen[0])*m)/w+mid[0])*W,(((v+off[1]*(d-.45)-cen[1])*m)/(w*ratio)*W/H+mid[1])*H,W/w*m]
 }
 /** Draws second t of the film. Any t, in any order. */
 draw(t){
  this.t=t
  const gl=this.gl,g=this.g,W=this.W,H=this.H;gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)
  let jolt=0;for(const j of this.reel.jolts||[])if(t>=j.at&&t<j.at+j.len)jolt+=j.power*(1-(t-j.at)/j.len)**2
  const shake=[jolt*sin(t*71)*.6,jolt*sin(t*83+1)]
  for(const s of this.reel.shots){
   const u=t-s.at;if(u<0||u>s.len)continue
   if(this.clips?.has(s.clip))continue
   const k=(s.ease||smooth)(u/s.len),a=px(s.fade?u/s.fade:1)
   for(const p of s.panels||[s]){
    const w=u-(p.wait||0);if(w<0)continue
    const q=p.slide?{...p,...p.slide(out(px(w/(p.take||.32))),k)}:p
    this.paint({...q,free:!!s.panels},k,t,a*px(w/(p.take?.08:.001))*(s.dim?s.dim(u):1),shake)
   }
  }
  g.setTransform(this.k,0,0,this.k,0,0);g.clearRect(0,0,W,H)
  for(const s of this.reel.shots){
   const u=t-s.at,c=this.clips?.get(s.clip),on=u>=0&&u<=s.len
   if(c&&!on)c.rest?.()
   if(!on)continue
   const v=c?.at((s.from||0)+u)
   if(v){
    const w=v.videoWidth||v.width,h=v.videoHeight||v.height,z=Math.max(W/w,H/h)*(1.012+(s.push||0)*u/s.len),y=s.shift||0
    g.globalAlpha=px(s.fade?u/s.fade:1);g.drawImage(v,(W-w*z)/2+shake[0]*W,(H-h*z)*(.5+y)+shake[1]*H,w*z,h*z);g.globalAlpha=1
   }
   if(!c||s.both)s.over?.(g,u,this,s)
  }
  const f=this.reel.flash?.(t),veil=()=>{g.fillStyle=shade(f.c||'#fff3dc',px(f.a));g.fillRect(0,0,W,H)},dark=f?.c==='#000000'
  if(f?.a>0&&!dark)veil()
  this.bars(g,W,H,t)
  for(const c of this.reel.captions)if(t>=c.at&&t<c.at+c.len)caption(g,c,t-c.at,W,H)
  if(f?.a>0&&dark)veil()
 }
 bars(g,W,H,t){
  // Edges fall off; the bars close in on the first breath and open at the end.
  const v=g.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,W*.62);v.addColorStop(0,'#0000');v.addColorStop(1,'#000000a8');g.fillStyle=v;g.fillRect(0,0,W,H)
  const h=H*.072*(this.reel.frame?.(t)??1);g.fillStyle='#000';g.fillRect(0,0,W,h);g.fillRect(0,H-h,W,h)
 }
 dropClips(){for(const c of this.clips?.values()||[])c.drop?.()}
 close(){
  this.closed=true;this.dropClips();this.canvas.remove();this.over.remove()
  for(const t of this.tex.values()){this.gl.deleteTexture(t.art);this.gl.deleteTexture(t.deep)}
  this.tex.clear();this.gl.getExtension('WEBGL_lose_context')?.loseContext()
 }
}

/** Type arrives letter by letter out of a soft glow, and leaves together. */
export function caption(g,c,u,W,H){
 // English has three letters where Chinese has one: smaller, closer, faster.
 const line=tr(c.text),latin=line!==c.text,chars=[...line],pace=(c.pace??.075)*(latin?Math.min(1,c.text.length*1.15/chars.length):1),end=px((c.len-u)/.5)
 let size=H*(c.size||.062)*(latin?.86:1),gap=size*(latin?.05:c.gap??.26)
 g.save();g.textBaseline='middle';g.textAlign='left';g.font='600 '+size+'px '+textFace
 let w=chars.map(s=>g.measureText(s).width),full=w.reduce((a,b)=>a+b,0)+gap*(chars.length-1)
 if(latin&&full>W*.88){const k=W*.88/full;size*=k;gap*=k;full*=k;w=w.map(n=>n*k);g.font='600 '+size+'px '+textFace}
 let x=W*(c.x??.5)-full/2;const y=H*(c.y??.8)
 for(const [i,s] of chars.entries()){
  const k=smooth(px((u-i*pace)/.6))*end
  if(k>0){
   g.globalAlpha=k;g.shadowColor=c.glow||'#000';g.shadowBlur=size*(.35+(1-k)*.7);g.shadowOffsetY=c.glow?0:1.5
   g.fillStyle=c.gold?vert(g,y-size/2,size,'#fff6da','#e9c98a','#b98a4d'):'#f3ead8'
   const dy=(1-k)*size*.16;g.fillText(s,x,y+dy)
   if(c.glow)g.fillText(s,x,y+dy)
  }
  x+=w[i]+gap
 }
 // Who says it, small, over the line.
 if(c.by){g.globalAlpha=smooth(px(u/.5))*end*.9;g.font='600 '+size*(latin?.72:.56)+'px '+textFace;g.textAlign='center';g.fillStyle='#e6c88e';g.shadowColor='#000';g.shadowBlur=size*.3;g.fillText(c.by,W*(c.x??.5),y-size*1.12)}
 g.restore()
}

/** Floating sparks, dust or snow. The same t always draws the same sky. */
export function motes(g,t,W,H,{n=50,c=['#ffb464','#ff7a2e'],rise=.07,drift=.03,size=1,a=1,seed=0}){
 const r=i=>{const s=Math.sin(i*127.1+seed*31.7)*43758.5453;return s-Math.floor(s)}
 g.save();g.globalCompositeOperation='lighter'
 for(let i=0;i<n;i++){
  const near=r(i+.3)**3,v=(.4+.9*r(i+.7))*(1+near*2.2),x=((r(i)+drift*v*t+.02*sin(t*(.5+r(i+9))+i))%1+1)%1,y=((r(i+4)-rise*v*t)%1+1)%1
  const s=H*.0028*size*(.6+near*5.5),b=a*(near>.45?.32:.85)*(.55+.45*sin(t*(2+3*r(i+5))+i*3))*px(y*9)*px((1-y)*9)
  glowAt(g,c[i%c.length],x*W,y*H,s*(near>.45?3.4:2.6),b)
  if(near<=.45){g.globalAlpha=px(b*1.4);g.fillStyle='#fff3d8';g.fillRect(x*W-s*.22,y*H-s*.22,s*.44,s*.44);g.globalAlpha=1}
 }
 g.restore()
}
export {glowAt,shade,vert,line,poly,star,lozenge,px,out,sin,cos,PI,tau,smooth}
