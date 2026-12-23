/* post.js — HDR(MSAA, 带深度) → 环境遮蔽 → 按深度重投影的动态模糊与景深 → 泛光 → 合成（光轴/镜头雨滴/电影曲线/调色/颗粒/遮幅），以及湿滑路面的镜像渲染 */
(() => {
'use strict';
const { U } = G, HF = THREE.HalfFloatType;
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
G.Post = class {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q); this.fx = 1;
    const M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false }), T = () => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false });
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.mb = T(); this.ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.mips = Array.from({ length: 6 }, T); this.ups = Array.from({ length: 5 }, T);
    this.mir = new THREE.WebGLRenderTarget(4, 4, { type: HF }); U.tMirror.value = this.mir.texture;
    const m4 = () => ({ value: new THREE.Matrix4() }), dep = `uniform highp sampler2D d;uniform vec2 uNF;float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}`;
    // 半分辨率环境遮蔽：由深度重建位置与法线，螺旋采样
    this.mAO = M(`varying vec2 vUv;${dep}uniform vec2 px,uTan;vec3 P(vec2 u){u=(floor(u/px)+.5)*px;float z=lin(texture2D(d,u).r);return vec3((u*2.-1.)*uTan*z,z);}
      void main(){vec3 p=P(vUv);if(p.z>170.){gl_FragColor=vec4(1.);return;}vec3 r=P(vUv+vec2(px.x,0.))-p,l=p-P(vUv-vec2(px.x,0.)),t=P(vUv+vec2(0.,px.y))-p,b=p-P(vUv-vec2(0.,px.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b;vec3 n=normalize(cross(dy,dx));
        vec2 g=mod(floor(gl_FragCoord.xy),4.);float a=(g.x+g.y*4.)*2.39996+g.y*.7;float R=mix(.75,2.4,smoothstep(10.,90.,p.z));float s=0.,sr=min(R/p.z/uTan.y*.5,.16);
        for(int i=0;i<11;i++){float k=(float(i)+.6)/11.;float q=a+float(i)*2.39996;vec2 o=vec2(cos(q)*uTan.y/uTan.x,sin(q))*sr*sqrt(k)*k*1.3;vec3 v=P(vUv+o)-p;float L=dot(v,v);s+=max(dot(v,n)-.012*p.z*.06-.012,0.)/(L+.04)*max(1.-L/(R*R),0.);}
        gl_FragColor=vec4(mix(clamp(1.-s*.36*R,0.,1.),1.,smoothstep(110.,170.,p.z)));}`, { d: { value: this.rt.depthTexture }, uNF: { value: new THREE.Vector2(.3, 4200) }, px: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() } });
    // 动态模糊：背景按相机真实位移拉丝；主角 alpha=0，保持清晰；侧拍与片头带轻微景深
    this.mMB = M(`varying vec2 vUv;${dep}uniform sampler2D t,ao;uniform mat4 uInv,uPrev;uniform float uSh,uAo,uCoc,uFoc,uAsp;uniform vec2 apx;float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){float z=texture2D(d,vUv).r;vec4 c0=texture2D(t,vUv);vec4 w=uInv*vec4(vec3(vUv,z)*2.-1.,1.);vec4 pp=uPrev*vec4(w.xyz/w.w,1.);vec2 v=(vUv-(pp.xy/pp.w*.5+.5))*uSh*smoothstep(.0,.5,c0.a);if(pp.w<=0.)v=vec2(0.);float vl=length(v);v*=min(1.,.075/max(vl,1e-5));
        float D=lin(z);float coc=uCoc*clamp(abs(D-uFoc)/D-.06,0.,1.)*step(.2,c0.a);float jit=h2(gl_FragCoord.xy);vec3 c=c0.rgb;
        if(vl>.0006||coc>.0006){vec3 s=min(c0.rgb,vec3(40.));float n=1.;for(int i=0;i<14;i++){float k=(float(i)+jit)/14.;float a=float(i)*2.39996+jit*6.28;vec2 u=vUv+v*(k-.5)+vec2(cos(a),sin(a)*uAsp)*sqrt(k)*coc;vec4 q=texture2D(t,u);float m=q.a<.25?.0:1.;s+=min(q.rgb,vec3(40.))*m;n+=m;}c=s/n;}
        if(uAo>.01){vec2 ac=(floor(vUv/apx-.5)+1.)*apx;float o=(texture2D(ao,ac-apx).r+texture2D(ao,ac+apx*vec2(1.,-1.)).r+texture2D(ao,ac+apx*vec2(-1.,1.)).r+texture2D(ao,ac+apx).r)*.25;float l=dot(c,vec3(.3,.6,.1));c*=mix(1.,o,uAo*(1.-smoothstep(1.2,5.,l)));}
        gl_FragColor=vec4(c,1.);}`, { d: { value: this.rt.depthTexture }, uNF: this.mAO.uniforms.uNF, t: { value: null }, ao: { value: this.ao.texture }, uInv: m4(), uPrev: m4(), uSh: { value: .5 }, uAo: { value: .9 }, uCoc: { value: 0 }, uFoc: { value: 7 }, uAsp: { value: 1 }, apx: { value: new THREE.Vector2() } });
    this.mDown = M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;return min(c,vec3(60.));}
      void main(){vec3 a=s(vec2(-1.,-1.)),b=s(vec2(1.,-1.)),c=s(vec2(-1.,1.)),d=s(vec2(1.,1.)),e=s(vec2(0.));
      if(first>.5){ // Karis 平均抑制闪烁 + 软阈值
        vec3 r=vec3(0.);float w=0.;for(int i=0;i<5;i++){vec3 k=i==0?a:i==1?b:i==2?c:i==3?d:e;float l=max(k.r,max(k.g,k.b));k*=smoothstep(1.3,3.6,l);float q=1./(1.+l);r+=k*q;w+=q;}gl_FragColor=vec4(r/w,1.);}
      else gl_FragColor=vec4((a+b+c+d)*.1875+e*.25,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mUp = M(`varying vec2 vUv;uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;c+=texture2D(t,vUv+vec2(float(x),float(y))*px*1.25).rgb*w;}gl_FragColor=vec4(texture2D(b,vUv).rgb+c*.92,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    const u = this.u = { t: { value: null }, b: { value: null }, b2: { value: null }, px: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uTime: U.uTime, uNight: U.uNight, uFlash: U.uFlash, uSunS: { value: new THREE.Vector3() }, uSunC: U.uSunC, uEx: { value: 1 }, uBlur: { value: 0 }, uLines: { value: 0 }, uBars: { value: 0 }, uDrops: { value: 0 }, uHit: { value: 0 }, uFade: { value: 1 }, uVP: { value: new THREE.Vector2(.5, .5) }, uCr: { value: new THREE.Vector4(.5, .5, .2, .1) }, uCold: { value: 0 }, uSh2: { value: new THREE.Vector3(1, 1, 1) }, uHi2: { value: new THREE.Vector3(1, 1, 1) }, uGr: { value: new THREE.Vector3(1, 1, 0) } };
    this.mOut = M(`varying vec2 vUv;uniform sampler2D t,b,b2;uniform vec3 uSh2,uHi2,uGr;uniform float uAsp,uTime,uNight,uFlash,uBlur,uLines,uBars,uDrops,uHit,uFade,uEx,uCold;uniform vec3 uSunS,uSunC;uniform vec2 uVP,px;uniform vec4 uCr;
      float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
      float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      vec3 cv(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      // 电影曲线：逐通道与保色相各取一部分，高光柔和滚降而品牌橙不发黄
      vec3 film(vec3 x){x*=.60;{float m0=max(x.r,max(x.g,x.b));x=mix(x,vec3(m0),smoothstep(1.1,5.,m0)*.42*uNight);}vec3 a=cv(x);float p=max(x.r,max(x.g,x.b))+1e-5;float q=cv(vec3(p)).r;vec3 h=x/p*q;h=mix(h,vec3(q),smoothstep(1.2,9.,p)*.85);return mix(a,h,.55);}
      vec2 drops(vec2 uv,out float sh){vec2 o=vec2(0.);sh=0.;
        for(int k=0;k<2;k++){float S=k==0?9.:17.;vec2 q=uv*vec2(uAsp,1.)*S;float col=floor(q.x);if(k==0)q.y+=uTime*(.35+h1(col)*.9)*.9+h1(col)*20.;vec2 id=floor(q),f=fract(q)-.5;float h=h2(id+float(k)*17.);if(h>(k==0?.24:.30))continue;
          float life=fract(uTime*(.10+h*.16)+h*11.);vec2 c=vec2(h2(id+3.)-.5,h2(id+5.)-.5)*.55;float r=(.06+.11*h2(id+8.))*(k==0?1.:.8);vec2 d=(f-c)*vec2(1.,k==0?.72:1.);float l=length(d);float m=smoothstep(r,r*.3,l)*smoothstep(1.,.72,life)*smoothstep(0.,.05,life);o-=d*m*.55/S*4.;sh+=m*smoothstep(r*.35,r,l)*.30;}
        return o;}
      void main(){vec2 uv=vUv;float sh=0.;if(uDrops>.01){float s;vec2 o=drops(uv,s)*uDrops;uv+=o;sh=s*uDrops;}
        vec2 d=uv-uVP,da=d*vec2(uAsp,1.);float r=length(da);float m=smoothstep(.12,.95,r);float jit=h2(gl_FragCoord.xy+fract(uTime)*61.);
        vec3 c;if(uBlur>.004){vec3 w=vec3(0.);c=w;vec2 cd=(uv-uCr.xy)/uCr.zw;float keep=smoothstep(.75,1.5,length(cd));float A=uBlur*m*keep;for(int i=0;i<10;i++){float k=(float(i)+jit)/10.;vec3 s=vec3(1.-k,1.-abs(2.*k-1.),k)+.4;c+=min(texture2D(t,uv-d*A*k).rgb,vec3(14.))*s;w+=s;}c/=w;}
        else{c=texture2D(t,uv).rgb;vec3 n=(min(texture2D(t,uv+vec2(px.x,0.)).rgb,c+2.)+min(texture2D(t,uv-vec2(px.x,0.)).rgb,c+2.)+min(texture2D(t,uv+vec2(0.,px.y)).rgb,c+2.)+min(texture2D(t,uv-vec2(0.,px.y)).rgb,c+2.))*.25;c=max(c+clamp(c-n,-.6,.6)*.38,0.);float ca=.0011*r*r;c.r=mix(c.r,texture2D(t,uv+d*ca).r,.8*step(.35,r));c.b=mix(c.b,texture2D(t,uv-d*ca).b,.8*step(.35,r));}
        vec3 bl=texture2D(b,uv).rgb;c+=bl*mix(.024,.095,uNight);{vec3 hq=texture2D(b2,uv).rgb;float hl=max(hq.r,max(hq.g,hq.b));c+=vec3(1.,.26,.09)*hl*uGr.z*mix(.020,.030,uNight);}
        vec3 st=vec3(0.);for(int i=-6;i<=6;i++){float fi=float(i);st+=texture2D(b2,uv+vec2(fi*.022,0.)).rgb*exp(-abs(fi)*.38);}c+=st*mix(vec3(.0042,.0022,.0016),vec3(.004,.007,.015),uNight);
        // 太阳光轴（树冠、桥塔、岩壁遮挡处自然断开）
        if(uSunS.z>.01){vec2 sv=(uSunS.xy-uv);vec3 g=vec3(0.);for(int i=0;i<16;i++){float k=(float(i)+jit)/16.;g+=min(texture2D(b2,uv+sv*k*.94).rgb,vec3(3.))*(1.-k*.7);}c+=g/16.*normalize(uSunC+.001)*1.6*uSunS.z*.050*exp(-length(sv*vec2(uAsp,1.))*1.1);}
        // 氮气速度线
        if(uLines>.01){float a=atan(da.y,da.x);for(int k=0;k<2;k++){float n=k==0?70.:160.;float id=floor(a/6.2832*n);float h=h1(id+float(k)*91.);float f=abs(fract(a/6.2832*n)-.5)*2.;float ph=fract(h*7.+uTime*(2.2+h*2.));float rr=.38+h*.2+ph*1.1;float ln=step(.62,h)*smoothstep(1.,.2,f)*smoothstep(rr-.02,rr+.05,r)*smoothstep(rr+.55,rr+.1,r);c+=mix(vec3(.75,.85,1.5),vec3(.9,.45,1.7),h1(id+4.))*ln*uLines*(k==0?.42:.26);}c+=vec3(.08,.05,.26)*uLines*smoothstep(.6,1.3,r)*.35;}
        c*=1.+uFlash*.12;c*=1.-sh*.35;
        c*=uEx*mix(1.,1.55,uNight);c=film(c);float L=dot(c,vec3(.2126,.7152,.0722));
        // 调色：白天暗部偏青、亮部偏暖；雨夜蓝紫
        vec3 day=c*mix(vec3(.955,1.0,1.05),mix(vec3(1.03,1.0,.955),vec3(1.0,1.0,1.02),uCold),smoothstep(.10,.65,L));day=mix(vec3(L),day,1.10);
        vec3 ngt=c*mix(vec3(.92,.96,1.12),vec3(1.02,.99,1.02),smoothstep(.1,.6,L));ngt=mix(vec3(L),ngt,1.14);c=mix(day,ngt,uNight);c=max(c,0.);
        // 分离调色：暗部、亮部各自偏色；以中灰为支点加对比，黑位压实
        {float l=dot(c,vec3(.2126,.7152,.0722));float cn=mix(uGr.x,1.26,uNight);c*=pow(max(l,1e-4)/.20,cn-1.)*mix(1.,min(1.,.92+l),.5);l=dot(c,vec3(.2126,.7152,.0722));vec3 sh=mix(uSh2,vec3(.74,.86,1.22),uNight),hi=mix(uHi2,vec3(1.04,.98,1.02),uNight);c*=mix(sh,vec3(1.),smoothstep(0.,.30,l))*mix(vec3(1.),hi,smoothstep(.30,.85,l));float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),st2=(mx-mn)/(mx+1e-4);c=max(mix(vec3(l),c,mix(uGr.y,1.02,uNight)+.14*(1.-st2)*smoothstep(.02,.2,st2)),0.);}c=mix(c,c*c*(3.-2.*c),.12);
        c*=1.-smoothstep(.55,1.5,length((vUv-.5)*vec2(uAsp*.85,1.))*1.25)*.42;c=mix(c,c*vec3(1.35,.55,.5),uHit*smoothstep(.2,.9,r));
        c=pow(max(c,0.),vec3(1./2.2));c+=(h2(gl_FragCoord.xy+fract(uTime*7.)*113.)-.5)*mix(.040,.014,sqrt(L));
        float bar=uBars*max(0.,(1.-uAsp/2.39)*.5);c*=step(bar,vUv.y)*step(vUv.y,1.-bar);
        gl_FragColor=vec4(c*uFade,1.);}`, u);
    // 镜像相机
    this.vc = new THREE.PerspectiveCamera(); this.vc.layers.set(1); this.bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    this.v = Array.from({ length: 6 }, () => new THREE.Vector3()); this.vp = new THREE.Matrix4(); this.pv = null; this.po = 0; this.sh = new THREE.Matrix4();
  }
  size(w, h) { this.w = w; this.h = h; this.rt.setSize(w, h); this.mb.setSize(w, h); const aw = Math.max(2, w >> 1), ah = Math.max(2, h >> 1); this.ao.setSize(aw, ah); this.mAO.uniforms.px.value.set(1 / w, 1 / h); this.mMB.uniforms.apx.value.set(1 / aw, 1 / ah); this.u.px.value.set(1 / w, 1 / h); let a = w, b = h; this.mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); if (this.ups[i]) this.ups[i].setSize(a, b); }); this.mir.setSize(aw, ah); this.u.uAsp.value = this.mMB.uniforms.uAsp.value = w / h; G.FX.h.value = h; G.World.snow.material.uniforms.uH.value = h; }
  pass(m, target) { this.q.material = m; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); }
  mirror(scene, camera, P, N) { // 关于路面切平面镜像（只画发光体/车辆/天空，图层 1）
    const [cp, look, tgt, view, up, tmp] = this.v, vc = this.vc, rf = (v) => v.addScaledVector(N, -2 * tmp.copy(v).sub(P).dot(N));
    cp.setFromMatrixPosition(camera.matrixWorld); look.set(0, 0, -1).applyQuaternion(camera.quaternion).add(cp); rf(cp); rf(look); up.set(0, 1, 0).applyQuaternion(camera.quaternion); up.addScaledVector(N, -2 * up.dot(N));
    vc.position.copy(cp); vc.up.copy(up); vc.lookAt(look); vc.projectionMatrix.copy(camera.projectionMatrix); vc.projectionMatrixInverse.copy(camera.projectionMatrixInverse); vc.updateMatrixWorld();
    U.uMirM.value.copy(this.bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    U.tMirror.value = null; const sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false; this.r.setRenderTarget(this.mir); this.r.clear(); this.r.render(scene, vc); this.r.shadowMap.autoUpdate = sh; U.tMirror.value = this.mir.texture;
  }
  render(scene, camera, dt = 1 / 60) {
    const r = this.r, d = this.mDown.uniforms, p = this.mUp.uniforms, m = this.mMB.uniforms, a = this.mAO.uniforms; r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera);
    a.uNF.value.set(camera.near, camera.far); const ty = Math.tan(camera.fov * Math.PI / 360); a.uTan.value.set(ty * camera.aspect, ty);
    if (this.fx > 0) this.pass(this.mAO, this.ao); m.uAo.value = this.fx > 0 ? .9 : 0;
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); m.uInv.value.copy(this.vp).invert();
    if (!this.pv) this.pv = this.vp.clone(); if (this.po !== G.origin) { this.pv.multiply(this.sh.makeTranslation(0, 0, -(G.origin - this.po))); this.po = G.origin; } // 原点平移补偿
    m.uPrev.value.copy(this.pv); m.uSh.value = this.cut ? 0 : Math.min(1.2, .0105 / Math.max(dt, .004)); this.cut = false; this.pv.copy(this.vp); m.t.value = this.rt.texture; this.pass(this.mMB, this.mb);
    let src = this.mb, sw = this.w, sh = this.h; this.mips.forEach((q, i) => { d.t.value = src.texture; d.px.value.set(1 / sw, 1 / sh); d.first.value = i ? 0 : 1; this.pass(this.mDown, q); src = q; sw = q.width; sh = q.height; });
    let prev = this.mips[5]; for (let i = 4; i >= 0; i--) { p.t.value = prev.texture; p.b.value = this.mips[i].texture; p.px.value.set(1 / prev.width, 1 / prev.height); this.pass(this.mUp, this.ups[i]); prev = this.ups[i]; }
    this.u.uEx.value = G.theme.light.ex; this.u.uCold.value = G.theme.snow ? 1 : 0; { const g = G.theme.grade; this.u.uSh2.value.fromArray(g.sh); this.u.uHi2.value.fromArray(g.hi); this.u.uGr.value.set(g.c, g.s, g.h); } this.u.t.value = this.mb.texture; this.u.b.value = this.ups[0].texture; this.u.b2.value = this.ups[2].texture; this.pass(this.mOut, null);
  }
};
})();
