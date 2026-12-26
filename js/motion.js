// Turns a phone's own movement into rod movement.
// pitch: how far the top edge is raised from the centre pose. side: lean or turn to the right. Radians.
{
const { clamp } = G, Q = () => new THREE.Quaternion(), e = new THREE.Euler(), q0 = Q().set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), qz = Q(), z = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0), g = new THREE.Vector3();
const M = G.motion = { on: false, pitch: 0, side: 0, rate: 0, hold: false, state: 'unknown', onCast: null, onStrike: null };
const U = new THREE.Vector3(), F = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), cal = Q(), cur = Q(), prev = Q(), tmp = Q(), inv = Q(), gl = Q(); let has = false, needCal = true, tPrev = 0, peak = 0, quiet = 0, last = 0, useG = false, gs = null;
const rad = Math.PI / 180, angle = () => (screen.orientation?.angle ?? window.orientation ?? 0) * rad;
// A rotation as a vector: axis times angle.
const logv = q => { const s = q.w < 0 ? -1 : 1, w = clamp(q.w * s, -1, 1), a = 2 * Math.acos(w), k = Math.sqrt(1 - w * w); return k < 1e-4 ? [2 * q.x * s, 2 * q.y * s, 2 * q.z * s] : [q.x * s / k * a, q.y * s / k * a, q.z * s / k * a]; };
const feed = t => {
  last = performance.now(); if (!has) { prev.copy(cur); tPrev = t; has = true; }
  if (needCal) { cal.copy(cur); needCal = false; U.copy(up).applyQuaternion(inv.copy(cal).invert()); F.crossVectors(U, X).normalize(); }
  const r = logv(tmp.copy(inv.copy(cal).invert()).multiply(cur)); M.pitch = r[0]; M.side = r[1] * (F.y - U.y) + r[2] * (F.z - U.z); // leaning right and turning right both count
  const dt = (t - tPrev) / 1000; if (dt < .004) return; const w = logv(tmp.copy(inv.copy(prev).invert()).multiply(cur))[0] / Math.min(dt, .2); prev.copy(cur); tPrev = t; M.rate = G.lerp(M.rate, w, .6);
  // a forward flick casts, an upward jerk strikes
  if (M.hold) { if (M.rate < -3) peak = Math.min(peak, M.rate); if (peak < -3.2 && M.rate > peak * .55) release(); }
  if (t > quiet && M.rate > 4) { quiet = t + 450; M.onStrike?.(clamp(M.rate / 12)); }
};
const release = () => { const p = clamp((-peak - 2.6) / 9.5, .12, 1); peak = 0; quiet = performance.now() + 500; M.onCast?.(p); };
M.press = () => { M.hold = true; peak = 0; };
M.letGo = () => { const flung = M.hold && peak < -3.2; M.hold = false; if (flung) release(); peak = 0; return flung; };
M.recenter = () => { needCal = true; };
const turn = () => { needCal = true; has = false; };
const onO = v => { if (v.beta === null || v.gamma === null) return; useG = false; e.set(v.beta * rad, (v.alpha || 0) * rad, -v.gamma * rad, 'YXZ'); cur.setFromEuler(e).multiply(q0).multiply(qz.setFromAxisAngle(z, -angle())); feed(v.timeStamp || performance.now()); };
// Phones with no gyroscope still report gravity, which is enough for raise and lean.
const onM = v => { const a = v.accelerationIncludingGravity; if (!a || a.x === null || performance.now() - last < 400 && !useG) return; useG = true; g.set(a.x, a.y, a.z); if (g.length() < 2) return; g.normalize(); const c = Math.cos(angle()), s = Math.sin(angle()); g.set(g.x * c + g.y * s, -g.x * s + g.y * c, g.z); if (!gs) gs = g.clone(); gs.lerp(g, .35).normalize(); gl.setFromUnitVectors(gs, up); cur.copy(gl); feed(v.timeStamp || performance.now()); };
const listen = () => { removeEventListener('deviceorientation', onO); removeEventListener('devicemotion', onM); addEventListener('deviceorientation', onO); addEventListener('devicemotion', onM); (screen.orientation || window).addEventListener?.(screen.orientation ? 'change' : 'orientationchange', turn); };
let perms = null; M.ready = (async () => { try { perms = await Promise.race([window.claude?.use?.('permissions'), new Promise(r => setTimeout(r, 6000, null))]); M.state = (await perms?.state?.('motion')) ?? 'unknown'; if (M.state?.state) M.state = M.state.state; } catch { } })();
// Start from a tap. Answers ok, denied or silent. Allowing the first time reloads the page.
M.start = async () => {
  const ask = window.DeviceMotionEvent?.requestPermission, ask2 = window.DeviceOrientationEvent?.requestPermission; let first = null;
  const phone = () => { try { return Promise.all([ask?.call(DeviceMotionEvent), ask2?.call(DeviceOrientationEvent)]).then(r => r.includes('denied') ? 'denied' : 'granted', () => 'denied'); } catch { return Promise.resolve('denied'); } };
  if (M.state === 'granted' || !perms) first = phone(); // iPhones only allow the question straight from a tap
  else { try { const r = await perms.request?.(['motion']); const v = r?.motion?.state ?? r?.motion ?? r?.state ?? r; if (typeof v === 'string') M.state = v; } catch { } first = phone(); }
  if (M.state === 'unavailable' || M.state === 'denied') return M.state;
  const ans = await first; if (ans === 'denied') return 'denied';
  last = 0; needCal = true; has = false; listen(); const t0 = performance.now(); while (performance.now() - t0 < 1600) { await new Promise(r => setTimeout(r, 80)); if (last > t0) { M.on = true; return 'ok'; } }
  return 'silent';
};
M.stop = () => { M.on = false; M.hold = false; removeEventListener('deviceorientation', onO); removeEventListener('devicemotion', onM); };
M.fresh = () => performance.now() - last < 1500;
}
