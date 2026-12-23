/* craft.js — Dream ST 材质（清漆、碳纤维、喷涂管、织物）、自阴影、环境遮蔽烘焙、桨盘、尾焰；以及 AI 飞行器
   几何在 st.js。模型空间：机头朝 -Z，右侧 +X；SC 为展示放大系数。 */
(() => {
'use strict';
const { Geo, U } = G, SC = 1.3, V3 = THREE.Vector3;
const m = z => -z; // 图纸 z（向前为正）→ 模型 z

// ───────── 贴图 ─────────
const TEX = {};
const initTex = () => {
  TEX.livery = (base, stripe, k = 1) => G.canvasTex(256 * k, 1024 * k, (c, w, h) => { // 俯视投影：x∈[-.27,.27] z∈[-1.36,1.36]
    const X = x => (x / .54 + .5) * w, Z = z => (.5 - z / 2.72) * h;
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    c.fillStyle = stripe; for (const s of [-1, 1]) { const a = X(s * .013), b = X(s * .060); c.fillRect(Math.min(a, b), 0, Math.abs(b - a), h); }
    c.fillStyle = '#0c0d0f'; c.beginPath(); c.ellipse(X(0), Z(1.215), .066 / .54 * w, .066 / 2.72 * h, 0, 0, 7); c.fill();
    c.save(); c.translate(X(0), Z(1.215)); c.scale(.066 / .54 * w / 60, .066 / 2.72 * h / 60); c.fillStyle = '#fff'; c.font = '900 italic 92px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('5', -4, 6); c.restore();
  });
  TEX.atlas = G.canvasTex(2048, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.save(); c.scale(2048 / 1180, 1); G.logo(c, 170, 74, 840, { word: true }); c.restore();                 // 侧板字标（v .75–1）
    c.save(); c.translate(0, 256); c.scale(1024 / 755, 1); G.logo(c, 90, 85, 575, { word: true, ink: '#111214' }); c.restore();          // 头枕字标
    c.save(); c.translate(1024, 256); c.fillStyle = '#f5f6f8'; c.beginPath(); c.moveTo(48, 226); c.lineTo(104, 30); c.lineTo(232, 30); c.lineTo(218, 78); c.lineTo(142, 78); c.lineTo(132, 112); c.lineTo(196, 112); c.lineTo(183, 158); c.lineTo(119, 158); c.lineTo(100, 226); c.fill(); c.restore();
    c.save(); c.translate(1280, 256); c.fillStyle = '#e02a1c'; c.fillRect(24, 18, 208, 108); c.fillStyle = '#ffd21a'; c.fillRect(24, 126, 208, 112); c.fillStyle = '#ffd21a'; c.beginPath(); c.moveTo(128, 28); c.lineTo(180, 116); c.lineTo(76, 116); c.fill(); c.fillStyle = '#1a1a1a'; c.font = '900 72px Arial'; c.textAlign = 'center'; c.fillText('!', 128, 110); c.font = '900 34px Arial'; c.fillText('CAUTION', 128, 170); c.fillRect(44, 186, 168, 8); c.fillRect(44, 204, 168, 8); c.fillRect(44, 220, 110, 8); c.restore();
    c.save(); c.translate(1536, 256); c.fillStyle = '#e9eaec'; c.fillRect(24, 24, 208, 208); c.fillStyle = '#101113'; for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const f = (a, b) => x >= a && x < a + 4 && y >= b && y < b + 4; if (f(0, 0) || f(9, 0) || f(0, 9) ? !(x % 9 === 1 && y % 9 === 1) : G.hash(x * 7 + 3, y * 13 + 1) > .5) c.fillRect(36 + x * 14.2, 36 + y * 14.2, 14.4, 14.4); } c.restore();
  });
  TEX.screen = G.canvasTex(512, 300, (c, w, h) => { // 仪表：姿态球 + 高度带
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b2436'); g.addColorStop(.52, '#164a63'); g.addColorStop(.525, '#3b2a18'); g.addColorStop(1, '#160f09'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8f6ff'; c.lineWidth = 3; for (let i = -3; i < 4; i++) { const y = 157 + i * 30, l = i % 2 ? 26 : 50; c.beginPath(); c.moveTo(256 - l, y); c.lineTo(256 + l, y); c.stroke(); }
    c.strokeStyle = '#FF5A00'; c.lineWidth = 6; c.beginPath(); c.moveTo(170, 157); c.lineTo(225, 157); c.lineTo(256, 178); c.lineTo(287, 157); c.lineTo(342, 157); c.stroke(); c.fillStyle = 'rgba(4,10,16,.72)'; c.fillRect(0, 0, 96, h); c.fillRect(w - 96, 0, 96, h); c.fillStyle = '#bfe9ff'; c.font = '700 26px Arial'; c.textAlign = 'center'; for (let i = 0; i < 6; i++) { c.fillText(String(90 - i * 10), 48, 44 + i * 48); c.fillText(String(12 - i * 2), w - 48, 44 + i * 48); } c.fillStyle = '#fff'; c.font = '700 22px Arial'; c.fillText('NA80', 256, 30); });
};

// ───────── 材质 ─────────
const VO = { vPars: 'varying vec3 vON;', vBegin: 'vON=objectNormal;' }, LN = `${G.glslBump}varying vec3 vON;
float ln(float d,float w){float f=max(fwidth(d),1e-5);return (1.-smoothstep(w-f*.5,w+f,abs(d)))*min(1.,w*2.2/f);}float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}\n`;
/* 车漆：底漆 + 细珠光 + 清漆；色带、缝线、圆形机号由贴图与解析线条给出 */
const paintMat = (liv, o = {}) => G.patch(new THREE.MeshPhysicalMaterial({ color: '#fff', metalness: 0, roughness: .4, clearcoat: 1, clearcoatRoughness: .028, ior: 1.5, ...(o.mat || {}) }), {
  key: 'paint', hero: true, self: o.self, mask: o.mask ?? 0, lamp: .55, uniforms: { tLiv: { value: liv }, uTint: { value: new THREE.Color(o.tint || '#fff') } }, vPars: VO.vPars, vBegin: VO.vBegin,
  pars: `uniform sampler2D tLiv;uniform vec3 uTint;float gT;${LN}`,
  color: `{gT=floor(vM.x+.5);vec3 b=texture2D(tLiv,vec2(vOP.x/.54+.5,.5-vOP.z/2.72)).rgb*uTint;float z=-vOP.z,ax=abs(vOP.x);
    if(gT>1.5)b=vec3(.74,.75,.77);if(gT>2.5)b=vec3(.021,.022,.025);if(gT>3.5){float st=smoothstep(.012,.009,abs(ax-.019))*step(0.,vOP.y);b=mix(vec3(.020,.021,.024),vec3(.80,.145,.008),st);}
    float s=0.;if(gT<1.5){float up=smoothstep(.2,.5,vON.y);s=ln(rr(vec2(vOP.x,z-1.118),vec2(.118,.052),.02),.0016)*up;s=max(s,ln(rr(vec2(vOP.x,z+1.12),vec2(.10,.055),.02),.0016)*up);
      s=max(s,ln(z-.7,.0015)*step(.2,ax));s=max(s,ln(z+.70,.0015)*step(.2,ax));s=max(s,ln(vOP.y-.020,.0016)*step(.16,ax)*(1.-up));}
    {float og=smoothstep(.10,.45,b.r-b.b)*step(gT,1.5),fc=clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.);b=mix(b,mix(vec3(.60,.125,.010),b*vec3(1.0,1.0,.85),smoothstep(.05,.62,fc)),og);}b*=1.-.82*s;b*=.94+.12*triN(vOP,vON,.9);diffuseColor.rgb=b;}`,
  rough: 'roughnessFactor=gT>2.5&&gT<3.5?.46:.36;roughnessFactor+=.05*(triN(vOP,vON,2.3)-.5);', metal: 'metalnessFactor=gT<1.5?mix(.12,.40,smoothstep(.06,.30,diffuseColor.r-diffuseColor.b)):0.;',
  normal: `{float px=length(fwidth(vOP));if(gT<1.5||gT>3.5){vec3 q=floor(vOP/.0011);float r1=hash21(q.xy+q.z*7.1),r2=hash21(q.yz+q.x*3.7),r3=hash21(q.zx+q.y*5.3);normal=normalize(normal+(vec3(r1,r2,r3)-.5)*.20*smoothstep(.0020,.0005,px)*(1.-smoothstep(.2,.45,diffuseColor.b)));}
    vec3 vp=-vViewPosition;float h=triN(vOP,vON,5.)*.0011*smoothstep(.012,.002,px);nonPerturbedNormal=bumpN(vp,nonPerturbedNormal,h,.22);}` });
const CARB = `vec4 weave(vec2 uv){vec2 p=mat2(.7071,-.7071,.7071,.7071)*uv/.0074;vec2 c=floor(p),f=fract(p)-.5;float t=mod(c.x-c.y,4.),w=step(t,1.5);float u=w>.5?(t+f.x+.5)*.5-.5:(mod(c.y-c.x-1.,4.)+f.y-.5)*.5-.5+.25;vec2 n=w>.5?vec2(u*.9,f.y*.55):vec2(f.x*.55,u*.9);float e=smoothstep(.5,.38,w>.5?abs(f.y):abs(f.x));return vec4(n,w,e);}`;
const carbonMat = o => G.patch(new THREE.MeshPhysicalMaterial({ color: '#fff', metalness: .55, roughness: .38, clearcoat: 1, clearcoatRoughness: .05 }), { key: 'carbon', hero: true, self: o.self, mask: o.mask ?? 0, vPars: VO.vPars, vBegin: VO.vBegin, pars: LN + CARB,
  color: '{vec4 w=weave(vCU);float k=smoothstep(.0085,.0025,length(fwidth(vCU)));diffuseColor.rgb=mix(vec3(.040),mix(vec3(.028,.029,.032),vec3(.085,.088,.095),w.z)*mix(.35,1.,w.w),k);}',
  normal: `{vec4 w=weave(vCU);float k=smoothstep(.0085,.0025,length(fwidth(vCU)));vec3 T=normalize(dFdx(-vViewPosition)*dFdy(vCU.y)-dFdy(-vViewPosition)*dFdx(vCU.y)+1e-9);T=normalize(T-normal*dot(T,normal));vec3 B=cross(normal,T);vec2 r=mat2(.7071,.7071,-.7071,.7071)*w.xy;normal=normalize(normal+(T*r.x+B*r.y)*k*1.15);}` });
/* 其余部件共用一个材质，类型与粗糙度、金属度写在顶点里 */
const solidMat = o => G.patch(new THREE.MeshStandardMaterial({ color: '#fff', vertexColors: true, roughness: .5, metalness: 0 }), { key: 'solid', hero: true, self: o.self, mask: o.mask ?? 0, vPars: VO.vPars, vBegin: VO.vBegin, pars: `float gT,gN,gP;${LN}`,
  color: '{gT=floor(vM.x+.5);gP=length(fwidth(vOP));gN=triN(vOP,vON,gT>4.5&&gT<5.5?1.3:4.);float lo=triN(vOP,vON,.55);diffuseColor.rgb*=.78+.44*lo;if(gT>6.5)diffuseColor.rgb*=.6+.8*step(.5,fract((vCU.x+vCU.y)*38.));}',
  rough: 'roughnessFactor=vM.y+(gN-.5)*(gT<.5?.16:gT<1.5?.14:gT<5.5&&gT>4.5?.20:.10);roughnessFactor*=mix(1.,.62,uNight*step(gT,2.5));roughnessFactor=clamp(roughnessFactor,.12,1.);', metal: 'metalnessFactor=vM.z;',
  normal: `{vec3 vp=-vViewPosition;float f=smoothstep(.006,.0012,gP),h=0.;if(gT<.5)h=triN(vOP,vON,11.)*.0010*f;else if(gT<1.5)h=triN(vOP,vON,16.)*.0005*f;else if(gT>2.5&&gT<3.5){h=(triN(vOP*vec3(1.,.55,1.),vON,.62)-.5)*.034+(triN(vOP,vON,2.4)-.5)*.0055*smoothstep(.02,.004,gP);vec3 c=vOP*620.;h+=(sin(c.x+c.z)*sin(c.y))*.00016*smoothstep(.0022,.0007,gP);}
    else if(gT<4.5&&gT>3.5)h=triN(vOP,vON,7.)*.0016*f;else if(gT>5.5&&gT<6.5)h=triN(vOP,vON,20.)*.0005*f;normal=bumpN(vp,normal,h,1.);}` });
let M;
const basic = (r, g, b) => { const q = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: 2 }); q.fog = false; return q; };
const initMat = () => {
  const ph = (o, k, s) => G.patch(new THREE.MeshPhysicalMaterial(o), { key: k, hero: true, self: s, mask: s ? 0 : .5, normal: '' });
  M = { solid: solidMat({ self: true }), carbon: carbonMat({ self: true }), solidA: solidMat({ mask: .5 }),
    visor: ph({ color: '#5a3a92', metalness: 1, roughness: .05, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [240, 240] }, 'visor', true), visorA: ph({ color: '#26242c', metalness: 1, roughness: .1 }, 'visorA', false),
    decal: G.patch(new THREE.MeshStandardMaterial({ map: TEX.atlas, transparent: true, roughness: .42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: 2, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), { key: 'decal', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.10;' }),
    screen: new THREE.MeshBasicMaterial({ map: TEX.screen, color: new THREE.Color(1.5, 1.5, 1.5) }), green: basic(.25, 3.4, .45), white: basic(4.2, 4.2, 4.5) };
};

/* 桨盘：快门时间内桨叶扫过的扇形拖影（两叶），而不是均匀圆盘 */
const discMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...U, uRot: { value: 0 } },
  vertexShader: `attribute vec3 aP;varying vec3 vU;varying vec3 vWP,vN;void main(){vU=aP;vWP=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(modelMatrix[1].xyz);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
  fragmentShader: `varying vec3 vU;varying vec3 vWP,vN;uniform float uRot;${G.glsl} void main(){float r=length(vU.xy)/.62;float a=atan(vU.y,vU.x)-uRot-vU.z*2.4;float t=fract(a/3.14159);
    float ch=(.030+.052*smoothstep(.06,.30,r)*(1.-smoothstep(.35,1.05,r)*.72))/(max(r,.05)*.62*3.14159),e=.30;
    float cov=clamp(t/ch,0.,1.)*clamp((e+ch-t)/ch,0.,1.)*min(1.,ch/e);cov*=mix(1.9,.45,smoothstep(0.,e,t));cov+=.055*smoothstep(.1,.3,r);
    float al=clamp(cov,0.,.92)*smoothstep(1.,.975,r)*smoothstep(.045,.09,r);al=max(al,smoothstep(.10,.085,r)*.95);if(al<.004)discard;
    vec3 V=normalize(cameraPosition-vWP),N=vN*sign(dot(V,vN)+1e-4),R=reflect(-V,N);float F=.05+.95*pow(1.-abs(dot(V,N)),4.);
    vec3 c=vec3(.012)+skyMap(normalize(vec3(R.x,abs(R.y)+.03,R.z)),6.)*(F*.55+.030)+uSunC*.05*pow(max(dot(R,uSun),0.),24.)*(1.-uNight)+lampLight(vWP,N)*(.05+F*.4);gl_FragColor=vec4(applyFog(c,vWP),al);}` });
// 多个桨盘合成一次绘制；aP = (盘内坐标, 初相)
const discs = list => { const pos = [], ap = [], N = 40; list.forEach(([x, y, z, k = 1, d = 1], q0) => { for (let i = 0; i < N; i++) { const a = i / N * 6.28319, b = (i + 1) / N * 6.28319; for (const [p, q] of [[0, 0], [Math.cos(b), Math.sin(b)], [Math.cos(a), Math.sin(a)]]) { pos.push(x + p * .62 * k, y, z + q * .62 * k); ap.push(p * .62, q * .62 * d, G.hash(q0, 5)); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(ap, 3)); const o = new THREE.Mesh(g, discMat); o.renderOrder = 5; return o; };

// ───────── 环境遮蔽：GPU 从 64 个方向渲染深度，逐顶点累积可见度 ─────────
const fit = g => { const n = g.attributes.position.count; if (!g.attributes.aM) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([6, .4, 0], i * 3); g.setAttribute('aM', new THREE.BufferAttribute(a, 3)); } if (!g.attributes.aAO) g.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); return g; };
const bakeAO = (R, geos, dirs = 64, res = 1024, rad = 2.05) => {
  geos.forEach(fit); let n = 0; const off = geos.map(g => { const o = n; n += g.attributes.position.count; return o; }), W = 1024, H = Math.ceil(n / W);
  const dt = new THREE.WebGLRenderTarget(res, res, { depthTexture: new THREE.DepthTexture(res, res, THREE.UnsignedIntType) }), acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const s1 = new THREE.Scene(), s2 = new THREE.Scene(), dm = new THREE.ShaderMaterial({ side: 2, vertexShader: 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
  const pm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { tD: { value: dt.depthTexture }, uM: { value: new THREE.Matrix4() }, uD: { value: new V3() }, uS: { value: new THREE.Vector2(W, H) } },
    vertexShader: 'attribute float aI;uniform mat4 uM;uniform vec3 uD;uniform vec2 uS;uniform highp sampler2D tD;varying vec2 vR;void main(){float w=max(dot(normalize(normal),uD),0.);vec4 c=uM*vec4(position+normalize(normal)*.006,1.);vec3 q=c.xyz*.5+.5;float v=step(q.z-.0012,texture2D(tD,q.xy).r);vR=vec2(v*w,w);gl_Position=vec4((mod(aI,uS.x)+.5)/uS.x*2.-1.,(floor(aI/uS.x)+.5)/uS.y*2.-1.,0.,1.);gl_PointSize=1.;}', fragmentShader: 'varying vec2 vR;void main(){gl_FragColor=vec4(vR,0.,1.);}' });
  geos.forEach((g, i) => { const a = new Float32Array(g.attributes.position.count); for (let k = 0; k < a.length; k++) a[k] = off[i] + k; const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position); h.setAttribute('normal', g.attributes.normal); h.setAttribute('aI', new THREE.BufferAttribute(a, 1)); const x = new THREE.Mesh(h, dm), y = new THREE.Points(h, pm); x.frustumCulled = y.frustumCulled = false; s1.add(x); s2.add(y); });
  const c = new THREE.OrthographicCamera(-rad, rad, rad, -rad, .1, rad * 2 + .1), ac = R.autoClear, old = R.getRenderTarget(); R.setRenderTarget(acc); R.setClearColor(0, 0); R.clear(); R.autoClear = false;
  for (let i = 0; i < dirs; i++) { const y = 1 - (i + .5) / dirs * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996; pm.uniforms.uD.value.set(Math.cos(a) * q, y, Math.sin(a) * q); c.position.copy(pm.uniforms.uD.value).multiplyScalar(rad + .05); c.up.set(0, Math.abs(y) > .95 ? 0 : 1, Math.abs(y) > .95 ? 1 : 0); c.lookAt(0, 0, 0); c.updateMatrixWorld(); pm.uniforms.uM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); R.setRenderTarget(dt); R.clear(); R.render(s1, c); R.setRenderTarget(acc); R.render(s2, c); }
  try { const buf = new Uint16Array(W * H * 4), F = THREE.DataUtils.fromHalfFloat; R.readRenderTargetPixels(acc, 0, 0, W, H, buf); geos.forEach((g, i) => { const a = g.attributes.aAO.array; for (let k = 0; k < a.length; k++) { const o = (off[i] + k) * 4, w = F(buf[o + 1]); a[k] = w > .01 ? Math.min(1, .04 + F(buf[o]) / w * 1.04) : 1; } g.attributes.aAO.needsUpdate = true; }); } catch (e) { console.warn('AO', e.message); }
  R.setRenderTarget(old); R.autoClear = ac; dt.depthTexture.dispose(); dt.dispose(); acc.dispose(); dm.dispose(); pm.dispose();
};

const layer1 = o => o.traverse(n => n.layers.enable(1));
let HI, LO, dreamDiscs; const HEAD = [0, .400, .335];
const ai = {}; // AI 机型几何（共享）
G.initCraft = R => {
  initTex(); initMat(); HI = G.buildST(true); LO = G.buildST(false);
  const hm = HI.helmet.clone().translate(...HEAD), lh = LO.helmet.clone().translate(...HEAD); // 遮蔽时头盔放在实际位置
  bakeAO(R, [HI.paint, HI.solid, HI.carbon, HI.pilot, hm, fit(HI.trim)], G.LOWFX ? 32 : 64); HI.helmet.setAttribute('aAO', hm.attributes.aAO); HI.helmet.setAttribute('aM', hm.attributes.aM);
  { const c = LO.carbon, a = c.attributes.aM.array, k = c.attributes.color.array; for (let i = 0; i < a.length; i += 3) { a[i] = 7; a[i + 1] = .28; a[i + 2] = .4; k[i] = k[i + 1] = k[i + 2] = .045; } }
  bakeAO(R, [LO.paint, LO.solid, LO.carbon, LO.pilot, lh], 32, 512); LO.helmet.setAttribute('aAO', lh.attributes.aAO); LO.helmet.setAttribute('aM', lh.attributes.aM);
  const join = L => { const g = Geo.merge(L); for (const [n, k] of [['aM', 3], ['aAO', 1]]) { const a = new Float32Array(g.attributes.position.count * k); let o = 0; for (const q of L) { a.set(q.attributes[n].array, o); o += q.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(a, k)); } return g; };
  LO.body = join([LO.solid, LO.carbon, LO.pilot]); LO.skin = join([LO.paint, LO.helmet.clone().translate(...HEAD)]);
  for (const g of [HI.visor, LO.visor, HI.decal]) fit(g);
  { const a = Geo.merge([HI.paint, HI.solid, HI.carbon]), s = G.HS = { sc: new THREE.Scene(), cam: new THREE.OrthographicCamera(-2.7, 2.7, 2.7, -2.7, .1, 8) }, dm = new THREE.ShaderMaterial({ side: 2, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' }), n = G.LOWFX ? 1024 : 2048; // 主角专用阴影图
    s.a = new THREE.Mesh(a, dm); s.b = new THREE.Mesh(Geo.merge([HI.pilot, HI.helmet.clone().translate(...HEAD)]), dm); for (const o of [s.a, s.b]) { o.matrixAutoUpdate = false; o.frustumCulled = false; s.sc.add(o); }
    s.rt = new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }); s.rt.depthTexture.minFilter = s.rt.depthTexture.magFilter = THREE.NearestFilter; G.HU.tHS.value = s.rt.depthTexture; s.bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); }
  const col = (b, s, k) => TEX.livery(b, s, k); G.liveries = { orange: col('#ff7a10', '#f3f4f6', 2), white: col('#e6e8eb', '#ff5a00', 1), silver: col('#8f97a3', '#1d1d1f', 1), graphite: col('#33363c', '#ff5a00', 1) };
  dreamDiscs = discs(HI.led.flatMap(([s, z]) => [1, -1].map(k => [s * 1.3, -.045 + k * .188, m(z), 1.04, k * s])));
};
G.heroShadow = (R, craft) => { const s = G.HS, c = s.cam, p = craft.root.position; s.a.matrix.copy(craft.g.matrixWorld); s.b.matrix.copy(craft.g.matrixWorld); s.b.visible = craft.pilot.visible; c.position.copy(p).addScaledVector(G.sun, 4); c.up.set(0, 1, 0); c.lookAt(p); c.updateMatrixWorld(); G.HU.uHSM.value.copy(s.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); const o = R.getRenderTarget(); R.setRenderTarget(s.rt); R.clear(); R.render(s.sc, c); R.setRenderTarget(o); };

/* 造一架 Dream ST。hero：高细节主角；否则为 AI 用的合批低模 */
G.makeDream = ({ livery = 'orange', hero = true } = {}) => {
  const root = new THREE.Group(), g = new THREE.Group(); g.scale.setScalar(SC); root.add(g); const E = hero ? HI : LO;
  const add = (geo, mat, sh = true, to = g) => { const o = new THREE.Mesh(geo, mat); o.castShadow = sh; to.add(o); return o; }, c = { root, g };
  const paint = paintMat(G.liveries[livery], { self: hero, mask: hero ? 0 : .5 });
  c.tailMat = basic(1, 0, 0); c.podMat = basic(0, 1, 0);
  if (hero) {
    paint.envMapIntensity = M.solid.envMapIntensity = 1; add(E.paint, paint); add(E.solid, M.solid); add(E.carbon, M.carbon); add(E.decal, M.decal, false).renderOrder = 1; add(E.screen, M.screen, false);
    c.pilot = new THREE.Group(); g.add(c.pilot); add(E.pilot, M.solid, true, c.pilot); c.head = new THREE.Group(); c.head.position.set(...HEAD); c.pilot.add(c.head); add(E.helmet, paint, true, c.head); add(E.trim, M.solid, false, c.head); add(E.visor, M.visor, false, c.head);
  } else { add(E.skin, paint); add(E.body, M.solidA); const v = add(E.visor, M.visorA, false); v.position.set(...HEAD); }
  add(E.nose, M.white, false); add(E.tail, c.tailMat, false); add(E.ledF, M.green, false); add(E.ledR, c.podMat, false);
  { const d = new THREE.Mesh(dreamDiscs.geometry, discMat); d.renderOrder = 5; g.add(d); }
  c.setTail = v => { c.tailMat.color.setRGB(.20 + v * 13.35, .006 + v * .20, .008 + v * .28); c.podMat.color.setRGB(.25 + v * 9, 3.4 * (1 - v) + .1, .45 * (1 - v) + .15); }; c.setTail(0); // 0 示廓 → 1 猩红刹车
  c.spin = (dt, rpm = 1) => { if (hero) discMat.uniforms.uRot.value = (discMat.uniforms.uRot.value + dt * (19 + 9 * rpm)) % 6.28318; };
  layer1(root); return c;
};

// ───────── AI：空中的士 / 货运六旋翼 ─────────
const airTaxi = () => {
  const root = new THREE.Group(), el = (rx, ry, yo, z) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [Math.cos(a) * rx, Math.sin(a) * ry + yo, z]; });
  const col = Math.random() < .5 ? '#eef0f3' : '#86a9bd', AL = ['#1a1b1e', 1, .4, .7];
  const hull = Geo.loft([el(.05, .04, -.1, -2.3), el(.42, .34, -.05, -1.9), el(.74, .62, .05, -1), el(.8, .7, .1, 0), el(.6, .52, .16, 1.1), el(.26, .24, .3, 2.1), el(.05, .06, .4, 2.6)].reverse(), { closed: true, deg: 60 });
  const wing = []; for (const z of [-1.15, 1.5]) { const s = z > 0 ? 1 : 1; wing.push(Geo.box(5 * s, .07, .5, 0, .62, z)); }
  wing.push(Geo.box(.07, .9, .55, 0, .75, 2.2)); const pods = []; const props = [];
  for (const z of [-1.15, 1.5]) for (const x of [-2.4, 2.4]) { pods.push(new THREE.CapsuleGeometry(.13, .8, 4, 10).rotateX(Math.PI / 2).translate(x, .62, z)); props.push([x, .82, z]); }
  const E = ai.taxi || (ai.taxi = { skin: fit(G.packGeo([[hull, '#fff', 2], ...wing.map(w => [w, '#fff', 2])])), pod: fit(G.packGeo(pods.map(p => [p, ...AL]))) }), sk = paintMat(G.liveries.white, { mask: .5 }); const a = new THREE.Mesh(E.skin, G.patch(new THREE.MeshPhysicalMaterial({ color: col, roughness: .4, clearcoat: 1, clearcoatRoughness: .05 }), { key: 'taxi', hero: true, mask: .5 })), p = new THREE.Mesh(E.pod, M.solidA); sk.dispose();
  const gl = new THREE.Mesh(new THREE.SphereGeometry(.76, 24, 12, 0, 6.3, 0, 1.25).scale(.93, .82, 1.7).translate(0, .16, -.55), G.patch(new THREE.MeshPhysicalMaterial({ color: '#141a24', metalness: .9, roughness: .06 }), { key: 'glass', hero: true, mask: .5 })); fit(gl.geometry);
  const c = { root, props: [], tailMat: new THREE.MeshBasicMaterial({ color: '#f00' }) };
  const t = new THREE.Mesh(Geo.merge([Geo.box(.09, .5, .05, 0, .8, 2.49), Geo.box(4.9, .035, .03, 0, .62, 1.77)]), c.tailMat), w = new THREE.Mesh(Geo.merge([Geo.box(.3, .05, .05, .3, -.02, -2.0), Geo.box(.3, .05, .05, -.3, -.02, -2.0)]), M.white);
  for (const o of [a, p]) o.castShadow = true; root.add(a, p, gl, t, w);
  root.add(discs(props.map(q => [...q, 1.75])));
  c.setTail = v => c.tailMat.color.setRGB(2.2 + v * 9, .05, .08); c.setTail(0); c.spin = () => {}; layer1(root); return c;
};
const cargo = () => {
  const root = new THREE.Group(), fr = [], pd = [], ds = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + .5236, x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75; fr.push(Geo.tube([0, .55, 0], [x, .6, z], .055, 8)); pd.push(new THREE.CylinderGeometry(.13, .13, .2, 14).translate(x, .66, z)); ds.push([x, .8, z, 1.35]); }
  fr.push(new THREE.CylinderGeometry(.5, .62, .3, 6).translate(0, .55, 0)); for (const s of [1, -1]) fr.push(Geo.path([[s * .75, .4, .7], [s * .85, -.8, .8], [s * .85, -.8, -.8], [s * .75, .4, -.7]], .035));
  const hue = ['#2f6f9f', '#c9a227', '#7c8791'][Math.random() * 3 | 0];
  const box = Geo.merge([Geo.box(1.35, .95, 1.7, 0, -.15, 0), ...[-.6, -.2, .2, .6].flatMap(z => [Geo.box(1.4, .85, .06, 0, -.15, z)])]);
  const c = { root, tailMat: new THREE.MeshBasicMaterial({ color: '#f00' }) }; const A = new THREE.Mesh(fit(G.packGeo([...fr.map(f => [f, '#1c1d20', 0, .45, .2]), ...pd.map(f => [f, '#141518', 1, .4, .7])])), M.solidA), B = new THREE.Mesh(fit(G.packGeo([[box, hue, 6, .5, 0]])), M.solidA);
  const t = new THREE.Mesh(Geo.merge([Geo.box(.12, .3, .03, .58, -.1, .87), Geo.box(.12, .3, .03, -.58, -.1, .87)]), c.tailMat), w = new THREE.Mesh(Geo.box(1.1, .06, .03, 0, -.45, -.87), M.white);
  A.castShadow = B.castShadow = true; root.add(A, B, t, w, discs(ds)); c.setTail = v => c.tailMat.color.setRGB(2.4 + v * 9, .05, .08); c.setTail(0); c.spin = () => {}; layer1(root); return c;
};
G.makeAI = i => { const k = i % 5; return k === 1 ? airTaxi() : k === 3 ? cargo() : G.makeDream({ hero: false, livery: ['white', 'x', 'silver', 'x', 'graphite'][k] }); };

// ───────── 尾焰（氮气）与飞行轨迹 ─────────
G.makeFlame = () => {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...G.ADD, side: 2, uniforms: { ...U, uP: { value: 0 } },
    vertexShader: `uniform float uP,uTime;varying float vT;varying vec3 vN,vV;void main(){vT=uv.y;vec3 p=position;float l=uv.y;p.xy*=1.+.12*sin(uTime*70.+l*22.)*l;p.z*=uP*(1.+.1*sin(uTime*91.));vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uP,uTime;varying float vT;varying vec3 vN,vV;void main(){float e=pow(abs(dot(vN,vV)),1.4);float d=.65+.35*cos(vT*34.-uTime*40.);vec3 c=mix(vec3(1.4,1.8,4.),vec3(.75,.16,3.),smoothstep(0.,.55,vT));c=mix(c,vec3(1.3,.1,1.5),smoothstep(.5,1.,vT));float a=pow(1.-vT,1.5)*e*d*smoothstep(.02,.25,uP);gl_FragColor=vec4(c*a*3.2,1.);}` });
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(.085 * Math.pow(1 - t, .55) * (1 + .9 * Math.sin(t * 2.6)) + .002, t * 3.4)); }
  const geo = new THREE.LatheGeometry(pts, 18); // uv.y 沿长度
  geo.rotateX(Math.PI / 2); const root = new THREE.Group();
  for (const [x, y, z, k] of [[-.13, .02, 1.36, 1], [.13, .02, 1.36, 1], [-1.3, -.045, 1.12, .42], [1.3, -.045, 1.12, .42]]) { const o = new THREE.Mesh(geo, mat); o.position.set(x * SC, y * SC, z * SC); o.scale.set(k * 1.5, k * 1.5, k * 1.25); o.renderOrder = 7; root.add(o); }
  root.visible = false; layer1(root); return { root, set: p => { mat.uniforms.uP.value = p; root.visible = p > .02; } };
};

G.makeTrails = () => {
  const N = 72, R = [-1.3, 1.3].flatMap(x => [[x * SC, -.02, 1.05 * SC, x < 0 ? 0 : 1, 1], [x * SC, -.02, -1 * SC, x < 0 ? 0 : 1, .55]]);
  const nT = R.length, pos = new Float32Array(nT * N * 2 * 3), dir = new Float32Array(nT * N * 2 * 3), dat = new Float32Array(nT * N * 2 * 4), idx = [];
  for (let t = 0; t < nT; t++) for (let i = 0; i < N - 1; i++) { const a = (t * N + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx); for (const [n, a, k] of [['position', pos, 3], ['aDir', dir, 3], ['aDat', dat, 4]]) geo.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage));
  const side = new Float32Array(nT * N * 2); R.forEach((r, t) => side.fill(r[3], t * N * 2, (t + 1) * N * 2)); geo.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...G.ADD, uniforms: { ...U, uNos: { value: 0 }, uAmp: { value: 1 } },
    vertexShader: `attribute vec3 aDir;attribute vec4 aDat;attribute float aSide;varying float vS;varying vec4 vD;uniform float uNos;
      void main(){vD=aDat;vS=aSide;vec3 v=cameraPosition-position;vec3 s=normalize(cross(aDir,v)+vec3(1e-5));float w=(.045+.10*aDat.w+.05*uNos)*(1.-.55*aDat.x)*aDat.z*smoothstep(.5,9.,length(v));
      gl_Position=projectionMatrix*viewMatrix*vec4(position+s*aDat.y*w*1.6,1.);}`,
    // 巡航=暖橙；漂移或雨夜=左青右粉；氮气=蓝紫
    fragmentShader: `varying vec4 vD;varying float vS;uniform float uNight,uNos,uAmp,uTime;void main(){
      float dr=clamp(max(vD.w,uNight*.8),0.,1.);vec3 warm=mix(vec3(3.4,1.3,.3),vec3(2.6,.4,.1),vD.x);
      vec3 cp=mix(vec3(.12,2.6,3.2),vec3(3.3,.35,1.9),vS);vec3 c=mix(warm,cp,dr);c=mix(c,mix(vec3(.6,.7,4.),vec3(2.2,.3,4.),vS),uNos*.75);
      float e=1.-abs(vD.y);float core=pow(e,5.)*1.5+pow(e,1.6)*.35;float a=pow(1.-vD.x,1.6)*smoothstep(0.,.03,vD.x)*uAmp*(.13+.12*uNight+1.15*vD.w+1.05*uNos);
      a*=.8+.2*sin(vD.x*60.-uTime*30.);gl_FragColor=vec4(c*core*a,1.);}` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.layers.enable(1);
  const H = R.map(() => []), tmp = new V3(); let acc = 0;
  return { mesh, mat, clear() { H.forEach(h => h.length = 0); },
    update(dt, craft, drift) {
      acc += dt; const push = acc > 1 / 70; if (push) acc = 0;
      R.forEach((r, t) => {
        tmp.set(r[0], r[1], r[2]); craft.root.localToWorld(tmp); const p = [tmp.x, tmp.y, tmp.z - G.origin, drift * r[4]], h = H[t]; // 以绝对 z 存储
        if (push || !h.length) { h.unshift(p); if (h.length > N) h.pop(); } else h[0] = p;
        for (let i = 0; i < N; i++) { const q = h[Math.min(i, h.length - 1)], a = h[Math.min(Math.max(i - 1, 0), h.length - 1)], b = h[Math.min(i + 1, h.length - 1)];
          for (let k = 0; k < 2; k++) { const o = (t * N + i) * 2 + k; pos[o * 3] = q[0]; pos[o * 3 + 1] = q[1]; pos[o * 3 + 2] = q[2] + G.origin; dir[o * 3] = a[0] - b[0]; dir[o * 3 + 1] = a[1] - b[1]; dir[o * 3 + 2] = a[2] - b[2] - 1e-4; dat[o * 4] = i / (N - 1); dat[o * 4 + 1] = k ? 1 : -1; dat[o * 4 + 2] = r[4]; dat[o * 4 + 3] = q[3]; } }
      });
      for (const n of ['position', 'aDir', 'aDat']) geo.attributes[n].needsUpdate = true;
    } };
};
G.CRAFT_SC = SC;
})();
