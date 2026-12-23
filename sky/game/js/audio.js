/* audio.js — 纯 WebAudio 合成：随转速升调的动力声浪、风噪、漂移、氮气、雨雷与合成波音乐。不加载任何音频文件 */
(() => {
'use strict';
const A = G.Audio = { on: false, muted: false };
let c, master, eng, mus, fx, noiseB, rev, duck;
const BPM = 108, S16 = 60 / BPM / 4;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
const filt = (type, f, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
const noise = (to, loop = true) => { const s = c.createBufferSource(); s.buffer = noiseB; s.loop = loop; s.connect(to); return s; };
const sat = k => { const w = c.createWaveShaper(), a = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; a[i] = Math.tanh(x * k) / Math.tanh(k); } w.curve = a; return w; };

A.start = () => {
  if (A.on) { c.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; c = A.ctx = new AC(); A.on = true;
  noiseB = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; comp.connect(c.destination);
  master = gain(A.muted ? 0 : .8, comp); fx = gain(.9, master); mus = gain(.52, master);
  rev = c.createConvolver(); const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let k = 0; k < 2; k++) { const b = ir.getChannelData(k); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 2.6); } rev.buffer = ir; rev.connect(gain(.5, master));
  engine(); music(); c.resume();
};
A.mute = m => { A.muted = m; if (c) master.gain.setTargetAtTime(m ? 0 : .8, c.currentTime, .05); };
A.pause = p => { if (c) p ? c.suspend() : c.resume(); };

// ───── 动力声浪：4 组电机锯齿 + 桨叶通过频率调幅 + 低频轰鸣 ─────
const engine = () => {
  const e = eng = {}, out = gain(.0, fx), lp = filt('lowpass', 900, 2.2, out), sh = sat(2.6); sh.connect(lp); const am = gain(.75, sh);
  e.out = out; e.lp = lp; e.o = [[1, 'sawtooth', .20], [1.007, 'sawtooth', .18], [.5, 'square', .16], [2.01, 'sawtooth', .09], [3.98, 'triangle', .06], [.25, 'sine', .34]].map(([m, t, g]) => { const o = c.createOscillator(); o.type = t; o.connect(gain(g, am)); o.start(); return [o, m]; });
  e.lfo = c.createOscillator(); e.lfo.type = 'sine'; e.lfoG = gain(.25); e.lfo.connect(e.lfoG); e.lfoG.connect(am.gain); e.lfo.start();
  e.whG = gain(0, fx); const wh = c.createOscillator(); wh.type = 'sine'; wh.connect(e.whG); wh.start(); e.wh = wh;                                       // 电机高频啸叫
  e.windG = gain(0, fx); e.windF = filt('bandpass', 500, .5, e.windG); noise(e.windF).start();
  e.propG = gain(0, fx); e.propF = filt('lowpass', 260, 1, e.propG); noise(e.propF).start();
  e.drG = gain(0, fx); e.drF = filt('bandpass', 1500, 5, e.drG); noise(e.drF).start(); e.drF2 = filt('bandpass', 2350, 9, e.drG); noise(e.drF2).start();   // 漂移撕裂气流
  e.nG = gain(0, fx); e.nF = filt('lowpass', 1400, 1.2, e.nG); noise(e.nF).start(); e.nO = c.createOscillator(); e.nO.type = 'sawtooth'; e.nOG = gain(0, fx); const nl = filt('lowpass', 1800, 4, e.nOG); e.nO.connect(nl); e.nO.start();
  e.rG = gain(0, fx); noise(filt('highpass', 2600, .3, e.rG)).start(); e.r2 = gain(0, fx); noise(filt('bandpass', 700, .5, e.r2)).start(); e.sG = gain(0, fx); e.sF = filt('lowpass', 520, .4, e.sG); noise(e.sF).start(); // 雨/海浪
};
// 虚拟档位让声浪随速度逐级攀升
A.update = (o, dt) => {
  if (!A.on) return; const t = c.currentTime, e = eng, s = (p, v, k = .05) => p.setTargetAtTime(v, t, k);
  const sp = G.clamp(o.v / 62, 0, 1.5), G5 = 5, gx = Math.min(sp * G5 * .98, G5 - .01), g = Math.floor(gx), fr = gx - g; let rpm = .30 + .10 * g / G5 + (.42 + .13 * g / G5) * Math.pow(fr, .8) + (sp > 1 ? (sp - 1) * .8 : 0); rpm = rpm * (.82 + .18 * o.thr) + .18 * o.nos; A.rpm = A.rpm === undefined ? rpm : G.damp(A.rpm, rpm, rpm > A.rpm ? 9 : 13, dt);
  const r = A.rpm, f = 48 + 178 * r; for (const [x, m] of e.o) s(x.frequency, f * m, .02);
  s(e.lp.frequency, 260 + 2300 * r * (.45 + .55 * o.thr) + 1800 * o.nos); s(e.lfo.frequency, 14 + 46 * r); s(e.out.gain, o.active * (.10 + .13 * r * (.55 + .45 * o.thr)) * (o.view === 1 ? 1.25 : 1));
  s(e.wh.frequency, 900 + 3100 * r + 1500 * o.nos); s(e.whG.gain, o.active * (.006 + .012 * r)); s(e.windG.gain, o.active * .22 * sp * sp); s(e.windF.frequency, 350 + 900 * sp); s(e.propG.gain, o.active * (.16 + .1 * r));
  s(e.drG.gain, o.drift * .34); s(e.drF.frequency, 1150 + 700 * sp + 250 * Math.sin(t * 9)); s(e.drF2.frequency, 1900 + 900 * sp); s(e.nG.gain, o.nos * .42); s(e.nF.frequency, 900 + 2600 * o.nos); s(e.nOG.gain, o.nos * .06); s(e.nO.frequency, 160 + 520 * o.nos, .5);
  s(e.rG.gain, o.night * .07); s(e.r2.gain, o.night * .05); s(e.sG.gain, (1 - o.night * .4) * .07 * (.6 + .4 * Math.sin(t * .62)));
  A.mus.bright = G.damp(A.mus.bright, .25 + .55 * G.clamp(sp) + .6 * o.nos, 2, dt); A.mus.night = o.night;
};

// ───── 音效 ─────
const env = (to, a, d, v) => { const g = gain(0, to), t = c.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + a + d); return g; };
const one = (type, f0, f1, dur, v, to = fx) => { const o = c.createOscillator(), t = c.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(env(to, .005, dur, v)); o.start(); o.stop(t + dur + .1); };
A.fx = (k, p = 0) => {
  if (!A.on || c.state !== 'running') return; const t = c.currentTime;
  if (k === 'pass') { const pn = c.createStereoPanner(); pn.pan.setValueAtTime(G.clamp(p, -1, 1) * .5, t); pn.pan.linearRampToValueAtTime(G.clamp(p, -1, 1), t + .4); pn.connect(fx); const f = filt('bandpass', 1500, 1.4, env(pn, .06, .5, .8)); f.frequency.exponentialRampToValueAtTime(320, t + .5); const n = noise(f, false); n.start(t, Math.random()); n.stop(t + .7); one('sawtooth', 330, 150, .45, .07, pn); }
  if (k === 'combo') [0, 4, 7].forEach((s, i) => setTimeout(() => one('triangle', mtof(69 + s + Math.min(p, 9)), mtof(69 + s + Math.min(p, 9)), .28, .13, rev), i * 55));
  if (k === 'nos') { one('sine', 130, 34, .8, .9); one('sawtooth', 90, 900, .6, .14); const f = filt('lowpass', 400, 2, env(fx, .02, 1.3, .9)); f.frequency.exponentialRampToValueAtTime(7000, t + .35); const n = noise(f, false); n.start(); n.stop(t + 1.5); }
  if (k === 'ready') { one('sine', 660, 660, .16, .1); setTimeout(() => one('sine', 990, 990, .3, .12, rev), 90); }
  if (k === 'hit') { one('square', 120, 36, .35, .45); const n = noise(filt('bandpass', 900, .8, env(fx, .002, .35, .9)), false); n.start(); n.stop(t + .5); }
  if (k === 'gate') { one('sine', 520, 1560, .28, .13, rev); one('triangle', 1040, 2080, .22, .06, rev); }
  if (k === 'tick') one('sine', 740, 740, .16, .2, rev);
  if (k === 'go') { one('sine', 1480, 1480, .5, .2, rev); one('triangle', 740, 740, .4, .12); }
  if (k === 'win') [0, 4, 7, 12, 16].forEach((s, i) => setTimeout(() => { one('triangle', mtof(69 + s), mtof(69 + s), .5, .16, rev); one('sine', mtof(57 + s), mtof(57 + s), .6, .10); }, i * 95));
  if (k === 'ui') one('sine', 880, 1320, .08, .08);
  if (k === 'thunder') { const d = .25 + Math.random() * .9; setTimeout(() => { if (!c) return; const t = c.currentTime, g = gain(0, fx); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.95, t + .05); for (let i = 1; i < 9; i++) g.gain.linearRampToValueAtTime((.7 - i * .075) * (.5 + Math.random() * .5), t + i * .32); g.gain.linearRampToValueAtTime(0, t + 3.4); g.connect(rev); const n = noise(filt('lowpass', 190, .7, g), true); n.start(t, Math.random()); n.stop(t + 3.5); }, d * 1000); }
};

// ───── 合成波：Am–F–C–G / 夜间 Am–Em–F–Dm，鼓组 + 八度低音 + 琶音 + 铺底 ─────
A.mus = { bright: .3, night: 0 };
const PROG = [[[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], [[57, 60, 64], [52, 55, 59], [53, 57, 60], [50, 53, 57]]];
const music = () => {
  duck = gain(1, mus); const bassF = filt('lowpass', 420, 7, duck), arpF = filt('lowpass', 1800, 3, gain(.8, duck)), padF = filt('lowpass', 900, .8, duck), dl = c.createDelay(1), fb = gain(.36); dl.delayTime.value = S16 * 3; arpF.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(gain(.35, duck)); padF.connect(gain(.35, rev));
  const note = (type, f, t, dur, v, to, det = 0) => { const o = c.createOscillator(), g = gain(0, to); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setTargetAtTime(0, t + dur * .55, dur * .22); o.connect(g); o.start(t); o.stop(t + dur * 1.9); };
  const nz = (t, dur, v, type, f, to, q = .7) => { const s = c.createBufferSource(); s.buffer = noiseB; const g = gain(0, to), F = filt(type, f, q, g); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(F); s.start(t, Math.random() * 2); s.stop(t + dur + .02); };
  const kick = t => { const o = c.createOscillator(), g = gain(0, mus); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(43, t + .11); g.gain.setValueAtTime(1.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .34); o.connect(g); o.start(t); o.stop(t + .36); nz(t, .012, .4, 'highpass', 3000, mus); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(.32, t); duck.gain.linearRampToValueAtTime(1, t + .26); };
  const snare = t => { nz(t, .2, .55, 'highpass', 1300, mus); nz(t, .26, .5, 'bandpass', 1900, rev); const o = c.createOscillator(), g = gain(0, mus); o.type = 'triangle'; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(140, t + .1); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g); o.start(t); o.stop(t + .17); };
  let n = 0, next = c.currentTime + .1; const LEAD = [76, 0, 0, 74, 0, 72, 0, 0, 71, 0, 72, 0, 74, 0, 0, 0, 72, 0, 0, 71, 0, 69, 0, 0, 67, 0, 69, 0, 0, 0, 0, 0];
  setInterval(() => { if (c.state !== 'running') { next = Math.max(next, c.currentTime + .05); return; } if (next < c.currentTime - .3) next = c.currentTime + .05;
    while (next < c.currentTime + .14) { const t = next + (n % 2 ? S16 * .08 : 0), st = n % 16, bar = Math.floor(n / 16), M = A.mus, P = PROG[M.night > .5 ? 1 : 0], ch = P[Math.floor(bar / 2) % 4], b = M.bright, sec = Math.floor(bar / 8) % 4;
      bassF.frequency.setTargetAtTime(240 + 1100 * b, t, .1); arpF.frequency.setTargetAtTime(700 + 5200 * b, t, .1); padF.frequency.setTargetAtTime(500 + 1900 * b, t, .2);
      if (st % 4 === 0) kick(t); if (st === 4 || st === 12) snare(t); if (st % 2 === 0) nz(t, st % 4 === 2 ? .11 : .035, st % 4 === 2 ? .19 : .1, 'highpass', 8200, mus); if (b > .7 && st % 2) nz(t, .03, .07, 'highpass', 9500, mus); if (bar % 8 === 7 && st >= 12) nz(t, .12, .36, 'bandpass', 420 - (st - 12) * 70, mus, 3);
      const root = ch[0] - 24 + (ch[0] > 58 ? -12 : 0); if (st % 4 || st === 0) note('sawtooth', mtof(root + (st % 4 === 2 ? 12 : 0)), t, S16 * .95, .34, bassF); note('square', mtof(root), t, S16 * .8, .10, bassF);
      if (sec !== 0 || b > .55) { const a = [0, 1, 2, 1, 0, 2, 1, 2][st % 8]; note('square', mtof(ch[a] + 12 + (st % 8 > 4 ? 12 : 0)), t, S16 * .8, .052, arpF); }
      if (st === 0 && bar % 2 === 0) for (const k of [...ch, ch[0] + 12]) for (const dt of [-9, 8]) note('sawtooth', mtof(k), t, S16 * 32 * .8, .036, padF, dt);
      const ld = LEAD[n % 32]; if (ld && (sec === 2 || sec === 3)) { note('sawtooth', mtof(ld), t, S16 * 2.6, .062, arpF, 6); note('sawtooth', mtof(ld), t, S16 * 2.6, .062, arpF, -7); }
      n++; next += S16; } }, 40);
};
})();
