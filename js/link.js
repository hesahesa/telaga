// A phone and a computer that have this page open can find each other. The phone sends its pose; the computer sends back what the fish does.
{
const L = G.link = { room: null, role: null, code: null, paired: false, screens: [], onChange: null, onRod: null, onState: null, dead: false };
let me = null, target = null, seq = 0, partner = null, lastSt = '', stT = 0; const obj = v => v && typeof v === 'object' ? v : {}, num = (v, a, b) => typeof v === 'number' && isFinite(v) ? G.clamp(v, a, b) : 0;
const changed = () => L.onChange?.();
L.ready = (async () => {
  try { const r = await window.claude?.use?.('room'); if (!r) { L.dead = true; return; } L.room = r;
    r.onPeers(({ peers }) => {
      me = peers.find(p => p.sameTab)?.peer ?? me; const before = L.paired + ':' + L.screens.length;
      L.screens = peers.filter(p => p.isMe && !p.sameTab && obj(p.presence).screen === 1).map(p => p.peer);
      if (L.role === 'screen') {
        const p = peers.find(p => { const d = obj(p.presence.rod); return !p.sameTab && (p.isMe && d.to === me || L.code && d.code === L.code); });
        L.paired = !!p; partner = p?.peer ?? null;
        if (p) { const d = obj(p.presence.rod); L.seen = performance.now(); L.onRod?.({ pitch: num(d.p, -2, 2), side: num(d.s, -2, 2), hold: d.h === 1, reel: d.r === undefined ? +(d.h === 1) : num(d.r, 0, 1), spin: d.z === undefined ? 8.6 : num(d.z, -30, 30), casts: num(d.c, 0, 1e6), pow: num(d.w, 0, 1), aim: num(d.a, -2, 2), strikes: num(d.k, 0, 1e6), boat: num(d.b, 0, 1e6), extra: num(d.x, 0, 1e6), go: num(d.g, 0, 3), goes: num(d.gc, 0, 1e6), motion: d.m === 1, id: p.peer }); }
      } else if (L.role === 'rod') {
        const p = peers.find(p => { const s = obj(p.presence.st); return !p.sameTab && s.to === me; }); L.paired = !!p; if (p) { const s = obj(p.presence.st); L.onState?.({ phase: String(s.ph || '').slice(0, 12), t: num(s.t, 0, 2), buzz: num(s.v, 0, 1e6), kind: num(s.k, 0, 8), lo: num(s.l, 0, 1) || .14, hi: num(s.h, 0, 1.2) || .8, gold: s.gd === 1, d: num(s.d, 0, 99), boat: num(s.b, 0, 4), place: num(s.pl, 0, 3), free: s.fr === 1 }); }
      }
      if (before !== L.paired + ':' + L.screens.length) changed();
    }, () => { L.dead = true; L.paired = false; L.screens = []; changed(); });
    changed();
  } catch { L.dead = true; }
})();
const send = p => L.room?.presence(p).catch(() => { });
L.host = () => { L.role = 'screen'; L.code ||= String(1000 + Math.floor(Math.random() * 9000)); lastSt = ''; send({ screen: 1, rod: null }); };
L.join = t => { L.role = 'rod'; target = t; seq = 0; send({ screen: null, st: null }); };
L.leave = () => { L.role = null; L.paired = false; send({ screen: null, rod: null, st: null }); changed(); };
L.sendRod = d => send({ rod: { ...target, ...d, n: seq = (seq + 1) % 1e6 } });
L.sendState = (s, now) => { if (L.role !== 'screen') return; const d = { ...s, to: partner }, j = JSON.stringify(d); if (j === lastSt || now - stT < 60) return; lastSt = j; stT = now; send({ st: d }); };
}
