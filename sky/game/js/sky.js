/* sky.js — 物理大气 + 体积云，烘焙成立方体贴图。背景、雾色、海面和漆面反射都取自同一片天空，所以颜色一致。
   白天与黑夜各一张；黑夜在游戏开始后分帧烘焙，不卡顿。 */
(() => {
'use strict';
const { U } = G, V3 = THREE.Vector3;
const Sky = G.Sky = { size: 1024, steps: 40, env: [null, null] };

// 64³ 可平铺噪声：R = Perlin-Worley 云形，G = Worley 细节
const noise3 = () => {
  const N = 64, d = new Uint8Array(N * N * N * 2), h = G.hash;
  const wor = (P, seed) => { const f = new Float32Array(P * P * P * 3); for (let i = 0; i < f.length; i++) f[i] = h(i, seed); const o = new Float32Array(N * N * N), c = N / P; let k = 0;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const X = x / c, Y = y / c, Z = z / c, ix = X | 0, iy = Y | 0, iz = Z | 0; let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const q = ((((iz + a + P) % P) * P + ((iy + b + P) % P)) * P + ((ix + e + P) % P)) * 3, dx = ix + e + f[q] - X, dy = iy + b + f[q + 1] - Y, dz = iz + a + f[q + 2] - Z, l = dx * dx + dy * dy + dz * dz; if (l < m) m = l; } o[k] = 1 - Math.min(1, Math.sqrt(m)); } return o; };
  const val = (P, seed) => { const f = new Float32Array(P * P * P); for (let i = 0; i < f.length; i++) f[i] = h(i, seed); const o = new Float32Array(N * N * N), c = N / P, s = t => t * t * (3 - 2 * t); let k = 0;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const X = x / c, Y = y / c, Z = z / c, ix = X | 0, iy = Y | 0, iz = Z | 0, u = s(X - ix), v = s(Y - iy), w = s(Z - iz), g = (a, b, e) => f[(((iz + e) % P) * P + ((iy + b) % P)) * P + ((ix + a) % P)]; const l = G.lerp; o[k] = l(l(l(g(0, 0, 0), g(1, 0, 0), u), l(g(0, 1, 0), g(1, 1, 0), u), v), l(l(g(0, 0, 1), g(1, 0, 1), u), l(g(0, 1, 1), g(1, 1, 1), u), v), w); } return o; };
  const v1 = val(4, 1), v2 = val(8, 2), v3 = val(16, 3), w1 = wor(4, 4), w2 = wor(8, 5), w3 = wor(16, 6);
  for (let i = 0; i < N * N * N; i++) { const p = v1[i] * .55 + v2[i] * .3 + v3[i] * .15, w = w1[i] * .6 + w2[i] * .4; d[i * 2] = G.clamp((p - (1 - w) * .62) / (1 - (1 - w) * .62) * 1.12) * 255; d[i * 2 + 1] = (w2[i] * .62 + w3[i] * .38) * 255; }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
};

const FS = `precision highp sampler3D;varying vec2 vUv;uniform int face;uniform vec4 tile;uniform vec3 sun,gnd;uniform sampler3D t3;uniform sampler2D tN;uniform float haze,cov,cirrus,night,steps,dusk;uniform vec2 seed;
const float RP=6371.,RA=6451.;const vec3 BR=vec3(5.8e-3,13.5e-3,33.1e-3),OZ=vec3(.65e-3,1.88e-3,.085e-3);
float rs(vec3 p,vec3 d,float R){float b=dot(p,d),c=dot(p,p)-R*R,h=b*b-c;return h<0.?-1.:-b+sqrt(h);}
vec3 dens(float h){return vec3(exp(-h/8.),exp(-h/1.25),max(0.,1.-abs(h-25.)/15.));}
vec3 toSun(vec3 p){float L=rs(p,sun,RA);vec3 od=vec3(0.);for(int i=0;i<8;i++){vec3 q=p+sun*L*(float(i)+.5)/8.;od+=dens(max(length(q)-RP,0.))*L/8.;}return exp(-(BR*od.x+vec3(4.4e-3)*haze*od.y+OZ*od.z));}
float ph(float c,float g){return (1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5));}
vec4 air(vec3 d,float maxT,out vec3 Tr){vec3 o=vec3(0.,RP+.06,0.);float L=min(rs(o,d,RA),maxT);vec3 od=vec3(0.),R=vec3(0.),M=vec3(0.),S=vec3(0.);float c=dot(d,sun),t0=0.;const int N=28;
  for(int i=0;i<N;i++){float a=float(i+1)/float(N);float t1=L*a*a;float dt=t1-t0;vec3 p=o+d*(t0+dt*.5);t0=t1;float h=max(length(p)-RP,0.);vec3 q=dens(h)*dt;od+=q;vec3 T=exp(-(BR*od.x+vec3(4.4e-3)*haze*od.y+OZ*od.z));vec3 s=toSun(p);R+=T*s*q.x;M+=T*s*q.y;S+=T*(s*.55+vec3(.16,.20,.27)*exp(-h*.02))*(BR*q.x+4.0e-3*haze*q.y);}
  Tr=exp(-(BR*od.x+vec3(4.4e-3)*haze*od.y+OZ*od.z));
  vec3 col=R*BR*.0597*(1.+c*c)+M*4.0e-3*haze*(ph(c,.76)*.85+ph(c,.93)*.10)+S*.085;return vec4(col*21.,1.);}
float cloudD(vec3 p,float lo){float h=(p.y-1.25)/1.9;if(h<0.||h>1.)return 0.;vec3 q=p*.115;q.xz+=seed;float w=texture(tN,p.xz*.0085+seed).r;float b=texture(t3,q).r*.72+texture(t3,q*2.3+.3).r*.28;
  float pr=smoothstep(0.,.14,h)*smoothstep(1.,.35,h);float c=cov*(.18+1.65*w);float d=b*pr-(1.-c);if(d<=0.)return 0.;if(lo<.5){float e=texture(t3,q*6.1+.7).g*.65+texture(t3,q*13.7).g*.35;d-=(1.-e)*.30*(1.-d);}return max(d,0.)*3.2;}
vec4 clouds(vec3 d,vec3 amb,vec3 sc,float jit){float t0=1.25/d.y,t1=min(3.15/d.y,t0+26.);if(t0>70.)return vec4(0.,0.,0.,1.);float n=steps,dt=(t1-t0)/n;float T=1.;vec3 L=vec3(0.);float c=dot(d,sun);float P=mix(ph(c,.62),ph(c,-.18),.32)+ph(c,.92)*.10;
  for(int i=0;i<64;i++){if(float(i)>=n||T<.02)break;float t=t0+dt*(float(i)+jit);vec3 p=d*t;float r=cloudD(p,0.);if(r>0.){float od=0.;float ls=.12;vec3 q=p;for(int k=0;k<5;k++){q+=sun*ls;od+=cloudD(q,k>2?1.:0.)*ls;ls*=1.75;}
      float h=(p.y-1.25)/1.9;float be=exp(-od*2.6)+.32*exp(-od*.55);float pw=1.-exp(-r*3.2);vec3 li=sc*be*P*9.*mix(.55,1.,pw)+amb*(.42+.58*h);float a=exp(-r*dt*5.5);L+=T*(1.-a)*li;T*=a;}}return vec4(L,T);}
void main(){vec2 f=(tile.xy+vUv*tile.zw)*2.-1.;vec3 d=face==0?vec3(1.,-f.y,-f.x):face==1?vec3(-1.,-f.y,f.x):face==2?vec3(f.x,1.,f.y):face==3?vec3(f.x,-1.,-f.y):face==4?vec3(f.x,-f.y,1.):vec3(-f.x,-f.y,-1.);d=normalize(d);
  float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 e=normalize(vec3(d.x,max(d.y,.0016),d.z)),Tr;vec3 col;float al=0.;
  if(night<.5){col=air(e,1e5,Tr).rgb;vec3 sc=toSun(vec3(0.,RP+2.2,0.))*3.1;vec3 z;vec3 amb=air(normalize(vec3(-sun.x,.9,-sun.z)),1e5,z).rgb*1.15+sc*.03;
    {float az=dot(normalize(e.xz+1e-5),normalize(sun.xz))*.5+.5,hz=exp(-e.y*4.2),mid=exp(-pow((e.y-.20)*4.6,2.));vec3 t=mix(vec3(.62,.66,1.10),mix(vec3(1.12,.56,.80),vec3(1.30,.70,.36),smoothstep(.35,.98,az)),hz);t=mix(t,vec3(1.22,.52,.62),mid*.55*(1.-.5*az));col*=mix(vec3(1.),t*1.06,dusk);sc*=mix(vec3(1.),vec3(1.16,.70,.60),dusk);amb*=mix(vec3(1.),vec3(.78,.62,1.02),dusk);}
    if(e.y>.012){vec2 q=e.xz/(e.y+.09);float a=texture(tN,q*.034+seed).r,b=texture(tN,vec2(q.x*.021+q.y*.05,q.y*.013-q.x*.02)+seed*2.).g,s=texture(tN,q*.21+seed).r;float ci=smoothstep(.38,.92,a*.45+b*.45+s*.18)*cirrus*smoothstep(.02,.22,e.y);float cs=dot(e,sun);col=mix(col,col*.6+sc*(.050+.34*ph(cs,.72)),ci*.62);
      vec4 c=clouds(e,amb,sc,jit);float t=1.25/e.y;float far=exp(-t*.030*(.6+.4*haze));c.a=mix(1.,c.a,far);col=col*c.a+c.rgb*far;al=1.-c.a;}
  }else{float city=smoothstep(-.45,.95,e.x);vec3 hz=mix(vec3(.030,.046,.105),vec3(.24,.060,.20),city*city);col=mix(hz,vec3(.008,.011,.030),smoothstep(0.,.42,e.y));
    if(e.y>.012){vec3 amb=mix(vec3(.024,.030,.066),vec3(.17,.045,.150),city*exp(-e.y*1.1))*.9;vec4 c=clouds(e,amb,vec3(.10,.14,.24)*1.4,jit);float t=1.25/e.y;float far=exp(-t*.045);vec3 lit=c.rgb*(1.25-.55*e.y);col=mix(col,col*c.a+lit,far);al=(1.-c.a)*far;}al=max(al,.18);}
  if(d.y<0.){vec3 g=gnd*(night<.5?toSun(vec3(0.,RP+.1,0.))*max(sun.y,.1)*2.6+col*.5:vec3(.05));col=mix(col,g,smoothstep(0.,-.16,d.y));}
  gl_FragColor=vec4(min(col,vec3(24.)),al);}`;

Sky.init = R => {
  Sky.R = R; const t3 = noise3(), mk = s => { const t = new THREE.WebGLCubeRenderTarget(s, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); t.texture.mapping = THREE.CubeReflectionMapping; return t; };
  Sky.rt = [mk(Sky.size), mk(Math.min(512, Sky.size))]; U.tSkyD.value = Sky.rt[0].texture; U.tSkyN.value = Sky.rt[1].texture;
  Sky.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS, depthTest: false, depthWrite: false, uniforms: { face: { value: 0 }, tile: { value: new THREE.Vector4(0, 0, 1, 1) }, sun: { value: new V3() }, gnd: { value: new V3() }, t3: { value: t3 }, tN: U.tNoise, dusk: { value: 0 }, haze: { value: 1 }, cov: { value: .4 }, cirrus: { value: .5 }, night: { value: 0 }, steps: { value: Sky.steps }, seed: { value: new THREE.Vector2() } } });
  Sky.sc = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), Sky.mat); q.frustumCulled = false; Sky.sc.add(q); Sky.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  Sky.pm = new THREE.PMREMGenerator(R);
  // IBL 用的小场景：直接采样烘焙好的天空
  const es = Sky.es = new THREE.Scene(), em = Sky.em = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vD;uniform samplerCube t;void main(){gl_FragColor=vec4(min(textureLod(t,normalize(vD),2.).rgb,vec3(9.)),1.);}' }); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), em));
};
const N = [0, 1]; Sky.job = [null, null];
Sky.start = n => { const T = n ? 2 : 4, L = []; for (let f = 0; f < 6; f++) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) L.push([f, x / T, y / T, 1 / T]); Sky.job[n] = { L, i: 0, th: G.theme }; };
Sky.step = (n, count = 1) => { // 烘焙若干小块，返回是否完成
  const j = Sky.job[n]; if (!j) return true; const { R, mat, rt } = Sky, u = mat.uniforms, t = rt[n], S = t.width, th = j.th, ac = R.autoClear, old = R.getRenderTarget(); R.autoClear = false;
  u.night.value = n; u.dusk.value = th.sky.dusk || 0; u.haze.value = th.sky.haze; u.cov.value = n ? .92 : th.sky.cov; u.cirrus.value = th.sky.cirrus; u.steps.value = n ? Sky.steps * .6 : Sky.steps; u.sun.value.copy(G.sun); if (n) u.sun.value.set(-.42, .55, -.72).normalize(); u.gnd.value.copy(U.uTC.value[6]); const sd = Object.keys(G.THEMES).indexOf(th.id); if (th.sky.seed) u.seed.value.fromArray(th.sky.seed); else u.seed.value.set(sd * .37 + .13, sd * .61 + .42);
  while (count-- > 0 && j.i < j.L.length) { const [f, x, y, w] = j.L[j.i++]; t.viewport.set(x * S, y * S, w * S, w * S); u.face.value = f; u.tile.value.set(x, y, w, w); t.texture.generateMipmaps = j.i === j.L.length; R.setRenderTarget(t, f); R.render(Sky.sc, Sky.cam); }
  R.setRenderTarget(old); R.autoClear = ac; if (j.i < j.L.length) return false;
  t.viewport.set(0, 0, S, S); Sky.job[n] = null; Sky.em.uniforms.t.value = t.texture; if (Sky.env[n]) Sky.env[n].dispose(); Sky.env[n] = Sky.pm.fromScene(Sky.es, .01, .1, 100); return true;
};
Sky.finish = n => { Sky.step(n, 1e4); };
Sky.has = n => !!Sky.env[n] && !Sky.job[n];
})();
