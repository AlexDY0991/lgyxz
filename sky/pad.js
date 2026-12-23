/** What 龙哥传说 adds to the flying game: thumb controls for phones, the way
 * back, and results that go to the character and the boards instead of this
 * browser. The page around it leaves `CHIME_SKY` on its window (see
 * src/ui/airfield.js); opened alone, the game keeps its own records. */
(() => {
'use strict';
const $ = id => document.getElementById(id), { S, P, Level: L, dev } = G, B = document.body.classList;
let host = null; try { host = parent !== window && parent.CHIME_SKY || null; } catch (e) {}

// ───────── 手机操作：一个摇杆 + 三个键 ─────────
const REACH = 46, stick = $('stick'), knob = $('knob'), zone = $('zone'), touch = dev.touch, arrows = Object.fromEntries('urdl'.split('').map(k => [k, stick.querySelector('.' + k)]));
let finger = null, cx = 0, cy = 0;
// 中间留一小块不动的区域；上下那一轴留得更宽，转弯时不会误升误降
const curve = (v, dead, pow) => { const a = Math.abs(v); return a < dead ? 0 : Math.sign(v) * Math.pow((a - dead) / (1 - dead), pow); };
const steer = (x, y) => {
  const d = Math.hypot(x, y), k = d > REACH ? REACH / d : 1; x *= k; y *= k; knob.style.transform = `translate(${x}px,${y}px)`;
  const h = curve(x / REACH, .10, 1.35), v = curve(-y / REACH, .34, 1);
  touch.r = Math.max(0, h); touch.l = Math.max(0, -h); touch.u = Math.max(0, v); touch.dn = Math.max(0, -v);
  for (const [k2, on] of [['u', touch.u], ['d', touch.dn], ['l', touch.l], ['r', touch.r]]) arrows[k2].classList.toggle('lit', on > 0);
};
const letGo = () => { finger = null; stick.classList.remove('on'); stick.style.transform = ''; steer(0, 0); };
const calm = () => { letGo(); touch.b = touch.d = touch.n = 0; for (const e of document.querySelectorAll('#touch .dn')) e.classList.remove('dn'); };
zone.addEventListener('pointerdown', e => {
  if (finger !== null) return; e.preventDefault(); finger = e.pointerId; try { zone.setPointerCapture(finger); } catch (err) {}
  // 手指按在哪里，摇杆就到哪里，但不出屏幕
  const b = stick.getBoundingClientRect(), r = b.width / 2; stick.style.transform = ''; const o = stick.getBoundingClientRect();
  cx = Math.max(r + 8, Math.min(innerWidth * .44, e.clientX)); cy = Math.max(r + 60, Math.min(innerHeight - r - 6, e.clientY));
  stick.style.transform = `translate(${cx - o.left - r}px,${cy - o.top - r}px)`; stick.classList.add('on'); steer(e.clientX - cx, e.clientY - cy);
});
zone.addEventListener('pointermove', e => { if (e.pointerId === finger) { e.preventDefault(); steer(e.clientX - cx, e.clientY - cy); } });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, e => { if (e.pointerId === finger) letGo(); });
addEventListener('blur', calm); document.addEventListener('visibilitychange', () => { if (document.hidden) calm(); });
// 按住按键时手指滑出去一点不会断
for (const id of ['tN', 'tD', 'tB']) $(id).addEventListener('pointerdown', e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} });
document.addEventListener('contextmenu', e => e.preventDefault());
document.querySelector('#pause .main').insertAdjacentHTML('beforeend', '<p class="tips"><b>左边摇杆</b> 左右转向，向上升高，向下降低<br><b>氮气</b> 充满后点一下冲刺<br><b>漂移</b> 转弯时按住，充能更快<br><b>刹车</b> 按住减速。不按时一直前进</p>');

let runs = 0, was = ''; const tN = $('tN');
const tick = () => {
  if (S.hold) return; requestAnimationFrame(tick);
  tN.style.setProperty('--fill', (P.nosT > 0 ? P.nosT / G.CFG.NOS_TIME : P.nos / 100).toFixed(3));
  const now = S.mode + L.state; if (now !== was) { was = now; if (S.mode !== 'play') calm(); B.toggle('coach', L.on && L.state === 'ready' && runs < 4); }
};
requestAnimationFrame(tick);
if (!host) return;

// ───────── 与龙哥传说相连 ─────────
document.documentElement.classList.add('guest'); const out = $('bOut'), root = document.documentElement.style; out.hidden = false;
const leave = () => host.leave(); out.addEventListener('click', leave);
addEventListener('keydown', e => { if (e.code === 'Escape' && S.mode === 'intro' && !B.contains('levels') && !S.busy) { e.stopImmediatePropagation(); leave(); } }, true);
$('xB').insertAdjacentHTML('afterend', '<p id="xK" role="status"></p>');
const best = host.best.slice(), line = $('xK'), load = L.load; let sent = null;
L.load = i => { load(i); runs++; line.textContent = ''; sent = null; host.start(i); };
L.best = i => best[i] ? best[i] / 100 : null;
L.starsOf = i => { const t = L.best(i); if (!t) return 0; const T = G.LEVELS[i].t; return t <= T[0] ? 3 : t <= T[1] ? 2 : 1; };
L.save = (i, t) => { const cs = Math.max(1, Math.round(t * 100)), fresh = !best[i] || cs < best[i]; sent = { i, cs, had: best[i] }; line.textContent = '正在记录成绩…'; if (fresh) best[i] = cs; host.end(i, cs, Math.round(L.bonus / 2)); return fresh; };
G.Audio.mute(!host.sound); $('bMute').classList.toggle('no', !host.sound);
// 从外面点进来的声音要等手指碰到这一页才放得出来
addEventListener('pointerdown', () => { const c = G.Audio.ctx; if (c && c.state === 'suspended' && S.mode === 'play') c.resume(); }, true);
const fx = G.Audio.fx; G.Audio.fx = (k, ...a) => { if (k === 'hit' || k === 'nos') host.buzz(k); return fx(k, ...a); };

const bar = $('bar'); bar.querySelector('button').addEventListener('click', leave);
window.SKY_PAD = {
  safe(q) { for (const k in q) root.setProperty('--safe-' + k, q[k] + 'px'); },
  /** The host's word on the run just flown. */
  result(d) {
    if (!sent || d.i !== sent.i) return;
    if (d.bad) { if (best[d.i] === sent.cs) best[d.i] = sent.had; line.textContent = '本次成绩未能记入排行'; }
    else line.textContent = (d.fresh ? '本关排名第 ' : '最好成绩仍排第 ') + d.rank + ' 名';
    sent = null;
  },
  /** Something in 龙哥传说 wants the player: stop the clock and say so. */
  tell(text) { if (S.mode === 'play') dev.pause(true); bar.hidden = false; bar.firstElementChild.textContent = text; },
  hush() { bar.hidden = true; },
  close() { S.hold = true; calm(); try { G.Audio.ctx && G.Audio.ctx.close(); } catch (e) {} try { dev.R.dispose(); dev.R.forceContextLoss(); } catch (e) {} }
};
SKY_PAD.safe(host.safe());
const open = () => { if (S.hold) return; if (!S.ready) return setTimeout(open, 60); host.ready(); if (host.course !== null) dev.level(host.course); };
open();
})();
