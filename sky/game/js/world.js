/* world.js — 天穹、海洋、无限地形区块（路面/地形/植被/建筑/路灯）、桥、地标、雨雪、粒子。地图差异由 G.theme 决定 */
(() => {
'use strict';
const { Geo, U, Road, CHUNK } = G, V3 = THREE.Vector3, C = THREE.Color, NCH = 13;
const W = G.World = {};
const SM = o => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
const std = (o, p = {}) => G.patch(new THREE.MeshStandardMaterial(o), p);

// ───────── 天穹：烘焙好的大气与云 + 日轮 + 远山剪影 ─────────
const skyMat = () => SM({ side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`,
  fragmentShader: `varying vec3 vD;${G.glsl}
  float ridge(float a,float f,float o){return texture2D(tNoise,vec2(a*f+o,o*3.1)).r*.62+texture2D(tNoise,vec2(a*f*3.7+o,.37+o)).g*.27+texture2D(tNoise,vec2(a*f*13.+o,.71+o)).r*.11;}
  void main(){vec3 d=normalize(vD);vec3 c=skyMap(d,0.);float cs=dot(d,uSun);
    if(uNight<.99){float cl=textureLod(tSkyD,d,0.).a;c+=uSunC*smoothstep(.99985,.99993,cs)*9.*(1.-uNight)*(1.-smoothstep(.25,.9,cl)*.97)*step(0.,d.y);}
    float a=atan(d.x,-d.z);float R=smoothstep(-.10,.30,a)*smoothstep(3.1,2.4,a),Lf=smoothstep(-.02,-.35,a)*smoothstep(-3.1,-2.4,a);float side=max(R,Lf*uRidge.x);
    if(side>.01&&d.y<.3){vec3 f=fogCol(d);for(int i=0;i<4;i++){float fi=float(i);float n=ridge(a,.13+.05*fi,.2+fi*.23);float h=side*uRidge.y*(.020+.115*n*n*1.6*(1.-fi*.21))-.004;float w=fwidth(d.y)*.8;float k=smoothstep(h+w,h-w,d.y);if(k<=0.)continue;
        float n2=ridge(a+.012,.13+.05*fi,.2+fi*.23);float lit=clamp(.5+(n-n2)*18.*sign(uSun.x-d.x+.001),0.,1.);vec3 rk=mix(uTC[2],uTC[1],.6)*(uSunC*(.012+.075*lit)+f*.32);
        float sn=uRidge.z*smoothstep(.35,.62,d.y/max(h,.001)+(texture2D(tNoise,vec2(a*3.,d.y*9.)).r-.5)*.9);rk=mix(rk,(uSunC*(.05+.26*lit)+f*.55)*vec3(.92,.96,1.),sn);
        vec3 m=mix(rk,f,.86-.17*fi);m=mix(m,vec3(.012,.013,.026)+f*.35,uNight*.85);
        float y=d.y/max(h,.001);vec2 g=vec2(a*330.,d.y*1100.);float tw=step(.94,hash21(floor(g)))*step(y,.55)*side*uRidge.w*2.;vec2 q=fract(g)-.5;m+=uNight*tw*smoothstep(.42,.0,length(q))*mix(vec3(1.7,1.0,.5),mix(vec3(1.5,.3,.9),vec3(.3,1.1,1.6),hash21(floor(g)+7.)),step(.7,hash21(floor(g)+3.)))*(.7+.3*sin(uTime*3.+g.x));c=mix(c,m,k);}}
    gl_FragColor=vec4(c,1.);}` });

// ───────── 海洋 ─────────
const WAVE = `
const float K0=6.2831853/1920.;
vec3 wave(vec2 p,float fade){vec3 o=vec3(0.);
  #define WV(kx,kz,a,sp) {float ph=K0*(kx*p.x+kz*p.y)+uTime*sp;float am=a*fade;o.y+=am*sin(ph);o.xz-=am*.8*normalize(vec2(kx,kz))*cos(ph);}
  WV(-46.,12.,.50,1.15) WV(-71.,-31.,.30,1.5) WV(-118.,64.,.16,2.1) WV(-30.,38.,.34,.9) WV(-167.,-83.,.08,2.7) return o;}`;
const oceanMat = () => SM({
  vertexShader: `varying vec3 vWP;varying float vH;varying float vF;${G.glsl}${WAVE}
    void main(){vec4 w=modelMatrix*vec4(position,1.);float L=length(w.xz-cameraPosition.xz);float f=smoothstep(620.,40.,L);float u=w.x-roadX(-w.z);f*=mix(.35+.65*smoothstep(-55.,-140.,u),1.,uSea.y);
    vec3 o=wave(w.xz,f);vH=o.y;vF=f;w.xyz+=o;vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vWP;varying float vH;varying float vF;uniform sampler2D tWaterN;${G.glsl}
    void main(){vec3 V=cameraPosition-vWP;float L=length(V);V/=L;vec2 p=vWP.xz;float K=1./1920.;
      vec2 n1=texture2D(tWaterN,p*(41.*K)+vec2(uTime*.011,uTime*.005)).xy-.5,n2=texture2D(tWaterN,p.yx*(133.*K)+vec2(-uTime*.026,uTime*.021)).xy-.5,n3=texture2D(tWaterN,p*(11.*K)-vec2(uTime*.004,0.)).xy-.5,n4=texture2D(tWaterN,p*(427.*K)+vec2(uTime*.05,-uTime*.041)).xy-.5,n5=texture2D(tWaterN,p.yx*(1130.*K)+vec2(uTime*.09,uTime*.07)).xy-.5;
      float f2=smoothstep(900.,60.,L),f4=smoothstep(240.,20.,L),f5=smoothstep(70.,6.,L);vec2 nn=n3*.42+n1*.50+n2*.42*f2+n4*.36*f4+n5*.26*f5;vec3 N=normalize(vec3(nn.x*.62,1.,nn.y*.62));
      float rg=mix(.10,.42,smoothstep(20.,1600.,L));float ndv=max(dot(N,V),.001);float F=.02+.98*pow(1.-ndv,5.)/(1.+rg*5.);vec3 R=reflect(-V,N);R.y=abs(R.y)+rg*.10;R=normalize(R);
      vec3 sky=min(skyMap(R,rg*9.),vec3(4.));float u=p.x-roadX(-p.y);float shal=smoothstep(-125.,-25.,u)*(1.-uSea.y);
      vec3 E=uSunC*max(uSun.y,.1)*.32+skyMap(vec3(0.,1.,0.),7.)*.9;vec3 body=mix(vec3(.006,.030,.045),vec3(.035,.165,.155),shal*.8)*E*mix(1.,.25,uNight);
      float bk=pow(max(dot(-V,uSun),0.),3.);body+=vec3(.020,.115,.095)*uSunC*(.10+.55*bk)*max(vH+.15,0.)*.55*(1.-uNight);body+=vec3(.003,.008,.014)*uNight;
      vec3 c=mix(body,sky,clamp(F,0.,1.));
      vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.);float a2=mix(.0009,.010,smoothstep(20.,900.,L));float dd=nh*nh*(a2-1.)+1.;float D=a2/(3.14159*dd*dd);float Fs=.02+.98*pow(1.-max(dot(H,V),0.),5.);
      c+=min(uSunC*D*Fs*.10*smoothstep(-.02,.06,uSun.y),vec3(22.))*(1.-uNight*.97);c+=uNight*vec3(.10,.16,.30)*pow(nh,240.)*3.;
      float fo=texture2D(tNoise,p*(30.*K)+vec2(uTime*.01,0.)).a*texture2D(tNoise,p*(230.*K)-vec2(uTime*.016,0.)).g;float fi=texture2D(tNoise,p*(690.*K)).r;float cap=smoothstep(.34,1.0,vH*vF+n3.x*.7)*smoothstep(.34,.66,fo+.10+fi*.12);
      c=mix(c,(E*.33+uSunC*.05)*mix(1.,.5,uNight),cap*.85);
      c+=uNight*uLampK*lampCol(floor(-p.y/60.+.5))*exp(-abs(u)*.022)*.05*(.4+N.x*2.);
      c+=vec3(.4,.5,.8)*uFlash*F*.8;
      gl_FragColor=vec4(applyFog(c,vWP),1.);}` });

// ───────── 地形：草、岩（三平面贴图与岩层）、沙、雪；配色由地图主题给出 ─────────
const terrainMat = () => std({ color: '#fff', roughness: .95, metalness: 0 }, { key: 'terrain', lamp: .48,
  vPars: 'attribute float aU;varying float vU;varying vec3 vON;', vBegin: 'vU=aU;vON=normal;',
  pars: `varying float vU;varying vec3 vON;float gWet,gRk,gSn,gH;${G.glslBump}`,
  color: `{float K=1./1920.;vec3 wp=vWP,gn=normalize(vON);vec4 a=texture2D(tNoise,wp.xz*(26.*K)),b=texture2D(tNoise,wp.xz*(170.*K)),e=texture2D(tNoise,wp.zx*(700.*K)),e2=texture2D(tNoise,wp.xz*(2900.*K));
    float t1=triN(wp,gn,.055),t2=triN(wp,gn,.36);float slope=1.-gn.y;
    float warp=(t1-.5)*5.+a.r*4.;float st=texture2D(tNoise,vec2((wp.x+wp.z)*.0016,(wp.y+warp)*.028)).g,st2=texture2D(tNoise,vec2((wp.x+wp.z)*.004,(wp.y+warp*.5)*.21)).r;
    float gm=smoothstep(.36,.66,a.r*.66+b.g*.34);vec3 grass=mix(uTC[0],uTC[1],gm)*(.50+.50*b.r+.30*e.r+.25*e2.r);grass=mix(grass,grass*vec3(1.16,1.02,.80),smoothstep(.55,.8,e.g)*.6);
    vec3 rock=mix(uTC[2],uTC[3],clamp(mix(t1,st*.65+st2*.35,uTP.y)*1.35-.17,0.,1.));rock*=(.42+.75*t2+.25*t1);rock*=mix(1.,.60+.8*st2,uTP.y*.8);rock=mix(rock,rock*vec3(.50,.47,.46),smoothstep(.60,.82,b.r)*.55*(1.-uTP.y*.6));
    gRk=smoothstep(uTP.z,uTP.z+.20,slope+(t2-.5)*.22+(b.r-.5)*.10);vec3 col=mix(grass,rock,gRk);
    float sd=smoothstep(3.6,1.8,wp.y+(a.g-.5)*2.)*uSea.x;col=mix(col,mix(uTC[4]*(.72+.4*e.g+.2*e2.r),rock*.7,smoothstep(.25,.5,slope)),sd);
    gWet=smoothstep(1.15,.25,wp.y+(b.g-.5)*.5)*uSea.x;col*=mix(1.,.42,gWet);
    float sh=smoothstep(12.5,8.2,abs(vU)+(b.r-.5)*4.)*step(3.,wp.y);vec3 gv=uTC[5]*(.45+.55*e.r+.45*e2.b*step(.35,e2.b));col=mix(col,gv,sh*.9);
    gSn=uTP.x*smoothstep(.56,.30,slope+(t2-.5)*.35-(t1-.5)*.25);col=mix(col,vec3(.80,.84,.90)*(.86+.14*e.r+.06*b.r),gSn);gWet=max(gWet,max(uNight*.45,uTP.w*(.4+.4*b.g)*(1.-gRk*.5)));
    col*=.82+.36*a.g;gH=mix((e.r*.10+b.r*.30)*(1.-gSn*.8),t2*.62+t1*2.2+st2*.5*uTP.y,gRk*(1.-gSn*.85))+e2.r*.030*(1.-gSn*.6);diffuseColor.rgb=col*mix(1.,.62,uNight*(1.-uTP.x*.4));}`,
  rough: 'roughnessFactor=mix(mix(.96,.80,gSn),.36,gWet);',
  normal: `{float L=length(vViewPosition),fp=length(fwidth(vWP));normal=bumpN(-vViewPosition,normal,gH,smoothstep(520.,40.,L)*.9/(1.+fp*fp*9.));}`,
  emis: 'if(gSn>.01){vec3 V=normalize(cameraPosition-vWP);float g=hash21(floor(vWP.xz*28.));totalEmissiveRadiance+=uSunC*step(.988,g)*pow(max(dot(normalize(V+uSun),normalize(wn+(vec3(hash21(floor(vWP.xz*28.)+3.),.5,hash21(floor(vWP.xz*28.)+7.))-.5)*.8)),0.),40.)*gSn*(1.-uNight)*smoothstep(40.,6.,length(cameraPosition-vWP));}' });

const roadMat = () => std({ color: '#fff', roughness: .85, metalness: 0, envMapIntensity: .8 }, { key: 'road', lamp: .55, uniforms: {},
  vPars: 'attribute float aU;varying float vU;', vBegin: 'vU=aU;',
  pars: `varying float vU;uniform sampler2D tMirror,tWaterN;uniform mat4 uMirM;float gLine,gPud,gHt,gSnw;${G.glslBump}
    vec2 ripple(vec2 p,float t){vec2 r=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.6+float(k)*.9)+float(k)*7.3;vec2 id=floor(q);vec2 f=fract(q)-.5;float h=hash21(id+float(k)*31.);float tt=fract(t*(1.1+h*.6)+h*9.);
      vec2 o=vec2(hash21(id+3.),hash21(id+9.))*.4-.2;vec2 d=f-o;float l=length(d);float w=sin((l-tt*.42)*46.)*smoothstep(.07,.0,abs(l-tt*.42))*(1.-tt);r+=d/max(l,.01)*w;}return r;}`,
  color: `{float K=1./1920.;vec2 p=vec2(vU,-vWP.z);vec4 a=texture2D(tNoise,vWP.xz*(22.*K)),b=texture2D(tNoise,vWP.zx*(117.*K)),e=texture2D(tNoise,vWP.xz*(1030.*K)),e2=texture2D(tNoise,vWP.zx*(2310.*K)+.37),m=texture2D(tNoise,vec2(vU*.09,-vWP.z*(31.*K)));
    float au=abs(vU),L=length(cameraPosition-vWP);float ag=mix(e.b*.5+e2.b*.5,.5,smoothstep(8.,46.,L));                                       // 骨料
    vec3 c=mix(vec3(.026,.027,.030),vec3(.088,.087,.086),ag*.72+b.r*.28);c+=vec3(.10,.095,.085)*step(.93,e2.b)*smoothstep(26.,4.,L);c*=.74+.52*a.r;gHt=ag*.0065;
    float tr=smoothstep(.85,.1,abs(au-2.25))+smoothstep(.85,.1,abs(au-4.1));c*=1.-.26*tr*(.6+.6*m.r);c*=1.-.18*smoothstep(.5,0.,abs(au-3.2))*m.g;                   // 轮迹与油迹
    float ck=texture2D(tNoise,vWP.xz*(64.*K)+.3).a;float cr=smoothstep(.90,.985,ck)*smoothstep(.42,.6,a.g);c=mix(c,vec3(.010),cr*.85);gHt-=cr*.006;                     // 裂缝与灌缝
    float pt=step(.82,hash21(vec2(floor(p.y/9.),floor(vU/3.3))))*smoothstep(0.,.05,min(fract(p.y/9.)*9.,min((1.-fract(p.y/9.))*9.,min(fract(vU/3.3)*3.3,(1.-fract(vU/3.3))*3.3))));c=mix(c,c*.55,pt*.8);
    float sk=smoothstep(.62,.85,texture2D(tNoise,vec2(vU*.35+sin(p.y*.02)*.2,-vWP.z*(7.*K))).r)*smoothstep(.5,.0,abs(fract(au*.62)-.5)-.12);c*=1.-.45*sk*tr;
    float wear=smoothstep(.16,.50,b.g*.6+e.r*.4+.10);float yl=smoothstep(.02,.0,abs(au-.17)-.055),wl=smoothstep(.02,.0,abs(au-5.85)-.06);
    float arrow=0.;{float s=mod(p.y,120.)-60.;float lu=vU-3.2;if(vU>0.&&abs(lu)<1.1&&abs(s)<8.){float z=mod(s+8.,4.)-2.;arrow=smoothstep(.16,.1,abs(z+abs(lu)*1.2-.6));}}
    c=mix(c,vec3(.60,.30,.022)*(.7+.4*e.r),yl*wear);c=mix(c,vec3(.56,.55,.52)*(.7+.4*e.r),max(wl,arrow*.55)*wear);gLine=max(yl,max(wl,arrow*.55))*wear;gHt+=gLine*.003;
    float gr=smoothstep(6.05,6.75,au+(b.r-.5)*.9+(e.r-.5)*.3);c=mix(c,uTC[5]*(.45+.55*e.r+.45*e2.b*step(.4,e2.b)),gr);
    gSnw=uTP.x*clamp(smoothstep(4.7,6.6,au+(b.r-.5)*2.2)+smoothstep(.46,.74,a.g*.5+b.r*.5)*(1.-tr*.8)*.75,0.,1.);c=mix(c,vec3(.74,.78,.85)*(.85+.2*e.r),gSnw);
    gPud=smoothstep(.40,.62,a.g*.7+b.r*.3)*(1.-gr*.6);c*=1.-.35*uTP.w*(1.-uNight);
    vec2 cd=vWP.xz-uPlayer.xz;float hh=max(uPlayer.y-vWP.y,.6);float so=.62/(1.+hh*hh*.16)*exp(-dot(cd,cd)/(2.2+hh*hh*.55));c*=1.-so;                                      // 机体接触阴影
    diffuseColor.rgb=c*mix(1.,.5,uNight);}`,
  rough: 'roughnessFactor=mix(mix(mix(.80,.52,gLine),.86,gSnw),mix(.42,.10,gPud),uNight);roughnessFactor=mix(roughnessFactor,.45,uTP.w*(1.-uNight)*.6);',
  normal: `{float L=length(vViewPosition);normal=bumpN(-vViewPosition,normal,gHt,mix(1.,mix(.5,.04,gPud),uNight)*smoothstep(60.,5.,L));}`,
  emis: `if(uNight>.01){vec3 V=cameraPosition-vWP;float L=length(V);V/=L;vec4 mp=uMirM*vec4(vWP,1.);vec2 mu=mp.xy/mp.w;
      vec2 rp=ripple(vWP.xz,uTime)*smoothstep(45.,6.,L);vec2 g=texture2D(tNoise,vWP.xz*(260./1920.)).rg-.5;
      float dp=length(vWP.xz-uPlayer.xz);float al=max(uPlayer.y-vWP.y-1.,0.);float dw=sin(dp*5.-uTime*26.)*smoothstep(7.,1.5,dp)/(1.+al*al*.12);rp+=normalize(vWP.xz-uPlayer.xz+1e-3)*dw*.5; // 桨流吹出的水纹
      mu+=(rp*.030+g*mix(.05,.010,gPud))*vec2(1.,1.6);
      float spread=mix(.020,.0045,gPud);vec3 r=vec3(0.);float wt=0.;for(int i=-3;i<=4;i++){float fi=float(i);float w=exp(-fi*fi*.12);r+=min(texture2D(tMirror,mu+vec2(0.,fi*spread)).rgb,vec3(9.))*w;wt+=w;}r/=wt;
      float F=mix(.24,.98,pow(1.-max(dot(wn,V),0.),3.2));totalEmissiveRadiance+=r*F*mix(.42,1.,gPud)*uNight*(1.-gSnw);
      totalEmissiveRadiance+=vec3(.10,.12,.18)*length(rp)*gPud*uNight*.35;}
    {float z=mod(-vWP.z,12.)-6.;float rf=smoothstep(.07,.05,max(abs(z),abs(abs(vU)-.17)*.8));totalEmissiveRadiance+=mix(vec3(1.,.48,.05),vec3(1.),0.)*rf*(uNight*1.6+.05);}` });

// 拍岸浪：沿海岸线的条带，aD = 离岸距离
const surfMat = () => SM({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: `attribute float aD;varying float vD;varying vec3 vWP;${G.glsl}${WAVE}
    void main(){vD=aD;vec4 w=modelMatrix*vec4(position,1.);float L=length(w.xz-cameraPosition.xz);float u=w.x-roadX(-w.z);float f=smoothstep(620.,40.,L)*(.35+.65*smoothstep(-55.,-140.,u));
    if(aD>0.){vec3 o=wave(w.xz,f);w.y=o.y+.16+.5*smoothstep(26.,8.,aD)*max(0.,sin(aD*.30+uTime*1.25+sin(w.z*.031)*1.7));}vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying float vD;varying vec3 vWP;${G.glsl}
    void main(){float K=1./1920.;vec2 p=vWP.xz;float wob=(texture2D(tNoise,p*(28.*K)).r-.5)*9.;float D=vD+wob*.6;
      float t1=texture2D(tNoise,p*(150.*K)+vec2(uTime*.02,0.)).a,t2=texture2D(tNoise,p*(310.*K)-vec2(uTime*.03,.01*uTime)).g,t3=texture2D(tNoise,p*(960.*K)+vec2(uTime*.03,0.)).r;float web=clamp(t1*.62+t2*.42+(t3-.5)*.45,0.,1.);
      float ph=D*.30+uTime*1.25+sin(p.y*.031)*1.7;float cr=fract(ph/6.2832);           // 浪峰向岸推进
      float line=smoothstep(.0,.08,cr)*smoothstep(.62,.10,cr);float env=smoothstep(44.,24.,vD)*smoothstep(-6.5,-1.,vD+2.4*sin(uTime*.62+p.y*.02));
      float near=smoothstep(12.,0.,vD);float a=line*smoothstep(.30,.78,web+line*.42)*env;a=max(a,near*env*smoothstep(.40,.82,web)*.85);
      a+=env*web*web*.20*smoothstep(34.,6.,vD);a=clamp(a,0.,1.);
      vec3 E=uSunC*max(uSun.y,.1)*.34+skyMap(vec3(0.,1.,0.),7.)*.95;vec3 c=mix(E*.62+uSunC*.05,vec3(.17,.21,.34),uNight)*(.62+.5*t2);c+=uNight*lampLight(vWP,vec3(0.,1.,0.))*.4+vec3(.5,.6,.9)*uFlash*.5;
      vec3 tq=mix(vec3(.045,.20,.185)*E,vec3(.01,.04,.06),uNight);float ba=env*.34*smoothstep(-1.,8.,vD);
      float A=max(a,ba);c=mix(tq,c,a/max(A,.001));gl_FragColor=vec4(applyFog(c,vWP),A*smoothstep(48.,40.,vD));}` });

// ───────── 共享道具几何/材质 ─────────
const P = {};
const SWAY = (amp, h) => `{vec3 ip=vec3(0.);
#ifdef USE_INSTANCING
ip=instanceMatrix[3].xyz;
#endif
vec3 wip=(modelMatrix*vec4(ip,1.)).xyz;float hh=max(position.y,0.)/${h.toFixed(1)};float ph=wip.x*.13+wip.z*.09;
float pl=exp(-length(wip.xz-uPlayer.xz)*.16)*uPlayerV;
transformed.x+=${amp.toFixed(2)}*hh*hh*(sin(uTime*1.7+ph)+.5*sin(uTime*4.1+ph*3.)+pl*2.5*sin(uTime*19.+ph));
transformed.z+=${amp.toFixed(2)}*.7*hh*hh*(cos(uTime*1.3+ph)+pl*2.5*cos(uTime*17.+ph));}`;
const jitter = (g, k, seed) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = [Math.round(v.x * 50), Math.round(v.y * 50), Math.round(v.z * 50)]; const n = G.fbm(q[0] * .031 + seed, q[1] * .031 + q[2] * .043 + 90, 3) - .5; v.multiplyScalar(1 + n * k); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
const setUV = (g, f) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const [a, b] = f(u.getX(i), u.getY(i)); u.setXY(i, a, b); } return g; };
const initProps = () => {
  // 棕榈：弯曲树干 + 羽状叶
  const trunk = [], H = 10.5; for (let i = 0; i < 9; i++) { const t = i / 9, t2 = (i + 1) / 9, x = v => 1.1 * v * v; trunk.push(Geo.tube([x(t), t * H, 0], [x(t2), t2 * H, 0], .215 - t * .09, 8, .185 - t2 * .09)); }
  P.palmTrunk = Geo.tint(Geo.merge(trunk), '#7a6550');
  const fr = []; for (let k = 0; k < 26; k++) { const a = k * 2.4, up = 1.12 - (k / 26) * 1.75, L = 3.3 + (k % 3) * .35, secs = []; for (let i = 0; i <= 6; i++) { const t = i / 6, r = L * t * Math.cos(up * .7), y = L * (Math.sin(up) * t - .95 * t * t * (1 - up * .25)), w = .62 * Math.sin(Math.min(1, t * 1.6 + .12) * 1.57) * (1 - t * t * .5); const ca = Math.cos(a), sa = Math.sin(a); secs.push([[r * ca - w * sa, y - .40 * w, r * sa + w * ca], [r * ca, y, r * sa], [r * ca + w * sa, y - .40 * w, r * sa - w * ca]].map(q => [q[0] + 1.1, q[1] + H, q[2]])); }
    const g = Geo.loft(secs, { deg: 80 }); const n = g.attributes.position.count, u = g.attributes.uv.array; for (let i = 0; i < n; i++) { const seg = Math.floor(i / 12), q = i % 12, j = q < 6 ? 0 : 1, m = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]][q % 6]; u[i * 2] = (j + m[1]) / 2; u[i * 2 + 1] = (seg + m[0]) / 6; } fr.push(Geo.tint(g, k > 20 ? '#c9a46a' : k % 4 === 0 ? '#dfe3b4' : '#ffffff')); }
  P.palmFrond = Geo.merge(fr);
  P.frondTex = G.canvasTex(256, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineCap = 'round'; for (let y = -10; y < h + 40; y += 9.5) for (const s of [-1, 1]) { const g = c.createLinearGradient(128, 0, 128 + s * 124, 0); g.addColorStop(0, '#7b8a45'); g.addColorStop(1, '#4b5d2a'); c.strokeStyle = g; c.lineWidth = 5.2; c.beginPath(); c.moveTo(128, h - y); c.quadraticCurveTo(128 + s * 70, h - y - 26, 128 + s * (112 + (y * 7 % 13)), h - y - 52); c.stroke(); } c.strokeStyle = '#8f8f52'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 0); c.lineTo(128, h); c.stroke(); });
  P.mTrunk = std({ vertexColors: true, roughness: .95 }, { key: 'trunk', vBegin: SWAY(.35, 10), pars: G.glslBump, color: 'float tr=texture2D(tNoise,vec2(vWP.x+vWP.z,vWP.y*3.2)*.09).r,ty=fract(vWP.y*3.1+tr);diffuseColor.rgb*=(.5+.8*tr)*(.7+.4*ty);', normal: 'normal=bumpN(-vViewPosition,normal,ty*.03+tr*.03,1.);' });
  const TR = k => `{vec3 vv=normalize(vWP-cameraPosition);float bt=pow(max(dot(vv,uSun),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.9,1.0,.45)*uSunC*bt*(1.-uNight)*${k};}`; // 叶片透光
  P.mFrond = std({ map: P.frondTex, vertexColors: true, alphaTest: .4, side: 2, roughness: .55 }, { key: 'frond', vBegin: SWAY(.35, 10), emis: TR('.16') });
  // 阔叶树：叶簇卡片
  P.leafTex = G.canvasTex(512, 512, (c, w, h) => { const r = G.rng(77); c.clearRect(0, 0, w, h); // 一簇带叶小枝，轮廓不规则
    const leaf = (x, y, a, l, k, wm) => { c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, -l * .4, 0, l * .4), q = v => `rgb(${(214 + wm) * v | 0},${226 * v | 0},${(158 - wm) * v | 0})`; g.addColorStop(0, q(k * 1.12)); g.addColorStop(.5, q(k * .9)); g.addColorStop(.52, q(k * .7)); g.addColorStop(1, q(k * .82)); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .5, -l * .44, l, 0); c.quadraticCurveTo(l * .5, l * .44, 0, 0); c.fill(); c.restore(); };
    for (const [n, k0] of [[13, .42], [15, .72], [12, 1.0]]) for (let i = 0; i < n; i++) { let a = i / n * 6.283 + r() * .5, x = 256 + Math.cos(a) * 14, y = 256 + Math.sin(a) * 14; const L = 105 + r() * 125, m = L / 11 | 0; c.strokeStyle = '#5a4730'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < m; j++) { a += (r() - .5) * .34; x += Math.cos(a) * 11; y += Math.sin(a) * 11; c.lineTo(x, y); } c.stroke(); let X = 256, Y = 256, A = i / n * 6.283; for (let j = 1; j < m; j++) { X = G.lerp(256, x, j / m); Y = G.lerp(256, y, j / m) + Math.sin(j * .5) * 3; for (const sd of [-1, 1]) leaf(X, Y, a + sd * (.5 + r() * .7), 17 + r() * 15, k0 * (.75 + r() * .4), r() * 34); } leaf(x, y, a, 26, k0, 10); } });
  const crown = (L, r, cx, cy, cz, rx, ry, n, sz, cols) => { for (let i = 0; i < n; i++) { // 法线统一朝外，受光像体积
    const y = 1 - (i + .5) / n * 1.7, a = i * 2.39996 + r() * .5, q = Math.sqrt(Math.max(0, 1 - y * y)), N = new V3(Math.cos(a) * q, y, Math.sin(a) * q), k = .62 + r() * .5, s = sz * (.65 + r() * .7);
    const g = new THREE.PlaneGeometry(s, s); g.rotateZ(r() * 6.3); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), new V3(N.x + (r() - .5) * 1.5, N.y * .7 + (r() - .5) * 1.1, N.z + (r() - .5) * 1.5).normalize())); g.translate(cx + N.x * rx * k, cy + N.y * ry * k, cz + N.z * rx * k);
    const n2 = new V3(N.x + (r() - .5) * .5, N.y * 1.1 + .3, N.z + (r() - .5) * .5).normalize(), na = g.attributes.normal; for (let j = 0; j < 4; j++) na.setXYZ(j, n2.x, n2.y, n2.z); const c = new C(cols[i % cols.length]).multiplyScalar(.62 + 1.25 * G.clamp(N.y * .5 + .5) * k + .5 * (k - .7)); L.push(Geo.tint(g, c)); } };
  const wood = (pts, r0, col = '#54432f') => { const g = Geo.tint(Geo.path(pts, r0, 6), col), u = g.attributes.uv.array; u.fill(.5); return g; };
  P.tree1 = (() => { const L = [wood([[0, -.8, 0], [.25, 1.5, .1], [.9, 3.3, 0]], .17), wood([[.25, 1.5, .1], [-1.1, 3.6, .5]], .11)], r = G.rng(3); for (const [x, y, z, rx, ry, n] of [[.9, 4.3, 0, 2.4, .85, 62], [-1.2, 4.0, .5, 1.8, .7, 40], [.3, 5.1, -.4, 1.6, .65, 34]]) crown(L, r, x, y, z, rx, ry, n, 1.5, ['#5d6c44', '#4c5c38', '#6a7446']); return Geo.merge(L); })();
  P.tree2 = (() => { const L = [wood([[0, -.8, 0], [.1, 1.4, 0], [.4, 3.0, .2]], .2), wood([[.1, 1.4, 0], [-.8, 3.1, -.4]], .12)], r = G.rng(8); for (const [x, y, z, rx, ry, n] of [[.3, 4.0, 0, 2.0, 1.55, 72], [-.9, 3.5, -.5, 1.4, 1.15, 36], [1.0, 3.4, .7, 1.3, 1.0, 34]]) crown(L, r, x, y, z, rx, ry, n, 1.5, ['#6d7545', '#7d7e4c', '#58653a']); return Geo.merge(L); })();
  const SNOW = 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.92),uTP.x*smoothstep(.15,.75,vNW.y+(texture2D(tNoise,vWP.xz*.21).r-.5)*1.1));', NW = { vPars: 'varying vec3 vNW;', nw: 'vNW=objectNormal;' };
  P.mTree = std({ vertexColors: true, map: P.leafTex, alphaTest: .42, side: 2, roughness: .8 }, { key: 'tree', vPars: NW.vPars, vBegin: NW.nw + SWAY(.18, 6), pars: NW.vPars, color: 'if(vMapUv.x>.499&&vMapUv.x<.501){diffuseColor.rgb=vColor*(.6+.8*texture2D(tNoise,vWP.xy*vec2(1.2,.2)).r);diffuseColor.a=1.;}else{vec2 lw=fwidth(vMapUv)*512.;diffuseColor.a*=1.+.35*log2(max(1.,max(lw.x,lw.y)));' + SNOW + '}', normal: 'normal=normalize(vNormal);', emis: TR('.22') });
  P.shrub = (() => { const L = [], r = G.rng(21); crown(L, r, 0, .35, 0, .8, .62, 34, .95, ['#7d8456', '#8a8452', '#636c42']); return Geo.merge(L); })();
  // 针叶树：红杉（高干）与雪松
  P.needleTex = G.canvasTex(512, 512, (c, w, h) => { const r = G.rng(12); c.clearRect(0, 0, w, h); c.lineCap = 'round'; const tw = (x, y, a, l, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; c.strokeStyle = '#4a3a28'; c.lineWidth = d ? 3 : 7; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); for (let i = 0; i < l / 3.2; i++) { const t = i / (l / 3.2), px = x + (ex - x) * t, py = y + (ey - y) * t, k = .5 + r() * .6; for (const s of [-1, 1]) { const b = a + s * (.75 + r() * .3), q = (d ? 17 : 13) * (1 - t * .35); c.strokeStyle = `rgb(${92 * k | 0},${124 * k | 0},${74 * k | 0})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(b) * q, py + Math.sin(b) * q); c.stroke(); } } };
    for (let i = 0; i < 13; i++) { const x = 20 + i * 36, l = Math.sin(Math.min(1, (i + 1.6) / 6) * 1.57) * (1 - i / 15) * 205 + 26; for (const s of [-1, 1]) tw(x, 256, s * (1.05 - i * .02), l, 1); } tw(6, 256, 0, 490, 0); });
  const conifer = (h, base, rad, lev, tr, col, droop) => { const L = [Geo.tint(setUV(new THREE.CylinderGeometry(tr * .16, tr, h * .97, 9, 5, true).translate(0, h * .485, 0), () => [.5, .5]), col)], r = G.rng(lev * 7 + 1);
    for (let i = 0; i < lev; i++) { const t = i / (lev - 1), y = base + (h - base) * (1 - Math.pow(1 - t, 1.12)), R = rad * (Math.pow(1 - t, .85) * (.8 + r() * .35) + .06), n = Math.round(6 - t * 2); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + i * 1.1 + r() * .5, q = R * (.8 + r() * .35), w = q * .92, dr = droop * q, ca = Math.cos(a), sa = Math.sin(a), g = new THREE.PlaneGeometry(1, 1, 2, 1), p = g.attributes.position, u = g.attributes.uv; for (let j = 0; j < p.count; j++) { const tt = p.getX(j) + .5, v = p.getY(j) * w * (.5 + .5 * Math.min(1, tt * 2)), rr = tt * q; p.setXYZ(j, ca * rr - sa * v, y - dr * tt * tt + .12 * q * (1 - Math.abs(p.getY(j)) * 2) * tt, sa * rr + ca * v); } g.computeVertexNormals(); const na = g.attributes.normal; for (let j = 0; j < na.count; j++) { const N = new V3(ca * .75, .72, sa * .75).normalize(); na.setXYZ(j, N.x, N.y, N.z); } L.push(Geo.tint(g, new C('#ffffff').multiplyScalar(.45 + .55 * t + r() * .25))); } }
    return Geo.merge(L); };
  P.redwood = conifer(36, 12, 4.6, 15, 1.25, '#8a5a40', .42); P.pine = conifer(13, 1.4, 3.1, 12, .24, '#5b4433', .38);
  P.mNeedle = std({ vertexColors: true, map: P.needleTex, alphaTest: .38, side: 2, roughness: .85 }, { key: 'needle', vPars: NW.vPars, vBegin: NW.nw + SWAY(.20, 14), pars: NW.vPars, color: 'if(vMapUv.x>.499&&vMapUv.x<.501&&vMapUv.y>.499&&vMapUv.y<.501){diffuseColor.rgb=vColor*(.35+.9*texture2D(tNoise,vec2((vWP.x+vWP.z)*.9,vWP.y*.03)).r);diffuseColor.a=1.;}else{diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.92),uTP.x*.92*smoothstep(.50,.78,texture2D(tNoise,vWP.xz*.43+vWP.y*.11).r*.45+texture2D(tNoise,vWP.zx*1.7+vWP.y*.3).g*.30+.22*clamp(vNW.y,0.,1.)));}', emis: TR('.10') });
  // 蕨
  P.fern = (() => { const L = [], r = G.rng(31); for (let k = 0; k < 11; k++) { const a = k * .571 + r() * .3, q = .8 + r() * .5, ca = Math.cos(a), sa = Math.sin(a), g = new THREE.PlaneGeometry(1, 1, 3, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = p.getX(j) + .5, v = p.getY(j) * .55; p.setXYZ(j, ca * t * q - sa * v, .05 + 1.1 * t * q - 1.15 * t * t * q, sa * t * q + ca * v); } g.computeVertexNormals(); const na = g.attributes.normal; for (let j = 0; j < na.count; j++) na.setXYZ(j, ca * .4, .9, sa * .4); L.push(Geo.tint(g, new C('#d8f0a8').multiplyScalar(.75 + r() * .5))); } return Geo.merge(L); })();
  // 约书亚树
  P.joshua = (() => { const L = [], r = G.rng(40), br = [[[0, -.6, 0], [.1, 1.8, 0], [.2, 2.9, .1]], [[.1, 1.7, 0], [-.9, 2.7, .3], [-1.0, 3.6, .4]], [[.2, 2.5, .1], [1.1, 3.3, -.4], [1.3, 4.0, -.5]], [[-.9, 2.7, .3], [-1.7, 3.1, -.3]], [[.2, 2.9, .1], [.1, 4.2, .5]]]; for (const b of br) L.push(wood(b, .15, '#6e5c48')); for (const b of br) { const [x, y, z] = b[b.length - 1]; for (let i = 0; i < 26; i++) { const yy = 1 - i / 26 * 1.5, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - yy * yy)), N = new V3(Math.cos(a) * q, yy, Math.sin(a) * q), l = .62 + r() * .16, w = .045, s = new V3(-N.z, 0, N.x).normalize().multiplyScalar(w); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x + s.x, y + s.y, z + s.z, x - s.x, y - s.y, z - s.z, x + N.x * l, y + N.y * l, z + N.z * l], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([N.x, N.y, N.z, N.x, N.y, N.z, N.x, N.y, N.z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([.5, .5, .5, .5, .5, .5], 2)); L.push(Geo.tint(g, new C(yy < -.1 ? '#8d7a55' : '#8f9c5c').multiplyScalar(.7 + r() * .5))); } } return Geo.merge(L); })();
  P.mPlain = std({ vertexColors: true, side: 2, roughness: .9 }, { key: 'plainv', vPars: NW.vPars, vBegin: NW.nw, pars: NW.vPars, color: SNOW });
  // 草簇：细叶、弯曲
  const blades = [], gr = G.rng(5); for (let i = 0; i < 22; i++) { const a = gr() * 6.28, R = gr() * .42, h = .35 + gr() * .55, w = .013 + gr() * .010, lx = (gr() - .5) * .55, lz = (gr() - .5) * .55, x = Math.cos(a) * R, z = Math.sin(a) * R, cx = Math.cos(a * 3) * w, cz = Math.sin(a * 3) * w, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x - cx, -.1, z - cz, x + cx, -.1, z + cz, x + lx * .35, h * .62, z + lz * .35, x + cx + lx * .35, h * .6, z + cz + lz * .35, x + lx, h, z + lz, x + lx * .35, h * .62, z + lz * .35]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(18).map((_, j) => j % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2)); const k = .8 + gr() * .4; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([.34, .30, .24, .34, .30, .24, .85, .82, .74, .85, .82, .74, 1.25, 1.18, 1, .85, .82, .74].map(v => v * k)), 3)); blades.push(g); }
  P.grass = Geo.merge(blades); P.mGrass = std({ vertexColors: true, side: 2, roughness: .9 }, { key: 'grass', vBegin: SWAY(.20, 1), color: '{float g=texture2D(tNoise,vWP.xz*(26./1920.)).r*.66+texture2D(tNoise,vWP.xz*(170./1920.)).g*.34;diffuseColor.rgb*=mix(uTC[0],uTC[1],smoothstep(.36,.66,g))*1.25;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8),uTP.x*.35);}', emis: TR('.22') });
  // 礁石、巨石
  P.rock = Geo.crease(jitter(new THREE.IcosahedronGeometry(1, 3), 1.25, 4).scale(1, 1.05, 1), 46);
  P.mRock = std({ color: '#fff', roughness: .85 }, { key: 'rock', vPars: NW.vPars, vBegin: NW.nw, pars: NW.vPars + 'float gR;' + G.glslBump, color: `{vec3 gn=normalize(cross(dFdx(vWP),dFdy(vWP)));float t1=triN(vWP,gn,.11),t2=triN(vWP,gn,.55),s=texture2D(tNoise,vec2((vWP.x+vWP.z)*.006,vWP.y*.16)).g;gR=t2*.30+t1*.9;diffuseColor.rgb=mix(uTC[2],uTC[3],clamp(mix(t1,s,uTP.y)*1.3-.15,0.,1.))*(.40+.85*t2);float w=smoothstep(2.6,.3,vWP.y)*uSea.x;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.025,.024),w*.85);${SNOW}}`, rough: 'roughnessFactor=mix(.92,.28,smoothstep(3.,.5,vWP.y)*uSea.x)*mix(1.,.55,uNight);', normal: 'normal=bumpN(-vViewPosition,normal,gR,smoothstep(260.,20.,length(vViewPosition))*.8);' });
  // 路灯：细柱 + 弧臂 + 灯带
  P.lamp = Geo.path([[0, -1, 0], [0, 9.4, 0], [-.35, 10.9, 0], [-1.4, 11.9, 0], [-4.2, 12.25, 0]], .09, 8);
  P.lampLed = Geo.merge([Geo.box(2.9, .05, .2, -2.9, 12.06, 0).rotateZ(-.03).translate(.36, 0, 0), Geo.tube([-.11, .4, 0], [-.11, 9.2, 0], .024, 6)]);
  P.mMetal = std({ color: '#3a3d43', metalness: .8, roughness: .42 }, { key: 'metal' });
  P.mLed = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying float vI;varying vec3 vWP;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vI=floor(-(modelMatrix*instanceMatrix[3]).z/60.+.5);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying float vI;varying vec3 vWP;${G.glsl}void main(){vec3 c=mix(vec3(.75,.74,.72),lampCol(vI)*7.5+.35,uNight);gl_FragColor=vec4(applyFog(c,vWP),1.);}` });
  // 海岸住宅：体块、出檐、阳台、混凝土基座
  P.house = Geo.merge([Geo.tint(Geo.box(11, 3.2, 7, 0, 1.3, 0), '#e4ddd0'), Geo.tint(Geo.box(6.5, 3, 6, 2.4, 4.4, .3), '#7a5a42'), Geo.tint(Geo.box(12.4, .26, 8.4, 0, 3.05, 0), '#d8d4cb'), Geo.tint(Geo.box(7.6, .24, 7.4, 2.4, 6, .3), '#cfcac0'), Geo.tint(Geo.box(13, 3.4, 9, 0, -1.9, 0), '#8f867a'), Geo.tint(Geo.box(5.2, .1, .06, -3.2, 4.1, -4.1), '#30343a'), ...Array.from({ length: 11 }, (_, i) => Geo.tint(Geo.box(.05, .95, .05, -5.8 + i * .52, 3.65, -4.1), '#30343a')), ...[-5.7, -1.9, 1.9, 5.7].map(x => Geo.tint(Geo.box(.18, 2.9, .18, x, 1.5, -3.9), '#5b4636'))]);
  P.houseWin = Geo.merge([Geo.box(8, 2.2, .1, -.4, 1.4, -3.53), Geo.box(.1, 2.2, 5, -5.53, 1.4, 0), Geo.box(5, 2.1, .1, 2.4, 4.5, -2.75), Geo.box(.1, 2.1, 4.4, -.88, 4.5, .3)]);
  P.mHouse = std({ vertexColors: true, roughness: .8 }, { key: 'vcw', color: 'diffuseColor.rgb*=.86+.2*texture2D(tNoise,vec2(vWP.x+vWP.z,vWP.y*.2)*.12).r;' });
  P.mWin = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 vWP,vL;varying float vR;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vL=position;vR=fract(instanceMatrix[3].z*.137);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 vWP,vL;varying float vR;${G.glsl}void main(){vec3 V=normalize(vWP-cameraPosition),N=normalize(cross(dFdx(vWP),dFdy(vWP)));vec3 R=reflect(V,N);float F=.10+.9*pow(1.-abs(dot(V,N)),4.);vec3 r=skyMap(normalize(vec3(R.x,abs(R.y)+.02,R.z)),2.)*F;float f=step(.05,fract((vL.x+vL.z)*.62));vec3 d=(vec3(.018,.02,.024)+r)*f+.02*(1.-f);vec3 n=mix(vec3(1.8,1.05,.52),vec3(.6,.9,1.5),step(.78,vR))*f*(.55+.6*hash21(floor(vL.xy*vec2(.62,.4)+vR*30.)))+r*.5;gl_FragColor=vec4(applyFog(mix(d,n,uNight),vWP),1.);}` });
  // 救生塔
  P.tower = Geo.merge([Geo.tint(Geo.box(3, 2, 2.6, 0, 3.4, 0), '#a9c9d4'), Geo.tint(Geo.box(3.9, .18, 3.6, 0, 4.55, 0), '#d9deda'), Geo.tint(Geo.box(4.4, .16, 4, 0, 2.35, 0), '#cfd6d3'), ...[[-1.5, -1.3], [1.5, -1.3], [-1.5, 1.3], [1.5, 1.3]].map(([x, z]) => Geo.tint(Geo.tube([x * 1.15, -1, z * 1.15], [x, 2.4, z], .09, 6), '#cfd8d5')), Geo.tint(Geo.box(1.1, .12, 4.2).rotateX(.6).translate(0, 1.1, 3.4), '#cfd6d3'), Geo.tint(Geo.box(1.6, .8, .06, 0, 3.5, -1.33), '#c24a32')]);
  P.mStd = std({ vertexColors: true, roughness: .75 }, { key: 'vc' });
  P.concrete = std({ color: '#a59c90', roughness: .85 }, { key: 'conc', pars: G.glslBump, color: 'float cq=texture2D(tNoise,vec2(vWP.x+vWP.z,vWP.y)*.04).r,cs=texture2D(tNoise,vec2((vWP.x+vWP.z)*.2,vWP.y*.013)).g,cf=texture2D(tNoise,vec2(vWP.x+vWP.z,vWP.y)*.7).r;diffuseColor.rgb*=(.55+.5*cq)*(.68+.35*cs)*(.85+.3*cf);diffuseColor.rgb*=1.-.35*smoothstep(.04,.0,abs(fract(vWP.y*.42)-.5));', normal: 'normal=bumpN(-vViewPosition,normal,cf*.02,.8);' });
  // 城市楼群：幕墙窗格由着色器生成
  P.bld = (() => { const g = Geo.box(1, 1, 1, 0, .5, 0), r = Geo.box(.62, .06, .62, 0, 1.02, 0); return Geo.merge([g, r]); })();
  P.mBld = SM({ vertexShader: `varying vec3 vWP,vN,vL,vS;varying float vR;void main(){vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*vS;vR=fract(instanceMatrix[3].z*.137+instanceMatrix[3].x*.071);vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(normal/vS));vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vWP,vN,vL,vS;varying float vR;${G.glsl}void main(){vec3 N=normalize(vN),V=normalize(vWP-cameraPosition);float L=length(vWP-cameraPosition);float up=step(.5,N.y);vec2 q=vec2(vL.x+vL.z,vL.y);float fw=1.3+vR*1.0,fh=3.4;vec2 id=floor(q/vec2(fw,fh)),f=fract(q/vec2(fw,fh));vec2 aa=fwidth(q/vec2(fw,fh))+.001;
      float mu=mix(.10,.22,step(.5,fract(vR*7.)));float win=smoothstep(mu-aa.x,mu+aa.x,f.x)*smoothstep(1.-mu+aa.x,1.-mu-aa.x,f.x)*smoothstep(.14-aa.y,.14+aa.y,f.y)*smoothstep(.92+aa.y,.92-aa.y,f.y);win=mix(win,(1.-2.*mu)*.75,smoothstep(.3,1.2,max(aa.x,aa.y)))*(1.-up);
      vec3 E=uSunC*(max(dot(N,uSun),0.)*.32+.02)+skyMap(normalize(N+vec3(0.,.35,0.)),6.)*.8;vec3 wall=mix(vec3(.24,.22,.20),vec3(.07,.075,.085),step(.45,vR))*(.8+.4*fract(vR*13.));vec3 R=reflect(V,N);vec3 r=skyMap(normalize(vec3(R.x,abs(R.y)+.04,R.z)),2.)*(.12+.88*pow(1.-abs(dot(V,N)),4.));
      vec3 c=mix(wall*E,vec3(.01)+r,win);float h=hash21(id+floor(vR*97.)),h2=hash21(vec2(id.y,floor(vR*51.)));float on=step(.56+.25*step(.5,h2)-.1*step(.8,h2),h);vec3 wc=mix(vec3(1.35,.86,.46),mix(vec3(.62,.86,1.3),vec3(1.2,1.05,.9),step(.4,h2)),step(.55,fract(vR*5.)))*(.30+1.0*fract(h*17.));{float bl=fract(h*31.)*.7;wc*=mix(.55,1.35,f.y)*mix(1.,.38,step(1.-bl*.8,f.y)*step(.35,fract(h*43.)))*(1.-.45*smoothstep(.06,.03,abs(f.x-.5)));wc*=.75+.5*texture2D(tNoise,q*vec2(.31,.23)+h).r;}
      vec3 n=wall*.05+win*on*wc*.95+win*r*.6;vec3 nc=lampCol(floor(vR*4.));float ed=smoothstep(.20,.05,abs(vL.y-vS.y+.25))+smoothstep(.12,.03,abs(vL.y-4.4));float ve=smoothstep(.13,.04,max(abs(abs(vL.x)-vS.x*.5),abs(abs(vL.z)-vS.z*.5))+step(vR,.55));n+=nc*(ed*step(.35,vR)*5.+ve*3.*(1.-up))*(1.-up);n+=min(lampLight(vWP,N),vec3(.75,.7,.8))*wall*1.1;float sh=step(vL.y,3.9)*(1.-up)*step(.2,f.x);{float sx=q.x/4.2,si=floor(sx),sf=fract(sx),hh=hash21(vec2(si,vR*31.)),h3=hash21(vec2(si+7.,vR*17.));float open=step(.30,hh);float fr=smoothstep(.03,.05,sf)*smoothstep(.97,.95,sf);float dp=texture2D(tNoise,vec2(q.x*.23+si,q.y*.31)).r;vec3 sc3=mix(vec3(1.7,.92,.42),mix(nc,vec3(.5,.85,1.3),step(.6,h3)),step(.45,h3));vec3 room=sc3*(.10+.85*dp*dp)*smoothstep(.0,1.6,vL.y)*mix(1.,.35,step(.5,abs(sf-.5)*2.)*step(.5,hh));room+=sc3*1.6*smoothstep(.10,.04,abs(vL.y-3.35))*step(.5,h3);vec3 shut=vec3(.030,.030,.036)*(.6+.6*step(.5,fract(q.y*3.2)));n+=sh*fr*mix(shut,room,open)*1.15;}
      gl_FragColor=vec4(applyFog(mix(c,n,uNight)+vec3(.5,.6,.9)*uFlash*.02,vWP),1.);}` });
  // 雪杆 / 桥塔
  P.pole = Geo.merge([Geo.tint(Geo.tube([0, -.4, 0], [0, 2.6, 0], .055, 7), '#c8461a'), Geo.tint(Geo.tube([0, 1.9, 0], [0, 2.2, 0], .062, 7), '#f4f4f4'), Geo.tint(Geo.tube([0, 1.2, 0], [0, 1.5, 0], .062, 7), '#f4f4f4')]);
  { const L = []; for (const s of [1, -1]) { L.push(Geo.box(3.4, 88, 5.2, s * 10.4, -8, 0), Geo.box(3.0, 40, 4.6, s * 10.4, 54, 0), Geo.box(6, 12, 10, s * 10.4, -52, 0)); for (const x of [-1.3, 1.3]) L.push(Geo.box(.35, 122, 5.6, s * 10.4 + x, 12, 0)); } for (const [y, h] of [[20, 4.2], [38, 3.8], [55, 3.4], [71, 3.6]]) { L.push(Geo.box(18, h, 3.4, 0, y, 0)); for (let i = -4; i < 5; i++) L.push(Geo.box(.4, h * .86, 3.8, i * 1.9, y, 0)); } L.push(Geo.box(20, 3, 4, 0, -5.5, 0)); P.susTower = Geo.merge(L); }
  P.mOrange = std({ color: '#b5341a', roughness: .52, metalness: .05 }, { key: 'intl', pars: G.glslBump, color: 'float oq=texture2D(tNoise,vec2(vWP.x+vWP.z,vWP.y)*.05).r,os=texture2D(tNoise,vec2((vWP.x+vWP.z)*.3,vWP.y*.02)).g;diffuseColor.rgb*=(.72+.4*oq)*(.8+.3*os);' });
};

// 霓虹招牌
const SIGNS = [];
const initSigns = () => {
  const neon = (c, txt, x, y, font, col, w = 5) => { c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.shadowColor = col; c.shadowBlur = 34; c.strokeStyle = col; c.lineWidth = w; c.strokeText(txt, x, y); c.strokeText(txt, x, y); c.shadowBlur = 0; c.lineWidth = w * .35; c.strokeStyle = '#fff'; c.strokeText(txt, x, y); };
  const bg = (c, w, h, a = '#0d0f16', b = '#191320') => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  const F = '"Noto Sans", Arial, sans-serif';
  const L = [
    (c, w, h) => { bg(c, w, h, '#ff6a14', '#ff5a00'); G.logo(c, 112, 188, 800, { ink: '#fff', accent: '#fff' }); },
    (c, w, h) => { bg(c, w, h, '#e8eaee', '#d3d6dc'); G.mark(c, 152, 180, 720); },
    (c, w, h) => { bg(c, w, h, '#071526', '#1b0b2a'); const g = c.createLinearGradient(0, 80, 0, 360); g.addColorStop(0, '#ffd04a'); g.addColorStop(1, '#ff2f86'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, 250, 170, 0, 7); c.fill(); c.fillStyle = '#0c1020'; for (let i = 0; i < 6; i++) c.fillRect(0, 262 + i * 26, w, 4 + i * 2.6); neon(c, 'CALIFORNIA', w / 2, 330, `500 96px ${F}`, '#ff3fae', 7); },
    (c, w, h) => { bg(c, w, h); neon(c, 'MOTEL', w / 2, 190, `500 150px ${F}`, '#ff2f86', 9); neon(c, 'OCEAN VIEW', w / 2, 370, `500 58px ${F}`, '#28e6ff', 5); },
    (c, w, h) => { bg(c, w, h); neon(c, 'DINER', w / 2, 200, `500 150px ${F}`, '#28e6ff', 9); neon(c, 'OPEN 24H', w / 2, 375, `500 62px ${F}`, '#ffb13b', 5); },
    (c, w, h) => { bg(c, w, h, '#1c4d34', '#1c4d34'); c.strokeStyle = '#eef3ee'; c.lineWidth = 9; c.strokeRect(20, 20, w - 40, h - 40); c.fillStyle = '#f2f6f1'; c.textAlign = 'left'; c.font = '700 92px Arial'; c.fillText('Big Sur', 80, 170); c.fillText('Monterey', 80, 290); c.fillText('San Francisco', 80, 410); c.textAlign = 'right'; c.fillText('24', w - 80, 170); c.fillText('56', w - 80, 290); c.fillText('174', w - 80, 410); }];
  // 楼体竖招：八种灯箱拼成一张图，按位置取用
  const D = '"ST Display", "Noto Sans SC", sans-serif', V = [['海岸酒店', '#ff3d8b'], ['HOTEL', '#35d6ff'], ['拉面', '#ff8a2a'], ['OCEAN', '#5b7dff'], ['夜航', '#b06bff'], ['24H', '#ffc14a'], ['唱片', '#ff4a3a'], ['LIVE', '#3df0c0']];
  const vt = G.canvasTex(2048, 1024, (c, w, h) => { V.forEach(([t, col], i) => { const x = i * 256; const g = c.createLinearGradient(x, 0, x + 256, 0); g.addColorStop(0, '#08080c'); g.addColorStop(.5, '#14121b'); g.addColorStop(1, '#08080c'); c.fillStyle = g; c.fillRect(x, 0, 256, h); c.save(); c.beginPath(); c.rect(x, 0, 256, h); c.clip(); c.shadowColor = col; c.shadowBlur = 26; c.strokeStyle = col; c.lineWidth = 9; c.strokeRect(x + 22, 22, 212, h - 44); c.lineWidth = 3; c.strokeStyle = '#fff'; c.shadowBlur = 0; c.globalAlpha = .85; c.strokeRect(x + 22, 22, 212, h - 44); c.globalAlpha = 1;
    const n = [...t], st = Math.min(210, 880 / n.length); n.forEach((k, j) => { const y = h / 2 + (j - (n.length - 1) / 2) * st; for (const [lw, cc, bl] of [[14, col, 40], [9, col, 14]]) { c.font = `${Math.min(178, st * .92)}px ${D}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.shadowColor = col; c.shadowBlur = bl; c.strokeStyle = cc; c.lineWidth = lw; c.strokeText(k, x + 128, y); } c.shadowBlur = 0; c.fillStyle = '#fff'; c.fillText(k, x + 128, y); }); c.restore(); }); });
  P.bladeG = new THREE.BoxGeometry(1.7, 6.8, .34); P.bladeG.translate(0, 3.4, 0);
  P.mBlade = new THREE.ShaderMaterial({ uniforms: { ...U, tV: { value: vt } }, vertexShader: `varying vec3 vWP;varying vec2 vU;varying float vF,vR;void main(){vU=uv;vF=abs(normal.z);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vWP=w.xyz;vR=fract(instanceMatrix[3].z*.0731+instanceMatrix[3].y*.31);gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 vWP;varying vec2 vU;varying float vF,vR;uniform sampler2D tV;${G.glsl}void main(){float k=floor(vR*7.99);vec3 t=texture2D(tV,vec2((k+clamp(vU.x,.004,.996))/8.,vU.y)).rgb;float fl=vR>.86?.55+.45*step(.18,fract(sin(floor(uTime*13.))*43.7)):1.;vec3 c=mix(vec3(.02),t*t,step(.5,vF));vec3 n=c*mix(.35,3.4,uNight)*fl;gl_FragColor=vec4(applyFog(n,vWP),1.);}` });
  for (const d of L) { const t = G.canvasTex(1024, 512, d), k = /G\.mark/.test(d) ? '.62' : '2.4'; SIGNS.push(G.patch(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', roughness: .5 }), { key: 'sign' + k, emis: `totalEmissiveRadiance*=mix(.12,${k},uNight);` /* 浅底的产品标志牌压低亮度，标志才看得清 */ })); }
};

// ───────── 区块 ─────────
const US = [-300, -240, -195, -160, -132, -110, -94, -80, -69, -60, -52, -45, -39, -34, -29.5, -25.5, -22, -19, -16.5, -14.2, -12.2, -10.6, -9.2, -7.6, -3, 3, 7.6, 9.5, 11, 13, 15.5, 18.5, 22, 26, 31, 37, 44, 52, 62, 74, 88, 105, 126, 150, 180, 215, 260, 315, 390, 480];
const NC = US.length, NR = 33, DS = CHUNK / (NR - 1), RU = [-7.5, -6.6, -5.9, -4.2, -2.2, 0, 2.2, 4.2, 5.9, 6.6, 7.5], RR = 65, SC = [-10, -6, -3, 0, 4, 9, 15, 22, 31, 48];
const gridIndex = (r, c) => { const I = []; for (let i = 0; i < r - 1; i++) for (let j = 0; j < c - 1; j++) { const a = i * c + j, b = a + 1, d = a + c, e = d + 1; I.push(a, b, d, b, e, d); } return I; };
const mkGrid = (r, c, idx, extra) => { const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(r * c * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(r * c * 3), 3)); g.setAttribute(extra, new THREE.BufferAttribute(new Float32Array(r * c), 1)); return g; };
const TI = gridIndex(NR, NC), RI = gridIndex(RR, RU.length), SI = gridIndex(NR, SC.length);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Pv = new V3(), Sv = new V3();

const SPAN = 640, DECK = [[-7.4, .02], [-9.2, .02], [-9.2, 1.25], [-9.45, 1.25], [-9.45, .1], [-11.4, .1], [-11.4, -1.1], [-9.5, -5.6], [9.5, -5.6], [11.4, -1.1], [11.4, .1], [9.45, .1], [9.45, 1.25], [9.2, 1.25], [9.2, .02], [7.4, .02]].reverse();
const towerS = k => k * SPAN + 320, cableY = s => { const k = Math.floor((s - 320) / SPAN), a = towerS(k), t = (s - a) / SPAN, y = G.lerp(Road.y(a), Road.y(a + SPAN), t); return y + 5 + 68 * (2 * t - 1) ** 2; };

class Chunk {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.ci = null;
    const mesh = (geo, mat, rs = true) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = rs; m.frustumCulled = false; this.g.add(m); return m; };
    this.ter = mkGrid(NR, NC, TI, 'aU'); this.road = mkGrid(RR, RU.length, RI, 'aU'); this.surf = mkGrid(NR, SC.length, SI, 'aD');
    this.terM = mesh(this.ter, W.mTer); this.terM.castShadow = true; mesh(this.road, W.mRoad); this.surfM = mesh(this.surf, W.mSurf, false); this.surfM.renderOrder = 2;
    this.rail = mkGrid(RR, 5, gridIndex(RR, 5), 'aU'); this.railM = mesh(this.rail, W.mRail);
    this.inst = {}; const I = (k, geo, mat, n, sh = true, l1 = false) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = sh; m.receiveShadow = sh; m.frustumCulled = false; if (l1) m.layers.enable(1); m.userData.max = n; this.inst[k] = m; this.g.add(m); };
    I('palmT', P.palmTrunk, P.mTrunk, 26, true, false); I('palmF', P.palmFrond, P.mFrond, 26, true, false); I('tree1', P.tree1, P.mTree, 26); I('tree2', P.tree2, P.mTree, 26); I('shrub', P.shrub, P.mTree, 90, false); I('grass', P.grass, P.mGrass, 900, false); I('redwood', P.redwood, P.mNeedle, 80); I('pine', P.pine, P.mNeedle, 80); I('fern', P.fern, P.mNeedle, 90, false); I('joshua', P.joshua, P.mPlain, 30); I('bld', P.bld, P.mBld, 46, false, true); I('pole', P.pole, P.mStd, 16, false); I('blade', P.bladeG, P.mBlade, 16, false, true); I('hang', P.hang, P.mOrange, 40, false);
    I('rock', P.rock, P.mRock, 34); I('lamp', P.lamp, P.mMetal, 4); I('led', P.lampLed, P.mLed, 4, false, true); I('post', P.post, W.mRail, 44, false); I('house', P.house, P.mHouse, 4); I('win', P.houseWin, P.mWin, 4, false, false); I('tower', P.tower, P.mStd, 2);
    // 悬索桥：主梁、护栏、主缆（按路线逐区块生成）
    this.deck = mkGrid(NR, DECK.length, gridIndex(NR, DECK.length), 'aU'); this.deckM = mesh(this.deck, P.mOrange); this.cab = [0, 1].map(() => { const g = mkGrid(NR, 9, gridIndex(NR, 9), 'aU'), m = mesh(g, P.mOrange, false); return { g, m }; });
    this.sign = new THREE.Mesh(P.signG, SIGNS[0]); this.sign.layers.enable(1); this.signP = new THREE.Mesh(P.signPost, P.mMetal); this.g.add(this.sign, this.signP); this.sign.frustumCulled = this.signP.frustumCulled = true;
  }
  put(k, x, y, z, ry = 0, s = 1, rx = 0, rz = 0, sy = s) { const m = this.inst[k]; if (m.count >= m.userData.max) return; E.set(rx, ry, rz); Q.setFromEuler(E); M4.compose(Pv.set(x, y, z), Q, Sv.set(s, sy, s)); m.setMatrixAt(m.count++, M4); }
  build(ci) {
    const TP = G.theme.props, sea = G.theme.land === 'coast', bay = G.theme.land === 'bay'; this.terM.visible = !bay; this.surfM.visible = sea; this.railM.visible = !!TP.rail; this.deckM.visible = bay; for (const c of this.cab) c.m.visible = bay; this.shore = null;
    this.ci = ci; const s0 = ci * CHUNK, R = G.rng(ci + 9001), s0z = s => -(s - s0);
    // 地形（多算两行求法线）
    const H = new Float32Array((NR + 2) * NC), X = new Float32Array((NR + 2) * NC);
    for (let r = -1; r <= NR; r++) { const s = s0 + r * DS, rx = Road.x(s), sec = Road.sec(s), o = (r + 1) * NC; for (let c = 0; c < NC; c++) { X[o + c] = rx + US[c] * sec; H[o + c] = G.ground(s, US[c]) - (Math.abs(US[c]) < 8 ? .15 : 0); } }
    const p = this.ter.attributes.position.array, n = this.ter.attributes.normal.array, au = this.ter.attributes.aU.array;
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
      const i = r * NC + c, o = (r + 1) * NC + c, cl = Math.max(c - 1, 0), cr = Math.min(c + 1, NC - 1), b = (r + 1) * NC;
      p[i * 3] = X[o]; p[i * 3 + 1] = H[o]; p[i * 3 + 2] = -r * DS; au[i] = US[c];
      const ax = X[b + cr] - X[b + cl], ay = H[b + cr] - H[b + cl], bx = X[o + NC] - X[o - NC], by = H[o + NC] - H[o - NC], bz = -2 * DS;
      let nx = ay * bz, ny = -ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz); n[i * 3] = nx / l; n[i * 3 + 1] = ny / l; n[i * 3 + 2] = nz / l; // cross(col,row)
    }
    // 路面
    const rp = this.road.attributes.position.array, rn = this.road.attributes.normal.array, ra = this.road.attributes.aU.array, lp = this.rail.attributes.position.array, ln = this.rail.attributes.normal.array;
    for (let r = 0; r < RR; r++) {
      const s = s0 + r * CHUNK / (RR - 1), rx = Road.x(s), sec = Road.sec(s), y = Road.y(s), dy = Road.dy(s), l = Math.hypot(1, dy);
      for (let c = 0; c < RU.length; c++) { const i = r * RU.length + c; rp[i * 3] = rx + RU[c] * sec; rp[i * 3 + 1] = y + .02 - Math.pow(Math.abs(RU[c]) / 7.5, 6) * .16; rp[i * 3 + 2] = s0z(s); rn[i * 3 + 1] = 1 / l; rn[i * 3 + 2] = dy / l; ra[i] = RU[c]; }
      for (let c = 0; c < 5; c++) { const i = r * 5 + c; lp[i * 3] = rx + (-8 + [0, .07, 0, .07, 0][c]) * sec; lp[i * 3 + 1] = y + .42 + c * .1; lp[i * 3 + 2] = s0z(s); ln[i * 3] = .8; ln[i * 3 + 1] = [-.6, .1, .6, -.1, .6][c]; }
    }
    if (bay) this.suspend(s0, s0z);
    // 海岸线与浪带
    if (sea) { const sp = this.surf.attributes.position.array, sd = this.surf.attributes.aD.array, shore = [];
    for (let r = 0; r < NR; r++) {
      const s = s0 + r * DS, o = (r + 1) * NC; let us = -120; const c0 = Road.bridge(s) > .5 ? US.findIndex(u => u >= 62) : US.findIndex(u => u >= -9);
      for (let c = c0; c > 0; c--) if (H[o + c] >= .2 && H[o + c - 1] < .2) { const t = (H[o + c] - .2) / (H[o + c] - H[o + c - 1]); us = G.lerp(US[c], US[c - 1], t); break; }
      shore.push(us); const rx = Road.x(s), sec = Road.sec(s);
      for (let c = 0; c < SC.length; c++) { const i = r * SC.length + c, u = us - SC[c]; let y = 0; if (SC[c] <= 0) { let k = 1; while (k < NC - 1 && US[k] < u) k++; const t = (u - US[k - 1]) / (US[k] - US[k - 1]); y = Math.max(.16, G.lerp(H[o + k - 1], H[o + k], G.clamp(t)) + .12); } sp[i * 3] = rx + u * sec; sp[i * 3 + 1] = y; sp[i * 3 + 2] = -r * DS; sd[i] = SC[c]; }
    }
    this.shore = shore; }
    for (const g of [this.ter, this.road, this.rail, this.surf]) for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    // ── 道具 ──
    for (const k in this.inst) this.inst[k].count = 0; const shore = this.shore;
    const at = (s, u) => [Road.x(s) + u * Road.sec(s), s0z(s)], ok = (s, y) => (y > 3.2 || !sea) && Road.bridge(s) < .02, both = !sea;
    const place = (n, max, near, pow, f) => { for (let i = 0; i < n; i++) { const s = s0 + R() * CHUNK, sd = both ? (R() < .5 ? -1 : 1) : 1, u = sd * (near + Math.pow(R(), pow) * max), y = G.ground(s, u); if (!ok(s, y)) continue; const [x, z] = at(s, u); f(x, y, z, s, u); } };
    if (TP.palm) {
      const lined = !sea || G.noise(ci * .37, 5.5) > .42;                                              // 棕榈大道路段
      if (lined) for (let s = s0 + 6; s < s0 + CHUNK; s += 22 + R() * 5) for (const side of R() < .75 * TP.palm ? [1, -1] : [1]) { const u = side * (10.6 + R() * 2.4), y = G.ground(s, u); if (!ok(s, y)) continue; const [x, z] = at(s, u), ry = R() * 6.3, k = .78 + R() * .42; this.put('palmT', x, y - .2, z, ry, k); this.put('palmF', x, y - .2, z, ry, k); }
      if (sea) for (let i = 0; i < 4; i++) { const s = s0 + R() * CHUNK, u = 18 + R() * 40, y = G.ground(s, u); if (!ok(s, y)) continue; const [x, z] = at(s, u), ry = R() * 6.3, k = .7 + R() * .6; this.put('palmT', x, y - .3, z, ry, k); this.put('palmF', x, y - .3, z, ry, k); }
    }
    if (TP.broad) for (let i = 0; i < 44; i++) { const s = s0 + R() * CHUNK, u = R() < .05 ? -(12 + R() * 6) : 17 + Math.pow(R(), 1.6) * 190; const y = G.ground(s, u); if (!ok(s, y) || G.noise(s / 70, u / 60 + 3) < .42) continue; const [x, z] = at(s, u); this.put(R() < .5 ? 'tree1' : 'tree2', x, y - .3, z, R() * 6.3, .7 + R() * .9 + (u > 80 ? .6 : 0)); }
    if (TP.conifer) { const rw = G.theme.land === 'redwood'; place(TP.conifer, rw ? 150 : 200, rw ? 10.8 : 13, 1.5, (x, y, z, s, u) => { if (!rw && G.noise(s / 60, u / 50 + 3) < .32) return; const k = rw ? .62 + R() * .75 : .6 + R() * .85; this.put(rw ? 'redwood' : 'pine', x, y - .5, z, R() * 6.3, k * (rw && R() < .12 ? 1.35 : 1), (R() - .5) * .05, (R() - .5) * .05); }); }
    if (TP.joshua) place(TP.joshua, 110, 13, 1.4, (x, y, z) => this.put('joshua', x, y - .1, z, R() * 6.3, .7 + R() * .8));
    if (TP.fern) place(90, 26, 8.6, 1.7, (x, y, z) => this.put('fern', x, y - .05, z, R() * 6.3, .8 + R() * 1.1));
    if (TP.shrub) for (let i = 0; i < TP.shrub; i++) { const s = s0 + R() * CHUNK, u = R() < (both ? .5 : .3) ? -(9.6 + R() * R() * (both ? 100 : 12)) : 10 + R() * R() * 110; const y = G.ground(s, u); if (!ok(s, y)) continue; const [x, z] = at(s, u); this.put('shrub', x, y - .1, z, R() * 6.3, .6 + R() * 1.5); }
    if (TP.grass) for (let i = 0; i < 900 * TP.grass * (G.MOBILE ? .45 : 1); i++) { const s = s0 + R() * CHUNK, v = R(), u = R() < (both ? .5 : .36) ? -(7.9 + v * v * (both ? 24 : 9)) : 7.9 + v * v * 30; if (Road.bridge(s) > .02) continue; const y = G.ground(s, u), [x, z] = at(s, u); if (sea && y < 3) continue; this.put('grass', x, y - .05, z, R() * 6.3, .7 + R() * .9, 0, 0, .6 + R() * .9); }
    if (TP.rock) for (let i = 0; i < TP.rock; i++) { const s = s0 + R() * CHUNK; if (sea) { const us = shore[Math.min(NR - 1, ((s - s0) / DS) | 0)], big = i < 3 && G.noise(ci * .7, 2.2) > .4; const u = big ? us - 22 - R() * 75 : us + 5 - R() * 15; if (Road.bridge(s) > .3) continue; const [x, z] = at(s, u), k = big ? 5 + R() * 8 : .7 + R() * R() * 3.2; this.put('rock', x, big ? k * .15 : .2, z, R() * 6.3, k, R() * .4, R() * .4, big ? k * (1 + R() * .8) : k * .9); }
      else { const u = (R() < .5 ? -1 : 1) * (10.5 + R() * R() * 70), [x, z] = at(s, u), k = TP.boulder ? .5 + R() * R() * R() * 6 : .4 + R() * R() * 1.6; this.put('rock', x, G.ground(s, u) + k * .1, z, R() * 6.3, k, R() * .6, R() * .6, k * (.6 + R() * .5)); } }
    if (TP.lamp) for (let i = Math.ceil(s0 / 60); i * 60 < s0 + CHUNK; i++) { const s = i * 60, sd2 = ((i % 2) + 2) % 2 < .5 ? 1 : -1, [x, z] = at(s, sd2 * 8.6), ry = (sd2 > 0 ? 0 : Math.PI) - Math.atan(Road.dx(s)), y = Road.y(s) - .2; this.put('lamp', x, y, z, ry, 1); this.put('led', x, y, z, ry, 1); }
    if (TP.rail) for (let i = 0; i < 40; i++) { const s = s0 + i * 4, [x, z] = at(s, -8.08); this.put('post', x, Road.y(s) + .1, z, -Math.atan(Road.dx(s))); }
    if (TP.pole) for (let i = 0; i < 8; i++) { const s = s0 + i * 20, [x, z] = at(s, 7.5); this.put('pole', x, Road.y(s) - .1, z, 0); }
    if (TP.city) for (const sd of [-1, 1]) { let s = s0 + 2; while (s < s0 + CHUNK - 4) { const w = 12 + R() * 13; if (R() < .9) for (const [u, hk] of [[16 + R() * 3, 1], [46 + R() * 8, 1.7]]) { const d = 14 + R() * 10, h = (10 + Math.pow(R(), 2.4) * 74) * hk * (.6 + .8 * G.noise(s / 260, sd * 3)), sc = s + w / 2, [x, z] = at(sc, sd * (u + d / 2)); const m = this.inst.bld; if (m.count < m.userData.max) { E.set(0, -Math.atan(Road.dx(sc)), 0); Q.setFromEuler(E); M4.compose(Pv.set(x, Road.y(sc) - 2, z), Q, Sv.set(d, h, w)); m.setMatrixAt(m.count++, M4); const b = this.inst.blade, hq = G.hash(ci * 31 + (s | 0), sd + 5); if (hk === 1 && h > 13 && hq < .62 && b.count < b.userData.max) { const bs = sc + (hq < .3 ? -1 : 1) * w * .36, [bx, bz] = at(bs, sd * (u - 1.05)); E.set(0, -Math.atan(Road.dx(bs)), 0); Q.setFromEuler(E); const bk = .8 + hq * .7; M4.compose(Pv.set(bx, Road.y(bs) + 5.2 + hq * 5, bz), Q, Sv.set(bk, bk, 1)); b.setMatrixAt(b.count++, M4); } } } s += w + (R() < .22 ? 9 : 1.2); } }
    if (TP.house && R() < TP.house) for (let i = 0; i < 1 + R() * 3; i++) { const s = s0 + R() * CHUNK, u = 34 + R() * 85, y = G.ground(s, u); if (!ok(s, y)) continue; const [x, z] = at(s, u), ry = -Math.atan(Road.dx(s)) + (R() - .5) * .5; const k = .95 + R() * .4; this.put('house', x, y + .8, z, ry, k); this.put('win', x, y + .8, z, ry, k); }
    if (TP.tower) { const r = (R() * NR) | 0, s = s0 + r * DS, u = shore[r] + 9; const y = G.ground(s, u); if (y < 2.6 && y > .3 && G.ground(s, u + 7) < 3.4 && Road.bridge(s) < .02 && u < -12) { const [x, z] = at(s, u); this.put('tower', x, y + .3, z, -Math.PI / 2 + Math.atan(Road.dx(s))); } }
    { const has = R() < (TP.sign || 0), s = s0 + 40 + R() * 80, u = TP.city ? 11.5 : 14.5 + R() * 3, y = Math.max(G.ground(s, u), Road.y(s) - 1); this.sign.visible = this.signP.visible = has && Road.bridge(s) < .02; if (this.sign.visible) { const [x, z] = at(s, u); this.sign.material = SIGNS[(R() * SIGNS.length) | 0]; for (const o of [this.sign, this.signP]) { o.position.set(x, y, z); o.rotation.y = -Math.atan(Road.dx(s)) - .28; } } }
    if (bay) for (let i = 0; i < 20; i++) { const s = s0 + i * 8, yt = cableY(s), yb = Road.y(s) + .6; if (yt - yb < 1.2) continue; for (const sd of [-1, 1]) { const [x, z] = at(s, sd * 10.4); const m = this.inst.hang; M4.compose(Pv.set(x, yb, z), Q.identity(), Sv.set(1, yt - yb, 1)); m.setMatrixAt(m.count++, M4); } }
    for (const k in this.inst) { this.inst[k].instanceMatrix.needsUpdate = true; this.inst[k].visible = this.inst[k].count > 0; }
  }
  suspend(s0, s0z) { // 悬索桥主梁与主缆
    const g = this.deck.attributes, n = DECK.length; for (let r = 0; r < NR; r++) { const s = s0 + r * DS, rx = Road.x(s), sec = Road.sec(s), y = Road.y(s); for (let c = 0; c < n; c++) { const i = r * n + c, a = DECK[Math.max(0, c - 1)], b = DECK[Math.min(n - 1, c + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; g.position.array.set([rx + DECK[c][0] * sec, y + DECK[c][1], s0z(s)], i * 3); g.normal.array.set([-(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0], i * 3); } } g.position.needsUpdate = g.normal.needsUpdate = true;
    this.cab.forEach(({ g }, k) => { const A = g.attributes, u = k ? 10.4 : -10.4; for (let r = 0; r < NR; r++) { const s = s0 + r * DS, x = Road.x(s) + u * Road.sec(s), y = cableY(s); for (let c = 0; c < 9; c++) { const a = c / 8 * 6.28318, i = (r * 9 + c) * 3; A.position.array.set([x + Math.cos(a) * .38, y + Math.sin(a) * .38, s0z(s)], i); A.normal.array.set([Math.cos(a), Math.sin(a), 0], i); } } A.position.needsUpdate = A.normal.needsUpdate = true; });
  }
  place(s) { const d = this.ci * CHUNK - s; this.g.position.z = -(this.ci * CHUNK - G.origin); this.inst.grass.visible = d < 430; this.inst.post.visible = d < 520; const near = d < 130; // 只有主角附近的区块投影
    if (this.near !== near) { this.near = near; this.terM.castShadow = near; for (const k in this.inst) if (this.inst[k].receiveShadow) this.inst[k].castShadow = near; } }
}

// ───────── 桥（毕克斯比式混凝土敞肩拱桥） ─────────
const buildBridge = b => {
  const L = [], x0 = Road.x(b.s), y0 = Road.y(b.s), at = (s, u, y) => [Road.x(s) + u * Road.sec(s) - x0, y - y0, -(s - b.s)], h = b.half + 14, N = 44;
  const extr = (prof, a, z, n, yf) => { const secs = []; for (let i = 0; i <= n; i++) { const s = G.lerp(a, z, i / n), y = yf(s); secs.push(prof.map(([u, v]) => at(s, u, y + v))); } L.push(Geo.loft(secs, { closed: true, caps: true, deg: 20 })); };
  const a = b.s - h, z = b.s + h, ry = s => Road.y(s);
  extr([[-8.6, -.12], [-8.6, -1.1], [-7.4, -1.7], [7.4, -1.7], [8.6, -1.1], [8.6, -.12]], a, z, N, ry);
  for (const u of [-8.35, 8.35]) { extr([[u - .16, .72], [u - .16, .95], [u + .16, .95], [u + .16, .72]], a, z, N, ry); for (let s = a; s <= z; s += 2.4) { const p = at(s, u, ry(s) + .35); L.push(Geo.box(.2, .95, .55, ...p)); } }
  const span = b.half * .78, yB = 4, arch = s => { const t = (s - b.s) / span; return G.lerp(Road.y(b.s) - 3.6, yB, t * t); };
  for (const u of [-4.9, 4.9]) extr([[u - .9, .9], [u - .9, -.9], [u + .9, -.9], [u + .9, .9]], b.s - span, b.s + span, 30, arch);
  for (let k = -5; k <= 5; k++) { const s = b.s + k * (span / 5.4) * 1.0; for (const u of [-4.9, 4.9]) { const yt = ry(s) - 1.6, yb = Math.abs(k) < 5.4 ? arch(s) : -4; if (yt - yb < 1) continue; const p = at(s, u, (yt + yb) / 2); L.push(Geo.box(1.1, yt - yb, .8, ...p)); } }
  for (const e of [-1, 1]) for (const u of [-4.9, 4.9]) { const s = b.s + e * (span + 5), yt = ry(s) - 1.5, p = at(s, u, (yt - 6) / 2); L.push(Geo.box(2.6, yt + 6, 3.4, ...p)); }
  return Geo.merge(L);
};

// ───────── 初始化世界 ─────────
W.init = (scene) => {
  W.scene = scene; initProps(); initSigns();
  W.mTer = terrainMat(); W.mRoad = roadMat(); W.mRoad.userData = {}; W.mSurf = surfMat(); W.mRail = std({ color: '#a7adb4', metalness: .85, roughness: .38, side: 2 }, { key: 'rail' });
  P.post = Geo.box(.12, 1.1, .16, 0, .2, 0); P.hang = Geo.tube([0, 0, 0], [0, 1, 0], .07, 6); P.signG = new THREE.PlaneGeometry(9, 4.5).translate(0, 6.6, .16);
  P.signPost = Geo.merge([Geo.box(9.4, 4.9, .25, 0, 6.6, 0), Geo.box(.3, 8, .3, -3, 2.2, -.1), Geo.box(.3, 8, .3, 3, 2.2, -.1)]);
  W.skyMat = skyMat(); W.sky = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), W.skyMat); W.sky.frustumCulled = false; W.sky.renderOrder = -10; W.sky.layers.enable(1); scene.add(W.sky);
  // 海面网格：近密远疏
  { const nx = 150, nz = 170, pos = [], xs = [], zs = []; for (let i = 0; i < nx; i++) { const t = i / (nx - 1); xs.push(170 - 2700 * Math.pow(t, 2.1) - 300 * t); } for (let j = 0; j < nz; j++) { const t = j / (nz - 1); zs.push(330 - 3000 * Math.pow(t, 2) - 520 * t); } for (const z of zs) for (const x of xs) pos.push(x, 0, z);
    const g = new THREE.BufferGeometry(), I = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; I.push(a, d, b, b, d, e); } g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); W.ocean = new THREE.Mesh(g, oceanMat()); W.ocean.material.side = 2; W.ocean.frustumCulled = false; scene.add(W.ocean); }
  W.ocean2 = new THREE.Mesh(W.ocean.geometry, W.ocean.material); W.ocean2.scale.x = -1; W.ocean2.frustumCulled = false; scene.add(W.ocean2);
  W.towers = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(P.susTower, P.mOrange); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  W.chunks = Array.from({ length: NCH }, () => new Chunk(scene));
  // 灯光
  W.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); W.sunL = new THREE.DirectionalLight('#fff', 1); W.sunL.castShadow = true; const sc = W.sunL.shadow; sc.mapSize.setScalar(G.MOBILE ? 1024 : 2048); Object.assign(sc.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 420 }); sc.bias = -.0011; sc.normalBias = .75; for (const l of [W.hemi, W.sunL]) { l.layers.enable(1); } scene.add(W.hemi, W.sunL, W.sunL.target);
  // 桥、航门、地标
  W.bridges = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), P.concrete); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; m.userData.cell = null; scene.add(m); return m; });
  W.gates = [0, 1, 2, 3].map(() => mkGate(scene)); initLandmarks(scene); initLife(scene); initRain(scene); initSnow(scene); initFX(scene); G.HU.uSM.value = W.sunL.shadow.matrix;
};

// 航路光门：每 480m 一座，穿过可充能
const mkGate = scene => {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 28; i++) { const a = Math.PI * i / 28; const c = Math.cos(a), s = Math.sin(a); pts.push([Math.sign(c) * Math.pow(Math.abs(c), .45) * 8.7, Math.pow(s, .55) * 15.2 - .4, 0]); }
  const fr = new THREE.Mesh(Geo.path(pts, .26, 8), P.mMetal); fr.castShadow = true;
  const led = new THREE.Mesh(Geo.path(pts.map(p => [p[0] * .966, p[1] * .968, 0]), .085, 6), SM({ uniforms: { uHit: { value: 0 }, uC: { value: new C(1, .3, .05) } }, vertexShader: `varying vec3 vP,vWP;void main(){vP=position;vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`, fragmentShader: `varying vec3 vP,vWP;uniform float uHit;uniform vec3 uC;${G.glsl}void main(){float w=.6+.4*sin(abs(vP.x)*1.4+vP.y*1.2-uTime*7.);vec3 c=mix(vec3(1.,.42,.1),uC,uNight)*(mix(2.2,6.,uNight)*w+uHit*22.);gl_FragColor=vec4(applyFog(c,vWP),1.);}` }));
  led.layers.enable(1); g.add(fr, led); g.visible = false; scene.add(g); return { g, led, i: null, hit: 0 };
};

// ───────── 地标：码头摩天轮 / 灯塔 / 风电场 / 山坡巨字 ─────────
const LM = []; const LMGAP = 1500;
const initLandmarks = scene => {
  const add = (g, place, upd) => { g.visible = false; scene.add(g); LM.push({ g, place, upd, k: null }); };
  const glow = (o = {}) => SM({ ...G.ADD, transparent: true, depthWrite: false, side: 2, ...o });
  { // 圣莫尼卡式码头
    const g = new THREE.Group(), L = [Geo.box(16, .8, 150, 0, 6, 0)]; for (let i = -7; i <= 7; i++) for (const x of [-7, 0, 7]) L.push(Geo.tube([x, -6, i * 10], [x, 6, i * 10], .35, 6)); L.push(Geo.box(10, 5, 16, 1, 9, 34), Geo.box(9, 4, 12, -1, 8.5, 10), Geo.box(11, 1, 18, 1, 12, 34));
    const deck = new THREE.Mesh(Geo.merge(L), std({ color: '#7d6550', roughness: .9 }, { key: 'conc2' })); g.add(deck);
    const wh = new THREE.Group(), wl = [], R = 19; for (const x of [-1.4, 1.4]) { const c = []; for (let i = 0; i <= 40; i++) c.push([x, Math.cos(i / 40 * 6.2832) * R, Math.sin(i / 40 * 6.2832) * R]); wl.push(Geo.path(c, .18, 5)); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; wl.push(Geo.tube([x * .5, 0, 0], [x, Math.cos(a) * R, Math.sin(a) * R], .09, 5)); } }
    const wheel = new THREE.Mesh(Geo.merge(wl), SM({ vertexShader: `varying vec3 vP,vWP;void main(){vP=position;vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`, fragmentShader: `varying vec3 vP,vWP;${G.glsl}void main(){float r=length(vP.yz);float a=atan(vP.y,vP.z);float k=.5+.5*sin(r*1.1-uTime*5.+a*3.);vec3 n=mix(vec3(3.6,.25,1.6),vec3(.2,1.8,3.8),k)*(1.+step(18.,r));vec3 d=vec3(.55,.42,.40)+vec3(.9,.45,.2)*k*.35;gl_FragColor=vec4(applyFog(mix(d,n,uNight),vWP),1.);}` })); wh.add(wheel);
    const cab = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(Geo.box(2.2, 1.8, 1.8, 0, -1.2, 0), new THREE.MeshStandardMaterial({ color: ['#e4572e', '#f3c13a', '#2f9ec4', '#e8e3da'][i % 4], roughness: .6 })); G.patch(m.material, { key: 'cab', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.8;' }); wh.add(m); cab.push(m); }
    wh.position.set(0, 28, -30); g.add(wh); g.add(new THREE.Mesh(Geo.merge([-2.6, 2.6].flatMap(x => [Geo.tube([x, 28, -30], [x * 1.4, 6, -41], .4, 6), Geo.tube([x, 28, -30], [x * 1.4, 6, -19], .4, 6)])), P.mMetal));
    add(g, (s) => { const u = -150; g.position.set(Road.x(s) + u * Road.sec(s), 0, G.toZ(s)); g.rotation.y = Math.PI / 2 + .12; }, t => { wh.rotation.x = t * .12; cab.forEach((m, i) => { const a = i / 16 * 6.2832; m.position.set(0, Math.cos(a) * 19, Math.sin(a) * 19); m.rotation.x = -t * .12; }); });
  }
  { // 灯塔
    const g = new THREE.Group(); const pf = [[4.2, 0], [3.6, 3], [2.9, 22], [3.5, 22.6], [3.5, 23.4], [1.9, 23.5], [1.9, 27], [2.2, 27.1], [.2, 29.6]].map(p => new THREE.Vector2(...p));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pf, 26), std({ color: '#efe8dc', roughness: .7 }, { key: 'lh', color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.10,.07),step(.5,fract((vWP.y)*.09)));' })));
    const lampM = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 2.8, 20, 1, true).translate(0, 25.2, 0), new THREE.MeshBasicMaterial({ color: new C(6, 4.4, 2.2) })); g.add(lampM);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(11, 1, 210, 24, 1, true).rotateX(Math.PI / 2).translate(0, 0, 105), glow({ vertexShader: `varying float vZ;varying vec3 vN,vV;void main(){vZ=position.z/210.;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`, fragmentShader: `varying float vZ;varying vec3 vN,vV;uniform float uNight;void main(){float e=pow(abs(dot(normalize(vN),normalize(vV))),2.);gl_FragColor=vec4(vec3(1.,.82,.55)*e*pow(1.-vZ,1.6)*mix(.10,.75,uNight),1.);}` })); beam.position.y = 25.2; beam.renderOrder = 8; g.add(beam);
    add(g, s => { let u = -13; const y = G.ground(s, u); g.position.set(Road.x(s) + u * Road.sec(s) - 3, y - 2, G.toZ(s)); }, t => { beam.rotation.y = t * .7; });
  }
  { // 风电场
    const g = new THREE.Group(), rot = [], mat = std({ color: '#e9e6e2', roughness: .5 }, { key: 'wt' });
    const bl = Geo.merge([0, 1, 2].map(i => { const secs = []; for (let k = 0; k <= 8; k++) { const t = k / 8, w = .9 * (1 - t * .8) * (k ? 1 : .5); secs.push([[-w * .4, 1 + t * 21, 0], [0, 1 + t * 21, .16 * (1 - t)], [w, 1 + t * 21, 0], [0, 1 + t * 21, -.1 * (1 - t)]]); } return Geo.loft(secs, { closed: true, deg: 60 }).rotateZ(i * 2.0944); }));
    for (let i = 0; i < 5; i++) { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(.7, 1.3, 46, 12).translate(0, 23, 0), mat), new THREE.Mesh(Geo.box(1.8, 1.8, 5, 0, 46.6, .6), mat)); const r = new THREE.Mesh(bl, mat); r.position.set(0, 46.6, 3.6); t.add(r); rot.push(r); const l = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 6), new THREE.MeshBasicMaterial({ color: new C(9, .3, .2) })); l.position.set(0, 48.4, 0); t.add(l); rot[i].userData.l = l; g.add(t); }
    add(g, s => { g.position.set(0, 0, 0); g.children.forEach((t, i) => { const q = s + (i - 2) * 85, u = 150 + (i % 2) * 70; t.position.set(Road.x(q) + u * Road.sec(q), G.ground(q, u) - 2, G.toZ(q)); t.rotation.y = -.35; }); }, t => rot.forEach((r, i) => { r.rotation.z = t * (.8 + i * .06) + i; r.userData.l.visible = (t * 1.0 + i * .13) % 1.4 < .7; }));
  }
  { // 山坡白色巨字：逐字贴合山势
    const T = 'CALIFORNIA', n = T.length, tex = G.canvasTex(256 * n, 300, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 270px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...T].forEach((ch, i) => { c.save(); c.translate(i * 256 + 128, h / 2 + 12); c.scale(Math.min(1.25, 236 / c.measureText(ch).width), 1); c.fillText(ch, 0, 0); c.restore(); }); });
    const mat = std({ map: tex, alphaTest: .5, side: 2, roughness: .8 }, { key: 'big', emis: 'totalEmissiveRadiance+=vec3(1.0,.62,.34)*uNight*.8+vec3(.16,.09,.06)*(1.-uNight);' }), g = new THREE.Group();
    for (let i = 0; i < n; i++) { const L = []; for (let k = 0; k < 3; k++) { const p = new THREE.PlaneGeometry(19, 24).translate(0, 12, -k * .6), u = p.attributes.uv.array; for (let j = 0; j < u.length; j += 2) u[j] = (u[j] + i) / n; L.push(p); } const m = new THREE.Mesh(Geo.merge(L), mat); m.castShadow = true; g.add(m); }
    add(g, s => { g.position.set(0, 0, 0); g.children.forEach((m, i) => { const q = s - (i - n / 2) * 9.5, u = 48 + i * 15; m.position.set(Road.x(q) + u * Road.sec(q), G.ground(q, u) - 1.2, G.toZ(q)); m.rotation.y = -.5; }); }, () => {});
  }
};
const updLandmarks = (s, t) => {
  if (G.theme.land !== 'coast') { LM.forEach(L => { L.g.visible = false; L.k = null; }); return; }
  LM.forEach((L, i) => { // 第 i 类地标出现在 cell ≡ i (mod 4)
    let k = Math.floor((s - 200) / LMGAP); while (((k % 4) + 4) % 4 !== i) k++; let c = k * LMGAP + 620; if (i < 2 && Road.bridge(c)) c += 170;
    if (L.k !== k) { L.k = k; L.o = null; } if (L.o !== G.origin) { L.o = G.origin; L.place(c); } L.g.visible = c - s < 2050 && c - s > -260; if (L.g.visible) L.upd(t);
  });
};

// ───────── 生灵与帆船 ─────────
const LIFE = {};
const initLife = scene => {
  const N = 26, g = new THREE.BufferGeometry(), v = [], w = []; const tri = (a, b, c) => { v.push(...a, ...b, ...c); for (const q of [a, b, c]) w.push(Math.abs(q[0])); };
  tri([0, 0, -.55], [.09, 0, .1], [-.09, 0, .1]); tri([.09, 0, .1], [0, 0, .5], [-.09, 0, .1]); for (const s of [1, -1]) { tri([0, .02, -.2], [s * .75, .1, -.12], [s * .05, .02, .16]); tri([s * .75, .1, -.12], [s * 1.35, .02, .22], [s * .7, .06, .1]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 1));
  LIFE.gull = new THREE.InstancedMesh(g, SM({ side: 2, vertexShader: `attribute float aW;varying vec3 vWP;varying float vW;${G.glsl}void main(){vW=aW;float ph=instanceMatrix[3].x*.7+instanceMatrix[3].y;vec3 p=position;float f=sin(uTime*7.+ph)*smoothstep(-.3,.5,sin(uTime*.6+ph));p.y+=aW*aW*.42*f+aW*.1;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 vWP;varying float vW;${G.glsl}void main(){vec3 c=mix(vec3(.80,.80,.82),vec3(.08,.08,.09),smoothstep(1.,1.2,vW))*(uSunC*.07+skyMap(vec3(0.,1.,0.),7.)*.6);c=mix(c,vec3(.03),uNight);gl_FragColor=vec4(applyFog(c,vWP),1.);}` }), N); LIFE.gull.frustumCulled = false; scene.add(LIFE.gull);
  LIFE.gd = Array.from({ length: N }, (_, i) => ({ s: 60 + (i % 3) * 210 + Math.random() * 46, u: -18 - Math.random() * 46, h: 7 + Math.random() * 15, p: Math.random() * 6 }));
  const sail = Geo.merge([Geo.tint(Geo.loft([[[-.05, .9, -4.6], [0, .2, -4.4], [.05, .9, -4.6]], [[-1.1, .9, -1], [0, -.7, -1], [1.1, .9, -1]], [[-1, .85, 3.6], [0, -.3, 3.6], [1, .85, 3.6]]], { closed: true, caps: true }), '#f3efe8'), Geo.tint(Geo.tube([0, .5, -.6], [0, 13, -.6], .08, 6), '#cfc6ba')]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.8, -.4, .9, 1.9, 4, 0, 12.6, -.5, 0, 1.2, -4.4, .7, 1.7, -.9, 0, 11.4, -.7], 3)); sg.computeVertexNormals(); sg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
  const cloth = std({ color: '#fff3e2', side: 2, roughness: .8 }, { key: 'sail', emis: 'totalEmissiveRadiance+=uSunC*.05*(1.-uNight)+vec3(.05,.05,.1)*uNight;' }); LIFE.boats = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(sail, P.mStd), new THREE.Mesh(sg, cloth)); const l = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6).translate(0, 13.2, -.6), new THREE.MeshBasicMaterial({ color: new C(7, 5, 3) })); g.add(l); g.scale.setScalar(1.25); scene.add(g); return { g, s: i * 330 + 150, u: -130 - Math.random() * 260, r: Math.random() * 6 }; });
  // 海豚
  const secs = []; for (let i = 0; i <= 12; i++) { const t = i / 12, r = .34 * Math.pow(Math.sin(Math.min(1, t * 1.25 + .04) * Math.PI * .8), .8) * (1 - t * .55) + .015; secs.push(Array.from({ length: 10 }, (_, k) => [Math.cos(k * .628) * r * .85, Math.sin(k * .628) * r - .25 * t * t, -1.2 + t * 2.6])); }
  const dg = Geo.merge([Geo.loft(secs, { closed: true, deg: 80 }), new THREE.ConeGeometry(.2, .5, 4).scale(.25, 1, 1).rotateX(-.5).translate(0, .42, .05), Geo.box(.95, .04, .32, 0, -.25, 1.4)]); LIFE.dol = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(dg, std({ color: '#4d5a68', roughness: .25, metalness: .2, side: 2 }, { key: 'dol' })); m.scale.setScalar(1.5); scene.add(m); return { m, i }; }); LIFE.ds = 200;
};
const updLife = (s, t, dt) => {
  const on = !!G.theme.props.life; LIFE.gull.visible = on; LIFE.boats.forEach(b => b.g.visible = on); LIFE.dol.forEach(d => d.m.visible = on); if (!on) return;
  LIFE.gd.forEach((b, i) => { b.s += dt * 9; if (b.s < s - 30) b.s = s + 520 + Math.random() * 160; const q = b.s, u = b.u + Math.sin(t * .4 + b.p) * 7, y = Math.max(2, Road.y(q) - 8 + b.h) + Math.sin(t * .7 + b.p) * 1.6; E.set(0, -Math.atan(Road.dx(q)), Math.sin(t * .4 + b.p) * .35); Q.setFromEuler(E); M4.compose(Pv.set(Road.x(q) + u, y, G.toZ(q)), Q, Sv.setScalar(1.05)); LIFE.gull.setMatrixAt(i, M4); }); LIFE.gull.instanceMatrix.needsUpdate = true;
  for (const b of LIFE.boats) { if (b.s < s - 160) { b.s += 1980; b.u = -130 - Math.random() * 280; } b.g.position.set(Road.x(b.s) + b.u, .2 + .4 * Math.sin(t + b.r), G.toZ(b.s)); b.g.rotation.set(.04 * Math.sin(t * .9 + b.r), b.r, .10 + .05 * Math.sin(t * .8 + b.r)); }
  if (LIFE.ds < s - 40) LIFE.ds = s + 260 + Math.random() * 500; for (const d of LIFE.dol) { const c = (t * .42 + d.i * .21) % 1, a = (c - .5) * 5; LIFE.v = 0; const q = LIFE.ds + d.i * 5 + c * 9; d.m.position.set(Road.x(q) - 74 - d.i * 4, 2.3 * Math.cos(a * .62) - 1.1, G.toZ(q)); d.m.rotation.set(-a * .42, 0, 0); d.m.visible = Math.abs(a) < 2.4; }
};

// ───────── 雨 ─────────
const initRain = scene => {
  const N = 5200, p = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1));
  W.rain = new THREE.LineSegments(g, SM({ transparent: true, depthWrite: false, ...G.ADD, uniforms: { uCamS: { value: new V3() }, uVel: { value: new V3() } },
    vertexShader: `attribute float aE;varying float vA;varying vec3 vWP;uniform vec3 uCamS,uVel;uniform float uTime,uNight;void main(){vec3 B=vec3(46.,26.,60.);vec3 q=position*B+vec3(0.,-uTime*27.,0.)+vec3(uTime*2.,0.,0.);
      vec3 r=mod(q-uCamS,B)-B*.5;r.z-=14.;vec3 v=vec3(2.,-27.,0.)-uVel;r-=v*aE*.017;vWP=cameraPosition+r;vA=(1.-aE*.8)*smoothstep(30.,8.,length(r))*smoothstep(.8,3.,length(r));gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
    fragmentShader: `varying float vA;varying vec3 vWP;${G.glsl}void main(){vec3 c=vec3(.20,.25,.36)+lampLight(vWP,normalize(cameraPosition-vWP))*1.1+vec3(.6,.7,1.)*uFlash;gl_FragColor=vec4(c*vA*uNight*.85,1.);}` })); W.rain.frustumCulled = false; W.rain.renderOrder = 9; scene.add(W.rain);
};

const initSnow = scene => {
  const N = G.LOWFX ? 1500 : 4200, p = new Float32Array(N * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < p.length; i++) p[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  W.snow = new THREE.Points(g, SM({ transparent: true, depthWrite: false, uniforms: { uCamS: { value: new V3() }, uH: { value: 720 } }, vertexShader: `varying float vA;uniform vec3 uCamS;uniform float uTime,uH;void main(){vec3 B=vec3(50.,28.,60.);float r1=fract(position.x*91.7);vec3 q=position*B+vec3(uTime*2.2+sin(uTime*1.3+r1*40.)*.6,-uTime*(2.4+r1*1.6),cos(uTime+r1*30.)*.5);vec3 r=mod(q-uCamS,B)-B*.5;r.z-=14.;float L=length(r);vA=smoothstep(30.,14.,L)*smoothstep(.6,2.5,L);vec4 mv=viewMatrix*vec4(cameraPosition+r,1.);gl_PointSize=clamp((.030+.045*r1)*uH*projectionMatrix[1][1]*.5/max(-mv.z,.3),1.,22.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying float vA;${G.glsl}void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.2,r)*vA*.8;if(a<.01)discard;vec3 c=mix(vec3(.55)*(uSunC*.10+skyMap(vec3(0.,1.,0.),7.)*.9)+.1,vec3(.16,.18,.26),uNight);gl_FragColor=vec4(c,a);}` })); W.snow.frustumCulled = false; W.snow.renderOrder = 9; scene.add(W.snow);
};

// ───────── 速度线（3D）+ 粒子池 ─────────
const FX = G.FX = { n: 700, i: 0 };
const initFX = scene => {
  { const N = 260, p = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = 5 + Math.random() * 13, z = Math.random(); p.set([Math.cos(a) * r * 1.3, Math.sin(a) * r, z, Math.cos(a) * r * 1.3, Math.sin(a) * r, z], i * 6); e[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1));
    W.lines = new THREE.LineSegments(g, SM({ transparent: true, depthWrite: false, ...G.ADD, uniforms: { uK: { value: 0 }, uDist: { value: 0 } }, vertexShader: `attribute float aE;varying float vA;uniform float uK,uDist,uTime;void main(){float L=110.;float z=mod(position.z*L+uDist*1.6,L)-L+8.;vec3 p=vec3(position.xy,z-aE*(4.+14.*uK));vA=(1.-aE)*smoothstep(-L,-60.,z)*smoothstep(6.,-12.,z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `varying float vA;uniform float uK,uNight;void main(){vec3 c=mix(vec3(1.6,.95,.6),vec3(.6,.75,1.8),clamp(uNight+uK*.7,0.,1.));gl_FragColor=vec4(c*vA*uK*.8,1.);}` })); W.lines.frustumCulled = false; W.lines.renderOrder = 9; scene.add(W.lines); }
  const N = FX.n, g = new THREE.BufferGeometry(); FX.p = new Float32Array(N * 3).fill(-999); FX.c = new Float32Array(N * 4); FX.z = new Float32Array(N * 2); FX.d = Array.from({ length: N }, () => ({ l: 0 }));
  g.setAttribute('position', new THREE.BufferAttribute(FX.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(FX.c, 4)); g.setAttribute('aS', new THREE.BufferAttribute(FX.z, 2)); FX.g = g; FX.h = { value: 720 };
  const pt = new THREE.Points(g, SM({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uH: FX.h }, vertexShader: `attribute vec4 aC;attribute vec2 aS;varying vec4 vC;varying float vT;uniform float uH;void main(){vC=aC;vT=aS.y;vec4 mv=viewMatrix*vec4(position,1.);vC.a*=smoothstep(1.2,1.2+aS.x*2.5,-mv.z);gl_PointSize=min(aS.x*uH*projectionMatrix[1][1]*.5/max(-mv.z,.3),260.);gl_Position=projectionMatrix*mv;}`, fragmentShader: `varying vec4 vC;varying float vT;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float a=vT>.5?pow(max(1.-r,0.),2.5):smoothstep(1.,.1,r);a*=vC.a;if(a<.003)discard;gl_FragColor=vec4(vC.rgb*a,vT>.5?0.:a);}` })); pt.frustumCulled = false; pt.renderOrder = 8; scene.add(pt);
};
/* o: x,y,z(渲染坐标) vx,vy,vz r,g,b,a size grow life grav add(1=加色) */
FX.emit = o => { const d = FX.d[FX.i]; FX.i = (FX.i + 1) % FX.n; Object.assign(d, { grow: 0, grav: 0, add: 1, drag: 0, a: 1 }, o); d.z -= G.origin; d.t = 0; d.l = o.life; };
FX.update = dt => { for (let i = 0; i < FX.n; i++) { const d = FX.d[i]; if (d.l <= 0) { FX.z[i * 2] = 0; continue; } d.l -= dt; d.t += dt; const k = Math.exp(-d.drag * dt); d.vx *= k; d.vy = d.vy * k - d.grav * dt; d.vz *= k; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const f = Math.max(0, d.l / d.life); FX.p[i * 3] = d.x; FX.p[i * 3 + 1] = d.y; FX.p[i * 3 + 2] = d.z + G.origin; FX.c[i * 4] = d.r; FX.c[i * 4 + 1] = d.g; FX.c[i * 4 + 2] = d.b; FX.c[i * 4 + 3] = d.a * f * Math.min(1, d.t * 14); FX.z[i * 2] = d.size + d.grow * d.t; FX.z[i * 2 + 1] = d.add; } for (const a of Object.values(FX.g.attributes)) a.needsUpdate = true; };

// ───────── 每帧更新 ─────────
const SUNSET = { hs: new C(), hg: new C(), hi: 1, s: new C(), si: 5 }, NIGHT = { hs: new C('#3b3f8a'), hg: new C('#1d1024'), hi: .5, s: new C('#7f9be0'), si: .4 };
W.setTheme = id => { // 切换地图：清空区块与缓存，灯光取自主题
  G.setTheme(id); const T = G.theme, L = T.light; SUNSET.hs.set(L.hs); SUNSET.hg.set(L.hg); SUNSET.hi = L.hi * .35; SUNSET.s.set(L.s); SUNSET.si = L.si; W.warm = false; for (const c of W.chunks) { c.ci = null; c.near = null; } for (const b of W.bridges) { b.userData.cell = null; b.visible = false; } for (const g of W.gates) g.i = null; LM.forEach(l => { l.k = null; }); LIFE.gd.forEach((b, i) => { b.s = 60 + (i % 3) * 210 + Math.random() * 46; }); LIFE.boats.forEach((b, i) => { b.s = i * 330 + 150; }); LIFE.ds = 200;
  W.ocean.visible = !!T.sea[0]; W.ocean2.visible = !!T.sea[1]; W.towers.forEach(t => { t.visible = !!T.suspension; }); W.snow.visible = !!T.snow;
};
let flashT = 6; W.onThunder = () => {};
W.update = (s, t, dt, camPos, night) => {
  U.uTime.value = t; U.uNight.value = night;
  // 区块循环
  const c0 = Math.floor((s - 90) / CHUNK); let built = 0; const need = new Set(); for (let i = 0; i < NCH; i++) need.add(c0 + i);
  const free = []; for (const c of W.chunks) if (c.ci !== null && need.has(c.ci)) need.delete(c.ci); else free.push(c);
  for (const ci of need) { if (built >= (W.warm ? 1 : 99)) break; const c = free.pop(); c.build(ci); built++; } W.warm = true; for (const c of W.chunks) c.place(s);
  if (G.theme.bixby) for (const m of [0, 1]) { const k = Math.floor((s - 120) / 800) + m, br = W.bridges[((k % 2) + 2) % 2], b = Road.bridgeOf(k); if (br.userData.cell !== k) { br.userData.cell = k; br.visible = b.ok; if (b.ok) { br.geometry.dispose(); br.geometry = buildBridge(b); } } if (b.ok) br.position.set(Road.x(b.s), Road.y(b.s), G.toZ(b.s)); }
  if (G.theme.suspension) { const k0 = Math.floor((s - 380) / SPAN); W.towers.forEach((t, i) => { const k = k0 + ((i - k0) % 4 + 4) % 4, q = towerS(k); t.position.set(Road.x(q), Road.y(q), G.toZ(q)); t.rotation.y = -Math.atan(Road.dx(q)); }); }
  if (W.noGates) for (const g of W.gates) { g.g.visible = false; g.done = true; g.i = null; }
  const g0 = Math.floor((s + 220) / 480); if (!W.noGates) for (let i = 0; i < 4; i++) { const k = g0 + i, g = W.gates[((k % 4) + 4) % 4], q = k * 480 + 240; if (g.i !== k) { g.i = k; g.hit = 0; g.done = false; const pal = [[1, .1, .6], [.08, .8, 1], [.6, .2, 1], [1, .45, .1]][((k % 4) + 4) % 4]; g.led.material.uniforms.uC.value.setRGB(...pal); } g.s = q; g.hit = Math.max(0, g.hit - dt * 2.2); g.led.material.uniforms.uHit.value = g.hit; g.g.visible = true; g.g.position.set(Road.x(q), Road.y(q), G.toZ(q)); g.g.rotation.y = -Math.atan(Road.dx(q)); }
  updLandmarks(s, t); updLife(s, t, dt);
  W.ocean.position.set(Math.round(Road.x(s) / 8) * 8, 0, Math.round(G.toZ(s) / 7.5) * 7.5); W.ocean2.position.copy(W.ocean.position);
  // 灯光混合
  const mix = (a, b) => G.lerp(a, b, night); W.hemi.color.copy(SUNSET.hs).lerp(NIGHT.hs, night); W.hemi.groundColor.copy(SUNSET.hg).lerp(NIGHT.hg, night); W.hemi.intensity = mix(SUNSET.hi, NIGHT.hi) + U.uFlash.value * .7;
  W.sunL.color.copy(SUNSET.s).lerp(NIGHT.s, night); W.sunL.intensity = mix(SUNSET.si, NIGHT.si) * (1 + U.uFlash.value * 2); W.sunL.castShadow = night < .5; { const c = SUNSET.s, k = SUNSET.si * (1 - night); U.uSunC.value.set(c.r * k, c.g * k, c.b * k); }
  const q = s + 34, tx = Math.round(Road.x(q) / 2) * 2, ty = Road.y(q), tz = Math.round(G.toZ(q) / 2) * 2; W.sunL.target.position.set(tx, ty, tz); W.sunL.position.copy(G.sun).multiplyScalar(200).add(W.sunL.target.position);
  // 闪电
  if (night > .6) { flashT -= dt; if (flashT < 0) { flashT = 6 + Math.random() * 13; W.fl = .55; W.onThunder(); } } if (W.fl > 0) { W.fl -= dt; U.uFlash.value = Math.max(0, W.fl) * (Math.random() < .55 ? 2 : .5); } else U.uFlash.value = 0;
  W.rain.visible = night > .02 && !G.theme.snow; W.snow.material.uniforms.uCamS.value.set(camPos.x, camPos.y, camPos.z); const cu = W.rain.material.uniforms; cu.uCamS.value.set(camPos.x, camPos.y, camPos.z);
};
W.P = P;
})();
