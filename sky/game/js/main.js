/* main.js — 操控（含升降）、玩法、AI 交通、镜头、HUD、地图与关卡流程 */
(() => {
'use strict';
const { Road, U, FX } = Object.assign(G, { FX: G.FX }), V3 = THREE.Vector3, $ = id => document.getElementById(id);
// ───────── 可调参数 ─────────
const CFG = G.CFG = { VMAX: 62, VNOS: 92, NOS_TIME: 3, HOVER: 3.3, LIMIT: 5.6, AI: 9, ALT_MIN: 1.3, ALT_MAX: 10, CLIMB: 7 }; // ALT 离地高度范围（米），CLIMB 升降速度（米/秒）； m/s；62≈223 km/h，92≈331 km/h（游戏化设定，非产品参数）
const VIEWS = ['第三人称', '引擎盖第一人称', '电影低机位侧拍'], MAPS = { coast: '海岸', redwood: '红杉谷', canyon: '红岩峡谷', bay: '海湾大桥', city: '霓虹城市', snow: '雪岭' }, WX = () => [G.theme.id === 'coast' || G.theme.id === 'bay' ? '落日余晖' : '白天', G.theme.snow ? '雪夜' : '霓虹雨夜'];

const S = G.S = { mode: 'intro', view: 0, night: 0, nightT: 0, t: 0, game: 'free', map: 'coast', busy: false };
const P = G.P = { s: 40, u: 3.2, v: 30, psi: 0, slip: 0, roll: 0, pitch: 0, y: 0, vy: 0, steer: 0, thr: 0, brk: 0, drift: 0, driftOn: false, driftT: 0, dir: 0, nos: 60, nosT: 0, nosK: 0, tail: 0, inv: 0, shake: 0, hit: 0, dist: 0, score: 0, combo: 0, comboT: 0, boost: 0, alt: CFG.HOVER, av: 0, up: 0, slow: 0 };
const keys = new Set(), touch = { l: 0, r: 0, b: 0, d: 0, n: 0, u: 0, dn: 0, on: false };

// ───────── 渲染器 ─────────
const canvas = $('c'); let R;
try { R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); if (!R.capabilities.isWebGL2) throw 0; }
catch (e) { $('load').textContent = '此浏览器未启用 WebGL2，无法运行。请用最新版 Chrome、Edge 或 Safari 打开，并开启硬件加速。'; return; }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false;
{ const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), n = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; G.LOWFX = location.hash !== '#hq' && /swiftshader|llvmpipe|software|basic render/i.test(n); const mob = G.MOBILE = matchMedia('(pointer:coarse)').matches; if (G.LOWFX) Object.assign(G.Sky, { size: 256, steps: 14 }); else if (mob) Object.assign(G.Sky, { size: 512, steps: 26 }); }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .3, 4200); scene.add(cam);
let post, craft, flame, trails, head, nosL, scale = 1, maxPR = Math.min(window.devicePixelRatio || 1, 1.6);
const AIs = [], LV = G.Level;

const resize = () => { const w = innerWidth, h = innerHeight, pr = maxPR * scale; R.setPixelRatio(1); R.setSize(Math.max(2, Math.round(w * pr)), Math.max(2, Math.round(h * pr)), false); cam.aspect = w / h; post.size(R.domElement.width, R.domElement.height); };

// ───────── AI 社会飞行器 ─────────
const spawn = (a, ahead) => {
  const far = ahead ?? 520 + Math.random() * 620; a.opp = Math.random() < .3; a.lane = a.opp ? -1 : Math.random() < .68 ? 1 : -1; a.s = P.s + far;
  for (let k = 0; k < 14 && AIs.some(b => b !== a && b.live && Math.abs(b.s - a.s) < (b.lane === a.lane ? 75 : 46)); k++) a.s += 47;
  a.u = a.lane * Road.LANE; a.v = a.opp ? 24 + Math.random() * 10 : 23 + Math.random() * 12; a.cv = a.v; a.next = 4 + Math.random() * 9; a.live = true; a.done = false; a.push = 0; a.ph = Math.random() * 6; a.lift = 0; a.tail = 0; a.h = a.ht = 2.6 + Math.random() * 3.8;
};
const updAI = dt => {
  if (S.game === 'level') { for (const a of AIs) a.m.root.visible = false; return; }
  for (const a of AIs) {
    const rel = a.s - P.s; if (rel < -70 || rel > 1500) spawn(a);
    let tgt = a.v; for (const b of AIs) if (b !== a && b.opp === a.opp && b.lane === a.lane) { const d = (b.s - a.s) * (a.opp ? -1 : 1); if (d > 0 && d < 24) tgt = Math.min(tgt, b.cv - 2); }
    const slowing = tgt < a.cv - .5; a.cv = G.damp(a.cv, tgt, 1.6, dt); a.tail = G.damp(a.tail, slowing ? 1 : 0, 8, dt);
    a.next -= dt; if (!a.opp && a.next < 0) { a.next = 6 + Math.random() * 10; a.ht = 2.4 + Math.random() * 4.4; const to = -a.lane; if (Math.abs(rel) > 55 && !AIs.some(b => b !== a && b.lane === to && Math.abs(b.s - a.s) < (b.opp ? 170 : 34))) a.lane = to; }
    a.s += (a.opp ? -1 : 1) * a.cv / Road.sec(a.s) * dt; const pu = a.u; a.push = G.damp(a.push, 0, 1.2, dt); a.lift = G.damp(a.lift, 0, 1.5, dt); a.u = G.damp(a.u, a.lane * Road.LANE + a.push, 1.5, dt);
    const du = (a.u - pu) / Math.max(dt, 1e-3), th = Math.atan(Road.dx(a.s)), o = a.m.root; a.h = G.damp(a.h, a.ht, .5, dt); a.y = Road.y(a.s) + a.h + a.lift + .16 * Math.sin(S.t * 1.7 + a.ph);
    o.position.set(Road.x(a.s) + a.u * Road.sec(a.s), a.y, G.toZ(a.s)); o.rotation.set((a.opp ? -1 : 1) * Math.atan(Road.dy(a.s)) * .8 - .06 + a.lift * .1, -th + (a.opp ? Math.PI : 0), (a.opp ? 1 : -1) * (du * .07 + Road.curv(a.s) * a.cv * a.cv * .015) + a.push * .1, 'YXZ');
    o.visible = rel > -60 && rel < 1150 && cam.position.distanceToSquared(o.position) > 34; /* 贴脸时隐藏，避免挡住镜头 */ a.m.spin(dt, .5); a.m.setTail(a.tail * .8);
    // 超车 / 擦身 / 碰撞
    if (S.mode !== 'play' && !S.auto) continue; const ds = a.s - P.s, dU = Math.abs(a.u - P.u), dY = P.y - a.y;
    if (!a.done && ds < 0 && ds > -40) { a.done = true; if (P.inv <= 0 || dU > 3.4 || Math.abs(dY) > 1.6) { const ver = dU < 3.2 && Math.abs(dY) > 1.6, near = ver || Math.hypot(dU, dY * 1.4) < 5.1; P.combo = Math.min(P.combo + 1, 20); P.comboT = 5; const pts = (a.opp ? 150 : 100) + (near ? 150 : 0) + (ver ? 100 : 0) + (P.nosT > 0 ? 50 : 0); score(pts, ver ? dY > 0 ? '上方飞越' : '下方穿越' : near ? '擦身超越' : a.opp ? '会车' : '超越', near); P.nos = Math.min(100, P.nos + (near ? 16 : 9)); G.Audio.fx('pass', (a.u - P.u) / 6); if (P.combo % 3 === 0) G.Audio.fx('combo', P.combo / 3); } }
    if (P.inv <= 0 && Math.abs(ds) < 3.5 && dU < 3.3 && Math.abs(dY) < 1.5) { P.inv = 1.4; const k = G.clamp(P.v / 62, .3, 1.3); P.v *= a.opp ? .3 : .5; P.shake = 1.4 * k; P.hit = 1; P.nosT = 0; P.combo = 0; P.comboT = 0; a.push = Math.sign(a.u - P.u || 1) * 5; a.lift = dY > 0 ? -1.2 : 2.4; a.done = true; P.psi -= Math.sign(a.u - P.u || 1) * .12; pop('碰撞，连击中断', 'bad'); G.Audio.fx('hit'); const q = craft.root.position; for (let i = 0; i < 46; i++) spark(q.x + (a.u - P.u) * .5, q.y, q.z, 16, 5, 2.2, .6, .5); }
  }
};
const spark = (x, y, z, sp, r, g, b, life) => FX.emit({ x, y, z, vx: (Math.random() - .5) * sp, vy: Math.random() * sp * .6, vz: (Math.random() - .5) * sp - P.v * .35, r, g, b, size: .05 + Math.random() * .07, life: life * (.5 + Math.random()), grav: 12, add: 1 });

// ───────── 计分 ─────────
const score = (pts, txt, hot) => { const m = Math.max(1, P.combo); P.score += pts * m; if (txt) pop(`${txt} <b>+${pts * m}</b>`, hot ? 'hot' : ''); };
const pop = (h, cls = '') => { if (S.mode !== 'play') return; const e = document.createElement('div'); e.className = 'pop ' + cls; e.innerHTML = h; const box = $('pops'); box.prepend(e); while (box.children.length > 3) box.lastChild.remove(); setTimeout(() => e.remove(), 1500); };

// ───────── 自动驾驶（片头/演示） ─────────
const auto = () => { const near = AIs.filter(a => a.s > P.s - 6 && a.s - P.s < (a.opp ? 190 : 75)); const block = l => near.some(a => Math.abs(a.u - l * 3.2) < 3.4); let l = S.lane || 1; if (block(l) && !block(-l)) l = -l; else if (l < 0 && !near.length) l = 1; S.lane = l; return { thr: near.some(a => Math.abs(a.u - P.u) < 3.2 && a.s - P.s < 24 && a.s > P.s) ? 0 : .8, brk: 0, up: 0, st: G.clamp((l * 3.2 - P.u) * .55 - P.psi * 2), dr: false, nos: false }; };
G.clamp1 = v => G.clamp(v, -1, 1);

// ───────── 玩家物理：路面坐标系 (s,u) 的街机模型 ─────────
const step = dt => {
  const k = c => c.some(x => keys.has(x)) ? 1 : 0; let I;
  if (S.mode === 'play' && !S.auto && (S.game === 'free' || LV.state === 'run')) { I = { thr: k(['KeyW', 'ArrowUp']) || (touch.on && !touch.b ? 1 : 0), brk: k(['KeyS', 'ArrowDown']) || touch.b, st: k(['KeyD', 'ArrowRight']) + touch.r - k(['KeyA', 'ArrowLeft']) - touch.l, dr: k(['Space']) || touch.d, up: k(['KeyE']) + touch.u - k(['KeyQ']) - touch.dn, nos: k(['ShiftLeft', 'ShiftRight', 'KeyX']) || touch.n }; }
  else if (S.game === 'level' && LV.on) { I = LV.state === 'run' && S.auto ? S.force || LV.bot(P) : { thr: 0, brk: LV.state === 'ready' ? 1 : .35, st: G.clamp1((-P.u) * .3 - P.psi * 2.5) * (LV.state === 'ready' ? 0 : 1), up: 0, dr: false, nos: false }; }
  else { I = S.force || auto(); if (!S.force) { const l = S.lane || 1; I.st = G.clamp1((l * 3.2 - P.u) * .5 - P.psi * 2.5); } }
  P.thr = G.damp(P.thr, I.thr, 7, dt); P.brk = G.damp(P.brk, I.brk, 12, dt); P.steer = G.damp(P.steer, G.clamp1(I.st), P.driftOn ? 4.2 : 7, dt);
  // 升降：E 上升、Q 下降，松手定高
  P.up = G.clamp1(I.up || 0); P.av = G.damp(P.av, P.up * CFG.CLIMB, P.up ? 5.5 : 7.5, dt); { const a = P.alt + P.av * dt; P.alt = G.clamp(a, CFG.ALT_MIN, CFG.ALT_MAX); if (a !== P.alt) P.av *= Math.exp(-14 * dt); }
  const N = P.v / CFG.VMAX, kap = Road.curv(P.s);
  // 氮气：满能才触发，持续 3 秒
  if (I.nos && P.nos >= 100 && P.nosT <= 0) { P.nosT = CFG.NOS_TIME; P.shake = Math.max(P.shake, .7); G.Audio.fx('nos'); pop('涡轮冲刺', 'nos'); }
  if (P.nosT > 0) { P.nosT -= dt; P.nos = Math.max(0, P.nosT / CFG.NOS_TIME * 100); if (P.nosT <= 0) P.nos = 0; } else { const was = P.nos; P.nos = Math.min(100, P.nos + dt * (2.2 + 2.6 * N) + (P.driftOn ? dt * 15 : 0)); if (was < 100 && P.nos >= 100) G.Audio.fx('ready'); }
  const nos = P.nosT > 0; P.nosK = G.damp(P.nosK, nos ? 1 : 0, nos ? 6 : 2.6, dt);
  // 漂移
  if (!P.driftOn && I.dr && P.v > 17 && Math.abs(I.st) > .1) { P.driftOn = true; P.driftT = 0; P.dir = Math.sign(I.st); }
  if (P.driftOn && (!I.dr || P.v < 13)) { P.driftOn = false; if (P.driftT > .7) { P.boost = Math.min(1, P.driftT * .5); score(Math.round(P.driftT * 80), '漂移'); } }
  if (P.driftOn) { P.driftT += dt; if (Math.abs(I.st) > .3 && Math.sign(I.st) !== P.dir && P.driftT > .25) P.dir = Math.sign(I.st); P.comboT = Math.max(P.comboT, 1.2); }
  P.drift = G.damp(P.drift, P.driftOn ? 1 : 0, P.driftOn ? 5 : 3.6, dt); P.slip = G.damp(P.slip, P.driftOn ? P.dir * (.42 + .22 * Math.abs(P.steer)) : 0, P.driftOn ? 4 : 5, dt);
  // 纵向
  const vm = nos ? CFG.VNOS : CFG.VMAX; let a = I.thr * 19 * Math.max(0, 1 - Math.pow(P.v / vm, 2.2)); if (nos) a = 46 * Math.max(0, 1 - P.v / (vm * 1.04)) + 4; a += P.boost * 16; P.boost = Math.max(0, P.boost - dt * 1.4);
  if (!I.thr && !nos) a -= 2.2 + P.v * .05; a -= I.brk * 36 * G.clamp(P.v / 5); if (P.driftOn && !nos) a -= 3.4 * N; if (P.v > vm) a -= (P.v - vm) * .7; if (S.mode === 'intro') a = (34 - P.v) * .8; if (P.slow > 0) { P.slow -= dt; a -= Math.max(0, P.v - 26) * 1.6; } if (LV.on && LV.state === 'ready') { a = 0; P.v = 0; }
  P.v = Math.max(0, P.v + a * dt); P.acc = G.damp(P.acc || 0, a, 6, dt);
  // 横向：转向 + 离心外推
  const mx = G.lerp(.5, .235, G.clamp(N)) * (P.driftOn ? 1.45 : 1); P.psi = G.damp(P.psi, P.steer * mx + (P.driftOn ? P.dir * .05 : 0), P.driftOn ? 2.9 : 6.5, dt);
  P.u += (P.v * Math.sin(P.psi) - kap * P.v * P.v * (P.driftOn ? .16 : .24)) * dt; P.s += P.v * Math.cos(P.psi) / (Road.sec(P.s) * Math.sqrt(1 + Road.dy(P.s) ** 2)) * dt;
  P.wall = 0; if (Math.abs(P.u) > CFG.LIMIT) { const sd = Math.sign(P.u), over = Math.abs(P.u) - CFG.LIMIT; P.u = sd * CFG.LIMIT; const im = Math.max(0, sd * P.psi) * P.v; P.psi = G.damp(P.psi, -sd * .03, 9, dt); if (P.v > 14) { P.v -= P.v * .34 * dt + im * .12 * dt * 10; P.wall = sd; if (im > 5) { P.shake = Math.max(P.shake, .5); if (P.combo > 1 && P.inv <= 0 && !P.driftOn) { P.combo = Math.max(0, P.combo - 1); P.inv = .5; } } } }
  // 高度：弹簧悬停，坡顶会有失重感
  const ty = Road.y(P.s) + P.alt + .05 * Math.sin(S.t * 1.9) + .03 * Math.sin(S.t * 3.1), rv = Road.dy(P.s) * P.v / Road.sec(P.s); P.vy += ((ty - P.y) * 60 - (P.vy - rv - P.av) * 14) * dt; P.y += P.vy * dt; const mn = Road.y(P.s) + 1.05; if (P.y < mn) { P.y = mn; P.vy = Math.max(P.vy, 0); }
  // 姿态：前倾加速、抬头刹车、侧倾转弯
  P.pitch = G.damp(P.pitch, -.05 - .12 * N * P.thr - P.acc * .0042 + .20 * P.brk * G.clamp(P.v / 12) + P.av * .026, 5, dt); P.roll = G.damp(P.roll, P.steer * .40 + P.dir * P.drift * .42 + kap * P.v * P.v * .013, 5.5, dt);
  P.tail = G.damp(P.tail, (P.brk > .15 || P.driftOn) ? 1 : 0, 16, dt); P.inv = Math.max(0, P.inv - dt); P.shake = Math.max(0, P.shake - dt * 1.7); P.hit = Math.max(0, P.hit - dt * 1.6);
  if (S.mode === 'play') { P.dist += P.v * dt; P.score += P.v * dt * .25 * (P.driftOn ? 3 : 1); P.comboT -= dt; if (P.comboT <= 0) P.combo = 0; }
  LV.step(P, dt, API);
  // 光门
  for (const g of G.World.gates) if (!g.done && P.s > g.s) { g.done = true; g.hit = 1; if (P.s - g.s < 20) { P.nos = P.nosT > 0 ? P.nos : Math.min(100, P.nos + 10); if (S.mode === 'play') { score(50, '航门充能'); G.Audio.fx('gate'); } } }
  if (P.s - G.origin > G.SHIFT + 400) { G.setOrigin(G.origin + G.SHIFT); }
};

const place = dt => {
  const th = Math.atan(Road.dx(P.s)), o = craft.root; o.position.set(Road.x(P.s) + P.u * Road.sec(P.s), P.y, G.toZ(P.s));
  o.rotation.set(Math.atan(Road.dy(P.s)) * .75 + P.pitch, -(th + P.psi + P.slip), -P.roll + Math.sin(S.t * 37) * .012 * P.nosK, 'YXZ'); if (P.hit > 0) o.rotation.z += Math.sin(S.t * 28) * P.hit * .16;
  o.updateMatrixWorld(); craft.spin(dt, G.clamp(P.v / 62, 0, 1.5) + P.thr * .3 + P.nosK); craft.setTail(Math.max(P.tail, .0) * (.94 + .06 * Math.sin(S.t * 40)));
  if (craft.head) craft.head.rotation.set(-P.pitch * .5, -P.steer * .35 - P.slip * -.5, P.roll * .35);
  flame.root.position.copy(o.position); flame.root.quaternion.copy(o.quaternion); flame.set(P.nosK * (P.nosT > 0 ? 1 : .7) + P.boost * .3);
  trails.mat.uniforms.uNos.value = P.nosK; trails.mat.uniforms.uAmp.value = G.clamp(P.v / 30) * (S.view === 1 ? .5 : 1); trails.update(dt, craft, P.drift);
  head.position.set(0, .1, -1.6).applyMatrix4(o.matrixWorld); head.target.position.set(P.steer * 3, -5.2, -40).applyMatrix4(o.matrixWorld); head.target.updateMatrixWorld(); head.intensity = S.night * 420;
  nosL.position.set(0, .4, 3.6).applyMatrix4(o.matrixWorld); nosL.intensity = P.nosK * 240 + P.tail * 60 + S.night * 14; nosL.color.setRGB(G.lerp(1, .42, P.nosK), G.lerp(.10, .30, P.nosK), G.lerp(.08, 1, P.nosK));
  U.uPlayer.value.copy(o.position); U.uPlayerV.value = G.clamp(P.v / 25) * G.ss(9, 2.5, P.alt);
};

// ───────── 粒子 ─────────
let sprayT = 0; const fxStep = dt => {
  const o = craft.root.position, n = S.night, N = P.v / 62, tmp = new V3(), pod = (s, z) => tmp.set(s * 1.3 * 1.3, -.15, z * 1.3).applyMatrix4(craft.root.matrixWorld);
  const rate = (r) => Math.random() < r * dt;
  if (P.drift > .3) for (const s of [-1, 1]) if (rate(80)) { const q = pod(s, 1), c = s < 0 ? [.3, 3, 4] : [4, .5, 2.4]; FX.emit({ x: q.x, y: q.y, z: q.z, vx: (Math.random() - .5) * 6 - P.dir * 5, vy: (Math.random() - .3) * 4, vz: P.v * -.35, r: c[0], g: c[1], b: c[2], size: .09 + Math.random() * .1, life: .5, grav: 5 }); }
  if (P.wall && rate(120)) { const q = pod(P.wall, Math.random() * 2 - 1); spark(q.x + P.wall * .4, q.y - .3, q.z, 9, 6, 2.6, .7, .45); }
  if (P.nosK > .4 && rate(90)) { const q = pod(0, 1.1); FX.emit({ x: q.x + (Math.random() - .5) * .4, y: q.y, z: q.z, vx: (Math.random() - .5) * 5, vy: (Math.random() - .5) * 5, vz: -P.v * .2, r: 1.2, g: .8, b: 4, size: .08 + Math.random() * .1, life: .5 }); }
  // 桨流：落日扬尘 / 雨夜水雾
  const low = 1 / (1 + Math.max(0, P.alt - 1.6) ** 2 * .16); if (P.v > 5 && rate((26 + 60 * N) * low)) { const s = Math.random() < .5 ? -1 : 1, x = P.u + s * (1 + Math.random() * 2.2), q = P.s - 1 - Math.random() * 3, off = Math.abs(x) > 5.6; const T5 = U.uTC.value[5], sc = U.uSunC.value, c = n > .5 ? [.20, .22, .30] : [T5.x * (.35 + sc.x * .13), T5.y * (.35 + sc.y * .15), T5.z * (.4 + sc.z * .2)]; FX.emit({ x: Road.x(q) + x * Road.sec(q), y: Road.y(q) + .25, z: G.toZ(q), vx: s * (3 + Math.random() * 5), vy: .8 + Math.random() * 1.6, vz: -P.v * .25, r: c[0], g: c[1], b: c[2], a: (off ? .22 : .07) + n * .05, size: .5, grow: 3.2, life: .8 + Math.random() * .5, add: 0, drag: 1.2 }); }
  // 崖边碎浪
  sprayT -= dt; if (sprayT < 0) { sprayT = .10; const q = P.s + 25 + Math.random() * 260, ch = G.World.chunks.find(c => c.ci === Math.floor(q / G.CHUNK)); if (ch && ch.shore) { const us = ch.shore[Math.min(32, ((q / G.CHUNK - ch.ci) * 32) | 0)], h = 3 + Math.random() * 6, c = n > .5 ? [.16, .19, .28] : [.92, .80, .72]; if (us < 40) for (let i = 0; i < 7; i++) FX.emit({ x: Road.x(q) + (us - 2 - Math.random() * 5) * Road.sec(q), y: .6, z: G.toZ(q + (Math.random() - .5) * 7), vx: (Math.random() - .3) * 4, vy: h * (.6 + Math.random() * .7), vz: (Math.random() - .5) * 4, r: c[0], g: c[1], b: c[2], a: .42, size: .8, grow: 3.0, life: 1.1 + Math.random() * .6, grav: 9, add: 0 }); } }
  FX.update(dt);
};

// ───────── 镜头 ─────────
const CS = { yaw: 0, dist: 8.6, swing: 0, h: 2.9, fov: 60, blend: 1, p0: new V3(), q0: new THREE.Quaternion(), y: 0, prev: new V3() }, tp = new V3(), tl = new V3(), fw = new V3(), rt = new V3(), tq = new THREE.Quaternion(), tm = new THREE.Matrix4(), UP = new V3(0, 1, 0);
// 信息区打开时用偏轴投影把主体移到没被遮住的那块画面中央（横屏右移，竖屏上移）
const frame = dt => { const w = innerWidth, h = innerHeight, on = S.mode === 'intro' || S.mode === 'end' || S.mode === 'pause'; CS.pan = CS.pan === undefined ? +on : G.damp(CS.pan, +on, 3.4, dt); const wide = w > h || w > 760, lift = !wide && touch.on ? .1 : 0; if (CS.pan < .002 && !lift) { cam.view = null; return; }
  const k = CS.pan * CS.pan * (3 - 2 * CS.pan), bot = h <= 520 ? S.mode === 'end' ? Math.max(w * .38, 330) : Math.max(w * .30, 250) : Math.max(w * .33, 400); cam.view = { enabled: true, fullWidth: w, fullHeight: h, offsetX: wide ? -k * (bot + h * .2) / 2 : 0, offsetY: wide ? 0 : h * (lift + k * ((S.mode === 'end' ? .4 : .13) - lift)), width: w, height: h }; };
const camera = dt => {
  const o = craft.root.position, N = P.v / 62, th = Math.atan(Road.dx(P.s + 9 + P.v * .12)), view = S.mode === 'intro' ? 3 : LV.on && LV.state === 'ready' ? 4 : S.view, hi = P.alt - 3.3; let fov, roll = 0;
  CS.yaw = G.damp(CS.yaw, th + P.psi * .55, 5.5, dt); fw.set(Math.sin(CS.yaw), 0, -Math.cos(CS.yaw)); rt.set(-fw.z, 0, fw.x);
  if (view === 0) { CS.dist = G.damp(CS.dist, 6.5 + 1.0 * N + 3.0 * P.drift - 2.1 * P.nosK - 1.0 * P.brk, 3.2, dt); CS.swing = G.damp(CS.swing, -P.dir * P.drift * 2.3 - P.steer * .4, 2.6, dt); CS.h = G.damp(CS.h, 2.05 + .5 * P.drift - .4 * P.nosK - P.av * .05, 3, dt);
    tp.copy(o).addScaledVector(fw, -CS.dist).addScaledVector(rt, CS.swing); CS.y = G.damp(CS.y, P.y - Road.y(P.s), 6, dt); tp.y = Road.y(P.s - CS.dist * .5) + CS.y + CS.h; tl.copy(o).addScaledVector(fw, 11 - 5 * P.drift).addScaledVector(rt, P.steer * .8); tl.y = o.y + .45 - Math.max(0, hi) * .28 + Road.dy(P.s + 12) * 9 + P.av * .10; fov = 56 + 8 * N * N + 27 * P.nosK + 4 * P.drift; roll = -P.roll * .10; }
  else if (view === 1) { tp.set(0, .43 * 1.3, -.60 * 1.3).applyMatrix4(craft.root.matrixWorld); tl.set(0, .16, -14).applyMatrix4(craft.root.matrixWorld); const a = CS.yaw + P.slip * .45; tl.lerp(tq2.set(tp.x + Math.sin(a) * 14, tp.y - .9 + Road.dy(P.s + 8) * 12, tp.z - Math.cos(a) * 14), .72); fov = 76 + 8 * N * N + 24 * P.nosK; roll = -P.roll * .5; }
  else if (view === 2) { const w = Math.sin(S.t * .21), cu = Math.min(P.u + 5.0 + w * .5, 7.1), back = 3.3 + 1.3 * w + (P.u + 5 - cu) * .5 + 2.0 * P.drift + .5 * N, q = P.s - back; CS.sy = G.damp(CS.sy || 1.75, Math.max(1.05, 1.75 + hi * (hi > 0 ? .86 : .55)), 3, dt); tp.set(Road.x(q) + cu * Road.sec(q), Road.y(q) + CS.sy + .3 * Math.sin(S.t * .37), G.toZ(q)); tl.copy(o).addScaledVector(fw, 1.7).addScaledVector(rt, -.2); tl.y = o.y - .28; fov = 47 + 6 * N + 25 * P.nosK; roll = -.045 - P.steer * .03; }
  else if (view === 4) { const k = G.ss(0, 1, 1 - S.cd / 3.2), a = G.lerp(2.35, .32, k), r = G.lerp(5.2, 7.2, k); tp.copy(o).addScaledVector(fw, -Math.cos(a) * r).addScaledVector(rt, Math.sin(a) * r); tp.y = o.y + G.lerp(.35, 1.9, k); tl.copy(o).addScaledVector(fw, 5 * k * k * k); tl.y += .1 + .3 * k; fov = G.lerp(40, 54, k); }
  else { const a = 2.5 + .5 * Math.sin(S.t * .16), r = (6.7 + .8 * Math.sin(S.t * .23)) * (cam.aspect < 1 ? 1.75 : 1); tp.copy(o).addScaledVector(fw, Math.cos(a) * r).addScaledVector(rt, Math.abs(Math.sin(a)) * r * .75 + 1.2); tp.y = o.y + .5 + 1.5 * Math.sin(S.t * .17); tl.copy(o); tl.y += .1; fov = 44 * G.clamp(1.72 / Math.max(cam.aspect, 1), 1, 1.34); roll = -.03; }
  if (view !== 1) { const s = G.origin - tp.z, u = (tp.x - Road.x(s)) / Road.sec(s); tp.y = Math.max(tp.y, (Math.abs(u) < 9 ? Road.y(s) : G.ground(s, u)) + .8); }
  tm.lookAt(tp, tl, UP); tq.setFromRotationMatrix(tm); tq.multiply(tq3.setFromAxisAngle(ZA, roll));
  if (CS.blend < 1) { CS.blend = Math.min(1, CS.blend + dt / .75); const e = CS.blend * CS.blend * (3 - 2 * CS.blend); CS.off = CS.off || new V3(); cam.position.copy(o).add(CS.p0).lerp(tp, e); cam.quaternion.copy(CS.q0).slerp(tq, e); } else { cam.position.copy(tp); cam.quaternion.copy(tq); }
  const sh = P.shake * .16 + P.nosK * .035 + N * N * .006; cam.position.x += (Math.sin(S.t * 71) + Math.sin(S.t * 113)) * sh * .5; cam.position.y += (Math.sin(S.t * 83) + Math.sin(S.t * 127)) * sh * .5;
  CS.fov = G.damp(CS.fov, fov, 5, dt); cam.fov = Math.min(110, CS.fov * (cam.aspect < 1 && view < 3 ? 1.22 : 1)); const nr = view === 1 ? .1 : .3; if (cam.near !== nr) cam.near = nr; frame(dt); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // 后期参数
  const u = post.u, v = tp.copy(cam.position).addScaledVector(G.sun, 1000).project(cam), front = tl.set(0, 0, -1).applyQuaternion(cam.quaternion).dot(G.sun); u.uSunS.value.set(v.x * .5 + .5, v.y * .5 + .5, front > 0 ? (1 - S.night) * G.ss(1.7, .8, Math.max(Math.abs(v.x), Math.abs(v.y))) : 0);
  const q = P.s + 190; tl.set(Road.x(q), Road.y(q) + 3, G.toZ(q)).project(cam); u.uVP.value.lerp(tv.set(G.clamp(tl.x * .5 + .5, .2, .8), G.clamp(tl.y * .5 + .5, .3, .7)), .1);
  { const c = tl.copy(o).project(cam), d = cam.position.distanceTo(o), k = 1 / Math.tan(cam.fov * Math.PI / 360) / Math.max(d, 1); view === 1 ? u.uCr.value.set(.5, .02, .34, .24) : u.uCr.value.set(c.x * .5 + .5, c.y * .5 + .5, 2.5 * k / cam.aspect * .5 + .02, 1.7 * k * .5 + .02); }
  u.uBlur.value = .11 * P.nosK; { const m = post.mMB.uniforms; m.uFoc.value = cam.position.distanceTo(o); m.uCoc.value = view === 3 || view === 4 ? .0075 : view === 2 ? .0045 : 0; } u.uLines.value = P.nosK; u.uHit.value = P.hit; u.uDrops.value = S.night * (view === 1 ? 1 : .55); u.uBars.value = G.damp(u.uBars.value, view === 2 && S.mode !== 'end' && cam.aspect > 1.2 ? 1 : 0, 4, dt);
  const L = G.World.lines; L.position.copy(cam.position); L.quaternion.copy(cam.quaternion); L.material.uniforms.uK.value = G.clamp(P.nosK + G.ss(.75, 1.05, N) * .22); L.material.uniforms.uDist.value += P.v * dt;
  G.World.rain.material.uniforms.uVel.value.set(fw.x * P.v, 0, fw.z * P.v); return 0;
}, tq2 = new V3(), tq3 = new THREE.Quaternion(), ZA = new V3(0, 0, 1), tv = new THREE.Vector2();

// ───────── HUD ─────────
let hudT = 0, lastS = -1, dots = null; const fmt = t => t.toFixed(1), slide = (id, k, y) => { const q = ((1 - G.clamp(k)) * 100).toFixed(1) + '%'; $(id).style.clipPath = y ? `inset(${q} 0 0 0)` : `inset(0 ${q} 0 0)`; };
const hud = dt => {
  hudT -= dt; const kmh = Math.round(P.v * 3.6); if (kmh !== lastS) { $('kmh').textContent = kmh; lastS = kmh; } slide('arc', P.v * 3.6 / 320); document.body.classList.toggle('boost', P.nosT > 0); $('dial').classList.toggle('hi', kmh > 205);
  const h = P.y - Road.y(P.s); slide('altBar', h / CFG.ALT_MAX, 1); $('altBox').classList.toggle('mv', Math.abs(P.av) > .6);
  if (LV.on && LV.def) { const left = LV.left(), n = LV.state === 'run' || LV.state === 'ready' ? LV.next(P.s) : null, D = n ? n.s - P.s : 999, ok = n && Math.abs(P.u - n.safe.u) < (n.kind === 'side' ? 3 : 9) && (n.kind === 'side' || Math.abs(P.alt - n.safe.y) < (n.win ? 1.2 : 1.9)); $('rT').textContent = fmt(Math.max(0, LV.state === 'done' ? LV.time() : left)); $('race').classList.toggle('hot', left < 10 && LV.state === 'run');
    const hint = LV.state === 'run' && n && !n.done && D < Math.max(60, P.v * 2.1) && D > 4 && !ok ? n.kind === 'side' ? n.hint : P.alt < n.safe.y ? 'up' : 'down' : ''; if (hud.h !== hint) { hud.h = hint; const e = $('hint'); e.className = hint ? 'hud on ' + hint : 'hud'; if (hint) $('hintT').textContent = { up: '拉升', down: '压低', left: '靠左', right: '靠右' }[hint]; } }
  if (hudT > 0) return; hudT = .1; $('dist').textContent = (P.dist / 1000).toFixed(1); $('score').textContent = Math.round(P.score).toLocaleString('en-US'); $('alt').textContent = h.toFixed(1); $('combo').textContent = '×' + Math.max(1, P.combo); $('comboBox').classList.toggle('on', P.combo > 0); slide('comboBar', P.combo > 0 ? P.comboT / 5 : 0);
  slide('nosBar', P.nosT > 0 ? P.nosT / CFG.NOS_TIME : P.nos / 100); $('nos').classList.toggle('full', P.nos >= 100 || P.nosT > 0); $('nosTxt').textContent = P.nosT > 0 ? '冲刺中' : P.nos >= 100 ? touch.on ? '已充满' : '已充满，按 Shift' : '充能中'; const tn = $('tN'); if (tn) tn.classList.toggle('full', P.nos >= 100);
  if (LV.on && LV.def) { const p = s => G.clamp((s - LV.start) / LV.def.len) * 100; dots = dots || [...$('rBar').children]; dots[0].style.width = p(P.s) + '%'; dots[1].style.left = p(P.s) + '%'; LV.rivals.forEach((r, i) => { dots[2 + i].style.left = p(r.s) + '%'; }); $('rP').textContent = LV.place; $('rS').hidden = !LV.shield; }
};

// ───────── 关卡回调：碰撞、穿越、拾取 ─────────
const burst = (p, n, sp, c, life) => { for (let i = 0; i < n; i++) spark(p.x, p.y, p.z, sp, c[0], c[1], c[2], life); };
const API = {
  crash(r, b) { const q = craft.root.position; if (LV.shield) { LV.shield = false; P.inv = 1; P.shake = .9; pop('护盾抵消撞击', 'hot'); G.Audio.fx('gate'); burst(q, 60, 15, [.4, 2.6, 3.4], .7); return; }
    LV.hits++; const k = G.clamp(P.v / 62, .3, 1.3); P.v *= .30; P.slow = .9; P.shake = 1.5 * k; P.hit = 1; P.nosT = 0; P.combo = 0; P.inv = 1; pop('撞上障碍，减速', 'bad'); G.Audio.fx('hit'); burst(q, 60, 17, [5, 2.2, .6], .6); const T = U.uTC.value[r.kind === 'roll' || G.theme.id === 'canyon' ? 3 : 5]; for (let i = 0; i < 26; i++) FX.emit({ x: q.x + (Math.random() - .5) * 3, y: q.y + (Math.random() - .5) * 2, z: q.z, vx: (Math.random() - .5) * 12, vy: Math.random() * 7, vz: -P.v * .5 - Math.random() * 8, r: T.x, g: T.y, b: T.z, a: .5, size: .5, grow: 2.6, life: .8, grav: 4, add: 0, drag: 1.4 }); },
  clean(r) { P.combo = Math.min(P.combo + 1, 20); P.comboT = 5; P.nos = P.nosT > 0 ? P.nos : Math.min(100, P.nos + 8); pop(r.win ? '穿窗而过' : r.hint === 'up' ? '飞越障碍' : r.hint === 'down' ? '低空穿越' : '避开障碍'); if (P.combo % 3 === 0) G.Audio.fx('combo', P.combo / 3); },
  pick(o) { const q = o.g.position, c = G.ITEMS[o.type].c; burst(q, 34, 11, c, .55); if (o.type === 'nos') { P.nos = P.nosT > 0 ? P.nos : Math.min(100, P.nos + 22); pop('能量 +22'); G.Audio.fx('ready'); } else if (o.type === 'ring') { P.boost = 1; P.v = Math.min(CFG.VNOS, P.v + 11); P.shake = Math.max(P.shake, .35); P.nosK = Math.max(P.nosK, .5); pop('加速环', 'hot'); G.Audio.fx('gate'); } else if (o.type === 'shield') { LV.shield = true; pop('护盾就绪', 'hot'); G.Audio.fx('gate'); } else { LV.bonus += 2; pop('用时 −2 秒', 'time'); G.Audio.fx('combo', 3); } }
};

// ───────── 地图与流程 ─────────
const wait = ms => new Promise(r => setTimeout(r, ms));
const setMap = async (id, night) => { // 切换地图：重建地形、烘焙天空与环境光
  S.busy = true; $('loadT').textContent = `正在前往${MAPS[id]}…`; slide('loadP', 0); document.body.classList.add('loading'); await wait(40);
  G.World.setTheme(id); S.map = id; S.nightT = S.night = night ?? (G.theme.night ? 1 : 0); U.uNight.value = S.night; document.body.classList.toggle('night', !!S.nightT); $('bWx').querySelector('b').textContent = WX()[S.nightT];
  const n = S.nightT; G.Sky.env.forEach(e => e && e.dispose()); G.Sky.env = [null, null]; G.Sky.start(n); const J = G.Sky.job[n], tot = J.L.length; for (let k = G.LOWFX ? 99 : 3; !G.Sky.step(n, k);) { slide('loadP', J.i / tot); await wait(0); } G.Sky.start(1 - n);
  scene.environment = G.Sky.env[n].texture; for (const b of document.querySelectorAll('#maps button')) b.classList.toggle('on', b.dataset.m === id); S.busy = false;
};
const reset = s => { Object.assign(P, { s, u: 0, v: 0, psi: 0, slip: 0, roll: 0, pitch: 0, vy: 0, steer: 0, thr: 0, brk: 0, drift: 0, driftOn: false, nos: 60, nosT: 0, nosK: 0, tail: 0, inv: 0, shake: 0, hit: 0, dist: 0, score: 0, combo: 0, comboT: 0, boost: 0, alt: CFG.HOVER, av: 0, slow: 0, acc: 0 }); P.y = Road.y(s) + P.alt; CS.y = P.alt; CS.yaw = Math.atan(Road.dx(s)); CS.blend = 1; if (trails) trails.clear(); if (post) { post.pv = null; post.cut = true; } keys.clear(); for (const a of AIs) a.s = -1e9; $('pops').textContent = ''; };
const cls = (...on) => { for (const c of ['play', 'paused', 'levels', 'result', 'lv', 'loading']) document.body.classList.toggle(c, on.includes(c)); };
const home = async () => { LV.clear(); if (S.game === 'level' || S.mode !== 'intro') { const m = S.map; S.game = 'free'; S.mode = 'intro'; cls('loading'); await setMap(m); reset(40); P.u = 3.2; P.v = 30; AIs.forEach((a, i) => spawn(a, 120 + i * 110)); craft.pilot.visible = true; G.Audio.pause(true); } S.mode = 'intro'; cls(); $('go').focus({ preventScroll: true }); };
const pickMap = async id => { if (S.busy || S.map === id || S.mode !== 'intro') return; cls('loading'); await setMap(id); reset(40); P.u = 3.2; P.v = 30; AIs.forEach((a, i) => spawn(a, 120 + i * 110)); cls(); };
const STAR = '<path d="M10 1.6l2.5 5.6 6.1.6-4.6 4.1 1.3 6L10 14.8l-5.3 3.1 1.3-6L1.4 7.8l6.1-.6z"/>', stars = n => `<span class="sts" role="img" aria-label="${n} 星">${[1, 2, 3].map(k => `<svg class="st${k > n ? ' no' : ''}" viewBox="0 0 20 20">${STAR}</svg>`).join('')}</span>`;
const drawLevels = () => { let sum = 0; $('cards').innerHTML = G.LEVELS.map((d, i) => { const b = LV.best(i), n = LV.starsOf(i); sum += n; return `<button data-i="${i}"><span class="im"><i class="m-${d.map}"></i></span><span class="cp"><em>${i + 1}</em><b>${d.name}</b><span>${stars(n)}${b ? '最佳 ' + b.toFixed(1) + ' 秒' : d.t[2] + ' 秒内冲线'}</span></span></button>`; }).join(''); $('lvSum').innerHTML = `已获 <b>${sum}</b> / 18 星`; for (const b of $('cards').children) { const d = G.LEVELS[b.dataset.i], f = () => { $('lvBg').className = 'm-' + d.map; $('lvInfo').textContent = `第 ${+b.dataset.i + 1} 关：${d.sub}。全程 ${(d.len / 1000).toFixed(1)} 公里，${d.t[0]} 秒内三星。`; }; b.addEventListener('click', () => level(+b.dataset.i)); b.addEventListener('focus', f); b.addEventListener('pointerenter', f); } };
const levels = () => { if (S.busy) return; drawLevels(); cls('levels'); $('cards').children[Math.min(5, S.lv || 0)].focus({ preventScroll: true }); };
const level = async i => { // 载入一关并倒计时
  if (S.busy) return; S.game = 'level'; S.lv = i; const d = G.LEVELS[i]; S.mode = 'count'; cls('loading'); G.Audio.start(); G.Audio.pause(false); LV.clear(); if (S.map !== d.map || S.nightT !== (G.THEMES[d.map].night ? 1 : 0)) await setMap(d.map); else { G.setOrigin(0); G.World.warm = false; }
  reset(82); LV.load(i); LV.o = G.origin; S.cd = 3.2; S.mode = 'play'; S.view = S.view === 3 ? 0 : S.view; $('rN').textContent = `第 ${i + 1} 关 ${d.name}`; $('rL').textContent = `${d.t[2]} 秒内冲线`; dots = null; hud.h = null; $('hint').className = 'hud'; $('count').textContent = ''; cls('play', 'lv'); craft.pilot.visible = true; canvas.focus();
};
const countdown = dt => { if (!LV.on || LV.state !== 'ready') return; const a = Math.ceil(S.cd); S.cd -= dt; const b = Math.ceil(S.cd); if (b !== a && b > 0 && b < 4 || !$('count').textContent) { $('count').textContent = b; $('count').className = 'on'; void $('count').offsetWidth; $('count').className = 'on go'; G.Audio.fx('tick'); } if (S.cd <= 0) { LV.state = 'run'; $('count').textContent = '出发'; $('count').classList.add('txt'); CS.p0.copy(cam.position).sub(craft.root.position); CS.q0.copy(cam.quaternion); CS.blend = .2; craft.pilot.visible = S.view !== 1; G.Audio.fx('go'); setTimeout(() => { $('count').className = ''; }, 700); } };
const finish = win => { // 冲线 / 时间到
  const t = LV.time(), i = LV.i, n = win ? LV.stars(t) : 0, nb = win && LV.save(i, t); LV.state = win ? 'done' : 'fail'; LV.t = t + LV.bonus; LV.shield = false; $('hint').className = 'hud'; hud.h = ''; G.Audio.fx(win ? 'win' : 'hit'); if (win) for (let k = 0; k < 130; k++) { const q = craft.root.position, c = [[4, 1.4, .1], [3.4, 3.4, 3.6], [.3, 2, 3.4]][k % 3]; FX.emit({ x: q.x + (Math.random() - .5) * 14, y: q.y + 2 + Math.random() * 5, z: q.z - 12 - Math.random() * 22, vx: (Math.random() - .5) * 8, vy: 2 + Math.random() * 7, vz: -P.v * .5, r: c[0], g: c[1], b: c[2], size: .16, life: 2.4, grav: 5, drag: .8, add: 1 }); }
  const d = LV.def; $('xH').textContent = win ? `第 ${i + 1} 关通过` : '时间到'; $('xS').innerHTML = stars(n); $('xT').innerHTML = win ? `<b>${t.toFixed(2)}</b> 秒` : `<span>距终点还有</span> <b>${Math.max(0, Math.round(LV.finish - P.s))}</b> 米`; $('xB').textContent = win ? `${nb ? '新纪录，' : ''}第 ${LV.place} 名，撞击 ${LV.hits} 次，拾取道具 ${LV.got} 个` : `需要在 ${d.t[2]} 秒内冲过终点线`; $('xG').innerHTML = [3, 2, 1].map(k => `<div${k === n ? ' class="hit"' : ''}>${stars(k)}<span>${d.t[3 - k]} 秒内</span></div>`).join(''); $('xN').hidden = !win || i === 5; S.endT = win ? 1.5 : .9;
};
const retry = () => { if (S.game === 'level' && !S.busy) level(S.lv); };

// ───────── 操作 ─────────
const setView = v => { CS.p0.copy(cam.position).sub(craft.root.position); CS.q0.copy(cam.quaternion); CS.blend = 0; S.view = (v + 3) % 3; $('bView').querySelector('b').textContent = VIEWS[S.view]; craft.pilot.visible = S.view !== 1; document.body.classList.toggle('cine', S.view === 2); G.Audio.fx('ui'); };
const setWx = n => { if (S.busy) return; if (!G.Sky.has(n)) { if (!G.Sky.job[n] && !G.Sky.env[n]) G.Sky.start(n); G.Sky.finish(n); } S.nightT = n; $('bWx').querySelector('b').textContent = WX()[n]; document.body.classList.toggle('night', !!n); G.Audio.fx('ui'); if (n && !G.theme.snow) setTimeout(() => { G.World.fl = .5; G.Audio.fx('thunder'); }, 650); };
const mute = () => { G.Audio.mute(!G.Audio.muted); $('bMute').querySelector('b').textContent = G.Audio.muted ? '静音' : '声音开'; $('bMute').classList.toggle('no', G.Audio.muted); };
const pause = p => { if (S.mode === 'intro' || S.mode === 'end' || S.busy) return; S.mode = p ? 'pause' : 'play'; document.body.classList.toggle('paused', p); G.Audio.pause(p); keys.clear(); if (p) { CS.pan = 1; camera(1e-5); post.cut = true; draw(); $('resume').focus({ preventScroll: true }); } else canvas.focus(); };
const start = () => { if (S.mode !== 'intro' || !S.ready || S.busy) return; S.game = 'free'; P.dist = 0; P.score = 0; CS.p0.copy(cam.position).sub(craft.root.position); CS.q0.copy(cam.quaternion); CS.blend = -.15; CS.yaw = Math.atan(Road.dx(P.s)); S.mode = 'play'; cls('play'); craft.pilot.visible = S.view !== 1; G.Audio.start(); G.Audio.pause(false); canvas.focus(); AIs.forEach(a => { if (a.s - P.s < 120) spawn(a); }); };
const full = () => { const d = document; (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen && d.documentElement.requestFullscreen())?.catch?.(() => {}); };
const GAME = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyQ', 'KeyX']);
addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('kb'); }); addEventListener('pointerdown', () => document.body.classList.remove('kb'));
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, B = document.body.classList; if (S.busy) return; if (B.contains('levels')) { const n = +(/^(?:Digit|Numpad)([1-6])$/.exec(c) || [])[1]; if (n) level(n - 1); else if (c === 'Escape') home(); return; } if (S.mode === 'end') { if (c === 'KeyR') retry(); return; } if (S.mode === 'intro') { if (e.target.closest && e.target.closest('button') && (c === 'Enter' || c === 'Space')) return; if (c === 'KeyL') { levels(); return; } if ((GAME.has(c) || c === 'Enter') && !e.repeat) { e.preventDefault(); start(); keys.add(c); } else if (!e.repeat && c === 'KeyN') setWx(S.nightT ? 0 : 1); return; }
  if (S.mode === 'play' && GAME.has(c)) { e.preventDefault(); keys.add(c); return; } if (e.repeat) return; if (c === 'KeyC') setView(S.view + 1); else if (c === 'KeyN') setWx(S.nightT ? 0 : 1); else if (c === 'KeyM') mute(); else if (c === 'KeyF') full(); else if (c === 'KeyR') retry(); else if (c === 'KeyP' || c === 'Escape') pause(S.mode === 'play'); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') pause(true); });
const btn = (id, f) => $(id).addEventListener('click', e => { f(); e.currentTarget.blur(); if (S.mode === 'play') canvas.focus(); });
btn('go', start); btn('bView', () => setView(S.view + 1)); btn('bWx', () => setWx(S.nightT ? 0 : 1)); btn('bMute', mute); btn('bPause', () => pause(S.mode === 'play')); btn('bFull', full); btn('resume', () => pause(false)); btn('lvBtn', levels); btn('lvBack', home); btn('pRetry', retry); btn('pHome', home); btn('pLv', async () => { await home(); levels(); }); btn('xN', () => level(LV.i + 1)); btn('xR', retry); btn('xL', async () => { await home(); levels(); });
$('maps').innerHTML = Object.entries(MAPS).map(([k, n]) => `<button data-m="${k}"${k === 'coast' ? ' class="on"' : ''}><span class="im"><i class="m-${k}"></i></span><b>${n}</b></button>`).join(''); for (const b of $('maps').children) b.addEventListener('click', () => pickMap(b.dataset.m));
const coarse = matchMedia('(pointer:coarse)').matches; if (coarse) { document.body.classList.add('touch'); touch.on = true; }
for (const [id, k] of [['tL', 'l'], ['tR', 'r'], ['tB', 'b'], ['tD', 'd'], ['tN', 'n'], ['tU', 'u'], ['tV', 'dn']]) { const e = $(id), set = v => ev => { ev.preventDefault(); touch[k] = v; e.classList.toggle('dn', !!v); }; e.addEventListener('pointerdown', set(1)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, set(0)); }

// ───────── 主循环 ─────────
const sim = dt => {
  S.t += dt; const pn = S.night; S.night = Math.abs(S.nightT - S.night) < .004 ? S.nightT : G.damp(S.night, S.nightT, 2.1, dt); if ((pn < .5) !== (S.night < .5)) { const e = G.Sky.env[S.night < .5 ? 0 : 1]; if (e) scene.environment = e.texture; }
  const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) step(dt / n);
  if (LV.on) { countdown(dt); if (LV.state === 'run') { if (P.s >= LV.finish) finish(true); else if (LV.left() <= 0) finish(false); } else if (S.endT > 0) { S.endT -= dt; if (S.endT <= 0 && S.mode === 'play') { S.mode = 'end'; cls('play', 'lv', 'result'); $(LV.state === 'done' && LV.i < 5 ? 'xN' : 'xR').focus({ preventScroll: true }); } } }
  G.World.update(P.s, S.t, dt, cam.position, S.night); updAI(dt); place(dt); LV.update(dt, P, S); fxStep(dt); camera(dt);
  G.Audio.update({ v: P.v, thr: G.clamp(Math.max(P.thr, P.nosK) + Math.max(0, P.av) * .06), nos: P.nosK, drift: P.drift * G.clamp(P.v / 30), night: S.night, view: S.view, active: 1 }, dt);
};
const mp = new V3(), mn = new V3(), draw = (dt = 1 / 60) => {
  R.info.reset(); if (S.night < .98) G.heroShadow(R, craft); R.shadowMap.autoUpdate = S.night < .5;
  if (S.night > .03) { const a = P.s + 6, b = P.s + 60, m = (Road.y(b) - Road.y(a)) / (b - a), x = P.s + 28; mp.set(Road.x(x), Road.y(x), G.toZ(x)); mn.set(0, 1, m).normalize(); const L = G.World.lines.visible; post.mirror(scene, cam, mp, mn); G.World.lines.visible = L; }
  post.render(scene, cam, dt);
};
let last = 0, ft = 16, ftN = 0, good = 0; const loop = now => {
  requestAnimationFrame(loop); const raw = Math.max(0, now - last), dt = Math.min(raw / 1000, .1); /* 接入龙哥传说：.05 改 .1，帧率低到 10 帧时计时仍与真实时间一致 */ last = Math.max(last, now); /* 首帧时间戳可能早于 last，dt 不得为负 */ if (S.mode === 'pause' || S.hold || S.busy || !S.ready) return; sim(dt); draw(dt); hud(dt); { const o = S.nightT ? 0 : 1; if (S.mode !== 'count' && G.Sky.job[o] && ft < 30) G.Sky.step(o, 1); } // 另一套天空在后台分块烘焙
  // 自适应分辨率，优先保证流畅
  if (raw < 250) { ft += (raw - ft) * .06; if (++ftN > 50) { if (ft > 23 && scale <= .75 && post.fx > 0) { post.fx = 0; ftN = 0; } else if (ft > 23 && scale > .5) { scale = Math.max(.5, scale * .86); ftN = 0; good = 0; resize(); } else if (ft < 14 && scale < 1 && ++good > 240) { scale = Math.min(1, scale * 1.1); good = 0; ftN = 0; resize(); } } }
};
const boot = async () => {
  try { await Promise.race([Promise.all([...[400, 500].map(w => document.fonts.load(w + ' 40px "Noto Sans"', 'Aa0')), document.fonts.load('40px "ST Display"', 'A0海'), ...[400, 500].map(w => document.fonts.load(w + ' 40px "CoolFly SC"', '飞'))]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
  await new Promise(r => setTimeout(r, 30));
  G.Sky.init(R); G.initCraft(R); G.World.init(scene); G.World.onThunder = () => G.Audio.fx('thunder'); post = G.post = new G.Post(R); LV.init(scene); await setMap('coast');
  craft = G.craft = G.makeDream({ livery: 'orange' }); scene.add(craft.root); flame = G.makeFlame(); scene.add(flame.root); trails = G.makeTrails(); scene.add(trails.mesh);
  head = new THREE.SpotLight('#dfe9ff', 0, 150, .36, .95, 1.15); nosL = new THREE.PointLight('#fff', 0, 26, 1.8); for (const l of [head, nosL]) { l.layers.enable(1); scene.add(l); } scene.add(head.target);
  for (let i = 0; i < CFG.AI; i++) { const a = { m: G.makeAI(i), live: false, s: -1e9, u: 0, lane: 1 }; scene.add(a.m.root); AIs.push(a); } AIs.forEach((a, i) => spawn(a, 120 + i * 110)); G.AIs = AIs;
  reset(40); P.u = 3.2; P.v = 30; AIs.forEach((a, i) => spawn(a, 120 + i * 110)); resize(); addEventListener('resize', resize);
  sim(1 / 60); draw(); S.ready = true; cls(); document.body.classList.add('ready'); $('go').focus({ preventScroll: true }); last = performance.now(); requestAnimationFrame(loop);
};
G.dev = { touch, sim, draw, hud, setView, setWx, start, keys, cam, scene, R, resize, setScale(v) { scale = v; resize(); }, CS, setMap, level, home, levels, reset, pause };
boot().catch(e => { console.error(e); $('load').textContent = '加载失败：' + e.message; });
})();
