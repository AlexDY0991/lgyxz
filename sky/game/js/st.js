/* st.js — Dream ST 机体几何：外壳、弯管笼架、折叠碳纤维臂、动力舱、座舱、飞行员。
   尺寸取自官方三视图，细节参照真机图。书写坐标 (x 右, y 上, z 向前)，输出时翻成机头朝 -Z。 */
(() => {
'use strict';
const { Geo } = G, V3 = THREE.Vector3, m = z => -z, v = (x, y, z) => [x, y, -z];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// 折线圆角：每个内角换成 k 段弧，点数恒定，可直接用于放样
const round = (P, r, k, closed = false) => {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(P[i]); continue; }
    const p = P[i], a = P[(i - 1 + n) % n], b = P[(i + 1) % n], R = Array.isArray(r) ? r[i] : r, A = mix3(p, a, Math.min(.48, R / (dist(a, p) || 1))), B = mix3(p, b, Math.min(.48, R / (dist(b, p) || 1)));
    for (let j = 0; j <= k; j++) { const t = j / k; out.push(mix3(mix3(A, p, t), mix3(p, B, t), t)); }
  }
  return out;
};
const rows = (secs, r, k) => { // 沿长度方向的圆角
  const n = secs[0].length, cols = Array.from({ length: n }, (_, j) => secs.map(s => s[j])), L = cols.map(c => round(c, r, k)); return L[0].map((_, i) => L.map(c => c[i]));
};
const dense = (secs, step) => { const out = [secs[0]]; for (let i = 1; i < secs.length; i++) { const a = secs[i - 1], b = secs[i], n = Math.max(1, Math.round(dist(a[a.length >> 1], b[b.length >> 1]) / step)); for (let j = 1; j <= n; j++) out.push(a.map((p, q) => mix3(p, b[q], j / n))); } return out; };
const outward = (g, cen) => { // 保证面朝外（AO 与阴影需要）
  const p = g.attributes.position.array, n = g.attributes.normal.array; let s = 0;
  for (let i = 0; i < p.length; i += 3) { const c = cen(p[i], p[i + 1], p[i + 2]); s += n[i] * (p[i] - c[0]) + n[i + 1] * (p[i + 1] - c[1]) + n[i + 2] * (p[i + 2] - c[2]); }
  if (s < 0) { for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { let t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; t = n[i + 3 + k]; n[i + 3 + k] = n[i + 6 + k]; n[i + 6 + k] = t; } for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
  return g;
};
const shell = (secs, { corner = .012, k = 3, long = .03, lk = 3, closed = true, caps = true, step = .05, cen, deg = 34 } = {}) => {
  let S = secs.map(s => round(s, corner, k, closed)); if (S.length > 2) S = rows(S, long, lk); S = dense(S, step); const g = Geo.loft(S, { closed, caps, deg });
  return outward(g, cen || ((x, y, z) => { let bi = 0, bd = 1e9; S.forEach((s, i) => { const d = Math.abs(s[0][2] - z); if (d < bd) { bd = d; bi = i; } }); const s = S[bi]; let cx = 0, cy = 0; for (const q of s) { cx += q[0]; cy += q[1]; } return [cx / s.length, cy / s.length, z]; }));
};
// 扫掠圆管：平行移动标架；r 可以是数组；uv = (长度, 周长)
const sweep = (pts, r, seg, { fil = 0, k = 5, step = 0, smooth = false, cap = false, sy = 1 } = {}) => {
  let P = pts, Rr = Array.isArray(r) ? r : null;
  if (smooth) { const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'centripetal'), n = (pts.length - 1) * smooth; P = []; const q = []; for (let i = 0; i <= n; i++) { P.push(c.getPoint(i / n).toArray()); if (Rr) { const f = i / smooth, a = Math.min(Math.floor(f), pts.length - 2), t = f - a, e = t * t * (3 - 2 * t); q.push(Rr[a] + (Rr[a + 1] - Rr[a]) * e); } } if (Rr) Rr = q; }
  else if (fil) P = round(pts, fil, k);
  if (step && !Rr) { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const n = Math.max(1, Math.round(dist(P[i - 1], P[i]) / step)); for (let j = 1; j <= n; j++) o.push(mix3(P[i - 1], P[i], j / n)); } P = o; }
  const n = P.length, pos = [], nor = [], uv = [], T = [], t = new V3(), N = new V3(), B = new V3(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; T.push(new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); }
  N.set(0, 1, 0); if (Math.abs(T[0].y) > .9) N.set(1, 0, 0); N.addScaledVector(T[0], -N.dot(T[0])).normalize(); const ring = []; let L = 0;
  for (let i = 0; i < n; i++) { if (i) { q.setFromUnitVectors(T[i - 1], T[i]); N.applyQuaternion(q); L += dist(P[i - 1], P[i]); } B.crossVectors(T[i], N); const R = Rr ? Rr[i] : r, row = []; for (let j = 0; j <= seg; j++) { const a = j / seg * 6.283185, c = Math.cos(a), s = Math.sin(a) * sy, x = N.x * c + B.x * s, y = N.y * c + B.y * s, z = N.z * c + B.z * s; const nl = Math.hypot(N.x * c + B.x * s / sy / sy, N.y * c + B.y * s / sy / sy, N.z * c + B.z * s / sy / sy); row.push([P[i][0] + x * R, P[i][1] + y * R, P[i][2] + z * R, (N.x * c + B.x * s / sy / sy) / nl, (N.y * c + B.y * s / sy / sy) / nl, (N.z * c + B.z * s / sy / sy) / nl, L, a * R]); } ring.push(row); }
  const put = a => { pos.push(a[0], a[1], a[2]); nor.push(a[3], a[4], a[5]); uv.push(a[6], a[7]); };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = ring[i][j], b = ring[i][j + 1], c = ring[i + 1][j], d = ring[i + 1][j + 1]; put(a); put(b); put(c); put(b); put(d); put(c); }
  if (cap) for (const [i, s] of [[0, -1], [n - 1, 1]]) for (let j = 0; j < seg; j++) { const f = w => { pos.push(w[0], w[1], w[2]); nor.push(T[i].x * s, T[i].y * s, T[i].z * s); uv.push(0, 0); }, c = P[i], a = ring[i][j], b = ring[i][j + 1]; f(c); if (s > 0) { f(a); f(b); } else { f(b); f(a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
};
const lathe = (prof, seg, deg = 40) => outward(Geo.crease(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg), deg), (x, y, z) => [0, y, 0]);
const rbox = (w, h, d, r, x = 0, y = 0, z = 0, k = 2, rx = 0) => { // 圆角盒
  r = Math.min(r, w / 2, h / 2, d / 2); const n = 2 * k + 1, g = new THREE.BoxGeometry(n, n, n, n, n, n), p = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], o = [0, 0, 0], q = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { let l = 0; for (let a = 0; a < 3; a++) { const c = Math.round(p.array[i * 3 + a] + n / 2), e = H[a], u = c <= k ? -e + r * c / k : e - r * (n - c) / k, inn = G.clamp(u, -e + r, e - r); q[a] = inn; o[a] = u - inn; l += o[a] * o[a]; } l = Math.sqrt(l) || 1; for (let a = 0; a < 3; a++) { p.array[i * 3 + a] = q[a] + o[a] / l * r; N.array[i * 3 + a] = o[a] / l; } }
  if (rx) g.rotateX(rx); return g.translate(x, y, -z);
};
// 平板件：poly 为 [u,v]，to(u,v,t) 映射到模型空间，t∈[0,1] 为厚度
const plate = (poly, holes, th, to, bev = .0015) => {
  const S = new THREE.Shape(poly.map(p => new THREE.Vector2(...p))); for (const h of holes) S.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
  const g = new THREE.ExtrudeGeometry(S, { depth: th, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 1, curveSegments: 1 }), p = g.attributes.position; g.deleteAttribute('normal');
  for (let i = 0; i < p.count; i++) { const q = to(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...q); } return Geo.crease(g, 20);
};
const hex = (cx, cy, r, a0 = 0) => Array.from({ length: 6 }, (_, i) => [cx + r * Math.cos(a0 + i * 1.0472), cy + r * Math.sin(a0 + i * 1.0472)]);
const mirror = g => { const c = g.index ? g.toNonIndexed() : g.clone(), p = c.attributes.position.array, n = c.attributes.normal.array, u = c.attributes.uv && c.attributes.uv.array; for (let i = 0; i < p.length; i += 3) { p[i] *= -1; n[i] *= -1; } for (let i = 0; i < p.length / 3; i += 3) { for (let k = 0; k < 3; k++) { let a = (i + 1) * 3 + k, b = (i + 2) * 3 + k, t = p[a]; p[a] = p[b]; p[b] = t; t = n[a]; n[a] = n[b]; n[b] = t; } if (u) for (let k = 0; k < 2; k++) { const a = (i + 1) * 2 + k, b = (i + 2) * 2 + k, t = u[a]; u[a] = u[b]; u[b] = t; } } return c; };
const quad = (a, b, c, d, uv = [0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };

/* 合并并写入材质信息：color、aM = (类型, 粗糙度, 金属度) */
const pack = list => { // [[geo, hex, type, rough, metal]]
  const L = list.map(([g]) => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.normal) g.computeVertexNormals(); return g; }), r = Geo.merge(L), n = r.attributes.position.count, M = new Float32Array(n * 3), C = r.attributes.color.array; let o = 0; const c = new THREE.Color();
  L.forEach((g, i) => { const [, h, t, ro = .5, me = 0] = list[i]; c.set(h); for (let k = 0; k < g.attributes.position.count; k++, o++) { M[o * 3] = t; M[o * 3 + 1] = ro; M[o * 3 + 2] = me; C[o * 3] = c.r; C[o * 3 + 1] = c.g; C[o * 3 + 2] = c.b; } });
  r.setAttribute('aM', new THREE.BufferAttribute(M, 3)); return r;
};

// 类型：0 粉末喷涂钢管 1 阳极氧化铝 2 橡胶 3 织物 4 皮革 5 裸钢 6 注塑件 ｜ 漆面：1 主色 2 白 3 石墨 4 头盔
const FR = ['#17181a', 0, .46, .15], AL = ['#121315', 1, .42, .72], RB = ['#101011', 2, .86, 0], ST = ['#b9bcc2', 5, .28, 1], PL = ['#1b1c1f', 6, .55, 0];

G.buildST = hi => {
  const s8 = hi ? 14 : 7, st = hi ? .085 : 0, paint = [], solid = [], carbon = [], pil = [], hel = [];
  const both = (L, g, ...a) => { L.push([g, ...a], [mirror(g), ...a]); };
  const tube = (pts, r = .0165, o = {}, a = FR) => { const P = pts.map(p => v(...p)), mid = pts.every(p => Math.abs(p[0]) < 1e-3), self = pts.some(p => p[0] > 1e-3) && pts.some(p => p[0] < -1e-3); const g = sweep(P, r, o.seg || s8, { fil: o.fil ?? (pts.length > 2 ? .07 : 0), k: hi ? 6 : 2, step: st, cap: o.cap }); mid || self ? solid.push([g, ...a]) : both(solid, g, ...a); };
  const bolt = (x, y, z, nx, ny, nz, r = .0052, two = true) => { if (!hi) return; const g = lathe([[0, .0045], [r * .42, .0045], [r * .45, .0022], [r * .5, .0022], [r * .55, .0052], [r * .9, .0048], [r, .0034], [r, 0]], 8, 30); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(nx, ny, -nz).normalize())).translate(x, y, -z); two ? both(solid, g, ...ST) : solid.push([g, ...ST]); };

  // ── 外壳 ──
  const up = (hw, ht, yt, ym, z) => [v(-hw, ym, z), v(-hw, ym + .014, z), v(-ht, yt, z), v(0, yt + .004, z), v(ht, yt, z), v(hw, ym + .014, z), v(hw, ym, z), v(0, ym, z)];
  const lo = (hw, hb, yb, ym, z) => [v(hw, ym, z), v(hw * .985, ym - .03 * Math.min(1, (ym - yb) / .06), z), v(hb, yb, z), v(0, yb - .005, z), v(-hb, yb, z), v(-hw * .985, ym - .03 * Math.min(1, (ym - yb) / .06), z), v(-hw, ym, z), v(0, ym, z)];
  const kc = hi ? 4 : 1, o1 = { corner: [.004, .02, .045, .02, .045, .02, .004, .001], k: kc, long: .045, lk: hi ? 4 : 1, step: hi ? .045 : .3 }, o2 = { ...o1, corner: [.004, .014, .035, .02, .035, .014, .004, .001] };
  paint.push([shell([up(.150, .128, .010, 0, 1.364), up(.186, .150, .022, 0, 1.345), up(.216, .166, .062, .001, 1.262), up(.240, .165, .134, .003, 1.12), up(.246, .164, .142, .005, 1.05), up(.247, .168, .124, .006, 1.0), up(.247, .172, .112, .007, .957)], o1), '#fff', 1]);
  paint.push([shell([lo(.150, .128, -.010, -.004, 1.36), lo(.186, .148, -.032, -.004, 1.335), lo(.216, .164, -.085, -.003, 1.235), lo(.240, .175, -.142, -.002, 1.10), lo(.246, .178, -.128, 0, 1.0), lo(.246, .178, -.098, .001, .957)], o2), '#fff', 3]);
  paint.push([shell([up(.236, .172, .118, .006, -.985), up(.235, .170, .148, .006, -1.06), up(.226, .160, .118, .004, -1.14), up(.206, .150, .056, .002, -1.29), up(.186, .140, .024, 0, -1.345), up(.160, .128, .010, 0, -1.364)], o1), '#fff', 1]);
  paint.push([shell([lo(.235, .172, -.06, .002, -.985), lo(.230, .168, -.122, .001, -1.08), lo(.212, .155, -.066, -.002, -1.26), lo(.184, .142, -.022, -.004, -1.342), lo(.160, .128, -.010, -.004, -1.36)], o2), '#fff', 3]);
  const w1 = { corner: [.003, .016, .022, .008, .003], k: kc, long: .05, lk: hi ? 4 : 1, step: hi ? .045 : .3 };
  const sp = (o, i, yt, ym, z) => [v(o, ym, z), v(o, ym + .014, z), v(o * .70 + i * .30, yt, z), v(i, yt + .002, z), v(i, ym, z)];
  both(paint, shell([sp(.247, .196, .112, .008, .952), sp(.249, .196, .104, .006, .75), sp(.262, .204, .098, .004, .60), sp(.312, .262, .084, .002, .47), sp(.374, .345, .030, .001, .392), sp(.388, .374, .010, 0, .372)], w1), '#fff', 1);   // 前翼板
  both(paint, shell([sp(.246, .20, .150, .006, -.552), sp(.244, .20, .156, .006, -.665), sp(.240, .20, .114, .006, -.735), sp(.236, .20, .120, .006, -.981)], w1), '#fff', 1);                                                                          // 后翼板
  const sl = (o, i, yb, ym, z) => [v(o, ym, z), v(o * .995, ym - .012, z), v(o * .80 + i * .20, yb, z), v(i, yb, z), v(i, ym, z)];
  both(paint, shell([sl(.246, .20, -.080, .003, .952), sl(.248, .20, -.090, .001, .75), sl(.258, .204, -.086, 0, .60), sl(.300, .255, -.040, -.001, .47), sl(.330, .30, -.012, -.002, .43)], w1), '#fff', 2);   // 白色饰带
  both(paint, shell([sl(.232, .19, -.118, -.084, .90), sl(.232, .19, -.172, -.088, .76), sl(.234, .19, -.176, -.086, .70), sl(.244, .20, -.100, -.072, .58)], w1), '#fff', 3);
  both(paint, shell([sl(.245, .20, -.022, .003, -.552), sl(.243, .20, -.046, .003, -.70), sl(.236, .20, -.062, .003, -.981)], w1), '#fff', 3);
  if (hi) for (const [x, y, z, nx, ny, nz] of [[.232, .034, 1.18, .8, .6, 0], [.243, .038, 1.03, .8, .6, 0], [.244, .028, .90, .85, .5, 0], [.250, .028, .66, .85, .5, 0], [.300, .030, .50, .8, .5, -.2], [.241, .034, -.62, .85, .5, 0], [.236, .034, -.90, .85, .5, 0], [.226, .034, -1.12, .8, .6, 0], [.238, -.06, 1.06, 1, -.4, 0], [.226, -.05, -1.10, 1, -.4, 0], [.248, -.03, .86, 1, 0, 0], [.252, -.03, .64, 1, 0, 0]]) bolt(x, y, z, nx, ny, nz, .0056);

  // ── 笼架（弯管） ──
  tube([[.2, .10, 1.045], [.2, .418, .505], [.2, .452, .41], [.2, .583, -.525], [.2, .553, -.60], [.2, .11, -1.05]], .0195, { fil: .085 });
  tube([[.2, .43, .47], [.2, .09, .60]], .0155); tube([[.2, .575, -.565], [.2, -.01, -.583]], .0185); tube([[.2, .32, -.84], [.2, .13, -.68]], .0135);
  tube([[.2, 0, 1.06], [.2, 0, .5], [.385, 0, .29], [.385, 0, -.27], [.2, 0, -.56], [.2, 0, -1.07]], .0185, { fil: .06 });
  tube([[.2, -.02, 1.04], [.236, -.478, .585], [.24, -.525, .50], [.24, -.525, -.48], [.236, -.478, -.565], [.2, -.02, -1.06]], .0195, { fil: .07 });
  tube([[.382, -.01, .345], [.243, -.505, -.115]], .0145); tube([[.243, -.505, -.145], [.382, -.01, -.325]], .0145);
  tube([[.2, -.08, .64], [.226, -.30, .80]], .013); tube([[.2, -.01, -.56], [.228, -.31, -.77]], .0145); tube([[.2, -.01, .49], [.226, -.33, .735]], .0145); tube([[.228, -.31, -.77], [.24, -.515, -.42]], .013); tube([[.226, -.33, .735], [.24, -.515, .43]], .013);
  for (const [y, z, x, r = .0155] of [[.428, .475, .2], [.58, -.552, .2, .0185], [.318, -.842, .2], [.105, 1.03, .2], [-.525, .485, .24, .0185], [-.525, -.13, .24], [-.525, -.465, .24, .0185], [0, .60, .2], [0, -.57, .2], [-.31, .795, .226], [-.31, -.79, .226], [0, .985, .2], [0, -1.03, .2]]) tube([[-x, y, z], [x, y, z]], r);
  tube([[-.2, .57, -.57], [.2, .33, -.83]], .0125); tube([[.24, -.525, .49], [-.24, -.525, -.12]], .0125); tube([[-.24, -.525, -.14], [.24, -.525, -.46]], .0125);
  for (const z of [.44, -.42]) for (const dz of hi ? [-.026, 0, .026] : [0]) both(solid, lathe([[.0195, -.0095], [.0275, -.0095], [.030, -.007], [.030, .007], [.0275, .0095], [.0195, .0095]], hi ? 18 : 8).rotateX(Math.PI / 2).translate(.24, -.527, m(z + dz)), ...RB); // 橡胶脚箍

  // ── 机臂、折叠关节、动力舱 ──
  const led = []; const cyl = (r, h, x, y, z, a, ax = 'y', seg = hi ? 28 : 12, ch = .004) => { const g = lathe([[0, -h / 2], [r - ch, -h / 2], [r, -h / 2 + ch], [r, h / 2 - ch], [r - ch, h / 2], [0, h / 2]], seg); if (ax === 'x') g.rotateZ(Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); return [g.translate(x, y, m(z)), ...a]; };
  const two = ([g, ...a]) => both(solid, g, ...a);
  for (const z of [.985, -1.03]) {
    const y = -.045, F = z > 0 ? 1 : -1;
    both(carbon, sweep([v(.19, y, z), v(.455, y, z)], .0300, hi ? 24 : 10, { step: st }), '#fff', 0); both(carbon, sweep([v(.60, y, z), v(1.18, y, z)], .0300, hi ? 24 : 10, { step: st }), '#fff', 0);
    // 折叠关节：两只抱箍 + 铰链块 + 压板 + 螺栓
    two(cyl(.0370, .070, .462, y, z, AL, 'x')); two(cyl(.0370, .080, .606, y, z, AL, 'x')); two([rbox(.108, .070, .082, .010, .533, y, z, hi ? 2 : 1), ...AL]); two([rbox(.044, .094, .050, .006, .515, y, z, 1), ...AL]); two([rbox(.030, .086, .094, .006, .556, y, z, 1), ...AL]);
    if (hi) { two([rbox(.092, .012, .056, .004, .533, y + .041, z, 1), ...AL]); two([rbox(.092, .012, .056, .004, .533, y - .041, z, 1), ...AL]); two(cyl(.0085, .104, .533, y, z + F * .043, ST, 'y', 14, .002)); for (const x of [.445, .478, .592, .622]) for (const dz of [-.018, .018]) bolt(x, y + .0365, z + dz, 0, 1, 0, .0055); for (const x of [.497, .569]) for (const dz of [-.02, .02]) { bolt(x, y + .047, z + dz, 0, 1, 0, .006); bolt(x, y - .047, z + dz, 0, -1, 0, .006); } }
    // 电调舱：散热鳍片 + 端盖
    two([rbox(.112, .102, .118, .012, 1.290, y, z, hi ? 2 : 1), ...AL]); two(cyl(.0375, .05, 1.165, y, z, AL, 'x'));
    if (hi) for (let i = 0; i < 7; i++) two([rbox(.0055, .116 - Math.abs(i - 3) * .002, .134, .002, 1.196 + i * .0135, y, z, 1), ...AL]);
    two([rbox(.030, .118, .132, .014, 1.312, y, z, hi ? 2 : 1), ...AL]);
    if (hi) { two([rbox(.016, .080, .094, .010, 1.352, y, z, 2), ...AL]); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { two(cyl(.013, .026, 1.340, y + a * .045, z + b * .052, AL, 'x', 14, .003)); bolt(1.352, y + a * .045, z + b * .052, 1, 0, 0, .0055); } }
    for (const k of [1, -1]) { // 上下两台电机
      const Y = q => y + k * q, bell = (P, a, seg = hi ? 40 : 14) => { const g = lathe(P, seg, 28); if (k < 0) g.rotateX(Math.PI); two([g.translate(1.3, y, m(z)), ...a]); };
      bell([[.040, .050], [.040, .076], [.048, .079], [.048, .083]], AL); bell([[.050, .084], [.074, .084], [.077, .087], [.077, .099], [.0745, .101], [.0745, .137], [.077, .139], [.077, .146], [.073, .150], [.046, .153], [.044, .158], [0, .158]], ['#0e0f11', 1, .30, .82]);
      if (hi) { for (let i = 0; i < 24; i++) { const a = i * .2618; const g = rbox(.006, .010, .010, .0015, .0765, 0, 0, 1); g.rotateY(a).translate(1.3, Y(.093), m(z)); two([g, ...AL]); } for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .3; bolt(1.3 + Math.cos(a) * .060, Y(.151), z + Math.sin(a) * .060, 0, k, 0, .0045); } }
      bell([[0, .158], [.034, .158], [.036, .160], [.036, .170], [.033, .173], [0, .173]], ['#1a1b1d', 1, .35, .8], hi ? 28 : 10); two([rbox(.128, .010, .034, .004, 1.3, Y(.180), z, 1), ...AL]);
      if (hi) { for (const [a, b] of [[.030, .008], [.030, -.008], [-.030, .008], [-.030, -.008]]) bolt(1.3 + a, Y(.185), z + b, 0, k, 0, .0050); two(cyl(.010, .016, 1.3, Y(.189), z, ST, 'y', 14, .003)); }
    }
    if (hi) { // 线束：动力线橙色（高压），信号线黑色
      const P = [[1.17, y - .03, z - F * .02], [1.02, y - .040, z - F * .012], [.80, y - .036, z - F * .004], [.66, y - .046, z - F * .02], [.533, y - .062, z - F * .035], [.42, y - .046, z - F * .02], [.25, y - .03, z - F * .01]].map(p => v(...p)); both(solid, sweep(P, .0062, 8, { smooth: 5 }), ...RB); both(solid, sweep(P.map(p => [p[0], p[1] + .004, p[2] + .011]), .0040, 7, { smooth: 5 }), '#e8590c', 2, .6, 0);
      for (const x of [.70, .85, 1.0, 1.12]) both(solid, lathe([[.0308, -.004], [.0325, -.0035], [.0325, .0035], [.0308, .004]], 18).rotateZ(Math.PI / 2).translate(x, y - .001, m(z)), ...PL);
    }
    led.push([1, z], [-1, z]);
  }

  // ── 侧板：黑色字牌 + 三角镂空板 ──
  const SX = y => .381 - .139 * (-y / .505), sideTo = (e = 0) => (z, y, t) => [SX(y) + e + t, y, m(z)], tri = (cx, cy, r, up) => { const a = up ? Math.PI / 2 : -Math.PI / 2; return round([0, 1, 2].map(i => [cx + r * Math.cos(a + i * 2.0944), cy + r * .92 * Math.sin(a + i * 2.0944), 0]), r * .32, 2, true).map(p => [p[0], p[1]]); };
  const holes = []; if (hi) for (const [z, y, r, u] of [[-.215, -.186, .038, 0], [-.150, -.200, .040, 1], [-.085, -.186, .040, 0], [-.020, -.200, .040, 1], [.045, -.186, .040, 0], [.110, -.200, .040, 1], [.172, -.186, .036, 0], [-.190, -.268, .036, 0], [-.128, -.282, .036, 1], [-.066, -.268, .036, 0], [-.004, -.282, .036, 1], [.056, -.268, .034, 0], [-.150, -.345, .034, 0], [-.092, -.358, .034, 1], [-.034, -.345, .032, 0], [-.126, -.418, .028, 0]]) holes.push(tri(z, y, r, u));
  both(solid, plate([[-.300, -.150], [.268, -.150], [-.098, -.492], [-.140, -.492]], holes, .0035, sideTo(-.004)), '#1e1f22', 0, .5, .2);
  both(solid, plate([[-.318, -.016], [.330, -.016], [.262, -.150], [-.262, -.150]], [], .005, sideTo(.004)), '#151618', 6, .42, 0);
  if (hi) for (const [z, y] of [[-.29, -.03], [.30, -.03], [-.245, -.138], [.245, -.138], [0, -.026], [-.12, -.47]]) bolt(SX(y) + .010, y, z, 1, -.1, 0, .0055);

  // ── 座舱 ──
  const LE = ['#1a1b1d', 4, .55, 0];
  solid.push([rbox(.30, .055, .36, .024, 0, -.195, -.10, 3, .10), ...LE], [rbox(.225, .40, .050, .022, 0, .02, -.435, 3, -.30), ...LE], [rbox(.20, .15, .020, .010, 0, -.06, -.392, 2, -.30), '#222326', 4, .6, 0]);
  both(solid, rbox(.050, .34, .085, .022, .125, .01, -.41, 3, -.30), ...LE); both(solid, rbox(.050, .075, .30, .022, .145, -.165, -.09, 3, .08), ...LE);
  if (hi) for (const y of [-.03, .05, .13]) solid.push([rbox(.205, .004, .054, .0018, 0, y + .02, -.432 - (y) * .31, 1, -.30), '#0b0b0c', 4, .7, 0]);
  solid.push([plate([[-.17, -.20], [.17, -.20], [.17, .10], [.125, .165], [-.125, .165], [-.17, .10]], hi ? [[-.10, -.05], [0, -.05], [.10, -.05], [-.05, -.13], [.05, -.13]].map(([x, y]) => hex(x, y, .022)) : [], .004, (x, y, t) => v(x, .03 + y, -.475 - y * .31 - t)), '#1d1e21', 0, .5, .2]);
  const oct = [[-.083, -.118], [.083, -.118], [.145, -.052], [.145, .066], [.083, .130], [-.083, .130], [-.145, .066], [-.145, -.052]], ho = (x, y, t) => v(x, .300 + y, -.500 - y * .24 + t); // 八角头枕
  solid.push([plate(oct, [], .012, ho, .003), '#c9ccd1', 5, .34, .85]);
  both(solid, sweep([v(.06, .06, -.46), v(.06, .22, -.505)], .008, 10), ...ST);
  const wing = (x, y, t) => [.205 + t + (y > .12 ? 0 : 0), y, m(x)]; // 三角翼板（橙底白 F）
  both(paint, plate([[-.552, .012], [-.335, .012], [-.545, .285], [-.552, .285]], [], .005, wing, .0015), '#fff', 1);
  // 前舱：电池箱、横隔板、仪表、RTK 天线
  solid.push([rbox(.30, .125, .27, .012, 0, .005, .800, 2), ...PL], [rbox(.31, .016, .23, .005, 0, .072, .800, 1), ['#26282b'][0], 1, .38, .6]); solid.push([rbox(.30, .125, .27, .012, 0, .030, -.815, 2), ...PL], [rbox(.31, .014, .22, .005, 0, .098, -.815, 1), '#26282b', 1, .38, .6]);
  if (hi) { for (const x of [-.09, .09]) for (const [z, y] of [[.80, .006], [-.815, .031]]) solid.push([rbox(.028, .160, .285, .004, x, y, z, 1), '#2b2c2f', 3, .85, 0]); for (let i = 0; i < 9; i++) solid.push([rbox(.006, .012, .20, .002, -.12 + i * .03, .084, .80, 1), ...AL]); solid.push([sweep([v(.12, .04, .67), v(.16, .10, .60), v(.17, .02, .48), v(.18, -.02, .30)], .0085, 9, { smooth: 6 }), '#e8590c', 2, .55, 0], [sweep([v(-.12, .04, .67), v(-.15, .09, .60), v(-.17, .02, .48), v(-.18, -.02, .30)], .0085, 9, { smooth: 6 }), ...RB]); }
  solid.push([plate([[-.19, -.03], [.19, -.03], [.19, .10], [.15, .125], [-.15, .125], [-.19, .10]], [], .005, (x, y, t) => v(x, y, .605 - t)), ...PL], [rbox(.205, .128, .016, .008, 0, .188, .640, 2, -.42), ...PL], [sweep([v(0, .08, .60), v(0, .14, .625), v(0, .18, .648)], .011, 12, { smooth: 5 }), ...AL], [rbox(.035, .035, .03, .008, 0, .172, .652, 1), ...AL]);
  both(solid, sweep([v(.196, .07, .69), v(.196, .235, .685)], .0095, 12), ...AL); two(cyl(.036, .026, .196, .245, .685, PL, 'y', hi ? 30 : 12, .006)); two(cyl(.0365, .007, .196, .262, .685, ['#ff5a00', 6, .4, 0], 'y', hi ? 30 : 12, .001)); two(cyl(.034, .016, .196, .272, .685, PL, 'y', hi ? 30 : 12, .007)); two(cyl(.016, .035, .196, .296, .685, PL, 'y', 16, .004));
  // 扶手操纵杆
  both(solid, rbox(.085, .050, .20, .014, .262, -.005, .10, 2), ...PL); both(solid, sweep([v(.262, .02, .13), v(.262, .055, .133), v(.260, .085, .138), v(.258, .132, .134)], [.014, .011, .0155, .013], 14, { smooth: 5, cap: true }), ...RB); two(cyl(.0155, .010, .258, .137, .134, ['#ff5a00', 6, .45, 0], 'y', 16, .003));
  // 蜂窝踏板与底板
  const hx = []; if (hi) for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) hx.push(hex(-.168 + c * .042 + (r % 2 ? .021 : 0) - .008, .235 + r * .0365, .0165, Math.PI / 6));
  solid.push([plate([[-.21, .20], [.21, .20], [.21, .49], [-.21, .49]], hx, .0035, (x, z, t) => v(x, -.500 - t, z)), '#202124', 0, .5, .3]);
  const hx2 = []; if (hi) for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) hx2.push(hex(-.150 + c * .042 + (r % 2 ? .021 : 0) - .008, .04 + r * .0365, .0165, Math.PI / 6));
  solid.push([plate([[-.19, 0], [.19, 0], [.19, .26], [-.19, .26]], hx2, .0035, (x, u, t) => v(x, -.49 + u * .74 - t, .52 + u * .75)), '#202124', 0, .5, .3]);
  solid.push([plate([[-.20, -.45], [.20, -.45], [.20, -.02], [-.20, -.02]], [], .0035, (x, z, t) => v(x, -.505 - t, z)), '#1b1c1e', 0, .55, .2]);

  // ── 飞行员（与机体分开，第一人称时隐藏） ──
  const SU = ['#1d1f23', 3, .82, 0], VE = ['#2b2e33', 3, .74, 0], ell = (y, z, rx, rz, n = hi ? 22 : 10) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283185, c = Math.cos(a), s = Math.sin(a), e = .82; return v(Math.sign(c) * Math.pow(Math.abs(c), e) * rx, y + s * rz * .10, z + Math.sign(s) * Math.pow(Math.abs(s), e) * rz); });
  const body = (S, a, sub = hi ? 5 : 1) => { const n = S[0].length, cols = Array.from({ length: n }, (_, j) => new THREE.CatmullRomCurve3(S.map(s => new V3(...s[j])))), N = (S.length - 1) * sub; const g = Geo.loft(Array.from({ length: N + 1 }, (_, i) => cols.map(c => c.getPoint(i / N).toArray())), { closed: true, caps: true, deg: 70 }); pil.push([outward(g, (x, y, z) => [0, y, .28]), ...a]); };
  body([ell(-.175, -.19, .142, .115), ell(-.08, -.235, .142, .108), ell(.02, -.285, .132, .096), ell(.12, -.322, .158, .108), ell(.195, -.342, .168, .098), ell(.238, -.350, .118, .076), ell(.268, -.348, .062, .062)], SU);
  body([ell(-.05, -.25, .150, .112), ell(.03, -.288, .144, .110), ell(.12, -.322, .168, .124), ell(.185, -.340, .162, .114), ell(.222, -.350, .118, .092)], VE);
  const limb = (P, R, a) => both(pil, sweep(P.map(p => v(...p)), R, hi ? 18 : 8, { smooth: hi ? 7 : 2, cap: true }), ...a);
  limb([[.155, .195, -.345], [.205, .165, -.325], [.248, .08, -.265], [.280, -.005, -.185], [.278, .015, -.09], [.268, .055, .02], [.262, .075, .075]], [.050, .062, .055, .049, .047, .039, .031], SU);
  limb([[.075, -.155, -.20], [.092, -.135, -.08], [.110, -.085, .08], [.116, -.055, .19], [.114, -.13, .27], [.108, -.27, .35], [.104, -.40, .405]], [.082, .088, .078, .066, .062, .056, .042], SU);
  both(pil, rbox(.062, .050, .085, .021, .261, .098, .118, 3), '#141518', 4, .62, 0); both(pil, sweep([v(.235, .108, .135), v(.228, .092, .160), v(.236, .076, .172)], [.012, .0115, .009], 9, { smooth: 4, cap: true }), '#141518', 4, .62, 0);
  both(pil, rbox(.088, .075, .195, .030, .104, -.452, .452, 3), '#141416', 4, .6, 0); both(pil, rbox(.092, .020, .205, .008, .104, -.488, .455, 1), ...RB); both(pil, rbox(.070, .072, .038, .018, .116, -.048, .232, 2, -.5), '#25272b', 6, .5, 0);
  const strap = (P, w, a, n = 6) => { const c = new THREE.CatmullRomCurve3(P.map(p => new V3(...v(...p)))), S = []; for (let i = 0; i <= P.length * n; i++) { const q = c.getPoint(i / (P.length * n)); S.push([[q.x - w, q.y, q.z], [q.x + w, q.y, q.z], [q.x + w, q.y + .0015, q.z - .0045], [q.x - w, q.y + .0015, q.z - .0045]]); } both(pil, outward(Geo.loft(S, { closed: true, caps: true, deg: 25 }), (x, y, z) => { const t = c.getPoint(.5); return [t.x, y, z + .01]; }), ...a); };
  strap([[.085, .150, -.445], [.092, .250, -.375], [.090, .222, -.262], [.072, .120, -.196], [.036, .000, -.166], [.014, -.062, -.135]], .021, ['#3a3d43', 3, .7, 0]); strap([[.150, -.150, -.23], [.120, -.100, -.120], [.060, -.085, -.090], [.014, -.080, -.105]], .019, ['#3a3d43', 3, .7, 0]);
  strap([[.112, .218, -.262], [.100, .128, -.196], [.072, .010, -.170]], .0028, ['#ff5a00', 3, .6, 0]); pil.push([rbox(.050, .050, .018, .012, 0, -.072, -.112, 2, -.5), '#2a2c30', 6, .45, 0], [rbox(.026, .026, .010, .008, 0, -.066, -.099, 2, -.5), '#d8480a', 6, .4, 0]);
  pil.push([sweep([v(-.07, .262, -.36), v(-.055, .272, -.285), v(0, .268, -.255), v(.055, .272, -.285), v(.07, .262, -.36), v(0, .268, -.415), v(-.07, .262, -.36)], .021, 12, { smooth: 5 }), ...SU]);
  // 头盔（以头部转轴为原点）
  const sph = (r, a0, a1, e0, e1, n, k, sx = .93, sy = 1.0, sz = 1.10, f = null) => { const P = []; for (let i = 0; i <= k; i++) { const e = e0 + (e1 - e0) * i / k; P.push(Array.from({ length: n + 1 }, (_, j) => { const a = a0 + (a1 - a0) * j / n, R = r * (f ? f(a, e) : 1); return v(Math.sin(a) * Math.cos(e) * R * sx, Math.sin(e) * R * sy, Math.cos(a) * Math.cos(e) * R * sz); })); } return outward(Geo.loft(P, { deg: 60 }), () => [0, 0, 0]); };
  const H = .134, q = hi ? 1 : .4, N = x => Math.max(3, Math.round(x * q)), cut = (a, e) => 1 - .055 * G.ss(-.25, -.95, e) * (1 - .5 * G.ss(1.2, .2, Math.abs(a)));
  hel.push([sph(H, -Math.PI, Math.PI, .40, 1.5707, N(48), N(14)), '#fff', 4], [sph(H, 1.12, 2 * Math.PI - 1.12, -.95, .40, N(38), N(14), .93, 1, 1.1, cut), '#fff', 4], [sph(H * 1.035, -1.12, 1.12, -.92, -.36, N(24), N(8), .93, 1, 1.13, cut), '#fff', 4]);
  const trim = [sweep([[1.10, .39], [.6, .42], [0, .43], [-.6, .42], [-1.10, .39], [-1.16, .02], [-1.10, -.33], [-.6, -.36], [0, -.37], [.6, -.36], [1.10, -.33], [1.16, .02], [1.10, .39]].map(([a, e]) => v(Math.sin(a) * Math.cos(e) * H * .955, Math.sin(e) * H * 1.01, Math.cos(a) * Math.cos(e) * H * 1.12)), .0052, 8, { smooth: hi ? 4 : 1 }), sph(H * .955, -1.2, 1.2, -.5, .5, N(18), N(10))];
  if (hi) { for (const s of [-1, 1]) trim.push(rbox(.012, .046, .046, .008, s * H * .955, .005, -.005, 2), rbox(.026, .010, .052, .004, s * .040, H * .94, .052, 1, -.42), rbox(.024, .012, .010, .004, s * .034, -.068, H * 1.085, 1)); }
  const visor = sph(H * 1.022, -1.14, 1.14, -.35, .41, N(34), N(14), .93, 1, 1.12);

  // ── 贴花 ── uv 指向图集（u0,v0,u1,v1）
  const dec = [], D = (a, b, c, d, [u0, v0, u1, v1]) => dec.push(quad(a, b, c, d, [u0, v1, u0, v0, u1, v0, u0, v1, u1, v0, u1, v1])), A = { word: [0, .75, 1, 1], head: [0, .5, .5, .75], F: [.5, .5, .625, .75], warn: [.625, .5, .75, .75], qr: [.75, .5, .875, .75], five: [.5, .25, .75, .5], st: [0, .25, .5, .375], lab: [0, .375, .5, .5] };
  for (const s of [1, -1]) { const X = (y, e = .0108) => s * (SX(y) + e), P = (z, y) => [X(y), y, m(z)], a = s > 0 ? -1 : 1; D(P(a * .285 - .0, -.022), P(a * .285, -.146), P(-a * .285, -.146), P(-a * .285, -.022), A.word); // 右侧看机头在右
    const w = (z, y) => [s * .2125, y, m(z)], z0 = s > 0 ? -.535 : -.435, z1 = s > 0 ? -.435 : -.535; D(w(z0, .135), w(z0, .035), w(z1, .035), w(z1, .135), A.F);
    for (const z of [.985, -1.03]) for (const f of [1, -1]) { const zz = z + f * .0672, l = f > 0 ? -s : s, x0 = s * 1.226 + 0, y = -.045, e = .017, q1 = f > 0 ? -1 : 1, L = (cx, cy, h, r) => D([cx + q1 * e, cy + h, m(zz)], [cx + q1 * e, cy - h, m(zz)], [cx - q1 * e, cy - h, m(zz)], [cx - q1 * e, cy + h, m(zz)], r); L(x0, y + .022, .020, A.warn); L(x0, y - .024, .015, A.qr); } }
  { const h = (x, y) => ho(x, y, .0156); D(h(.118, .050), h(.118, -.030), h(-.118, -.030), h(-.118, .050), [A.head[2], A.head[1], A.head[0], A.head[3]]); }
  const scr = quad(...[[-.092, .054], [-.092, -.054], [.092, -.054], [.092, .054]].map(([x, y]) => { const p = new V3(x, y, .0086).applyAxisAngle(new V3(1, 0, 0), -.42); return [p.x, p.y + .188, p.z - .640]; }));

  // ── 灯组 ──
  const line = (pts, h) => { const L = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; L.push(quad([a[0], a[1] + h, a[2]], [a[0], a[1] - h, a[2]], [b[0], b[1] - h, b[2]], [b[0], b[1] + h, b[2]])); } return Geo.merge(L); };
  const arc = (P, y, e) => { const Q = [...P.map(([x, z]) => [-(x + e), y, m(z + Math.sign(z) * e)]), ...P.slice().reverse().map(([x, z]) => [x + e, y, m(z + Math.sign(z) * e)])]; return round(Q, .03, 3); };
  const g = { paint: pack(paint), solid: pack(solid), carbon: pack(carbon), pilot: pack(pil), helmet: pack(hel), trim: pack(trim.map(t => [t, ...RB])), visor, decal: Geo.merge(dec), screen: scr, led };
  g.nose = line(arc([[.2475, .90], [.2468, 1.04], [.238, 1.13], [.2155, 1.262], [.185, 1.345], [.150, 1.364]], -.0015, .0025), .0030);
  g.tail = Geo.merge([line(arc([[.2355, -1.06], [.2255, -1.15], [.2055, -1.29], [.1855, -1.345], [.160, -1.364]], -.001, .0030), .0075), rbox(.27, .020, .010, .004, 0, .030, -1.352, 1), ...[1, -1].map(s => rbox(.013, .088, .013, .005, s * .2, .205, -.985, 2, -.72))]);
  const pl2 = z => [1, -1].flatMap(s => [rbox(.006, .050, .015, .002, s * 1.361, -.045, z, 1), rbox(.015, .056, .006, .002, s * 1.312, -.045, z + Math.sign(z) * .0665, 1)]);
  g.ledF = Geo.merge(pl2(.985)); g.ledR = Geo.merge(pl2(-1.03)); g.atlas = A;
  return g;
};
Object.assign(G, { sweep, lathe, rbox, packGeo: pack, roundPts: round, outward });
})();
