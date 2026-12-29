// The rules: aim, cast, wait, strike, fight, land. Also the boat, travel, and what is saved.
{
const { clamp, lerp, damp, rand, smooth } = G, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
const I = G.input = { mode: 'manual', side: 0, lift: 0, hold: false, reel: 0, spin: 0, aim: 0, swing: 0, casting: 0, strike: 0, cast: null };
const S = G.g = { phase: 'title', t: 0, power: 0, T: 0, dist: 0, fish: null, pause: false, time: 0, hint: '' };
const LV = G.LV = [0, 0, 45, 160, 360, 680, 1150, 1800, 2700, 3900, 5500];
// What is kept between visits. Saves from before the shop had no v: whatever their level had opened becomes theirs.
{
  const old = G.store.get('save', null), base = { v: 2, xp: 0, log: {}, rod: 0, bait: 0, float: 0, coins: 0, basket: [], rods: [0], baits: [0, 1], floats: [0], place: 'lake', boats: 0 };
  G.save = { ...base, ...(old && typeof old === 'object' ? old : {}) };
  if (old && !old.v) { let l = 1; while (l < 10 && G.save.xp >= LV[l + 1]) l++; G.save.v = 2; G.save.rods = [1, 2, 4, 6].flatMap((n, i) => n <= l || i === G.save.rod ? [i] : []); G.save.baits = [1, 1, 2, 3].flatMap((n, i) => n <= l || i === G.save.bait ? [i] : []); G.save.coins = Math.min(400, Math.round(G.save.xp * .4)); G.welcome = G.save.xp > 0; G.store.set('save', G.save); }
  if (!G.PLACES[G.save.place]) G.save.place = 'lake'; G.startPlace = G.save.place; G.save.basket = G.save.basket.filter(b => b && G.SP[b.id] && b.c > 0);
}
G.level = () => { let l = 1; while (l < 10 && G.save.xp >= LV[l + 1]) l++; return l; };
G.known = place => G.SPECIES.filter(s => G.save.log[s.id] && (!place || s.place === place)).length;
G.priceUp = () => 1 + .03 * (G.level() - 1);
G.worth = d => Math.max(2, Math.round(d.s.pts * (.62 + .95 * d.k) * G.priceUp()));
const rod = () => G.RODS[G.save.rod], flt = () => G.save.float;
const persist = G.persist = () => G.store.set('save', G.save);

const end = V(), v1 = V(), v2 = V(), fwd = V(), right = V(), from = V(), to = V(), EYE = V(0, 2.32, .55), EYE0 = V(0, 2.32, .55), eyeFrom = V();
// The angler: standing on the jetty, or sitting in the boat. h is the heading, turning right from -Z.
const A = G.A = { x: 0, z: 0, h: 0, v: 0, boat: false, st: 0 }; let eyeT = 0, bumpT = 0;
const PB = V(.8, -.7, -1.4), PT = V(), PH = V(), UP = V(0, 1, 0), MX = new THREE.Matrix4();
const MOOR = [-2.75, -2, -.06], wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), away = (x, z) => Math.hypot(x - A.x, z - A.z), bear = (x, z) => wrap(Math.atan2(x - A.x, -(z - A.z)) - A.h);
let camYaw = 0, camPitch = -.1, camRoll = 0, rodYaw = 0, rodEl = .7, liftV = 0, sideV = 0, hopY = 0, bobY = 0, wt = null, fight = null, landT = 0, swingT = 0, shown = null, ringMesh, rises = [], riseT = 4, buzzN = 0, buzzK = 0, tickT = 0, creakT = 0, pLift = 0;
const set = p => { S.phase = p; S.t = 0; G.ui.phase(p); };
const buzz = (k, pat) => { buzzN++; buzzK = k; if (I.mode !== 'remote') G.buzz(pat); };
G.BUZZ = [0, [25], [70, 40, 160], [40], [18], [200], [14], [28], [55]]; // 6 to 8: the line tightening
const say = (m, pop) => G.ui.msg(m, pop);

G.zone = (x, z) => G.place.zone(x, z);
G.spotAt = (x, z) => G.place.spots.find(s => Math.hypot(s[0] - x, s[1] - z) < 13);
const riseAt = (x, z) => rises.find(r => Math.hypot(r.x - x, r.z - z) < 3.6);
G.choose = (x, z, bait, day, hot) => { const zn = G.zone(x, z), t = Math.floor(day) % 4, w = G.W.i, rare = (hot ? .012 : .035) * (flt() === 5 ? .45 : 1) * (G.spotAt(x, z) ? .6 : 1), pool = G.SPECIES.filter(s => s.place === G.place.id).map(s => [s, (s.need && G.known('lake') < s.need) ? 0 : (s.zone[zn] || 0) * s.time[t] * s.wx[w] * s.bait[bait] / (1 + s.pts * rare) * (s.str > rod().line * 1.35 ? .35 : 1)]); let sum = pool.reduce((a, b) => a + b[1], 0); if (sum <= 0) return G.SP[G.place.first]; let r = Math.random() * sum; for (const [s, w] of pool) if ((r -= w) < 0) return s; return G.SP[G.place.first]; };

G.buildGame = scene => {
  const g = new THREE.RingGeometry(.82, 1, 40); g.rotateX(-Math.PI / 2); ringMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide })); ringMesh.renderOrder = 3; ringMesh.visible = false; scene.add(ringMesh);
  // buoys mark the good spots that only the boat reaches
  const bg = G.weld([{ g: new THREE.SphereGeometry(.42, 20, 14), c: '#7d3a26', c2: '#b8573a' }, { g: new THREE.CylinderGeometry(.028, .035, 2.6, 8), c: '#6b5a45', c2: '#8f7d62', k: 1, m: G.M4([0, 1.4, 0]) }, { g: new THREE.PlaneGeometry(.95, .55, 8, 2), c: '#a63d2a', k: 4, m: G.M4([.5, 2.4, 0]) }, { g: new THREE.TorusGeometry(.42, .035, 7, 24), c: '#8f7d5c', c2: '#ab9871', k: 4, m: G.M4([0, 0, 0], [1.57, 0, 0]) }], 7), bm = G.mat({ side: THREE.DoubleSide });
  G.buoys = [0, 1, 2].map(() => { const b = new THREE.Mesh(bg, bm); b.layers.enable(1); b.scale.setScalar(1.15); scene.add(b); return b; }); G.scene = scene; end.set(.3, 1.2, -1.6); arrive();
};
const arrive = () => { G.newShoal(); G.buoys.forEach((b, i) => { const s = G.place.spots[i]; b.visible = !!s; if (s) b.position.set(s[0], 0, s[1]); }); };
const dropFish = () => { if (S.fish) { G.scene.remove(S.fish); S.fish.material.dispose(); S.fish = null; } };
const spawn = (s, x, z) => { dropFish(); const f = S.fish = G.makeFish(s.id), first = !G.known(), big = G.spotAt(x, z) ? 1.35 : G.W.i === 3 ? 1.6 : 2.1, k = first ? .25 : Math.pow(Math.random(), big), kg = lerp(s.kg[0], s.kg[1], k), cm = s.cm * Math.cbrt(kg / s.kg[1]); f.userData.f = { s, kg, cm, k, pow: s.str * (.72 + .55 * k) }; f.scale.setScalar(cm / 100 * 1.12); f.position.set(x, -.8, z); G.scene.add(f); return f; };
G.home = () => { S.catch = null; dropFish(); wt = fight = shown = null; I.hold = false; I.reel = I.spin = 0; I.cast = null; I.strike = 0; S.power = 0; S.T = 0; S.dragging = 0; set('idle'); };
const target = (yaw, pow) => { const max = lerp(5.5, 39 + G.save.rod * 2.5 + (flt() === 2 ? 6 : 0), pow), sx = Math.sin(A.h + yaw), cz = -Math.cos(A.h + yaw); let d = 0; for (let t = 4; t <= max; t += 1) { if (!G.inWater(A.x + sx * t, A.z + cz * t)) { if (d) break; if (t > 9) break; continue; } d = Math.min(max, t + .99); if (!G.inWater(A.x + sx * d, A.z + cz * d)) d = t; } return d ? v2.set(A.x + sx * d, 0, A.z + cz * d) : null; };
const aimYaw = () => clamp(I.mode === 'manual' ? I.aim : I.side * .95, -1.0, 1.0);

const doCast = (pow, yaw) => { const p = target(yaw, pow); if (!p) return say('Turn toward the water'); to.copy(p); S.castPow = pow; swingT = .34; S.phase = 'swing'; S.t = 0; G.ui.phase('fly'); };
const launch = () => { from.copy(G.rod.tip); S.fly = .55 + from.distanceTo(to) * .026; G.sfx('cast', S.castPow); set('fly'); };
const speed = () => [1, 1.3, 1.05, 1][G.W.i] * (flt() === 3 && (G.night > .5 || G.W.i === 2) || flt() === 4 && (G.W.i === 1 || G.W.i === 3) ? 1.35 : 1) * (G.spotAt(end.x, end.z) ? 1.25 : 1);
const landFloat = () => { end.set(to.x, 0, to.z); G.splash(to.x, to.z, 20, .7); G.ripple(to.x, to.z, 1.1); G.sfx('splash', .5); G.scare(to.x, to.z, 3); buzz(4, 18); wt = { next: G.known() ? rand(3, 8) : rand(2, 3.5), st: 'empty', x: to.x, z: to.z, pull: 0 }; const r = riseAt(to.x, to.z); if (r) wt.next *= .4; S.lure = 1; set('wait'); };
const lose = (why, sfx = 'lost') => { say(why); G.sfx(sfx); buzz(5, 200); const f = S.fish; fight = null; S.T = 0; S.dragging = 0; if (f) { S.fish = null; f.userData.gone = 2.2; ghosts.push(f); } S.phase = 'lost'; S.t = 0; G.ui.phase('lost'); };
const ghosts = [];
const hook = () => { const f = S.fish.userData.f, L = G.RODS[G.save.rod].line; fight = { q: f.pow / L, stam: 1, burst: .7, mode: 'run', mt: rand(1.2, 2.2), dir: Math.random() < .5 ? -1 : 1, ang: clamp(bear(end.x, end.z), -.72, .72), va: 0, strain: 0, slack: 0, tough: 4.5 + f.pow * 15, jump: -1, y: -.5, best: 0, rod: G.save.rod, move: Math.min(1, G.known() / 3) }; G.zones(fight, 1); /* move: the very first fish keep a still, easy bar */ fight.d = away(end.x, end.z); S.T = .4; pLift = I.lift; say('Fish on!', true); G.sfx('hook'); G.sfx('splash', .8); G.splash(end.x, end.z, 26, .9); G.ripple(end.x, end.z, 1.2); buzz(3, 60); set('fight'); };

// A strike is a tap on the button or an upward jerk of the phone.
G.strike = () => {
  if (S.pause) return; if (S.phase === 'wait') {
    if (wt.st === 'bite') return hook();
    if (wt.st === 'nibble') { say('Too soon'); G.sfx('nibble'); flee(); wt.next = rand(3, 6); hopY = .5; return; }
    hopY = Math.max(hopY, .22);
  }
};
const flee = () => { wt.st = 'empty'; const f = S.fish; if (f) { S.fish = null; f.userData.gone = 1.6; ghosts.push(f); } };
G.castNow = pow => { if (S.phase === 'idle' && !S.pause) doCast(pow, aimYaw()); };

const tickIdle = dt => {
  const manual = I.mode === 'manual'; ringMesh.visible = false;
  if (I.cast !== null) { const p = I.cast; I.cast = null; return G.castNow(p); }
  if (I.hold) { S.charge = (S.charge || 0) + dt; if (manual) { const c = S.charge / 1.15 % 2; S.power = c < 1 ? c : 2 - c; } const t = target(aimYaw(), manual ? S.power : .55); if (t) { ringMesh.visible = true; ringMesh.position.set(t.x, .06, t.z); const sc = .7 + away(t.x, t.z) * .045; ringMesh.scale.set(sc, 1, sc); ringMesh.material.opacity = manual ? .9 : .45; } }
  else if (S.charge) { const c = S.charge; S.charge = 0; if (manual) { if (c > .06) { const p = S.power; S.power = 0; return doCast(Math.max(.05, p), aimYaw()); } S.power = 0; } else if (c > .1) G.ui.nudge(); }
  // float hangs from the tip
  v1.copy(G.rod.tip); v1.y -= .62 + S.power * .1; end.lerp(v1, 1 - Math.exp(-9 * dt)); S.lure = 0;
};
const tickWait = dt => {
  const d = away(end.x, end.z), bait = G.save.bait, reel = I.hold && I.reel > .05 ? I.reel : 0;
  if (reel) { const v = 2.6 * G.RODS[G.save.rod].reel * reel * dt; end.x -= (end.x - A.x) / d * v; end.z -= (end.z - A.z) / d * v; wt.pull = 1.2; if (Math.random() < dt * 3) G.ripple(end.x, end.z, .25); if (d < 3.4) { flee(); return G.home(); } }
  if (G.place.flow && !reel && d < 46) { const [fx, fz] = G.place.flow(end.x, end.z), m = (flt() === 4 ? .35 : 1) * dt, nx = end.x + fx * m, nz = end.z + fz * m; if (G.inWater(nx, nz) && G.depth(nx, nz) > .5 && away(nx, nz) > 4) { if (S.fish && wt.st !== 'come') { S.fish.position.x += nx - end.x; S.fish.position.z += nz - end.z; } end.x = nx; end.z = nz; } }
  wt.pull = Math.max(0, wt.pull - dt); S.reel = reel;
  let base = Math.sin(S.time * 2.1) * .018 * Math.min(2.5, G.W.wind * G.place.wind); const f = S.fish;
  if (wt.st === 'empty') { wt.next -= dt * (bait === 2 ? (wt.pull > 0 ? 2.4 : .55) : wt.pull > 0 ? .5 : 1) * (riseAt(end.x, end.z) ? 1.8 : 1) * speed(); if (wt.next < 0) { const s = G.known() ? G.choose(end.x, end.z, bait, G.day, riseAt(end.x, end.z)) : G.SP[G.place.first], a = rand(6.28), r = 6.5; const n = spawn(s, end.x + Math.cos(a) * r, end.z + Math.sin(a) * r); n.userData.sp = 1.6; wt.st = 'come'; wt.ct = 0; } }
  else if (wt.st === 'come') { wt.ct += dt; const dx = end.x - f.position.x, dz = end.z - f.position.z, r = Math.hypot(dx, dz), L = f.scale.x * .5; const sp = lerp(.5, 2, smooth(L, 5, r)); const k = sp * dt / Math.max(r, .01); if (r > L + .12) { f.position.x += dx * k; f.position.z += dz * k; } f.position.y = damp(f.position.y, -.34, 1.5, dt); f.rotation.y = Math.atan2(-dz, dx); f.userData.u.uPh.value += dt * (4 + sp * 5); if (r <= L + .14 || wt.ct > 9) { wt.st = 'nibble'; wt.n = 1 + Math.floor(rand(0, flt() === 1 ? 1.3 : 1.4 + f.userData.f.s.wary * 4)); wt.nt = rand(.35, .9); } if (wt.pull > .9 && bait !== 2 && reel) { flee(); wt.next = rand(3, 6); } }
  else if (wt.st === 'nibble') { f.userData.u.uPh.value += dt * 5; wt.nt -= dt; if (wt.nt < 0) { if (wt.n-- > 0) { wt.dip = .3; wt.nt = rand(.55, 1.35); G.sfx('nibble'); G.ripple(end.x, end.z, .45); buzz(1, 25); G.ui.tip('nibble'); } else { wt.st = 'bite'; wt.bt = lerp(1.35, .95, f.userData.f.s.wary) + (I.mode === 'remote' ? .4 : I.mode === 'tilt' ? .2 : 0) + (G.known() ? 0 : .8) + (flt() === 1 ? .3 : 0); G.sfx('bite'); G.ripple(end.x, end.z, 1.1); G.splash(end.x, end.z, 10, .5); buzz(2, G.BUZZ[2]); say('Strike!', true); G.ui.phase('bite'); } } }
  else if (wt.st === 'bite') { base = -.32; f.userData.u.uPh.value += dt * 14; f.position.y = -.5; wt.bt -= dt; if (wt.bt < 0) { say('It let go'); G.sfx('nibble'); flee(); wt.next = rand(4, 8); G.ui.phase('wait'); } }
  wt.dip = Math.max(0, (wt.dip || 0) - dt); if (wt.dip > 0) base -= Math.sin(wt.dip / .3 * Math.PI) * .11;
  hopY = Math.max(0, hopY - dt * 1.2); bobY = damp(bobY, base + hopY, wt.st === 'bite' ? 22 : 12, dt); end.y = bobY;
};
// One set of limits for the bar, the line's color, the creak, the hints and the snapping. In units of tension:
// slack below lo, green from lo to hi, amber up to red, and beyond red the line gives way. gold0 to gold1 is the best of the green.
// A stronger rod has a wider green, a running fish narrows it and a resting one widens it.
G.GREEN = [[.17, .72], [.16, .76], [.15, .8], [.14, .84], [.13, .88]]; G.AMBER = .15; G.TMAX = 1.14;
G.GOLD = 2; G.EASE = .065;
const MOVE = { run: [.03, -.06], swim: [0, 0], rest: [-.03, .05] };
G.zones = (F, dt) => { const [a, b] = G.GREEN[F.rod ?? 0], m = F.move ?? 1, [p, q] = MOVE[F.mode], k = F.lo === undefined ? 1 : 1 - Math.exp(-4 * dt); F.lo = lerp(F.lo ?? 0, a + p * m, k); F.hi = lerp(F.hi ?? 0, b + q * m, k); F.red = F.hi + G.AMBER; const w = F.hi - F.lo; F.gold0 = F.lo + w * .5; F.gold1 = F.lo + w * .75; };
G.fightStep = (F, inp, L, reelK, dt) => { // the pure rules, shared with the tests
  F.mt -= dt; const tired = F.stam < .08; if (F.mt < 0) { const r = Math.random(); if (F.mode === 'run' || tired) { F.mode = 'rest'; F.mt = rand(1.6, 3.1) * (1.35 - F.stam * .5); } else if (r < .74) { F.mode = 'run'; F.mt = rand(1.1, 2.7) * (.55 + .5 * F.stam); if (Math.random() < .55) F.dir *= -1; F.fresh = true; } else { F.mode = 'swim'; F.mt = rand(.8, 1.8); F.dir *= -1; } }
  if (F.d < 6 && F.stam > .22 && F.mode !== 'run') { F.mode = 'run'; F.mt = rand(1.4, 2.4); F.fresh = true; } // a last dash when it sees the jetty
  F.burst = damp(F.burst, { run: 1, swim: .6, rest: .24 }[F.mode], 3.2, dt);
  G.zones(F, dt); const s = (G.GREEN[F.rod ?? 0][1] + G.AMBER) / .97; // the rod's strength is already in q, so its wider green is drawn to scale and not counted twice
  const pow = F.q * (1 - G.EASE * (F.move ?? 1)) * F.burst * (.36 + .64 * F.stam), r = clamp(.5 + inp.lift * .5), k = +inp.reel, counter = clamp(-inp.side * F.dir, -1, 1) * Math.min(1, F.burst * 1.4);
  const want = pow * (.5 + .62 * r) + k * (.19 + .52 * pow) + .07 * r + Math.max(0, inp.pump) * .05 + (F.mode === 'run' ? Math.max(0, counter) * .05 : 0); const T0 = F.T ?? .4; F.T = damp(T0, want * s, 5.5, dt); const T = F.T; F.v = damp(F.v ?? 0, (T - T0) / dt, 7, dt); F.inGold = T > F.gold0 && T < F.gold1;
  F.stam = Math.max(0, F.stam - dt * (T > F.lo ? .35 + Math.min(T / s, 1) * .9 : .06) * (F.inGold ? G.GOLD : (T > F.hi ? .75 : 1) * (1 - .1 * (F.move ?? 1))) * (1 + .55 * Math.max(0, counter) - .3 * Math.max(0, -counter)) / F.tough * (F.mode === 'rest' ? .8 : 1.15));
  const out = pow * 3.9 * (1.12 - .55 * r) * (1 - .65 * k) * (F.mode === 'rest' ? .15 : 1), inn = k * 2.2 * reelK * (1 - .8 * Math.min(1, pow)) + clamp(inp.pump, -.6, 3) * .5; F.d = clamp(F.d + (out - inn) * dt, 2, 58); F.out = k > .3 ? 0 : clamp(out / 3);
  F.va = damp(F.va, F.dir * F.burst * .16 * (1 - .75 * Math.max(0, counter)) * Math.min(1.6, 14 / Math.max(F.d, 5)), 2, dt); F.ang += F.va * dt; if (Math.abs(F.ang) > .72) { F.ang = clamp(F.ang, -.75, .75); F.dir = -Math.sign(F.ang); }
  F.strain = T > F.red ? F.strain + ((T - F.red) / s + .07) * dt * 2.6 : Math.max(0, F.strain - dt * .7); F.slack = T < .1 * s ? F.slack + dt : Math.max(0, F.slack - dt * 2);
  return F.strain > 1 ? 'snap' : F.slack > 2.6 ? 'off' : F.d < 3.6 ? 'land' : '';
};
const tickFight = dt => {
  const F = fight, f = S.fish, fd = f.userData.f; const pump = (I.lift - pLift) / Math.max(dt, .008); pLift = I.lift; sideV = damp(sideV, pump, 12, dt);
  const res = G.fightStep(F, { lift: I.lift, side: I.side, reel: I.hold ? I.reel : 0, pump: clamp(sideV, -3, 6) }, 1, G.RODS[G.save.rod].reel, dt); S.T = F.T; S.dist = F.d; S.stam = F.stam; S.dragging = F.mode === 'run' && F.out > .12 ? F.out : 0; S.reel = I.hold && I.reel > .05 ? I.reel : 0; S.mode = F.mode; S.dir = F.dir; S.strain = F.strain; S.lo = F.lo; S.hi = F.hi; S.red = F.red; S.gold0 = F.gold0; S.gold1 = F.gold1; S.inGold = F.inGold; S.v = F.v;
  S.near = clamp((F.T - F.hi + .05) / (G.AMBER + .1)); // 0 in the green, 1 past the red line
  creakT -= dt; if (S.near > 0 && creakT < 0) { creakT = lerp(.36, .13, S.near); G.sfx('creak', S.near); const n = S.near < .35 ? 6 : S.near < .7 ? 7 : 8; buzz(n, G.BUZZ[n]); }
  if (F.fresh) { F.fresh = false; buzz(3, 40); if (fd.s.jump && Math.random() < .5 && F.d < 32) F.jump = 0; }
  let wa = A.h + F.ang, x = A.x + Math.sin(wa) * F.d, z = A.z - Math.cos(wa) * F.d; if (F.d > 4.5 && !G.inWater(x, z)) { F.d -= 9 * dt; let side = 0; for (const a of [.12, -.12, .3, -.3, .55, -.55]) if (Math.abs(F.ang + a) < .75 && G.inWater(A.x + Math.sin(wa + a) * F.d, A.z - Math.cos(wa + a) * F.d)) { side = Math.sign(a); break; } if (side) { F.dir = side; F.ang += side * dt * .8; } } let y = -.18 - f.scale.x * .1 - F.burst * .12, tilt = 0;
  if (F.jump >= 0) { const j0 = F.jump; F.jump += dt / .95; const h = .9 + fd.k * .6; y = Math.sin(Math.min(1, F.jump) * Math.PI) * h - .15; tilt = Math.cos(Math.min(1, F.jump) * Math.PI) * 1.0; if (j0 === 0 || F.jump >= 1) { G.splash(x, z, 40, 1 + f.scale.x * .4); G.ripple(x, z, 1.6); G.sfx('splash', 1.2); } if (F.jump >= 1) F.jump = -1; }
  f.scale.setScalar(fd.cm / 100 * 1.12 * clamp(F.d / 11, 1, 2)); f.position.set(x, y, z); const swim = Math.atan2(F.dir * Math.sin(wa) + (F.mode === 'run' ? Math.cos(wa) * .8 : -Math.cos(wa) * .7), F.dir * Math.cos(wa) + (F.mode === 'run' ? Math.sin(wa) * .8 : 0)); let dh = swim - f.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); f.rotation.y += dh * Math.min(1, dt * 5); f.rotation.z = damp(f.rotation.z, tilt, 14, dt); f.userData.u.uPh.value += dt * (7 + F.burst * 16); f.userData.u.uAmp.value = .05 + F.burst * .05;
  const L = f.scale.x * .5; end.set(x + Math.cos(f.rotation.y) * L, y + Math.sin(f.rotation.z) * L, z - Math.sin(f.rotation.y) * L);
  tickT -= dt; if (tickT < 0) { tickT = .22; if (F.burst > .5) { G.ripple(end.x, end.z, .35 + F.burst * .4); if (F.burst > .8) G.splash(end.x, end.z, 5, .45); } }
  G.rod.vib = damp(G.rod.vib, F.burst > .8 ? .5 : .12, 6, dt);
  if (res === 'snap') { S.lure = 0; lose('The line broke', 'snap'); } else if (res === 'off') lose('It slipped the hook'); else if (res === 'land') { landT = 0; v1.copy(f.position); f.userData.p0 = v1.clone(); f.userData.r0 = f.rotation.y; G.splash(x, z, 50, 1.2); G.ripple(x, z, 1.8); G.sfx('splash', 1.4); buzz(2, G.BUZZ[2]); set('land'); }
};
const showPose = (cam, L) => { const h = 2 * Math.tan(cam.fov * D / 2), w = h * cam.aspect, frac = lerp(.42, .8, smooth(.2, 1.5, L)), dist = Math.max(.75, L / (w * Math.min(frac, frac * 1.25 / cam.aspect * 1.0 + .05)), L * .62 / h); fwd.set(0, 0, -1).applyQuaternion(cam.quaternion); right.set(1, 0, 0).applyQuaternion(cam.quaternion); v2.copy(cam.position).addScaledVector(fwd, dist); v2.y += h * dist * (cam.aspect < 1 ? .1 : .13); if (cam.aspect > 1.6 && innerHeight < 500) v2.addScaledVector(right, -w * dist * .16); return v2; };
const tickLand = (dt, cam) => { const f = S.fish, k = smooth(0, 1, landT += dt / 1.05), p = showPose(cam, f.scale.x); f.position.lerpVectors(f.userData.p0, p, k); f.position.y += Math.sin(k * Math.PI) * .6; pose(f, dt, k); if (landT >= 1) { const d = f.userData.f; shown = f; finish(d); } };
const pose = (f, dt, k) => { f.userData.u.uPh.value += dt * (k < 1 ? 14 : 5.5 + Math.max(0, Math.sin(S.time * 1.3)) * 7); f.userData.u.uAmp.value = lerp(.1, .045, k); f.rotation.y = lerp(f.userData.r0, camYawRot() + Math.sin(S.time * .7) * .28, k); f.rotation.z = lerp(f.rotation.z, .1 + Math.sin(S.time * 1.1) * .05, Math.min(1, dt * 5)); const L = f.scale.x * .5; end.copy(f.position); end.x += Math.cos(f.rotation.y) * L; end.z -= Math.sin(f.rotation.y) * L; end.y += Math.sin(f.rotation.z) * L; };
const camYawRot = () => -camYaw - A.h;
const finish = d => { const l0 = G.level(), e = G.save.log[d.s.id], isNew = !e, best = !e || d.kg > e.kg, pts = Math.round(d.s.pts * (.7 + d.k * 1.1) * (isNew ? 2 : 1)); G.save.xp += pts; G.save.log[d.s.id] = { n: (e?.n || 0) + 1, kg: best ? d.kg : e.kg, cm: best ? d.cm : e.cm }; const l1 = G.level(); S.catch = { d, coins: G.worth(d), free: !!d.s.free, bonus: Math.max(2, Math.round(pts * .35)) }; persist(); G.sfx('win'); set('caught'); G.ui.caught(d, { isNew, best: best && !isNew, pts, l0, l1 }); };

// After a catch: into the basket to sell, or back into the water.
G.keep = () => { const c = S.catch; if (!c || S.phase !== 'caught') return; if (c.free) return G.letGo(); G.save.basket.push({ id: c.d.s.id, kg: Math.round(c.d.kg * 1000) / 1000, c: c.coins }); persist(); G.sfx('nibble'); G.home(); };
G.letGo = () => { const c = S.catch; if (!c || S.phase !== 'caught') return; if (c.free) G.save.coins += c.coins; else G.save.xp += c.bonus; persist(); const x = A.x + Math.sin(A.h + .35) * 3.2, z = A.z - Math.cos(A.h + .35) * 3.2; G.splash(x, z, 40, 1); G.ripple(x, z, 1.5); G.sfx('splash', 1); if (c.free) G.sfx('coin'); G.home(); };
G.sellAll = () => { const n = G.save.basket.reduce((a, b) => a + b.c, 0); G.save.coins += n; G.save.basket = []; persist(); if (n) G.sfx('coin'); return n; };
G.buy = (kind, i) => { const list = { rod: G.RODS, bait: G.BAITS, float: G.FLOATS }[kind], own = G.save[kind + 's']; if (!own.includes(i)) { if (G.save.coins < list[i].cost) return false; G.save.coins -= list[i].cost; own.push(i); G.sfx('coin'); } G.save[kind] = i; if (kind === 'rod') G.setRod(i); if (kind === 'float') G.setFloat(i); persist(); return true; };

// The boat. One button does the next sensible thing; which one is told by boatStep.
G.boatStep = () => S.phase === 'row' ? (Math.hypot(A.x - MOOR[0], A.z - MOOR[1]) < 6.5 ? 'off' : 'fish') : S.phase === 'idle' ? (A.boat ? 'row' : 'take') : '';
const glide = () => { eyeFrom.copy(EYE); eyeT = 1; };
const standOnJetty = () => { Object.assign(A, { x: 0, z: 0, h: 0, v: 0, boat: false }); G.boat.position.set(-2.75, .03, -2.4); G.boat.rotation.y = .06; G.U.uLampPos.value.set(1.4, 2.1, -1.65); };
G.boatAct = () => { const s = G.boatStep(); if (!s || S.pause) return; I.hold = false; S.charge = 0; S.power = 0; I.cast = null;
  if (s === 'take') { glide(); Object.assign(A, { st: 0, x: MOOR[0], z: MOOR[1], h: MOOR[2], v: 0, boat: true }); camYaw = wrap(camYaw - MOOR[2]); I.aim = 0; G.save.boats++; persist(); set('row'); } else if (s === 'row') set('row'); else if (s === 'off') { glide(); camYaw = wrap(camYaw + A.h); standOnJetty(); I.aim = 0; G.home(); } else { if (G.depth(A.x, A.z) < .7) return say('Too shallow here'); A.v = 0; I.aim = 0; const sp = G.spotAt(A.x, A.z); if (sp) say(sp[2]); G.home(); } };
const tickRow = dt => {
  const go = I.hold, wind = G.W.wind, side = clamp(I.side, -1, 1); if (go) { const a = A.st; A.st += dt / 1.15; if (Math.floor(a) !== Math.floor(A.st) || a === 0) { G.sfx('oar'); buzz(1, 12); } } else A.st = A.st % 1 > .03 && A.st % 1 < .97 ? A.st + dt / 1.15 : Math.round(A.st);
  const pull = go ? Math.max(0, Math.sin(A.st * 6.2832)) : 0; A.v += (pull * 7.4 * (wind > 1.9 ? .78 : 1) - A.v * .56) * dt; A.h = wrap(A.h + side * dt * .95 * (.32 * (go ? 1 : .4) + .68 * Math.min(1, A.v / 2.2)));
  const sx = Math.sin(A.h), cz = -Math.cos(A.h), ok = (x, z) => G.inWater(x, z) && G.depth(x, z) > .5; let nx = A.x + sx * A.v * dt, nz = A.z + cz * A.v * dt; if (G.place.flow) { const [fx, fz] = G.place.flow(A.x, A.z); if (ok(A.x + fx * dt, A.z + fz * dt)) { nx += fx * dt * .8; nz += fz * dt * .8; } }
  if (ok(nx, nz) && ok(nx + sx * 1.9, nz + cz * 1.9) && !(Math.abs(nx) < 2.1 && nz > -2.4)) { A.x = nx; A.z = nz; } else { A.v *= Math.exp(-6 * dt); if ((bumpT -= dt) < 0 && go) { bumpT = 3; say(G.place.range(nx + sx * 3, nz + cz * 3) ? 'Too shallow, turn away' : 'That is far enough'); buzz(3, 40); } }
  if (pull > .5 && Math.random() < dt * 26) for (const s of [1, -1]) { const x = A.x - cz * s * 2.2 + sx * .2, z = A.z + sx * s * 2.2 + cz * .2; G.splash(x, z, 2, .4); if (Math.random() < .2) G.ripple(x, z, .55); }
  let best = null; for (const s of G.place.spots) { const d = Math.hypot(s[0] - A.x, s[1] - A.z); if (!best || d < best.d) best = { d, name: s[2], a: bear(s[0], s[1]) }; } S.row = { depth: G.depth(A.x, A.z), spot: best, zone: G.place.zones[G.zone(A.x, A.z)] };
  v1.copy(G.rod.tip); end.lerp(v1, 1 - Math.exp(-9 * dt));
};
// Travel to another place. ui.js covers the screen while the new one is drawn.
G.travel = id => { dropFish(); for (const f of ghosts) { G.scene.remove(f); f.material.dispose(); } ghosts.length = 0; rises = []; standOnJetty(); I.aim = 0; camYaw = 0; eyeT = 0; EYE.copy(EYE0); G.goPlace(id); G.save.place = G.place.id; persist(); arrive(); G.home(); };

G.tick = (dt, cam) => {
  if (S.pause) { G.rod.update(cam, end, dt); return; }
  S.time += dt; S.t += dt; S.reel = 0; S.held = I.hold ? (S.held || 0) + dt : 0; const ph = S.phase;
  if (I.strike) { I.strike = 0; G.strike(); }
  if (ph !== 'title') G.tickWeather(dt); G.setTime(G.day + (ph !== 'title' ? dt / 165 : 0));
  if (ph === 'idle') tickIdle(dt); else { ringMesh.visible = false; I.cast = null; S.charge = 0; }
  if (ph === 'swing') { end.lerp(v1.copy(G.rod.tip).add(v2.set(0, -.5, .2)), 1 - Math.exp(-10 * dt)); if (S.t > .2) launch(); }
  else if (ph === 'fly') { const k = Math.min(1, S.t / S.fly); end.lerpVectors(from, to, k); end.y += Math.sin(k * Math.PI) * (1.2 + from.distanceTo(to) * .13); if (k >= 1) landFloat(); }
  else if (ph === 'row') tickRow(dt); else if (ph === 'wait') tickWait(dt); else if (ph === 'fight') tickFight(dt); else if (ph === 'land') tickLand(dt, cam);
  else if (ph === 'caught' && shown) { shown.position.copy(showPose(cam, shown.scale.x)); shown.position.y += Math.sin(S.time * 1.2) * .012; pose(shown, dt, 1); if (Math.random() < dt * 5) G.splash(shown.position.x, shown.position.z, 1, .12, shown.position.y - .1); }
  else if (ph === 'lost') { v1.copy(G.rod.tip); v1.y -= .6; end.lerp(v1, 1 - Math.exp(-3 * dt)); if (S.t > 1.5) G.home(); }
  else if (ph === 'title') { v1.copy(G.rod.tip); v1.y -= .62; end.lerp(v1, 1 - Math.exp(-9 * dt)); }
  for (let i = ghosts.length; i--;) { const f = ghosts[i], u = f.userData; u.gone -= dt; f.position.x += Math.cos(f.rotation.y) * -2 * dt; f.position.z += Math.sin(f.rotation.y) * 2 * dt; f.position.y -= dt * .9; u.u.uPh.value += dt * 18; if (u.gone < 0) { G.scene.remove(f); f.material.dispose(); ghosts.splice(i, 1); } }

  // rings where fish are feeding
  riseT -= dt; if (riseT < 0 && rises.length < 2) { riseT = rand(9, 18); for (let i = 0; i < 12; i++) { const a = A.h + rand(-.85, .85), d = rand(9, 34), x = A.x + Math.sin(a) * d, z = A.z - Math.cos(a) * d; if (G.inWater(x, z) && G.depth(x, z) > .8) { rises.push({ x, z, life: rand(26, 40), t: 0 }); break; } } }
  rises = rises.filter(r => { r.life -= dt; r.t -= dt; if (r.t < 0) { r.t = rand(1.1, 2.4); const x = r.x + rand(-1, 1), z = r.z + rand(-1, 1); G.ripple(x, z, .8); if (Math.random() < .3) { G.splash(x, z, 12, .7); if (Math.hypot(x, z) < 22) G.sfx('splash', .15); } } return r.life > 0 && away(r.x, r.z) < 60; }); S.rises = rises;
  G.buoys.forEach((b, i) => { b.position.y = Math.sin(S.time * 1.1 + i * 2) * .06 * G.W.wind; b.rotation.z = Math.sin(S.time * .9 + i) * .09; b.rotation.y = i + S.time * .1; });

  // the eye: on the jetty, or low in the boat and moving with it
  if (A.boat) { const s = Math.sin(A.h), c = Math.cos(A.h), b = G.boat; b.position.x = A.x + s * .5; b.position.z = A.z - c * .5; b.rotation.order = 'YXZ'; b.rotation.y = -A.h; EYE.set(A.x, 1.5 + (b.position.y - .03) * 1.4, A.z); G.U.uLampPos.value.set(A.x + s * 2.1, 1.5, A.z - c * 2.1); G.U.uLamp.value *= .3; } else EYE.copy(EYE0);
  if (eyeT > 0) { eyeT = Math.max(0, eyeT - dt / .9); EYE.lerp(eyeFrom, smooth(0, 1, eyeT)); }
{ // the paddle: reach forward, pull back, change sides
    const pd = G.paddle; pd.visible = ph === 'row'; if (pd.visible) { const st = A.st % 1, side = Math.floor(A.st) % 2 ? -1 : 1, on = I.hold || st > .03, pull = clamp(st / .5), rec = clamp((st - .5) / .5), narrow = cam.aspect < .8 ? .6 : 1, low = cam.aspect < .8 ? -.86 : -.95; const bx = (on ? st < .5 ? side : lerp(side, -side, smooth(.1, .9, rec)) : side * .8) * .8 * narrow, by = on ? st < .5 ? low : low + Math.sin(rec * Math.PI) * (.5 + (-.95 - low) * .8) : -.68, bz = on ? st < .5 ? lerp(-1.95, -1.05, pull) : lerp(-1.05, -1.95, rec) : -1.65;
      PB.set(damp(PB.x, bx, 16, dt), damp(PB.y, by, 16, dt), damp(PB.z, bz, 16, dt)); PT.set(-PB.x * .3, -.36 + (PB.y - low) * .25, PB.z * .24 - .28); v1.copy(PT).applyAxisAngle(v2.set(0, 1, 0), -A.h).add(EYE); fwd.copy(PB).applyAxisAngle(v2, -A.h).add(EYE); pd.position.copy(v1); v1.sub(fwd).normalize(); right.set(Math.cos(A.h), 0, Math.sin(A.h)); right.addScaledVector(v1, -right.dot(v1)).normalize(); v2.crossVectors(right, v1); pd.quaternion.setFromRotationMatrix(MX.makeBasis(right, v1, v2)); const sd = PB.x < 0 ? -1 : 1; G.arms.forEach((a, i) => { const s = i ? 1 : -1, u = a.userData, to = s === sd ? 1 : 0, fresh = !a.visible; a.visible = true; u.at = fresh ? to : damp(u.at, to, 9, dt); const off = 4 * u.at * (1 - u.at) * .055; // the hands trade places on the shaft as the blade changes sides
        PH.copy(pd.position).addScaledVector(v1, -.005 - .44 * u.at); v2.set(s * off, off * .3, off * .6).applyAxisAngle(UP, -A.h); PH.add(v2); v2.set(s * .33, -.74, -.1).applyAxisAngle(UP, -A.h).add(EYE); G.poseArm(a, PH, fwd.copy(v1).multiplyScalar(s * sd), v2, fresh ? 1 : 1 - Math.exp(-15 * dt)); }); } else G.arms.forEach(a => a.visible = false); }

  // where the rod and the eye point
  const F = ph === 'fight', out = F || ph === 'wait' || ph === 'fly', aim = aimYaw(), fa = wrap(Math.atan2(end.x - EYE.x, -(end.z - EYE.z)) - A.h), motion = I.mode !== 'manual';
  const row = ph === 'row', wantYaw = row ? I.side * .2 : ph === 'title' ? .1 + Math.sin(S.time * .12) * .16 : F ? fa * .92 : out ? lerp(aim, fa, .85) * .95 : ph === 'land' || ph === 'caught' ? camYaw : aim * .86; camYaw = damp(camYaw, clamp(wantYaw, -1.1, 1.1), F ? 3 : 4.2, dt);
  const portrait = cam.aspect < .8, far = clamp(away(end.x, end.z) / 30); const wantP = row ? (portrait ? -.2 : -.16) : (portrait ? -.13 : -.1) - (out ? (1 - far) * .1 : 0) + (S.phase === 'title' ? .05 : 0) + (F ? .1 : 0); camPitch = damp(camPitch, wantP, 3, dt);
  let el = .72, yw = 0;
  if (ph === 'idle') { if (motion) { el = clamp(.62 + I.swing * 1.1, -.15, 2.2); yw = (aim * .14); } else el = I.hold ? lerp(.8, 2.0, Math.min(1, S.charge * 2.2 || 0) * (.75 + .25 * S.power)) : .72 + I.lift * .1; }
  else if (ph === 'swing') el = lerp(1.9, .3, smooth(.02, .2, S.t)); else if (ph === 'fly') el = lerp(.28, .6, smooth(.2, 1, S.t));
  else if (ph === 'wait') { el = .55 + (motion ? clamp(I.swing, -.5, .9) * .8 : I.lift * .16) + hopY * .8; yw = (motion ? I.side : I.side * .3) * .35; }
  else if (F) { el = (portrait ? .5 : .4) + I.lift * .42; yw = I.side * (portrait ? .34 : .55); } else if (ph === 'land' || ph === 'caught') { el = 1.25; yw = .2; } else if (ph === 'lost') el = .9;
  rodEl = damp(rodEl, el, ph === 'swing' ? 26 : motion && ph === 'idle' ? 22 : 10, dt); rodYaw = damp(rodYaw, yw, 10, dt);
  const sway = G.calm ? 0 : 1, bx = Math.sin(S.time * .7) * .008 * sway, by = Math.sin(S.time * 1.1) * .008 * sway, sh = F && S.T > S.red - .1 && !G.calm ? Math.min(.012, (S.T - S.red + .1) * .02) : 0;
  cam.position.set(EYE.x + bx + rand(-sh, sh), EYE.y + by + rand(-sh, sh), EYE.z); camRoll = damp(camRoll, (F ? -I.side * .03 : row ? -I.side * .02 : 0) * sway + (A.boat ? G.boat.rotation.z * .5 : 0), 4, dt); cam.rotation.set(camPitch + (A.boat ? G.boat.rotation.x * .5 : 0), -camYaw - A.h, camRoll, 'YXZ'); cam.updateMatrixWorld();
  fwd.set(0, 0, -1).applyQuaternion(cam.quaternion); right.set(1, 0, 0).applyQuaternion(cam.quaternion); v1.set(0, 1, 0).applyQuaternion(cam.quaternion);
  const show = ph === 'land' || ph === 'caught' ? 1 : 0; S.lower = damp(S.lower || 0, show, 5, dt); const side = portrait ? .13 : .3;
  G.rod.base.copy(cam.position).addScaledVector(fwd, .8).addScaledVector(right, side + I.side * .05 * (F ? 1 : 0) + S.lower * .1).addScaledVector(v1, (portrait ? -.36 : -.29) + (F ? I.lift * .06 : 0) - S.lower * .1);
  G.rod.visible(!row && !(A.boat && eyeT > .4)); const Y = A.h + camYaw + rodYaw - (portrait ? .05 : .1) * (1 - S.lower); G.rod.dir.set(Math.sin(Y) * Math.cos(rodEl), Math.sin(rodEl), -Math.cos(Y) * Math.cos(rodEl));
  const bend = F ? clamp(.16 + S.T * .62, 0, .8) : ph === 'wait' ? (wt?.st === 'bite' ? .3 : S.reel ? .16 : .05) : ph === 'swing' ? -.0 : show ? .3 : .05; G.rod.bend = damp(G.rod.bend, bend, F ? 9 : 7, dt); if (!F) G.rod.vib = damp(G.rod.vib, wt?.st === 'bite' && ph === 'wait' ? 1 : 0, 9, dt);
  G.rod.slack = damp(G.rod.slack, F ? clamp(.35 - S.T) * 1.2 : ph === 'wait' ? (wt?.st === 'bite' ? .05 : S.reel ? .08 : .3) : ph === 'fly' ? -.12 : 0, 6, dt); G.rod.floats = ph === 'wait';
  // The handle turns with the player's thumb. The left hand is on it while it turns, and on the rod while a fish takes line.
  if (S.reel) G.rod.crank += dt * I.spin; else if (S.dragging) G.rod.crank -= dt * 24 * S.dragging;
  S.idleReel = S.reel ? 0 : (S.idleReel ?? 9) + dt; S.pulled = S.dragging && F ? .7 : Math.max(0, (S.pulled || 0) - dt);
  G.rod.left = !(F || ph === 'wait') ? '' : S.reel ? 'reel' : S.pulled > 0 ? 'rod' : S.idleReel < .55 ? 'reel' : '';
  G.rod.warm = F ? clamp((S.T - S.hi + .16) / .16) : 0; G.rod.hot = F ? clamp((S.T - S.hi) / G.AMBER) : 0;
  G.rod.update(cam, end, dt);
  const b = G.rod.bob, bd = cam.position.distanceTo(end), hide = show || row || ph === 'lost' && !S.lure || F; b.visible = !hide; b.position.copy(end); b.scale.setScalar(out ? clamp(bd / 8.5, 1, 4.2) : .55); b.rotation.set(out && ph === 'wait' ? Math.sin(S.time * 1.7) * .1 : .2, 0, ph === 'wait' ? Math.cos(S.time * 1.3) * .1 + (wt?.st === 'bite' ? .5 : 0) : 0);
  if (ph === 'fly') b.rotation.x = S.t * 9;
  G.U.uCam.value.copy(cam.position);
};
G.wire = () => ({ b: { take: 1, fish: 2, row: 3, off: 4 }[G.boatStep()] || 0, pl: G.PLACE_IDS.indexOf(G.place.id), fr: S.catch?.free ? 1 : 0, ph: S.phase === 'wait' && wt?.st === 'bite' ? 'bite' : S.phase, t: Math.round(S.T * 50) / 50, l: Math.round((S.lo || 0) * 50) / 50, h: Math.round((S.hi || 0) * 50) / 50, gd: S.inGold && S.phase === 'fight' ? 1 : 0, d: Math.round(S.dist), v: buzzN, k: buzzK });
G.debug = { get wt() { return wt; }, get fight() { return fight; }, end, spawn, hook };
}
