// All sound is synthesised here. Notes use a five-tone scale played on a soft metal voice.
{
let ac, out, rainL, rainH, wind, water, drag, dragG, on = G.store.get('sound', true), lastNote = 0;
const buf = (sec, f) => { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; s = f(s, w, i); d[i] = s; } return b; };
const loop = (b, type, fr, q, g) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = fr; f.Q.value = q; const v = ac.createGain(); v.gain.value = g; s.connect(f).connect(v).connect(out); s.start(); return { f, v }; };
const env = (node, t, a, d, v) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); node.connect(g).connect(out); return g; };
const tone = (f, t, d, v, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; env(o, t, .004, d, v); o.start(t); o.stop(t + d + .1); return o; };
const bell = (f, t, v = .1) => { tone(f, t, 1.9, v); tone(f * 2.76, t, .7, v * .32); tone(f * 5.4, t, .22, v * .16); };
const noise = (t, d, v, type, f0, f1, q = 1) => { const s = ac.createBufferSource(); s.buffer = G.white; s.playbackRate.value = .9 + Math.random() * .2; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f); env(f, t, .012, d, v); s.start(t, Math.random()); s.stop(t + d + .1); };
const SC = [1, 1.149, 1.32, 1.516, 1.741];
const note = i => 196 * SC[((i % 5) + 5) % 5] * 2 ** Math.floor(i / 5);
const fx = {
  cast: p => { noise(ac.currentTime, .34, .28, 'bandpass', 500, 2600, 1.4); noise(ac.currentTime + .12, .9, .05, 'highpass', 3500, 6000); },
  splash: (p = 1) => { const t = ac.currentTime; noise(t, .22 + p * .3, .2 + p * .14, 'lowpass', 2600, 420); noise(t + .02, .5 * p, .1 * p, 'bandpass', 1800, 700); },
  nibble: () => { const o = tone(520, ac.currentTime, .09, .16); o.frequency.exponentialRampToValueAtTime(300, ac.currentTime + .08); },
  bite: () => { const t = ac.currentTime, o = tone(340, t, .22, .36); o.frequency.exponentialRampToValueAtTime(90, t + .16); noise(t, .2, .2, 'lowpass', 1400, 300); bell(note(9), t + .02, .16); bell(note(11), t + .12, .16); },
  hook: () => { const t = ac.currentTime; noise(t, .2, .2, 'bandpass', 900, 3000, 2); bell(note(5), t, .14); bell(note(8), t + .09, .14); },
  click: () => { const o = tone(1500 + Math.random() * 300, ac.currentTime, .018, .05, 'square'); },
  creak: (q = 0) => { const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95 + 120 * q + Math.random() * 22, t); o.frequency.linearRampToValueAtTime(74 + 80 * q, t + .09); f.type = 'bandpass'; f.frequency.value = 560 + 900 * q; f.Q.value = 5; o.connect(f); env(f, t, .008, .085, .14 + .3 * q); o.start(t); o.stop(t + .2); },
  snap: () => { const t = ac.currentTime; noise(t, .12, .5, 'highpass', 2500, 900); const o = tone(700, t, .3, .2, 'triangle'); o.frequency.exponentialRampToValueAtTime(90, t + .25); },
  lost: () => { const t = ac.currentTime; bell(note(6), t, .1); bell(note(3), t + .18, .1); bell(note(1), t + .38, .1); },
  win: () => { const t = ac.currentTime; [5, 7, 9, 10, 12].forEach((n, i) => bell(note(n), t + i * .11, .13)); bell(note(0), t, .14); bell(note(15), t + .66, .1); },
  oar: () => { const t = ac.currentTime; noise(t, .5, .09, 'bandpass', 900, 320, .8); noise(t + .28, .3, .05, 'lowpass', 1500, 400); },
  thunder: () => { const t = ac.currentTime; noise(t, 2.6, .5, 'lowpass', 260, 60, .6); noise(t + .15, 1.2, .22, 'lowpass', 700, 120, .5); },
  coin: () => { const t = ac.currentTime; [12, 14, 17].forEach((n, i) => bell(note(n), t + i * .07, .1)); },
  level: () => { const t = ac.currentTime; [5, 8, 10, 13, 15, 18].forEach((n, i) => bell(note(n), t + i * .09, .1)); }
};
G.sfx = (n, p) => { if (ac && on && ac.state === 'running') fx[n](p); };
G.soundOn = v => { if (v !== undefined) { on = v; G.store.set('sound', v); if (out) out.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .1); } return on; };
G.startAudio = () => { // call from a tap or key press
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .8 : 0; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination);
    G.white = buf(2, (s, w) => w); rainL = loop(G.white, 'highpass', 2400, .3, 0); rainH = loop(G.white, 'bandpass', 700, .5, 0); const brown = buf(4, (s, w) => (s + .03 * w) / 1.02 * 1); wind = loop(brown, 'lowpass', 420, .4, .5); water = loop(G.white, 'bandpass', 620, .7, .012); drag = loop(buf(1, (s, w, i) => (i % 420 < 60 ? w : 0)), 'bandpass', 2600, 2.5, 0); ac.resume?.().catch(() => { });
  } catch { ac = null; }
};
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => { }); });
let clicks = 0, bird = 3;
G.tickAudio = (dt, o) => {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, T = G.U.uT.value, night = G.night;
  const W = G.W; rainL.v.gain.setTargetAtTime(W.rain * .035, t, .5); rainH.v.gain.setTargetAtTime(W.rain * .05, t, .5); wind.v.gain.setTargetAtTime(.35 + W.wind * .3 + W.dark * .8, t, .8);
  water.v.gain.setTargetAtTime(.012 + .009 * Math.sin(T * .9) + .006 * Math.sin(T * 2.3), t, .2);
  drag.v.gain.setTargetAtTime(o.drag ? .1 + .16 * o.drag : 0, t, .05); drag.f.frequency.setTargetAtTime(1700 + 2300 * o.drag, t, .06);
  if (o.reel > 0) { clicks += dt * 17 * o.reel; if (clicks > 1) { clicks = 0; fx.click(); } }
  bird -= dt * (W.rain > .3 ? .15 : 1); if (bird < 0) { bird = G.rand(2.5, 8); if (night > .5) for (let i = 0; i < 6; i++) tone(4100 + Math.random() * 60, t + i * .055, .03, .012); else { const f = G.rand(1900, 3300), n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const o2 = tone(f, t + i * .13, .09, .018); o2.frequency.setValueAtTime(f, t + i * .13); o2.frequency.linearRampToValueAtTime(f * G.rand(.8, 1.3), t + i * .13 + .08); } } }
  if (!o.busy && t > lastNote) { lastNote = t + G.rand(1.6, 4.2); const n = Math.floor(Math.random() * 9) + 2; bell(note(n), t, .028); if (Math.random() < .45) bell(note(n + 2), t + .3, .022); if (Math.random() < .3) bell(note(n - 5), t, .026); }
};
}
