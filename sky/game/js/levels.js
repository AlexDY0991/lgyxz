/* levels.js — 关卡挑战：六张地图、限时冲线、障碍物、道具、同场对手
   障碍都用路面坐标里的盒子描述：u 横向（米）、y 离地高度（米）、d 沿路厚度；safe 是一条一定能过的路线，对手和自动驾驶都走它。 */
(() => {
'use strict';
const { Geo, U, Road } = G, V3 = THREE.Vector3, FR = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = sh; return o; };

// ───────── 可调参数：len 赛道长度（米），t = [三星, 两星, 及格] 用时（秒），gap 障碍间距（米） ─────────
G.LEVELS = [
  { map: 'coast', name: '落日海岸', sub: '飞越围挡，钻过龙门架', len: 2200, t: [33, 38, 50], gap: [165, 200], kinds: ['low', 'high', 'low', 'side'] },
  { map: 'redwood', name: '红杉谷', sub: '倒木、横枝与巨杉之间', len: 2500, t: [37, 43, 54], gap: [150, 185], kinds: ['low', 'side', 'high', 'low', 'side'] },
  { map: 'canyon', name: '红岩峡谷', sub: '岩拱低飞，当心滚石', len: 2700, t: [39, 46, 57], gap: [140, 175], kinds: ['high', 'side', 'roll', 'win', 'low'] },
  { map: 'bay', name: '海湾大桥', sub: '集装箱与摆动的吊装货物', len: 2900, t: [39, 46, 56], gap: [130, 165], kinds: ['low', 'swing', 'side', 'high', 'swing'] },
  { map: 'city', name: '霓虹雨夜', sub: '激光栅栏会上下移动', len: 3100, t: [45, 52, 62], gap: [125, 155], kinds: ['move', 'win', 'side', 'move', 'low', 'high'] },
  { map: 'snow', name: '雪岭之巅', sub: '冰墙、冰窗和滚落的雪球', len: 3400, t: [50, 58, 69], gap: [115, 145], kinds: ['win', 'roll', 'low', 'side', 'high', 'roll'] }
];
G.ITEMS = { nos: { n: '能量电池', c: [.35, .75, 3.2] }, ring: { n: '加速环', c: [3.4, 1.1, .12] }, shield: { n: '护盾', c: [.25, 2.0, 2.6] }, time: { n: '减时 2 秒', c: [.5, 2.9, .7] } };

let M, IT, root; const START = 90;
const L = G.Level = { on: false, def: null, i: 0, rows: [], items: [], rivals: [], t: 0, bonus: 0, state: 'off', shield: false, passed: 0, hits: 0, place: 1, ads: {} };

// ───────── 材质与道具外形 ─────────
const init = scene => {
  root = new THREE.Group(); scene.add(root); const std = (o, p) => G.patch(new THREE.MeshStandardMaterial(o), p), P = G.World.P;
  const stripe = G.canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#e9e7e2'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2560c'; for (let i = -2; i < 10; i++) { c.beginPath(); c.moveTo(i * 64, h); c.lineTo(i * 64 + 32, h); c.lineTo(i * 64 + 96, 0); c.lineTo(i * 64 + 64, 0); c.fill(); } }); stripe.wrapS = THREE.RepeatWrapping;
  const chk = G.canvasTex(1024, 128, (c, w, h) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 16; x++) { c.fillStyle = (x + y) % 2 ? '#0e0f11' : '#f2f2f0'; c.fillRect(x * 64, y * 64, 64, 64); } });
  const ban = (a, b) => G.canvasTex(2048, 256, (c, w, h) => { c.fillStyle = '#101114'; c.fillRect(0, 0, w, h); for (const x0 of [0, w - 256]) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#0e0f11' : '#f2f2f0'; c.fillRect(x0 + x * 64, y * 64, 64, 64); } G.logo(c, 330, 92, 440, { accent: '#fff' }); c.fillStyle = '#ff5a00'; c.font = '500 132px "Noto Sans", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a, 1270, 132); });
  const dirt = 'float dq=texture2D(tNoise,vec2(vWP.x+vWP.z,vWP.y)*.13).r,df=texture2D(tNoise,vec2(vWP.x+vWP.z,vWP.y*.3)*.7).g;diffuseColor.rgb*=(.62+.5*dq)*(.8+.3*df);';
  M = { stripe: std({ map: stripe, roughness: .5 }, { key: 'lvm', color: dirt }), conc: P.concrete, steel: P.mMetal, rock: P.mRock,
    amber: new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 1.7, .12) }), red: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .25, .12) }),
    box: ['#8f2f1f', '#1f5a7a', '#c47a1b', '#3f6b4a', '#6a6d72'].map(c => std({ color: c, roughness: .62, metalness: .15 }, { key: 'ctn', pars: G.glslBump, color: dirt + 'float rs=texture2D(tNoise,vec2(vWP.x+vWP.z,vWP.y)*.31).a;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.05,.02),smoothstep(.72,.95,rs)*.7);' })),
    bark: std({ color: '#9a6546', roughness: .95 }, { key: 'bark', vPars: 'varying vec3 vNW;varying vec2 vB;', vBegin: 'vNW=objectNormal;vB=uv;', pars: 'varying vec3 vNW;varying vec2 vB;float bq;' + G.glslBump, color: 'bq=texture2D(tNoise,vec2(vB.y*.9,vB.x*.03)).r*.7+texture2D(tNoise,vec2(vB.y*3.1,vB.x*.10)).g*.3;float ms=smoothstep(.35,.75,normalize(vNW).y*.7+texture2D(tNoise,vWP.xz*.4).r*.5);diffuseColor.rgb*=.25+1.35*bq*bq*1.5;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.15,.035)*(.5+bq),ms*.75);', normal: 'normal=bumpN(-vViewPosition,normal,bq*.16,1.);' }),
    cut: std({ color: '#c29a68', roughness: .9 }, { key: 'cut', color: 'diffuseColor.rgb*=.7+.4*texture2D(tNoise,vWP.zy*1.3).r;' }),
    ice: G.patch(new THREE.MeshPhysicalMaterial({ color: '#7fb4d6', roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .08 }), { key: 'ice', pars: 'float iq;' + G.glslBump, color: 'vec3 ig=normalize(cross(dFdx(vWP),dFdy(vWP)));iq=triN(vWP,ig,.22);float i2=triN(vWP,ig,.9);diffuseColor.rgb=mix(vec3(.10,.30,.44),vec3(.62,.80,.90),iq*.8+i2*.3)*.75;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.95),smoothstep(.45,.9,ig.y+(i2-.5)*.6));', normal: 'normal=bumpN(-vViewPosition,normal,iq*.35,.7);', emis: 'float ib=pow(1.-abs(dot(normalize(cameraPosition-vWP),wn)),2.);totalEmissiveRadiance+=vec3(.05,.20,.32)*(.25+ib)*(uSunC*.10+.05);' }),
    ball: std({ color: '#e6ebf2', roughness: .9 }, { key: 'sball', pars: 'float bq;' + G.glslBump, color: 'vec3 ig=normalize(cross(dFdx(vWP),dFdy(vWP)));bq=triN(vWP,ig,.35);diffuseColor.rgb*=.7+.4*bq;', normal: 'normal=bumpN(-vViewPosition,normal,bq*.25,1.);' }),
    holo: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...G.ADD, uniforms: { ...U, uC: { value: new THREE.Color(5, .25, .7) } }, vertexShader: 'varying vec2 vU;varying vec3 vWP;void main(){vU=uv;vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}', fragmentShader: `varying vec2 vU;varying vec3 vWP;uniform vec3 uC;${G.glsl}void main(){float y=vWP.y*3.2;float b=smoothstep(.16,.02,abs(fract(y)-.5))*1.4+smoothstep(.5,.0,abs(fract(y)-.5))*.22;b*=.8+.2*sin(uTime*30.+y);gl_FragColor=vec4(uC*b,1.);}` }),
    start: std({ map: ban('START'), roughness: .6, side: 2 }, { key: 'bann', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.05,1.3,uNight);' }), fin: std({ map: ban('FINISH'), roughness: .6, side: 2 }, { key: 'bann', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.05,1.3,uNight);' }), chk: std({ map: chk, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, { key: 'chk' }) };
  // 道具：发光核心 + 实体外壳
  const glow = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...G.ADD, uniforms: { ...U, uC: { value: new THREE.Color(...c) } }, vertexShader: 'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}', fragmentShader: 'varying vec3 vN,vV;uniform vec3 uC;uniform float uTime;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);gl_FragColor=vec4(uC*(f*1.1+.06),1.);}' });
  const lit = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }), alu = std({ color: '#c9ccd2', metalness: .9, roughness: .3 }, { key: 'alu' }), blk = std({ color: '#17181b', metalness: .4, roughness: .45 }, { key: 'metal2' });
  const bolt = (() => { const s = new THREE.Shape([[.06, .5], [-.26, -.06], [-.02, -.06], [-.08, -.5], [.26, .10], [.03, .10]].map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }).translate(0, 0, -.05); })();
  const cap = y => G.lathe([[0, -.13], [.40, -.13], [.44, -.09], [.44, .09], [.40, .13], [0, .13]], 24).translate(0, y, 0), clk = G.canvasTex(256, 256, (c) => { c.fillStyle = '#0d2a18'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = '#7dffa0'; c.lineWidth = 14; c.stroke(); c.fillStyle = '#d8ffe2'; c.font = '900 118px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('−2s', 124, 136); });
  const clkM = new THREE.MeshBasicMaterial({ map: clk, color: new THREE.Color(1.7, 1.7, 1.7) });
  IT = { nos: () => { const g = new THREE.Group(); g.add(FR(Geo.merge([cap(.72), cap(-.72), new THREE.CylinderGeometry(.13, .13, .14, 12).translate(0, .92, 0)]), alu), FR(new THREE.CylinderGeometry(.38, .38, 1.3, 24, 1, true), glow([.4, .9, 4]), false), FR(bolt.clone().scale(1.05, 1.05, 1.6), lit([1.2, 2.6, 7]), false)); g.scale.setScalar(.92); return g; },
    ring: () => { const g = new THREE.Group(); g.add(FR(new THREE.TorusGeometry(2.35, .13, 12, 60), blk), FR(new THREE.TorusGeometry(2.20, .055, 8, 60), lit([7, 2.1, .2]), false), FR(new THREE.TorusGeometry(2.35, .30, 10, 60), glow([2.4, .7, .08]), false)); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 1.5708, t = FR(new THREE.TorusGeometry(.32, .06, 4, 3), lit([7, 2.1, .2]), false); t.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0); t.rotation.z = a + Math.PI; g.add(t); } return g; },
    shield: () => { const g = new THREE.Group(); g.add(FR(new THREE.IcosahedronGeometry(.95, 1), glow([.3, 1.9, 2.6]), false), FR(new THREE.OctahedronGeometry(.42, 0).scale(.85, 1.2, .85), lit([.8, 3.4, 4.2]), false), FR(new THREE.TorusGeometry(.98, .035, 6, 6), alu)); return g; },
    time: () => { const g = new THREE.Group(); g.add(FR(new THREE.CylinderGeometry(.84, .84, .12, 40).rotateX(Math.PI / 2), alu), FR(new THREE.CircleGeometry(.76, 40).translate(0, 0, .065), clkM, false), FR(new THREE.CircleGeometry(.76, 40).rotateY(Math.PI).translate(0, 0, -.065), clkM, false), FR(new THREE.SphereGeometry(1.1, 20, 14), glow([.3, 1.7, .5]), false)); return g; } };
  L.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...G.ADD, uniforms: { ...U, uK: { value: 0 } }, vertexShader: 'varying vec3 vN,vV,vP;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}', fragmentShader: `varying vec3 vN,vV,vP;uniform float uK,uTime;float hx(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.866)),p.x);}void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),4.5);vec2 q=vec2(atan(vP.x,vP.z)*3.8,vP.y*5.);vec2 r=vec2(1.,1.732),h=r*.5;vec2 a=mod(q,r)-h,b=mod(q-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;float e=smoothstep(.42,.5,hx(g));gl_FragColor=vec4(vec3(.22,1.2,1.7)*(f*.55+e*(.012+.16*f))*uK*(.85+.15*sin(uTime*5.)),1.);}` }));
  L.bubble.scale.set(2.75, 1.2, 2.5); L.bubble.renderOrder = 6; L.bubble.layers.enable(1); L.bubble.visible = false; scene.add(L.bubble);
};

// ───────── 障碍外形 ─────────
const merge = (L2, mat) => FR(Geo.merge(L2), mat);
const rocks = (list, seed) => { const r = G.rng(seed); return merge(list.map(([x, y, z, sx, sy, sz]) => G.World.P.rock.clone().scale(sx * .82, sy * .82, sz * .82).rotateY(r() * 6).translate(x, y, z)), M.rock); };
const iceB = (list, seed) => { const r = G.rng(seed); return merge(list.map(([x, y, z, w, h, d]) => { const g = new THREE.BoxGeometry(w, h, d, 2, 3, 2), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, [(r() - .5) * .34, (r() - .5) * .3, (r() - .5) * .34]); const o = m.get(k); p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]); } g.deleteAttribute('normal'); return Geo.crease(g, 12).translate(x, y, z); }), M.ice); };
const trunk = (len, r, seed) => { const n = 26, P = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([0, 0, (t - .5) * len]); R.push(r * (1.06 - .16 * t) * (1 + (G.noise(i * .9, seed) - .5) * .12)); } const g = G.sweep(P, R, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + (G.noise(a * 3.2 + 20, p.getZ(i) * .35 + seed) - .5) * .16; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } g.deleteAttribute('normal'); g.computeVertexNormals(); const c = Geo.crease(g, 60), e = r * 1.02; return [c, [new THREE.CircleGeometry(e * 1.06, 24).rotateY(Math.PI).translate(0, 0, -len / 2), new THREE.CircleGeometry(e * .92, 24).translate(0, 0, len / 2)]]; };
const strip = (x0, x1, y, z = .1, r = .06) => FR(Geo.tube([x0, y, z], [x1, y, z], r, 6), M.amber, false);
const contain = (x, y, z, c, ry = 0, len = 6.1) => { const b = [], w = len, h = 2.59, d = 2.44; b.push(Geo.box(w, h, d)); for (let i = 0; i < Math.round(w / .28); i++) { const q = -w / 2 + .2 + i * .28; b.push(Geo.box(.13, h - .3, .07, q, 0, d / 2 + .02), Geo.box(.13, h - .3, .07, q, 0, -d / 2 - .02)); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.push(Geo.box(.16, h + .04, .16, sx * w / 2, 0, sz * d / 2)); for (const sy of [-1, 1]) for (const sz of [-1, 1]) b.push(Geo.box(w, .15, .15, 0, sy * h / 2, sz * d / 2)); const o = merge(b, M.box[c % 5]); o.position.set(x, y + h / 2, z); o.rotation.y = ry; return o; };
const truss = (x0, x1, y, h = .9) => { const b = [], n = Math.round((x1 - x0) / 1.1); for (const dy of [0, h]) for (const dz of [-.4, .4]) b.push(Geo.tube([x0, y + dy, dz], [x1, y + dy, dz], .07, 7)); for (let i = 0; i < n; i++) { const a = G.lerp(x0, x1, i / n), c = G.lerp(x0, x1, (i + 1) / n), u = i % 2; for (const dz of [-.4, .4]) b.push(Geo.tube([a, y + (u ? h : 0), dz], [c, y + (u ? 0 : h), dz], .04, 5)); b.push(Geo.tube([a, y + h, -.4], [c, y + h, .4], .03, 5)); } return b; };
const post2 = (h, x = 8.1) => [-x, x].flatMap(q => [Geo.tube([q, -.5, -.4], [q, h, -.4], .09, 7), Geo.tube([q, -.5, .4], [q, h, .4], .09, 7), ...Array.from({ length: Math.floor(h / 1.2) }, (_, i) => Geo.tube([q, i * 1.2, i % 2 ? .4 : -.4], [q, i * 1.2 + 1.2, i % 2 ? -.4 : .4], .04, 5))]);

/* 每种障碍返回 { g, box:[{u0,u1,y0,y1,d}], safe:{u,y}, hint, upd?(t) } */
const KINDS = {
  low(th, R, ci) { // 整幅路宽的低障：拉升飞越
    const g = new THREE.Group(), H = th === 'redwood' ? 2.7 : 2.6 + R() * .7; let d = .7;
    if (th === 'redwood') { const [c, e] = trunk(17, H / 2, ci), w = new THREE.Group(); w.add(FR(c, M.bark), ...e.map(q => FR(q, M.cut))); for (let i = 0; i < 4; i++) { const b = FR(Geo.tube([0, 0, 0], [(R() - .5) * 1.4, 1.1 + R() * .5, (R() - .5) * 1.2], .16, 7, .07), M.bark); b.position.set(0, H * .42, -6 + i * 4 + R() * 2); w.add(b); } w.rotation.y = Math.PI / 2 + (R() - .5) * .16; w.position.y = H / 2 - .15; g.add(w); d = H / 2; }
    else if (th === 'canyon') { g.add(rocks(Array.from({ length: 9 }, (_, i) => [-7.4 + i * 1.85 + (R() - .5) * .6, .6, (R() - .5) * .9, 1.5 + R() * .5, H * (.72 + R() * .26), 1.3 + R() * .4]), ci)); d = 1.3; }
    else if (th === 'bay') { g.add(contain(-4.1, .05, 0, ci, .03), contain(2.3, .05, .15, ci + 2, -.05), contain(7.4, .05, -.1, ci + 1, .1, 3)); d = 1.3; return { g, box: [{ u0: -8, u1: 8, y0: 0, y1: 2.7, d }], safe: { u: R() < .5 ? -2.4 : 2.4, y: 5.2 }, hint: 'up' }; }
    else if (th === 'city') { g.add(merge([...[-7.6, -2.6, 2.6, 7.6].map(x => G.rbox(.5, H + .2, .6, .08, x, H / 2, 0)), Geo.box(15.4, .16, .5, 0, .08, 0)], M.steel)); const p = FR(new THREE.PlaneGeometry(15.2, H - .2).translate(0, H / 2 + .1, 0), M.holo, false); p.layers.enable(1); g.add(p, strip(-7.6, 7.6, H + .15, 0, .05)); d = .5; }
    else if (th === 'snow') { g.add(iceB(Array.from({ length: 7 }, (_, i) => [-6.9 + i * 2.3, H * .5 - .1, (R() - .5) * .4, 2.45, H * (.86 + R() * .2), 1.6 + R() * .5]), ci)); d = 1.1; }
    else { const b = []; for (let i = 0; i < 6; i++) b.push(Geo.loft([-1.28, 1.28].map(q => [[q, 0, .34], [q, .22, .32], [q, .42, .14], [q, .95, .10], [q, .95, -.10], [q, .42, -.14], [q, .22, -.32], [q, 0, -.34]]), { closed: true, caps: true, deg: 20 }).translate(-6.6 + i * 2.64, 0, 0)); g.add(merge(b, M.conc)); g.add(merge(Array.from({ length: 7 }, (_, i) => Geo.box(.09, H, .09, -7.9 + i * 2.64, H / 2, 0)), M.steel)); for (const y of [H - .28, H - 1.05]) { const q = new THREE.BoxGeometry(15.9, .46, .05).translate(0, y, .08), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 4); g.add(FR(q, M.stripe)); } g.add(merge(Array.from({ length: 4 }, (_, i) => new THREE.SphereGeometry(.13, 12, 8).translate(-7.9 + i * 5.28, H + .1, 0)), M.amber)); d = .4; }
    return { g, box: [{ u0: -8, u1: 8, y0: 0, y1: H, d }], safe: { u: [-2.6, 0, 2.6][R() * 3 | 0], y: H + 2.4 }, hint: 'up' };
  },
  high(th, R, ci) { // 悬在空中的高障：压低穿过（也可以从 9 米以上翻过）
    const g = new THREE.Group(), y0 = 4.1, y1 = 7.5; let d = .6;
    if (th === 'redwood') { const [c, e] = trunk(22, 1.35, ci), w = new THREE.Group(); w.add(FR(c, M.bark), ...e.map(q => FR(q, M.cut))); w.rotation.set(0, Math.PI / 2, 0); w.position.y = 5.75; g.add(w); const s = []; for (const q of [-9.6, 9.8]) s.push([q, 1.8, 0, 2.2, 3.4, 2.2]); g.add(rocks(s, ci)); const f = []; for (let i = 0; i < 16; i++) f.push(G.World.P.fern.clone().scale(.8, -.9, .8).translate(-7 + i * .95, 4.6 + R() * .2, (R() - .5) * 1.2)); g.add(merge(f, G.World.P.mNeedle)); d = 1.3; }
    else if (th === 'canyon') { g.add(rocks([[-10.8, 2.8, 0, 3.8, 6.4, 3.8], [10.9, 2.8, 0, 4.0, 6.2, 3.8], [-8.0, 5.9, 0, 4.4, 2.5, 3.0], [-4.4, 6.35, .3, 4.6, 2.3, 2.9], [-.6, 6.5, -.2, 4.8, 2.2, 2.7], [3.4, 6.4, .2, 4.8, 2.3, 2.9], [7.4, 5.95, 0, 4.6, 2.5, 3.0], [-12.8, .9, 1.4, 2.0, 1.6, 2.0], [12.9, .8, 1.2, 2.2, 1.6, 2.0]], ci)); d = 1.7; }
    else if (th === 'snow') { g.add(iceB([[-8.6, 3.4, 0, 2.2, 7.4, 2.2], [8.6, 3.4, 0, 2.2, 7.4, 2.2], ...Array.from({ length: 6 }, (_, i) => [-6.2 + i * 2.5, 6.3, 0, 2.7, 1.8, 1.7])], ci)); g.add(merge(Array.from({ length: 22 }, (_, i) => new THREE.ConeGeometry(.13 + R() * .14, .9 + R() * .9, 6).rotateX(Math.PI).translate(-6.9 + i * .66, 5.1 - R() * .15, (R() - .5) * .9)), M.ice)); d = .9; }
    else if (th === 'city') { g.add(merge([...post2(7.6), ...truss(-8.1, 8.1, y1 - .7, .7), Geo.box(16, .14, .5, 0, y0 + .05, 0)], M.steel)); const p = FR(new THREE.PlaneGeometry(15.8, y1 - y0 - .7).translate(0, (y0 + y1 - .7) / 2, 0), M.holo, false); p.layers.enable(1); g.add(p, strip(-8, 8, y0 - .05, .2, .05)); }
    else { g.add(merge([...post2(7.6), ...truss(-8.1, 8.1, y1 - 1, 1), ...truss(-8.1, 8.1, y0 + .1, .7)], th === 'bay' ? G.World.P.mOrange : M.steel)); const q = new THREE.BoxGeometry(12.6, 1.6, .16).translate(0, 5.72, .42), u = q.attributes.uv; for (let i = 0; i < u.count; i++) { u.setX(i, u.getX(i) * 3); } g.add(FR(q, M.stripe), strip(-7.9, 7.9, y0 + .02, .46, .055)); }
    return { g, box: [{ u0: -8, u1: 8, y0, y1, d }], safe: { u: [-2.6, 0, 2.6][R() * 3 | 0], y: 2.2 }, hint: 'down' };
  },
  side(th, R, ci) { // 占住半幅路：转向绕开
    const g = new THREE.Group(), sd = R() < .5 ? -1 : 1, c = sd * 3.9; let hw = 3.2, h = 10.6, d = 1.4;
    if (th === 'redwood') { const [t, e] = trunk(24, 2.0, ci), w = new THREE.Group(); w.add(FR(t, M.bark)); w.rotation.x = -Math.PI / 2; w.position.set(c, 11.5, 0); g.add(w); const b = []; for (let i = 0; i < 7; i++) { const a = i * .9; b.push(Geo.tube([Math.cos(a) * 1.6, 1.8, Math.sin(a) * 1.6], [Math.cos(a) * 3.1, -.3, Math.sin(a) * 3.1], .55, 8, .3)); } const q = merge(b, M.bark); q.position.x = c; g.add(q); hw = 2.4; d = 2; }
    else if (th === 'canyon') { g.add(rocks([[c, 4.4, 0, 3.6, 6.6, 3.2], [c + sd * .9, 8.2, .2, 3.0, 3.4, 2.8], [c + sd * .4, 2.0, -.6, 4.1, 3.2, 3.6], [c - sd * 2.3, .6, 1.2, 1.3, 1.1, 1.3], [c + sd * 3.4, .9, 1.6, 1.8, 1.7, 1.7]], ci)); hw = 3.2; d = 2.2; }
    else if (th === 'snow') { g.add(iceB([[c, 2.6, 0, 5.6, 5.4, 3], [c + sd * .4, 6.9, .1, 4.4, 3.8, 2.6], [c + sd * .2, 9.8, 0, 2.8, 2.4, 2]], ci)); hw = 2.9; }
    else if (th === 'city') { g.add(merge([G.rbox(5.6, 10.4, .9, .2, c, 5.2, 0)], M.steel)); const s = FR(new THREE.PlaneGeometry(5.0, 9.4).translate(c, 5.3, .5), new THREE.MeshBasicMaterial({ map: L.ads[sd] || (L.ads[sd] = G.canvasTex(512, 1024, (x, w, H) => { x.fillStyle = '#1d1d1f'; x.fillRect(0, 0, w, H); G.logo(x, 66, 96, 380, { accent: '#fff' }); x.strokeStyle = '#ff5a00'; x.lineWidth = 34; for (let i = 0; i < 3; i++) { x.globalAlpha = 1 - i * .3; x.beginPath(); x.moveTo(sd > 0 ? 330 - i * 80 : 182 + i * 80, 330); x.lineTo(sd > 0 ? 230 - i * 80 : 282 + i * 80, 450); x.lineTo(sd > 0 ? 330 - i * 80 : 182 + i * 80, 570); x.stroke(); } })), color: new THREE.Color(1.9, 1.9, 1.9) }), false); s.layers.enable(1); g.add(s); hw = 2.8; d = .6; }
    else { g.add(contain(c, .05, 0, ci, .04), contain(c + sd * .15, 2.7, .1, ci + 3, -.05), contain(c - sd * .1, 5.35, -.1, ci + 1, .02), contain(c, 8.0, 0, ci + 2, .05)); hw = 3.1; d = 1.35; }
    for (const y of [1.2, 4.2]) { const q = FR(Geo.box(.14, 1.4, .14, c - sd * (hw - .1), y, d * .8), M.amber, false); g.add(q); }
    return { g, box: [{ u0: c - hw, u1: c + hw, y0: 0, y1: h, d }], safe: { u: -sd * 3.3, y: 3.4 }, hint: sd > 0 ? 'left' : 'right' };
  },
  win(th, R, ci) { // 墙上开窗：对准穿过
    const g = new THREE.Group(), cu = (R() < .5 ? -1 : 1) * (1.6 + R() * 1.2), cy = R() < .5 ? 2.9 : 6.4, a = 3.1, b = 2.15, T = 10.8, u0 = cu - a, u1 = cu + a, y0 = cy - b, y1 = cy + b, d = th === 'city' ? .5 : 1.2, W2 = 8.2;
    const parts = [[-W2, u0, 0, T], [u1, W2, 0, T], [u0, u1, 0, y0], [u0, u1, y1, T]].filter(p => p[1] - p[0] > .4 && p[3] - p[2] > .4);
    if (th === 'city') { g.add(merge([Geo.box(16.8, .3, .6, 0, T, 0), Geo.box(.4, T, .6, -8.3, T / 2, 0), Geo.box(.4, T, .6, 8.3, T / 2, 0)], M.steel)); for (const [p, q, r, s] of parts) { const o = FR(new THREE.PlaneGeometry(q - p, s - r).translate((p + q) / 2, (r + s) / 2, 0), M.holo, false); o.layers.enable(1); g.add(o); } }
    else { const f = [], cell = th === 'snow' ? 2.3 : 2.5; for (const [p, q, r, s] of parts) { const nx = Math.max(1, Math.round((q - p) / cell)), ny = Math.max(1, Math.round((s - r) / cell)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const w = (q - p) / nx, h = (s - r) / ny; f.push(th === 'snow' ? [p + w * (i + .5), r + h * (j + .5), (R() - .5) * .3, w * 1.03, h * 1.03, 1.7] : [p + w * (i + .5), r + h * (j + .5), (R() - .5) * .5, w * .98, h * .96, 1.5]); } } g.add(th === 'snow' ? iceB(f, ci) : rocks(f, ci)); }
    const fr = []; for (const [p, q] of [[[u0, y0], [u1, y0]], [[u1, y0], [u1, y1]], [[u1, y1], [u0, y1]], [[u0, y1], [u0, y0]]]) fr.push(Geo.tube([...p, th === 'canyon' ? d + .9 : d + .15], [...q, th === 'canyon' ? d + .9 : d + .15], .07, 6)); const o = FR(Geo.merge(fr), M.amber, false); o.layers.enable(1); g.add(o);
    return { g, box: parts.map(([p, q, r, s]) => ({ u0: p, u1: q, y0: r, y1: s, d })), safe: { u: cu, y: cy }, hint: cy > 5 ? 'up' : 'down', win: true };
  },
  move(th, R, ci) { // 上下移动的激光栅栏
    const g = new THREE.Group(), w = 1.5 + R() * .4, ph = R() * 6, bar = new THREE.Group(); g.add(merge([...post2(10.8, 8.3), Geo.box(17, .3, .5, 0, 10.9, 0)], M.steel)); const p = FR(new THREE.PlaneGeometry(16.2, 1.5), M.holo, false); p.layers.enable(1); bar.add(p, merge([Geo.box(.8, 1.9, .9, -8.3, 0, 0), Geo.box(.8, 1.9, .9, 8.3, 0, 0), Geo.box(16, .10, .22, 0, .8, 0), Geo.box(16, .10, .22, 0, -.8, 0)], M.steel), strip(-8, 8, .86, 0, .05), strip(-8, 8, -.86, 0, .05)); g.add(bar);
    const box = { u0: -8, u1: 8, y0: 3, y1: 4.8, d: .45 }, safe = { u: 0, y: 7 }; return { g, box: [box], safe, hint: 'any', upd: t => { const c = 5.2 + 3.1 * Math.sin(t * w * .62 + ph); bar.position.y = c; box.y0 = c - .9; box.y1 = c + .9; safe.y = c > 5.2 ? 2.0 : 8.6; } };
  },
  swing(th, R, ci) { // 吊装货物左右摆动
    const g = new THREE.Group(), ph = R() * 6, arm = new THREE.Group(), y = R() < .5 ? 1.7 : 4.6; g.add(merge([...post2(16, 9.2), ...truss(-9.2, 9.2, 15.4, 1)], G.World.P.mOrange)); const b = contain(0, 0, 0, ci, 0, 4.6); arm.add(b, merge([[-2, -1], [2, -1], [-2, 1], [2, 1]].map(([x, z]) => Geo.tube([x, 2.6, z], [0, 5.2, 0], .035, 5)).concat([Geo.tube([0, 5.2, 0], [0, 26, 0], .05, 6)]), M.steel), strip(-2.2, 2.2, .05, 1.3, .05)); g.add(arm);
    const box = { u0: 0, u1: 1, y0: y, y1: y + 2.65, d: 1.3 }, safe = { u: -3.4, y: 3.4 }; arm.position.y = y; return { g, box: [box], safe, hint: 'any', upd: t => { const c = 4.2 * Math.sin(t * 1.05 + ph); arm.position.x = c; arm.rotation.z = -Math.cos(t * 1.05 + ph) * .10; box.u0 = c - 2.4; box.u1 = c + 2.4; safe.y = y > 3 ? 1.9 : 7.0; safe.u = 0; } };
  },
  roll(th, R, ci) { // 滚石 / 雪球
    const g = new THREE.Group(), ph = R() * 6, r = 1.95, sp = .8 + R() * .3, o = th === 'snow' ? FR(new THREE.IcosahedronGeometry(r, 4), M.ball) : rocks([[0, 0, 0, r * 1.05, r * 1.02, r * 1.05]], ci); if (th === 'snow') { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = 1 + (G.fbm(v.x * .9 + 20, v.y * .9 + v.z * .7 + 20, 3) - .5) * .22; p.setXYZ(i, v.x * k, v.y * k, v.z * k); } o.geometry.computeVertexNormals(); } g.add(o);
    const o2 = o.clone(); o2.scale.setScalar(.72); g.add(o2); const A = { u0: 0, u1: 1, y0: 0, y1: r * 2, d: r * .8 }, B = { u0: 0, u1: 1, y0: 0, y1: r * 1.44, d: r * .6 }, safe = { u: 0, y: 6.3 };
    return { g, box: [A, B], safe, hint: 'up', upd: t => { const c = 5.0 * Math.sin(t * sp + ph), e = -4.4 * Math.sin(t * sp * .8 + ph + .6); o.position.set(c, r * .96, 0); o.rotation.z = -c / r; o2.position.set(e, r * .69, -7); o2.rotation.z = -e / (r * .72); A.u0 = c - r * .85; A.u1 = c + r * .85; B.u0 = e - r * .6; B.u1 = e + r * .6; } };
  }
};

// ───────── 载入与清空 ─────────
const drop = o => { root.remove(o); o.traverse(n => { if (n.geometry) n.geometry.dispose(); }); };
L.clear = () => { L.on = false; L.state = 'off'; document.body.classList.remove('lv'); if (root) for (const c of [...root.children]) if (!c.userData.rival) drop(c); L.rows = []; L.items = []; L.rivals.forEach(r => { r.m.root.visible = false; }); L.shield = false; if (L.bubble) L.bubble.visible = false; G.World.noGates = false; };
const arch = (s, m) => { const g = new THREE.Group(), T = 12.6; g.add(merge([...post2(16, 8.8), ...truss(-8.8, 8.8, T - .3, .8), ...truss(-8.8, 8.8, T + 3, .8)], M.steel), FR(new THREE.PlaneGeometry(17, 2.15).translate(0, T + 1.75, .5), m)); const q = FR(new THREE.PlaneGeometry(13.2, 1.65).rotateX(-Math.PI / 2).translate(0, .05, 0), M.chk); q.castShadow = false; g.add(q, strip(-8.6, 8.6, T - .45, .45, .07)); for (const x of [-8.8, 8.8]) { const e = FR(Geo.tube([x, 0, .5], [x, 15.6, .5], .06, 6), M.amber, false); e.layers.enable(1); g.add(e); } g.children[1].layers.enable(1); return add(s, g); };
const add = (s, g) => { root.add(g); g.userData.s = s; return g; };
const seat = g => { const s = g.userData.s, y = g.userData.y || 0, u = g.userData.u || 0; g.position.set(Road.x(s) + u * Road.sec(s), Road.y(s) + y, G.toZ(s)); g.rotation.set(Math.atan(Road.dy(s)), -Math.atan(Road.dx(s)), 0, 'YXZ'); };
L.load = i => {
  L.clear(); const def = L.def = G.LEVELS[i], R = G.rng(1234 + i * 77); Object.assign(L, { i, on: true, state: 'ready', t: 0, bonus: 0, passed: 0, hits: 0, place: 4, got: 0, start: START, finish: START + def.len, limit: def.t[2] }); G.World.noGates = true; document.body.classList.add('lv');
  const th = def.map; let bag = [], nT = 0, s = START + 190, k = 0, prev = { u: 0, y: 3.4 }; arch(START, M.start); arch(L.finish, M.fin); if (i) {} let lastS = START + 40;
  while (s < L.finish - 90) { let kd = def.kinds[k % def.kinds.length]; if (k && R() < .25) kd = def.kinds[R() * def.kinds.length | 0]; const o = KINDS[kd](th, R, i * 100 + k); o.s = s; o.kind = kd; o.done = o.hit = false; add(s, o.g); L.rows.push(o); if (o.upd) o.upd(0);
    // 道具：沿两道障碍之间的安全路线摆放，略偏离，要主动去拿
    if (!bag.length) { bag = ['nos', 'ring', 'nos', 'ring', 'shield', 'time']; for (let q = 5; q > 0; q--) { const w = R() * (q + 1) | 0; [bag[q], bag[w]] = [bag[w], bag[q]]; } } let type = bag.pop(); if (type === 'time' && ++nT > 3) type = 'ring'; const n = type === 'nos' ? 3 : 1, a = lastS + 50, b = s - 46, off = (R() - .5) * 3.4; for (let j = 0; j < n; j++) { const f = n > 1 ? .28 + j * .22 : .4 + R() * .25, q = G.lerp(a, b, f), e = G.ss(0, 1, f), u = G.clamp(G.lerp(prev.u, o.safe.u, e) + off * (1 - Math.abs(f - .5)), -4.4, 4.4), y = G.clamp(G.lerp(prev.y, o.safe.y, e) + (R() - .5) * 1.6, type === 'ring' ? 2.9 : 2, 8.4), g = IT[type](); g.traverse(c => c.layers.enable(1)); add(q, g); g.userData.u = u; g.userData.y = y; L.items.push({ g, type, s: q, u, y, live: true }); }
    prev = { u: o.safe.u, y: o.safe.y }; lastS = s; s += G.lerp(def.gap[0], def.gap[1], R()); k++; }
  // 对手：成绩对应三星 / 两星 / 及格线附近
  if (!L.rivals.length) L.rivals = ['graphite', 'silver', 'white'].map(l => { const m = G.makeDream({ hero: false, livery: l }); m.root.userData.rival = true; root.add(m.root); return { m, n: { graphite: '曜石灰', silver: '星光银', white: '极地白' }[l] }; });
  const T = def.t; L.rivals.forEach((r, j) => { r.T = [T[0] * 1.015, (T[0] + T[1]) / 2 + 1.5, G.lerp(T[1], T[2], .55)][j]; r.lane = [-3.4, 3.4, 0][j]; r.u = [-5, 5, -5][j]; r.s = START + [2, 5, -14][j]; r.s0 = r.s; r.y = 3.2; r.v = 0; r.ph = j * 2.1; r.m.root.visible = true; r.push = 0; r.pu = r.u; });
  root.children.forEach(o => { if (!o.userData.rival) seat(o); });
};
L.next = s => L.rows.find(r => r.s > s - 1);
const line = (s, bu, by, out) => { // 某处的安全路线（前后两道障碍之间平滑过渡）
  let a = null, b = null; for (const r of L.rows) { if (r.s <= s) a = r; else { b = r; break; } } const A = a ? a.safe : { u: bu, y: by }, B = b ? b.safe : { u: bu, y: by }, s0 = a ? a.s + 6 : s - 1, s1 = b ? b.s - 34 : s + 60, e = G.ss(s0, Math.max(s1, s0 + 1), s); const k = b && b.s - s < 40 || a && s - a.s < 12 ? 1 : .55; out.u = G.lerp(bu, G.lerp(A.u, B.u, e), k); out.y = G.lerp(by, G.lerp(A.y, B.y, e), k); return out;
}, ln = { u: 0, y: 0 };

// 自动驾驶（演示与自测共用）：skill 0–1
L.bot = P => { const n = L.next(P.s), sf = n ? n.safe : { u: 0, y: 3.4 }, D = n ? n.s - P.s : 999; let u = sf.u, y = sf.y; const it = L.items.find(o => o.live && o.s > P.s + 8 && o.s < P.s + Math.min(110, D - 30)); if (it && D > 60) { u = it.u; y = it.y; } const e = P.alt + P.av * .25; return { thr: 1, brk: 0, st: G.clamp((u - P.u) * .5 - P.psi * 2.4 + Road.curv(P.s) * P.v * .35, -1, 1), up: G.clamp((y - e) * 1.4, -1, 1), dr: false, nos: P.nos >= 100 && D > 70 }; };

// ───────── 每个物理子步：碰撞与拾取 ─────────
L.step = (P, dt, api) => {
  if (!L.on || L.state !== 'run') return; const y = P.y - Road.y(P.s);
  for (const r of L.rows) { const ds = r.s - P.s; if (ds > 14 || ds < -16) { if (ds < -16 && !r.done) r.done = true; continue; }
    if (!r.hit) for (const b of r.box) { const hu = 1.75, hh = .62; if (Math.abs(ds) < b.d + 1.35 && P.u + hu > b.u0 && P.u - hu < b.u1 && y + hh > b.y0 && y - hh < b.y1) { r.hit = true; api.crash(r, b); break; } }
    if (!r.hit && !r.done && ds < -3) { r.done = true; L.passed++; api.clean(r); } }
  for (const o of L.items) if (o.live && Math.abs(o.s - P.s) < 2.6 && Math.abs(o.u - P.u) < (o.type === 'ring' ? 2.5 : 2.3) && Math.abs(o.y - y) < (o.type === 'ring' ? 2.3 : 1.8)) { o.live = false; L.got++; api.pick(o); }
};
// ───────── 每帧：计时、对手、动画、可见性 ─────────
let accT = 0;
L.update = (dt, P, S) => {
  if (!L.on) return; accT += dt; if (L.state === 'run') L.t += dt; const go = L.state === 'run' || L.state === 'done' || L.state === 'fail';
  if (L.o !== G.origin) { L.o = G.origin; root.children.forEach(o => { if (!o.userData.rival) seat(o); }); }
  for (const o of root.children) if (!o.userData.rival) { const d = o.userData.s - P.s; o.visible = d > -45 && d < 950; }
  for (const r of L.rows) if (r.upd && r.g.visible) r.upd(accT);
  for (const o of L.items) { if (!o.live) { o.g.visible = false; continue; } if (!o.g.visible) continue; o.g.position.y = Road.y(o.s) + o.y + Math.sin(accT * 2.2 + o.s) * .12; if (o.type === 'ring') o.g.rotation.z = accT * .8; else o.g.rotation.y = accT * 1.9 + o.s; }
  let rank = 1; const dT = L.def.len + 6; for (const r of L.rivals) { const o = r.m.root; if (go) r.t = (r.t || 0) + dt; else r.t = 0;
    const v0 = dT / (r.T - 1.6), v = go ? v0 * G.ss(0, 3.2, r.t) * (1 + .07 * Math.sin(r.t * .55 + r.ph)) : 0; r.v = G.damp(r.v, r.s > L.finish + 60 ? 22 : v, 3, dt); r.s += r.v / Road.sec(r.s) * dt;
    line(r.s, r.lane, 3.3 + Math.sin(r.ph) * .8, ln); r.push = G.damp(r.push, 0, 1.5, dt); let tu = go && r.t > 1.2 ? ln.u + r.lane * .22 + r.push : r.u, ty = go ? ln.y : 3.2; const ds = r.s - P.s; if (Math.abs(ds) < 9 && Math.abs(r.u - P.u) < 3.6 && Math.abs(ty - (P.y - Road.y(P.s))) < 2) ty += 2.1; // 靠近玩家时让出高度
    r.u = G.clamp(G.damp(r.u, tu, 2.0, dt), -5.6, 5.6); r.y = G.damp(r.y, G.clamp(ty, 1.5, 9.8), 2.2, dt); const du = (r.u - r.pu) / Math.max(dt, 1e-3); r.pu = r.u; r.roll = G.damp(r.roll || 0, du * .06 + Road.curv(r.s) * r.v * r.v * .012, 5, dt);
    o.position.set(Road.x(r.s) + r.u * Road.sec(r.s), Road.y(r.s) + r.y + .08 * Math.sin(accT * 1.8 + r.ph), G.toZ(r.s)); o.rotation.set(Math.atan(Road.dy(r.s)) * .8 - .10 * G.clamp(r.v / 40), -Math.atan(Road.dx(r.s)) - G.clamp(du * .02, -.2, .2), -r.roll, 'YXZ'); o.visible = ds > -50 && ds < 1100 && G.dev.cam.position.distanceToSquared(o.position) > 20; r.m.spin(dt, 1);
    if (r.s > P.s) rank++; if (L.state === 'run' && Math.abs(ds) < 3 && Math.abs(r.u - P.u) < 2.6 && Math.abs(o.position.y - P.y) < 1.2) { r.push = Math.sign(r.u - P.u || 1) * 3.4; P.psi -= Math.sign(r.u - P.u || 1) * .02; } }
  if (L.state !== 'done') L.place = rank;
  const b = L.bubble, u = b.material.uniforms.uK; u.value = G.damp(u.value, L.shield ? 1 : 0, L.shield ? 6 : 3, dt); b.visible = u.value > .02; if (b.visible) { b.position.copy(G.craft.root.position); b.quaternion.copy(G.craft.root.quaternion); }
};
L.time = () => Math.max(0, L.t - L.bonus); L.left = () => L.limit - L.time();
L.stars = t => { const T = L.def.t; return t <= T[0] ? 3 : t <= T[1] ? 2 : t <= T[2] ? 1 : 0; };
// 成绩存档（浏览器不允许本地存储时只在本次打开期间有效）
const KEY = 'dream-st-levels'; let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
L.best = i => mem[i] || null; L.save = (i, t) => { const o = mem[i], nb = !o || t < o; if (nb) { mem[i] = +t.toFixed(2); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} } return nb; };
L.starsOf = i => { const t = mem[i]; if (t == null) return 0; const T = G.LEVELS[i].t; return t <= T[0] ? 3 : t <= T[1] ? 2 : 1; };
L.init = init; L.KINDS = KINDS;
})();
