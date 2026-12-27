// Reads a circling thumb (or mouse) as turns of the reel's handle.
// It watches how the direction of travel bends, not where the thumb is, so sliding the whole circle still steers the rod
// and rubbing back and forth winds nothing.
{
const TAU = 6.2832, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
G.FULL_REEL = 1.3; // turns a second that wind at full speed
G.makeCrank = () => {
  const c = { on: false, turning: false, full: false, spin: 0, reel: 0, angle: 0, sx: 0, sy: 0, mx: 0, my: 0, idle: 0 };
  let px, py, h, has, run, acc, P, gap, ax, ay, bx, by, lx, ly;
  // sx, sy: how far the circle has been slid since the press. mx, my: the middle of the circle, or the pointer itself.
  const clear = () => { has = c.full = false; run = acc = gap = 0; P = []; c.turning = false; };
  c.start = (x, y) => { clear(); c.on = true; c.spin = c.reel = c.sx = c.sy = c.idle = 0; px = bx = lx = c.mx = x; py = by = ly = c.my = y; ax = ay = 0; };
  c.end = () => { clear(); c.on = false; c.spin = c.reel = 0; }; c.end();
  c.move = (x, y) => {
    if (!c.on) return; const dx = x - px, dy = y - py; if (dx * dx + dy * dy < 25) { if (!c.turning) { c.sx += x - lx; c.sy += y - ly; c.mx = x; c.my = y; } lx = x; ly = y; return; }
    const a = Math.atan2(dy, dx), da = has ? wrap(a - h) : 0, ok = Math.abs(da) < 2.0; h = a; has = true; px = x; py = y; gap = 0;
    if (!ok) { run = 0; P = []; } else { if (run * da < 0 && Math.abs(da) > .25) run = 0; if (!run) { ax = c.sx; ay = c.sy; } run += da; acc += da; }
    P.push([x, y, Math.abs(da)]); if (P.length > 90) P.shift();
    const was = c.turning; if (!was && Math.abs(run) > 1.9) { c.turning = true; c.full = false; c.sx = ax; c.sy = ay; P = P.slice(-2); } // the slide that began the circle was not steering
    if (c.turning) {
      let s = 0, i = P.length; while (i && s < TAU) s += P[--i][2];
      if (s >= TAU) { P = P.slice(i); let X = 0, Y = 0; for (const p of P) { X += p[0]; Y += p[1]; } X /= P.length; Y /= P.length; if (c.full) { c.sx += X - bx; c.sy += Y - by; } c.full = true; bx = c.mx = X; by = c.my = Y; c.angle = Math.atan2(y - Y, x - X); }
    } else { c.sx += x - lx; c.sy += y - ly; c.mx = x; c.my = y; }
    lx = x; ly = y;
  };
  c.tick = dt => {
    if (!c.on) { c.reel = c.spin = 0; return; }
    gap += dt; const v = G.clamp(acc / Math.max(dt, .004), -26, 26); acc = 0; c.spin = G.damp(c.spin, v, gap > .07 ? 16 : 10, dt); const r = Math.abs(c.spin) / TAU;
    if (c.turning && r < .12 || gap > .3) { c.turning = false; run = 0; c.full = false; P = []; }
    c.reel = c.turning ? G.clamp((r - .1) / (G.FULL_REEL - .1)) : 0; c.idle = c.turning ? 0 : c.idle + dt;
  };
  return c;
};
}
