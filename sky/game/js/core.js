/* core.js — 数学/噪声、无限海岸道路曲线、共享 GLSL、几何工具
   约定：s = 沿海岸向北行进的距离（米）；渲染空间 z = -(s - G.origin)，左(-x)是太平洋，右(+x)是内陆山坡。
   每前进 SHIFT 米整体平移一次原点，因此可以无限飞行而不丢失浮点精度。 */
(() => {
'use strict';
const G = window.G = { SHIFT: 1920, CHUNK: 160, LAMP: 60, origin: 0 };

// ───────── 数学 ─────────
G.clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
G.lerp = (a, b, t) => a + (b - a) * t;
G.ss = (a, b, v) => { v = G.clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
G.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
G.rng = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const h2 = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
G.hash = (x, y = 0) => h2(x | 0, y | 0);
G.noise = (x, y) => { // 值噪声 0..1
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy), b = h2(ix + 1, iy), c = h2(ix, iy + 1), d = h2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
G.fbm = (x, y, o = 4) => { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * G.noise(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; };

// ───────── 道路：正弦叠加，处处可解析求值（CPU 与 GPU 用同一公式） ─────────
let RX = [[70, 1 / 280, .4], [42, 1 / 131, 2.1], [10, 1 / 58, 4.2]];
let RY = [[11, 1 / 230, 1], [8, 1 / 107, .3], [2.6, 1 / 47, 2]], RY0 = 28;
const sum = (T, s) => T[0][0] * Math.sin(s * T[0][1] + T[0][2]) + T[1][0] * Math.sin(s * T[1][1] + T[1][2]) + T[2][0] * Math.sin(s * T[2][1] + T[2][2]);
const dsum = (T, s) => { let r = 0; for (const [a, k, p] of T) r += a * k * Math.cos(s * k + p); return r; };
const Road = G.Road = {
  HALF: 6.6, LANE: 3.2,
  x: s => sum(RX, s), y: s => RY0 + sum(RY, s),
  dx: s => dsum(RX, s), dy: s => dsum(RY, s),
  sec: s => { const d = dsum(RX, s); return Math.sqrt(1 + d * d); },
  curv: s => { let r = 0; for (const [a, k, p] of RX) r -= a * k * k * Math.sin(s * k + p); const d = dsum(RX, s); return r / Math.pow(1 + d * d, 1.5); },
  // 桥：每 800m 一格，在格内找路面最高点架桥，桥下是海湾
  bridgeOf(cell) {
    let b = cache.get(cell); if (b) return b;
    let best = -1, bs = 0;
    for (let s = cell * 800 + 120; s <= cell * 800 + 680; s += 8) { const y = Road.y(s); if (y > best) { best = y; bs = s; } }
    b = { s: bs, half: 58 + 18 * h2(cell, 77), ok: best > 26 && cell !== 0 };
    cache.set(cell, b); if (cache.size > 64) cache.delete(cache.keys().next().value);
    return b;
  },
  bridge(s) { if (!G.theme.bixby) return 0; const b = Road.bridgeOf(Math.floor(s / 800)); if (!b.ok) return 0; return 1 - G.ss(b.half * .62, b.half, Math.abs(s - b.s)); }
};
const cache = new Map();
G.toZ = s => -(s - G.origin);

// ───────── 地形高度 ─────────
const coast = (s, u) => {
  const ry = Road.y(s), X = Road.x(s) + u * Road.sec(s);
  let h; const n2 = G.fbm(s / 34, X / 34, 3) - .5;
  if (u >= 0) {
    const t = Math.max(0, u - 9.5), hill = G.ss(0, 46, t);
    const amp = 18 + 74 * G.noise(s / 430, 7.7);
    const n1 = G.fbm(s / 150, X / 150, 4);
    h = ry - .35 + hill * (t * .1 + amp * G.ss(0, 250, t) * (.25 + 1.25 * n1) + n2 * 9) + G.ss(0, 9, t) * (1.6 + n2 * 3.2) * (.4 + G.noise(s / 60, 1.2));
  } else {
    const t = Math.max(0, -u - 9.2);
    const cw = 13 + 30 * G.noise(s / 170, 3.3) + .55 * ry;
    const beach = 9 + 52 * G.ss(.42, .75, G.noise(s / 360, 9.1));
    const q = t / cw;
    const rock = (1 - Math.abs(2 * G.fbm(s / 21, X / 21 + 40, 3) - 1));
    const cl = G.ss(.02, .3, q) * (1 - G.ss(.75, 1.15, q));
    h = G.lerp(ry - .35, 1.5, G.ss(.06, 1, q)) + cl * ((rock - .62) * 13 + n2 * 5);
    if (q > .85) { const d = t - cw; h = Math.min(h, 1.7 - Math.max(0, d) * 1.7 / beach + n2 * 1.3); }
    h = Math.max(h, -9);
  }
  const b = Road.bridge(s);
  if (b > 0) {
    const floor = (u < 0 ? -3.4 + u * .02 : -3.4 + u * .2 + Math.max(0, u - 70) * .25) + n2 * 5;
    h = G.lerp(h, Math.min(h, floor), G.clamp(b * (1.02 + (n2) * .25)));
  }
  return h;
};

// 其余地图的地形：峡谷、红杉谷、城市、海湾、雪山
const base = (s, u) => { const ry = Road.y(s), X = Road.x(s) + u * Road.sec(s); return [ry, X, Math.max(0, Math.abs(u) - 9.5), G.fbm(s / 34, X / 34, 3) - .5]; };
const LANDS = {
  coast,
  redwood(s, u) { const [ry, X, t, n2] = base(s, u), n1 = G.fbm(s / 150, X / 150, 4), amp = 26 + 60 * G.noise(s / 400, u > 0 ? 7.7 : 2.2); return ry - .35 + G.ss(0, 40, t) * (t * (u > 0 ? .16 : .05) + amp * G.ss(10, 230, t) * (.35 + 1.1 * n1) + n2 * 7) - (u < 0 ? 6 * G.ss(6, 26, t) * (1 - G.ss(40, 90, t)) : 0) + G.ss(0, 8, t) * (.7 + n2 * 2); },
  canyon(s, u) { const [ry, X, t, n2] = base(s, u), sd = u > 0 ? 3.1 : 8.4, w = 10 + 46 * Math.pow(G.noise(s / 120, sd), 1.4), H1 = 16 + 26 * G.noise(s / 210, sd + 4), w2 = w + 26 + 50 * G.noise(s / 160, sd + 9), H2 = 24 + 40 * G.noise(s / 260, sd + 2), j = (G.fbm(s / 17, X / 17 + 9, 3) - .5) * 15;
    const st = (a, b) => { const k = G.clamp((t + j - a) / b); return k * k * (3 - 2 * k) * .72 + Math.floor(k * 4) / 4 * .28; }; return ry - .35 + G.ss(0, 10, t) * (.6 + n2 * 2.4) + t * .035 + st(w, 11) * H1 + st(w2, 16) * H2 + n2 * 5 * G.ss(w, w + 14, t); },
  bay: () => -16,
  city(s, u) { const [ry, , t, n2] = base(s, u); return ry - .22 + G.ss(130, 280, t) * (18 + 60 * G.noise(s / 300, u > 0 ? 1 : 5)) * 1.2 + (t > 100 ? n2 * 3 : 0); },
  snow(s, u) { const [ry, X, t, n2] = base(s, u), n1 = G.fbm(s / 170, X / 170, 5), rg = 1 - Math.abs(2 * G.fbm(s / 90, X / 90 + 11, 4) - 1); if (u >= 0) return ry - .35 + G.ss(0, 30, t) * (t * .42 + (40 + 90 * n1) * G.ss(0, 260, t) + rg * 26 * G.ss(12, 90, t) + n2 * 6) + G.ss(0, 6, t) * (1.2 + n2 * 2);
    const d = G.ss(4, 95, t) * (34 + 26 * G.noise(s / 220, 4.4)), up = G.ss(120, 300, t) * (150 + 90 * n1); return ry - .35 - d + up + G.ss(10, 60, t) * (rg - .5) * 16 + n2 * 5 * G.ss(0, 10, t); }
};
G.ground = (s, u) => LANDS[G.theme.land](s, u);

// ───────── 共享 uniform ─────────
const V3 = THREE.Vector3, C = THREE.Color;
G.sun = new V3(-.4, .15, -.9).normalize();
const vecs = (n) => Array.from({ length: n }, () => new V3());
const U = G.U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uFlash: { value: 0 },
  uRX: { value: [new V3(), new V3(), new V3()] }, uRY: { value: [new V3(), new V3(), new V3()] }, uRY0: { value: RY0 },
  uSun: { value: G.sun }, uFogD: { value: 1 / 1150 },
  uPlayer: { value: new V3() }, uPlayerV: { value: 0 },
  tNoise: { value: null }, tWaterN: { value: null },
  tMirror: { value: null }, uMirM: { value: new THREE.Matrix4() },
  tSkyD: { value: null }, tSkyN: { value: null }, uTC: { value: vecs(8) }, uTP: { value: new THREE.Vector4() }, uSea: { value: new THREE.Vector2(1, 0) }, uSunC: { value: new V3() }, uRidge: { value: new THREE.Vector4() }, uLampK: { value: 1 }
};
G.setOrigin = o => {
  G.origin = o; const T = Math.PI * 2;
  RX.forEach(([a, k, p], i) => U.uRX.value[i].set(a, k, (p + k * o) % T));
  RY.forEach(([a, k, p], i) => U.uRY.value[i].set(a, k, (p + k * o) % T));
};

// 叠加发光，但不改 alpha（alpha 是动态模糊的主角遮罩）
G.ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

/* 地图主题。road/rise: 平面与高程的三组正弦 [振幅, 频率, 相位]；sun: [方位°(左为正), 高度°]；
   sky: 天空烘焙参数；col: 地面配色 [草A, 草B, 岩A, 岩B, 沙, 路肩, 反射用地面色, 雾染色]；tp: (雪量, 岩层条纹, 草坡陡度阈值, 地面湿度) */
const F0 = [70, 1 / 280, .4], TH = G.THEMES = {
  coast: { land: 'coast', bixby: true, sea: [1, 0], road: [F0, [42, 1 / 131, 2.1], [10, 1 / 58, 4.2]], rise: [[11, 1 / 230, 1], [8, 1 / 107, .3], [2.6, 1 / 47, 2]], y0: 28, sun: [31, 7.6], fog: 1 / 1500, sky: { dusk: 1, haze: 1, cov: .60, cirrus: .9, seed: [.5, .1] }, grade: { sh: [.86, .84, 1.12], hi: [1.07, .99, .90], c: 1.16, s: 1.06, h: 1 }, light: { s: '#ffa066', si: 6.2, hs: '#a7a4e2', hg: '#8a5240', hi: .62, ex: 1 }, ridge: [0, 1, 0, .35],
    col: ['#a98a4c', '#5c6a34', '#7d6350', '#a88a6b', '#c9ab7f', '#8d7658', '#8a7046', '#ffffff'], tp: [0, .5, .22, 0], props: { palm: 1, broad: 1, shrub: 90, grass: 1, rock: 34, house: .62, tower: 1, sign: .4, lamp: 1, rail: 1, mark: 1, life: 1 } },
  redwood: { land: 'redwood', sea: [0, 0], road: [[52, 1 / 210, .9], [30, 1 / 97, 1.7], [9, 1 / 49, 3.1]], rise: [[13, 1 / 260, 2], [7, 1 / 118, .8], [2, 1 / 51, 1]], y0: 60, sun: [-38, 24], fog: 1 / 330, sky: { dusk: .15, haze: 2.6, cov: .56, cirrus: .5, seed: [1.7, .7] }, grade: { sh: [.86, 1.02, 1.0], hi: [1.06, 1.01, .90], c: 1.15, s: 1.10, h: .6 }, light: { s: '#ffe3bd', si: 4.6, hs: '#c4d4dc', hg: '#4a4a34', hi: .85, ex: 1.05 }, ridge: [1, .8, 0, .7],
    col: ['#5d6633', '#33431f', '#4f4a42', '#6d665a', '#6b5a43', '#5e5140', '#3d4429', '#e8f0f2'], tp: [0, .1, .55, .25], props: { conifer: 78, fern: 1, shrub: 90, grass: 1, rock: 16, rail: 1, sign: 0 } },
  canyon: { land: 'canyon', sea: [0, 0], road: [[84, 1 / 250, 2.6], [40, 1 / 113, .4], [9, 1 / 54, 1.2]], rise: [[9, 1 / 240, 0], [7, 1 / 101, 1.3], [2.4, 1 / 45, .2]], y0: 60, sun: [52, 27], fog: 1 / 1900, sky: { dusk: .45, haze: .8, cov: .54, cirrus: .6, seed: [1.3, .7] }, grade: { sh: [.84, .92, 1.10], hi: [1.07, 1.0, .90], c: 1.14, s: 1.12, h: .8 }, light: { s: '#ffe0b8', si: 6.4, hs: '#a9c4ea', hg: '#a5683f', hi: .62, ex: .92 }, ridge: [1, .55, 0, .3],
    col: ['#b98a55', '#a8794a', '#8f4528', '#c97a48', '#d2a06a', '#b0855a', '#b0764a', '#fff2e2'], tp: [0, 1, .10, 0], props: { joshua: 26, shrub: 46, grass: .35, rock: 30, boulder: 1, sign: .3 } },
  bay: { land: 'bay', sea: [1, 1], suspension: true, road: [[34, 1 / 420, 0], [12, 1 / 190, 1], [0, 1 / 60, 0]], rise: [[9, 1 / 300, .5], [3, 1 / 140, 1], [0, 1 / 60, 0]], y0: 52, sun: [-24, 14], fog: 1 / 900, sky: { dusk: .85, haze: 1.6, cov: .60, cirrus: .6, seed: [1.7, .7] }, grade: { sh: [.86, .88, 1.12], hi: [1.07, .98, .92], c: 1.15, s: 1.14, h: .9 }, light: { s: '#ffb27a', si: 5.8, hs: '#aeb0e0', hg: '#4e6470', hi: .8, ex: 1 }, ridge: [1, .7, 0, .2],
    col: ['#6f7a52', '#4b5a3a', '#6b6258', '#8d8172', '#b9a98a', '#8a8378', '#4d6470', '#f2f6fa'], tp: [0, .3, .3, 0], props: { lamp: 1, life: 1 } },
  city: { land: 'city', night: 1, sea: [0, 0], road: [[60, 1 / 300, 1], [34, 1 / 137, .2], [8, 1 / 61, 2]], rise: [[6, 1 / 280, 0], [4, 1 / 123, 1], [1.4, 1 / 57, 2]], y0: 30, sun: [27, 9], fog: 1 / 800, sky: { haze: 1.2, cov: .5, cirrus: .4 }, grade: { sh: [.86, .84, 1.12], hi: [1.06, .99, .92], c: 1.15, s: 1.12, h: 1 }, light: { s: '#ffb273', si: 5, hs: '#c9b6dc', hg: '#6b4a3c', hi: 1, ex: 1 }, ridge: [1, .8, 0, 1],
    col: ['#565a52', '#474d45', '#5a585e', '#6c6a70', '#6a6770', '#77757c', '#3c3a44', '#ffffff'], tp: [0, 0, .5, .6], props: { palm: .8, city: 1, shrub: 26, sign: 1, lamp: 1, mark: 0 } },
  snow: { land: 'snow', sea: [0, 0], snow: 1, road: [[92, 1 / 230, .2], [44, 1 / 104, 2.4], [11, 1 / 52, .6]], rise: [[17, 1 / 250, 1.4], [9, 1 / 111, .2], [2.4, 1 / 46, 1]], y0: 90, sun: [40, 19], fog: 1 / 1300, sky: { dusk: .35, haze: .9, cov: .55, cirrus: .8, seed: [2.6, 1.1] }, grade: { sh: [.84, .92, 1.10], hi: [1.05, 1.0, .95], c: 1.13, s: 1.08, h: .5 }, light: { s: '#ffe6cc', si: 5.2, hs: '#a8c4f2', hg: '#c8d2e4', hi: .85, ex: .84 }, ridge: [1, 1.25, .8, .3],
    col: ['#e8edf4', '#d6dfeb', '#4d4a4c', '#77716e', '#cfd8e4', '#b9c1cc', '#c9d2e0', '#f0f5ff'], tp: [1, .35, .34, 0], props: { conifer: 60, rock: 30, boulder: 1, rail: 1, pole: 1 } }
};
G.setTheme = id => {
  const t = G.theme = TH[id]; t.id = id; RX = t.road; RY = t.rise; RY0 = U.uRY0.value = t.y0; cache.clear();
  const a = t.sun[0] * Math.PI / 180, e = t.sun[1] * Math.PI / 180; G.sun.set(-Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
  U.uFogD.value = t.fog; U.uSea.value.set(...t.sea); U.uTP.value.set(...t.tp); U.uRidge.value.set(...t.ridge); U.uLampK.value = t.props.lamp ? 1 : 0; const c = new C(); t.col.forEach((h, i) => { c.set(h); U.uTC.value[i].set(c.r, c.g, c.b); }); G.setOrigin(0);
};

G.setTheme('coast');

// ───────── 可平铺噪声贴图（周期 256，对应原点平移无缝） ─────────
{
  const N = 256, tn = (x, y, P, seed) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const m = v => ((v % P) + P) % P; const a = h2(m(ix) + seed, m(iy)), b = h2(m(ix + 1) + seed, m(iy)), c = h2(m(ix) + seed, m(iy + 1)), d = h2(m(ix + 1) + seed, m(iy + 1)); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  const tf = (x, y, P, o, seed) => { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * tn(x / N * P, y / N * P, P, seed + i * 991); n += a; a *= .55; P *= 2; } return s / n; };
  const st = v => G.clamp((v - .5) * 1.7 + .5) * 255;
  const d = new Uint8Array(N * N * 4), H = new Float32Array(N * N);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    d[i * 4] = st(tf(x, y, 4, 5, 11)); d[i * 4 + 1] = st(tf(x, y, 8, 4, 501));
    d[i * 4 + 2] = h2(x + 7, y + 900) * 255; d[i * 4 + 3] = G.clamp(1.15 - Math.abs(2 * tf(x, y, 6, 4, 1501) - 1) * 3.4) * 255;
    const w = Math.PI * 2 / N;
    H[i] = tf(x, y, 9, 4, 2501) * 1.2 + .1 * Math.sin(w * (5 * x + 3 * y)) + .08 * Math.sin(w * (-4 * x + 9 * y)) + .05 * Math.sin(w * (13 * x + 6 * y));
  }
  const mk = (data) => { const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  U.tNoise.value = mk(d);
  const n = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const g = (a, b) => H[((b + N) % N) * N + ((a + N) % N)], i = (y * N + x) * 4;
    const dx = (g(x + 1, y) - g(x - 1, y)) * 7, dy = (g(x, y + 1) - g(x, y - 1)) * 7, l = 1 / Math.hypot(dx, dy, 1);
    n[i] = (-dx * l * .5 + .5) * 255; n[i + 1] = (-dy * l * .5 + .5) * 255; n[i + 2] = l * 255; n[i + 3] = G.clamp(H[y * N + x]) * 255;
  }
  U.tWaterN.value = mk(n);
}

// ───────── GLSL 公共片段 ─────────
G.glsl = `
uniform float uTime,uNight,uFlash,uRY0,uFogD,uPlayerV; uniform vec3 uRX[3],uRY[3],uSun,uPlayer; uniform sampler2D tNoise;
float roadX(float s){return uRX[0].x*sin(s*uRX[0].y+uRX[0].z)+uRX[1].x*sin(s*uRX[1].y+uRX[1].z)+uRX[2].x*sin(s*uRX[2].y+uRX[2].z);}
float roadY(float s){return uRY0+uRY[0].x*sin(s*uRY[0].y+uRY[0].z)+uRY[1].x*sin(s*uRY[1].y+uRY[1].z)+uRY[2].x*sin(s*uRY[2].y+uRY[2].z);}
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
uniform samplerCube tSkyD,tSkyN;uniform vec3 uTC[8],uSunC;uniform vec4 uTP,uRidge;uniform vec2 uSea;uniform float uLampK;
// 天空来自烘焙好的立方体贴图；l 为模糊级别；夜空 alpha 存云量，供闪电照亮
vec3 skyMap(vec3 d,float l){vec3 a=vec3(0.),b=vec3(0.);if(uNight<.998)a=textureLod(tSkyD,d,l).rgb;if(uNight>.002){vec4 n=textureLod(tSkyN,d,l);b=n.rgb+vec3(.50,.56,1.)*uFlash*(.05+1.15*n.a*n.a*n.a);}return mix(a,b,uNight);}
vec3 skyBase(vec3 d){return skyMap(d,3.);}
vec3 fogCol(vec3 d){return skyMap(normalize(vec3(d.x,.035,d.z)),4.5)*mix(uTC[7],vec3(1.),uNight);}
vec3 applyFog(vec3 c,vec3 wp){
  vec3 d=wp-cameraPosition;float L=length(d);d/=max(L,1e-3);
  float k=L*uFogD*mix(1.,1.05,uNight);float f=1.-exp(-pow(k,1.35));
  f*=mix(1.,.6,smoothstep(20.,190.,wp.y-uRY0));
  return mix(c,min(fogCol(d),vec3(2.4)),clamp(f,0.,1.));
}
vec3 lampCol(float i){float m=mod(i,4.);return m<.5?vec3(1.,.14,.72):m<1.5?vec3(.08,.70,1.):m<2.5?vec3(.46,.24,1.):vec3(1.,.52,.22);}
// 路灯是周期函数，任何材质都能解析地算出“无限盏灯”的照明
vec3 lampLight(vec3 wp,vec3 n){
  float i0=floor(-wp.z/60.+.5);vec3 sum=vec3(0.);
  for(int k=-1;k<=1;k++){float i=i0+float(k),s=i*60.;float side=mod(i,2.)<.5?1.:-1.;
    vec3 L=vec3(roadX(s)+side*4.6,roadY(s)+11.8,-s)-wp;float d2=dot(L,L);
    sum+=lampCol(i)*(max(dot(n,L*inversesqrt(d2)),0.)*.85+.15)/(1.+d2*.0085);}
  return sum*uNight*uLampK*1.85;
}
`;
// 凹凸：由高度场的屏幕导数扰动法线（世界/视空间通用）
G.glslBump = `vec3 bumpN(vec3 p,vec3 n,float h,float k){vec3 sx=dFdx(p),sy=dFdy(p);vec3 r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-k*g);}
float triN(vec3 p,vec3 n,float k){vec3 w=pow(abs(n),vec3(3.));w/=w.x+w.y+w.z;return texture2D(tNoise,p.yz*k).r*w.x+texture2D(tNoise,p.xz*k).r*w.y+texture2D(tNoise,p.xy*k).r*w.z;}
`;
G.glslHero = `
uniform sampler2D tHS;uniform mat4 uHSM,uSM;uniform float uSelf;
float heroShadow(vec3 p,vec3 n){if(uSelf<.5||uNight>.98)return 1.;vec4 c=uHSM*vec4(p+n*.010,1.);vec3 q=c.xyz/c.w;if(any(greaterThan(abs(q-.5),vec3(.495))))return 1.;
  float a=hash21(gl_FragCoord.xy)*6.2832,s=0.;for(int i=0;i<10;i++){float r=sqrt((float(i)+.5)/10.)*.0034,t=a+float(i)*2.39996;s+=step(q.z-.0016,texture2D(tHS,q.xy+r*vec2(cos(t),sin(t))).r);}return mix(s*.1,1.,uNight);}
// 机体周围环境的解析反射：路面标线、路肩、山坡、海面、灯带都会随飞行滑过漆面
vec3 heroEnv(vec3 wp,vec3 R,float rg){
  float lod=1.+rg*8.5;vec3 up=skyMap(normalize(vec3(R.x,max(R.y,.012+rg*.10),R.z)),lod);
  {vec3 c=normalize(cameraPosition-wp);float f=dot(normalize(vec3(R.x,.0,R.z)+1e-4),normalize(vec3(c.x,.0,c.z)+1e-4)),w=.05+rg*.5;up+=mix(vec3(2.9,2.45,2.05),vec3(.30,.38,.62),uNight)*smoothstep(.34-w,.34+w,R.y)*smoothstep(.74+w,.74-w,R.y)*smoothstep(-.15-w,.45+w,f);}
  float s0=-wp.z,az=atan(R.x,-R.z);float hn=texture2D(tNoise,vec2(az*.16+s0*.0011,.37)).r;float sideR=smoothstep(.05,.75,R.x),sideL=smoothstep(.05,.75,-R.x);
  float hill=(sideR*(1.-uSea.y)+sideL*(1.-uSea.x))*(.05+.30*hn)*uRidge.y;float hw=.012+rg*.35;
  vec3 gnd=uTC[6];vec3 E=uSunC*max(uSun.y,.12)*.34+skyMap(vec3(0.,1.,0.),7.)*1.05;vec3 hc=gnd*(E+uSunC*.10)*(.6+.8*hn);hc=mix(hc,fogCol(R),.35);hc=mix(hc,uNight*vec3(.03,.028,.05),uNight*.8);
  up=mix(up,hc,smoothstep(hill+hw,hill-hw,R.y)*step(.001,hill));
  if(uNight>.01&&R.y>.02){float H=roadY(s0)+11.6-wp.y;float t=H/R.y;vec2 q=wp.xz+R.xz*t;float li=floor(-q.y/60.+.5),sd=mod(li,2.)<.5?1.:-1.;float ds=-q.y-li*60.,u=q.x-roadX(-q.y);float w=.16+rg*t*.9+t*.004;
    up+=lampCol(li)*uLampK*uNight*9.*exp(-ds*ds/(w*w))*smoothstep(1.6+w,1.6-w,abs(u*sd-3.1))*min(1.,.5/w)*exp(-t*.006);}
  float k=smoothstep(.02+rg*.28,-.02-rg*.28,R.y);if(k<.002)return up;
  float ry=min(R.y,-.012),t=max(wp.y-roadY(s0),.3)/-ry;t=min(t,500.);vec2 q=wp.xz+R.xz*t;float t2=max(wp.y-roadY(-q.y),.3)/-ry;t=min(mix(t,t2,smoothstep(160.,20.,t)),500.);q=wp.xz+R.xz*t;
  float u=q.x-roadX(-q.y),au=abs(u),w=.015+rg*t*.75+t*.006;vec4 n=textureLod(tNoise,q*.011,clamp(log2(w*20.),0.,7.));
  vec3 asp=vec3(.066,.068,.074)*(.75+.5*n.r);float ln=smoothstep(.06+w,.06-w,abs(au-5.85))*.8*min(1.,.07/w+.12),yl=smoothstep(.17+w,.17-w,au)*min(1.,.17/w+.10);
  asp=mix(asp,vec3(.62),ln);asp=mix(asp,vec3(.62,.36,.05),yl);
  float sea=u<0.?uSea.x:uSea.y;vec3 side=mix(uTC[5],gnd,smoothstep(7.,14.,au))*(.6+.8*n.g);vec3 g=mix(asp,side,smoothstep(6.6-w,6.6+w,au))*E*.318*3.;
  vec3 w2=skyMap(normalize(vec3(R.x,abs(R.y)+.06,R.z)),lod+1.5)*(.10+.6*pow(1.-min(abs(R.y),1.),4.))+vec3(.004,.02,.03);g=mix(g,w2,sea*smoothstep(12.-w,34.+w,au)*(1.-uNight*.4));
  vec2 cd=q-uPlayer.xz;g*=1.-.62*exp(-dot(cd,cd)*.16);
  if(uNight>.01){vec3 L=lampLight(vec3(q.x,wp.y-1.,q.y),vec3(0.,1.,0.));vec3 wet=L*(.05+.30*n.r)+skyMap(normalize(vec3(R.x,-R.y,R.z)),5.)*.35+vec3(.5)*ln*.05;g=mix(g,wet,uNight);}
  g=mix(g,fogCol(R),1.-exp(-pow(t*uFogD*1.2,1.35)));return mix(up,g,k);
}
vec3 getIBLIrradiance(const in vec3 normal){vec3 n=inverseTransformDirection(normal,viewMatrix);vec3 e=textureCubeUV(envMap,n,1.).rgb*PI*envMapIntensity;vec3 kd=normalize(cameraPosition-vWP+vec3(0.,2.2,0.));e+=mix(vec3(2.1,1.95,1.75),vec3(.20,.21,.30),uNight)*pow(max(dot(n,kd)*.6+.4,0.),1.5);
  float h=max(uPlayer.y-roadY(-uPlayer.z),1.);return e*mix(1.,.55+.45*smoothstep(1.,5.,h),max(-n.y,0.));}
vec3 getIBLRadiance(const in vec3 viewDir,const in vec3 normal,const in float roughness){vec3 r=reflect(-viewDir,normal);r=inverseTransformDirection(normalize(mix(r,normal,roughness*roughness)),viewMatrix);return heroEnv(vWP,r,roughness)*envMapIntensity;}
#ifdef USE_ANISOTROPY
vec3 getIBLAnisotropyRadiance(const in vec3 v,const in vec3 n,const in float r,const in vec3 b,const in float a){return getIBLRadiance(v,n,r);}
#endif
`;
G.HU = { tHS: { value: null }, uHSM: { value: new THREE.Matrix4() }, uSM: { value: new THREE.Matrix4() } };
G.VWP = `{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vWP=(modelMatrix*q).xyz;}`;

/* 给内置材质打补丁：天空色雾 + 解析路灯 + 自定义片段。
   o.vPars/o.vBegin 顶点；o.pars 片元声明；o.color 改 diffuseColor；o.rough 改粗糙度；o.normal 改 normal；o.emis 加自发光；o.lamp 灯光强度 */
G.patch = (mat, o = {}) => {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, o.uniforms || {});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + G.glsl + (o.vPars || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vBegin || ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\n' + G.VWP);
    let f = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + G.glsl + (o.pars || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.color || ''))
      .replace('#include <fog_fragment>', '')
      .replace('#include <dithering_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);' + (o.hero || o.mask != null ? `gl_FragColor.a=${(o.mask ?? 0).toFixed(2)};` : ''));
    if (o.hero) { // 机体专用：解析环境反射、高精度自阴影、逐顶点环境遮蔽；alpha 写入运动模糊遮罩
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;vAO=aAO;vM=aM;vCU=uv;').replace('varying vec3 vWP;\n', 'varying vec3 vWP;\nattribute float aAO;attribute vec3 aM;varying vec3 vOP,vM;varying float vAO;varying vec2 vCU;\n');
      Object.assign(sh.uniforms, G.HU, { uSelf: { value: o.self ? 1 : 0 } });
      f = f.replace('varying vec3 vWP;\n', 'varying vec3 vWP;\nvarying vec3 vOP,vM;varying float vAO;varying vec2 vCU;\n')
        .replace('#include <envmap_physical_pars_fragment>', G.glslHero)
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/vDirectionalShadowCoord\[ i \] \) : 1\.0;/, 'uSM*vec4(vWP+uSun*3.4,1.)):1.0;directLight.color*=heroShadow(vWP,inverseTransformDirection(geometryNormal,viewMatrix));'))
        .replace('#include <aomap_fragment>', '{float ao=clamp(vAO,0.,1.);reflectedLight.indirectDiffuse*=ao;float so=clamp(pow(max(dot(geometryNormal,geometryViewDir),0.)+ao,exp2(-12.*material.roughness-1.))-1.+ao,0.,1.);reflectedLight.indirectSpecular*=so;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=so;\n#endif\n}');
    }
    if (mat.isMeshStandardMaterial) {
      f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.rough || '')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (o.metal || ''))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.normal || ''))
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 wn=inverseTransformDirection(normal,viewMatrix);
  totalEmissiveRadiance+=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.34))),.5)*lampLight(vWP,wn)*${(o.lamp ?? 1).toFixed(2)};
  ${o.emis || ''} }`);
    }
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => (o.hero ? `H${o.mask ?? 0}${o.self ? 1 : 0}` : '') + (o.key || '') + (o.key ? '' : JSON.stringify([o.vPars, o.vBegin, o.pars, o.color, o.rough, o.metal, o.normal, o.emis, o.lamp]));
  mat.fog = false;
  return mat;
};

// ───────── 几何工具 ─────────
const Geo = G.Geo = {};
Geo.merge = (list) => { // 合并成单个非索引几何（position/normal/uv/color）
  let n = 0; const L = list.map(g => g.index ? g.toNonIndexed() : g); L.forEach(g => n += g.attributes.position.count);
  const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3).fill(1); let o = 0;
  for (const g of L) {
    const a = g.attributes; p.set(a.position.array.subarray(0, a.position.count * 3), o * 3);
    if (!a.normal) g.computeVertexNormals(); nn.set(g.attributes.normal.array, o * 3);
    if (a.uv) uv.set(a.uv.array, o * 2); if (a.color) col.set(a.color.array, o * 3); o += a.position.count;
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); r.setAttribute('color', new THREE.BufferAttribute(col, 3)); return r;
};
Geo.tint = (g, hex) => { if (g.index) g = g.toNonIndexed(); const c = new C(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
Geo.tube = (a, b, r, seg = 7, r2 = r) => { // 两点间圆管
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
  const g = new THREE.CylinderGeometry(r2, r, L, seg, 1, true); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); g.translate(...a); return g;
};
Geo.path = (pts, r, seg = 7) => { const L = []; for (let i = 0; i < pts.length - 1; i++) L.push(Geo.tube(pts[i], pts[i + 1], r, seg)); for (const p of pts) L.push(new THREE.IcosahedronGeometry(r * 1.02, 1).translate(...p)); return Geo.merge(L); };
Geo.box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
Geo.crease = (g, deg = 32) => { // 按折角平滑法线
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position.array, n = p.length / 3, fn = new Float32Array(p.length), map = new Map(), c = Math.cos(deg * Math.PI / 180);
  const a = new V3(), b = new V3(), d = new V3();
  for (let i = 0; i < n; i += 3) { a.fromArray(p, i * 3); b.fromArray(p, i * 3 + 3); d.fromArray(p, i * 3 + 6); b.sub(a); d.sub(a); b.cross(d); const ar = b.length() || 1e-9; for (let k = 0; k < 3; k++) { fn.set([b.x, b.y, b.z], (i + k) * 3); const q = (i + k) * 3, key = Math.round(p[q] * 2e3) + '_' + Math.round(p[q + 1] * 2e3) + '_' + Math.round(p[q + 2] * 2e3); (map.get(key) || map.set(key, []).get(key)).push(i + k); } }
  const out = new Float32Array(p.length);
  for (const ids of map.values()) for (const i of ids) {
    a.fromArray(fn, i * 3); const la = a.length() || 1e-9; let x = 0, y = 0, z = 0;
    for (const j of ids) { b.fromArray(fn, j * 3); if (a.dot(b) >= c * la * (b.length() || 1e-9)) { x += b.x; y += b.y; z += b.z; } }
    const l = Math.hypot(x, y, z) || 1; out.set([x / l, y / l, z / l], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
};
Geo.loft = (secs, { closed = false, caps = false, uv = null, deg = 32 } = {}) => { // 截面放样
  const p = [], n = secs[0].length, m = closed ? n : n - 1, tri = (a, b, c) => p.push(...a, ...b, ...c);
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % n, a = secs[i][j], b = secs[i][k], c = secs[i + 1][j], d = secs[i + 1][k]; tri(a, c, b); tri(b, c, d); }
  if (caps) for (const [S, f] of [[secs[0], 1], [secs[secs.length - 1], 0]]) { const c = [0, 1, 2].map(q => S.reduce((t, v) => t + v[q], 0) / n); for (let j = 0; j < m; j++) { const k = (j + 1) % n; f ? tri(c, S[j], S[k]) : tri(c, S[k], S[j]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  const t = new Float32Array(p.length / 3 * 2); if (uv) for (let i = 0; i < p.length / 3; i++) { const r = uv(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); t[i * 2] = r[0]; t[i * 2 + 1] = r[1]; }
  g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); return Geo.crease(g, deg);
};
G.canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ───────── 酷飞标准 Logo（取自 VI 手册矢量） ─────────
const LOGO = [
  ['w', 'M462.5 75.1L467.6 63.2 476.7 63.2 494.7 19.6 507.6 19.6 487.9 66.9 476.5 75.1Z'], ['w', 'M478.2 19.5L483.7 36.9 476.5 53.6 466.4 19.5Z'],
  ['w', 'M459.2 5.5L445.8 5.5 426.4 54.2 431.1 61.2 445.1 61.2 450.7 49.4 441.2 49.4Z'], ['o', 'M422.6 28.4L393.9 28.4 403.3 5.5 390.5 5.5 367.6 61.2 380.5 61.2 389.1 40.2 417.5 40.2Z'],
  ['o', 'M406.8 5.5L436.5 5.5 431.5 17.3 401.8 17.3Z'], ['w', 'M367.5 5.5L354.1 5.5 334.7 54.2 339.3 61.2 353.3 61.2 358.9 49.4 349.4 49.4Z'],
  ['w', 'M315.1 19.3L305.6 19.3 292.7 28.6 284.4 51.7 291 61.2 313.5 61.2 326.7 51.7 335.4 28.6 328.8 19.3 318.6 19.3 314.1 31.5 322.2 31.5 315.4 49.6 297 49.6 303.6 31.5 310.6 31.5Z'],
  ['w', 'M263.1 19.3L253.5 19.3 240.7 28.6 232.4 51.7 239 61.2 261.5 61.2 274.7 51.7 283.4 28.6 276.8 19.3 266.5 19.3 262.1 31.5 270.2 31.5 263.4 49.6 245 49.6 251.6 31.5 258.6 31.5Z'],
  ['w', 'M211.8 5.5L241.5 5.5 236.5 17.3 206.8 17.3Z'], ['w', 'M190.5 49.4L208.5 5.5 201.2 5.5 193.4 10 175.7 54.2 180.4 61.2 218.2 61.2 223.9 49.4Z'],
  ['w', 'M64.3 14.4L48.1 14.4 39.1 .8 55.4 .8Z'], ['w', 'M148.6 15L73.2 15 65.6 .8 162.8 .8C162.8 8.7 156.4 15 148.6 15Z'],
  ['o', 'M117.1 36.6L60.3 36.6 51.7 22.3 131.4 22.3C131.4 30.2 125 36.6 117.1 36.6Z'], ['o', 'M89 44.2L104.9 44.2 85.3 79.8 60.3 36.6 76.6 36.6 85.3 51.1Z']];
G.logo = (ctx, x, y, w, { ink = '#fff', accent = '#FF5A00', word = false } = {}) => { // word: 只画字标
  const L = word ? LOGO.slice(0, 10) : LOGO, x0 = word ? 175 : 39, W = 508 - x0, k = w / W;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x0, word ? -5 : 0);
  for (const [c, d] of L) { ctx.fillStyle = c === 'w' ? ink : accent; ctx.fill(new Path2D(d)); } ctx.restore(); return k * (word ? 70 : 80);
};
G.mark = (ctx, x, y, w) => { const s = document.getElementById('dst'), [x0, y0, W, H] = s.getAttribute('viewBox').split(' ').map(Number), k = w / W; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x0, -y0); for (const p of s.children) { ctx.fillStyle = p.getAttribute('fill'); ctx.fill(new Path2D(p.getAttribute('d')), 'evenodd'); } ctx.restore(); return k * H; }; // Dream ST 产品标志（取自 VI 第 16 页），只等比缩放
})();
