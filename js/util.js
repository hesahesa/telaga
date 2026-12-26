// Shared helpers. Every file adds to one global object, G.
const G = window.G = {};
G.clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
G.lerp = (a, b, t) => a + (b - a) * t;
G.smooth = (a, b, v) => { const t = G.clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
G.damp = (a, b, k, dt) => G.lerp(a, b, 1 - Math.exp(-k * dt));
G.rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
G.pick = a => a[Math.floor(Math.random() * a.length)];
G.APP = null; // the installable copy sets this
G.$ = id => document.getElementById(id);

// A repeatable random stream, so the lake looks the same on every visit.
G.rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Value noise, optionally tiling with period p.
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
G.noise = (x, y, p = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const w = v => p ? ((v % p) + p) % p : v, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(w(xi), w(yi)), b = hash(w(xi + 1), w(yi)), c = hash(w(xi), w(yi + 1)), d = hash(w(xi + 1), w(yi + 1));
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
G.fbm = (x, y, oct = 4, p = 0) => { let s = 0, a = .5, n = 0; for (let i = 0; i < oct; i++) { s += a * G.noise(x, y, p); n += a; a *= .5; x *= 2; y *= 2; p *= 2; } return s / n; };

// Saved progress. It stays in this browser; the game still runs if storage is refused.
G.store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('telaga.' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('telaga.' + k, JSON.stringify(v)); } catch { } },
  tmp(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem('telaga.' + k)); if (v === null) sessionStorage.removeItem('telaga.' + k); else sessionStorage.setItem('telaga.' + k, JSON.stringify(v)); } catch { return null; } }
};
G.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
G.touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window && !matchMedia('(pointer: fine)').matches;
G.buzz = p => { try { navigator.vibrate?.(p); } catch { } };
