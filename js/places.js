// Three more places to fish: a river, a mangrove and the open sea. Each gives its depth, ground, zones and scenery.
{
const { clamp, lerp, smooth, noise, fbm } = G, near = ([a, b, r], x, z, m = 1) => Math.hypot(x - a, z - b) < r + m, bump = (x, z, a, b, r) => Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r));

// Ground as a square grid that is fine near the jetty and coarse far away. paint(x, z, y, colour) sets the colour.
const terrain = (k, P, half, cz, n, paint) => {
  const at = i => { const t = i / n * 2 - 1; return half * (.34 * t + .66 * t * t * t); }, H = [], p = [], c = [], N = n + 1, t = k.C(0);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = at(i) + Math.sin(j * 1.7 + i) * .4, z = cz + at(j) + Math.cos(i * 1.3 + j) * .4; H.push([x, P.ground(x, z), z]); }
  const g = [], ix = [], T = []; for (const a of H) { t.set('#888'); paint(a[0], a[2], a[1], t); c.push(t.r, t.g, t.b); p.push(...a); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * N + i, b = a + 1, d = a + N, e = d + 1; if (Math.max(H[a][1], H[b][1], H[d][1], H[e][1]) < -8.5) continue; if ((i + j) % 2) ix.push(a, d, b, b, d, e); else ix.push(a, d, e, a, e, b); }
  k.mirror(new THREE.Mesh(k.mesh(p, c, null, ix), k.ground));
};
const boulder = seed => { const g = new THREE.SphereGeometry(1, 17, 11), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = .74 + noise(x * 1.7 + 5 + seed, y * 1.7 + z * 2.1 + seed) * .42 + noise(x * 4.1 + seed, y * 4.3 + z * 3.7) * .14; const e = .16, q = v => Math.sign(v) * Math.max(0, Math.abs(v)) * (Math.abs(v) > .72 ? .9 : 1); p.setXYZ(i, q(x) * f, q(y) * f, q(z) * f); } g.computeVertexNormals(); return g; };
const rocks = (k, list, c = '#77756c', c2 = '#97948a') => { for (let v = 0; v < 2; v++) { const l = list.filter((_, i) => i % 2 === v); if (!l.length) continue; const m = new THREE.InstancedMesh(G.weld([{ g: boulder(v * 7.3), c, c2 }], k.ROCK), k.solid, l.length), t = k.C(0); l.forEach(([x, y, z, s, sq = .7], i) => { m.setMatrixAt(i, G.M4([x, y, z], [i * .3 % .4, i * 2.1 + v, 0], [s * 1.1, s * sq * 1.1, s * .95])); const b = .8 + (i * 37 % 10) * .04; m.setColorAt(i, t.setRGB(b, b, b * .98)); }); m.frustumCulled = false; k.still(m); } };
// Scatter points that pass a test.
const scatter = (k, n, x0, x1, z0, z1, ok, s0, s1) => { const o = []; for (let i = 0; i < n * 14 && o.length < n; i++) { const x = lerp(x0, x1, k.R()), z = lerp(z0, z1, k.R()); if (ok(x, z)) o.push([x, z, lerp(s0, s1, k.R())]); } return o; };
const clear = (x, z) => !(Math.abs(x) < 4 && z > 0); // keep the jetty's own land open

// ---- river ------------------------------------------------------------------
{
  const key = [[4, -196, 11], [14, -170, 12], [30, -142, 13], [10, -112, 12], [-20, -84, 14], [-14, -50, 14], [4, -18, 17], [42, 2, 18], [96, -6, 18], [150, 20, 18], [230, 14, 18]], pts = [];
  for (let i = 0; i < key.length - 1; i++) { const a = key[Math.max(0, i - 1)], b = key[i], c = key[i + 1], d = key[Math.min(key.length - 1, i + 2)]; for (let j = 0; j < 6; j++) { const t = j / 6; pts.push([0, 1, 2].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))); } } pts.push(key[key.length - 1]);
  const o = { d: 0, w: 1, tx: 0, tz: 1 }, riv = (x, z) => { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], l2 = ux * ux + uz * uz, t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / l2), dx = x - a[0] - ux * t, dz = z - a[1] - uz * t, d = dx * dx + dz * dz; if (d < best) { best = d; o.w = a[2] + (b[2] - a[2]) * t; o.tx = ux; o.tz = uz; } } o.d = Math.sqrt(best); const l = Math.hypot(o.tx, o.tz); o.tx /= l; o.tz /= l; o.w += (noise(x * .13, z * .13) - .5) * 3.2; return o; };
  const RAP = [-17, -58, 9], LOG = [-9, -13, 5], pools = [[-22, -88, 11, 5.4], [26, -145, 10, 5.6], [13, -19, 7, 2.6], [58, -1, 12, 4.4]];
  const stones = []; { const r = G.rng(5); for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 10; stones.push([RAP[0] + Math.cos(a) * q * 1.15, -.35 + r() * .35, RAP[1] + Math.sin(a) * q * .9, .5 + r() * 1.2]); } for (const [x, z, s] of [[7, -9.5, .8], [11, -30, 1.3], [-10, -31, 1.1], [24, -14, 1.2], [30, -9, .8], [-6.5, 1, .9], [8.5, 2.5, 1.1], [-16, -101, 1.4], [6, -122, 1.2]]) stones.push([x, -.25, z, s]); }
  const depth = (x, z) => { const q = riv(x, z), t = 1 - q.d / q.w; if (t <= 0) return 0; let h = 3.5 * Math.pow(t, .62); for (const [a, b, r, e] of pools) h += e * bump(x, z, a, b, r) * smooth(0, .4, t); h *= 1 - .62 * bump(x, z, RAP[0], RAP[1], 12); return h; };
  const P = G.PLACES.river = {
    id: 'river', name: 'Jungle river', short: 'River', note: 'Moving water carries your float. Rapids, pools and a waterfall upstream.', depth, map: [22, -78, 270, 224], water: [22, -78, 240], first: 'wader', tint: ['#1b3f38', '#5c7a5c'], petals: ['#c4452c', '#c9973f', .75], wind: .8, drift: [.22, .34],
    ground: (x, z) => { const q = riv(x, z), r = q.d - q.w; if (r < 0) return -depth(x, z) - .1; const up = smooth(-60, -190, z); return Math.min(r * .32, 1.2) + Math.pow(Math.max(0, r - 5), 1.2) * (.12 + .2 * up) * (.3 + 1.3 * fbm(x * .022 + 3, z * .022 + 8, 3)) - .1; },
    range: (x, z) => z > -168 && x < 132 && z < 5.4, flow: (x, z) => { const q = riv(x, z), t = clamp(1.3 * (1 - q.d / q.w)); const s = (.42 + .75 * bump(x, z, RAP[0], RAP[1], 13)) * t; return [q.tx * s, q.tz * s]; },
    foam: (x, z) => { let f = bump(x, z, RAP[0], RAP[1], 10.5) * .85 + bump(x, z, 5, -184, 13) * 1.2; for (const s of stones) f += .7 * bump(x, z, s[0] + .4, s[2] + .8, s[3] * 1.05); return depth(x, z) > .05 ? f : 0; },
    zone: (x, z) => near(LOG, x, z) ? 'log' : near(RAP, x, z, 3) ? 'rapids' : depth(x, z) > 4.7 ? 'pool' : depth(x, z) < 1.9 ? 'shallow' : 'run',
    zones: { log: 'fallen tree', rapids: 'rapids', pool: 'deep pool', shallow: 'shallows', run: 'main current' }, spots: [[-22, -88, 'Bend Pool'], [26, -145, 'Waterfall Pool'], [58, -1, 'Lower Pool']],
    shoal: { log: LOG, rapids: [-12, -44, 6], pool: [13, -20, 5], shallow: [0, -5, 4], run: [3, -20, 7] }, school: ['wader', 'nilem', 'wader', 'nilem', 'jelawat', 'wader', 'hampal', 'nilem', 'semah', 'wader', 'jelawat', 'hampal']
  };
  G.berth(P); P.build = k => {
    const { C, M4 = G.M4 } = k, g1 = C('#646c3a'), g2 = C('#46562f'), sand = C('#857a63'), bed = C('#5d5d48'), soil = C('#574534');
    terrain(k, P, 240, -70, 104, (x, z, y, t) => { if (y < 0) return t.copy(sand).lerp(bed, smooth(0, -1.6, y)); t.copy(g1).lerp(g2, noise(x * .08, z * .08)); t.lerp(sand, smooth(.75, .1, y)); t.lerp(soil, smooth(.72, .95, noise(x * .3, z * .3)) * .4); });
    k.mirror(new THREE.Mesh(k.ridge(196, 62, 5.3, '#36452a', '#556337'), k.hills)); k.mirror(new THREE.Mesh(k.ridge(320, 118, 21.7, '#42523a', '#66704b'), k.hills));
    const land = (a, b) => (x, z) => { const q = riv(x, z), r = q.d - q.w; return r > a && r < b && clear(x, z); };
    k.plant('broad', [...scatter(k, 34, -80, 100, -160, 30, land(3, 26), 1.2, 2.2), [-9, 11, 1.4], [11, 13, 1.5]]); k.plant('tall', scatter(k, 40, -70, 95, -160, 26, land(2.5, 26), 1.1, 2.1)); k.plant('palm', scatter(k, 24, -60, 90, -130, 20, land(1.5, 9), 1, 1.6)); k.plant('bamboo', scatter(k, 20, -50, 80, -110, 16, land(.8, 6), 1, 1.6)); for (const [a, b] of P.spots) { const nr = (n, u, v, s0, s1) => scatter(k, n, a - 45, a + 45, b - 45, b + 45, land(u, v), s0, s1); k.plant('tall', nr(7, 2.5, 18, 1.2, 2)); k.plant('broad', nr(7, 2, 16, 1.1, 1.9)); k.plant('bush', nr(26, .5, 10, 1, 2)); k.grass(nr(170, .1, 9, 1, 2)); } k.plant('bush', scatter(k, 80, -60, 90, -120, 20, land(.4, 8), .8, 2));
    k.forest(scatter(k, 850, -130, 150, -200, 60, land(18, 95), 5.5, 12)); k.grass(scatter(k, 760, -46, 66, -100, 14, land(.1, 7), .8, 1.8)); k.plant('fern', scatter(k, 130, -34, 44, -62, 12, land(.3, 7), .9, 1.8), { mat: k.field, flat: 1, thin: 1 });
    k.reeds(scatter(k, 46, -22, 30, -34, 7, (x, z) => { const d = depth(x, z); return d > .1 && d < .75 && Math.abs(x) > 3.4; }, 1, 1));
    rocks(k, [...stones, ...scatter(k, 40, -50, 70, -160, 6, (x, z) => { const q = riv(x, z), r = q.d - q.w; return r > -1.2 && r < 1.6 && clear(x, z); }, .4, 1.5).map(([x, z, s]) => [x, P.ground(x, z) + s * .1, z, s])]);
    // fallen tree on the left bank
    const w = '#5b4a3a', w2 = '#8a7862', br = (p, r, l, a, t = .5) => ({ g: k.cyl(a * t, a, l, 12), c: w, c2: w2, k: k.BARK, m: new THREE.Matrix4().compose(k.V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), k.V(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, l / 2, 0)) });
    const lg = k.still(new THREE.Mesh(G.weld([br([0, .9, 0], [0, 0, -1.66], 9, .42, .5), br([3.6, .55, 0], [.5, 0, -.8], 2.1, .15), br([5.2, .4, 0], [-.7, 0, -.7], 1.9, .13), br([6.6, .25, 0], [.3, 0, -.5], 1.5, .1)]), k.solid)); lg.position.set(-15.5, 0, -11.5); lg.rotation.y = .25; k.plant('fern', [[-11, -12.2, 1.1, 1.6], [-13, -11.4, 1, 1.5], [-9.4, -12.6, .8, 1.1]], { mat: k.field, flat: 1 });
    // waterfall at the head of the valley
    const fall = new THREE.PlaneGeometry(17, 40, 8, 10); { const p = fall.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * .9) * .8 - Math.pow(p.getY(i) / 40 + .5, 2) * 7); }
    const f = k.mirror(new THREE.Mesh(fall, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...G.U }, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u=uv; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: ('varying vec2 u; varying vec3 w; uniform vec3 uCloud,uAs; uniform float uT,uLi; uniform vec3 uLs; FOGFOG float h(float x){ return fract(sin(x*91.7)*437.5); } void main(){ float x=u.x*26.; float i=floor(x), a=mix(h(i),h(i+1.),smoothstep(0.,1.,fract(x))); float s=.5+.5*sin(u.y*(16.+a*14.)+uT*(6.+a*3.)+a*30.); float e=.5+.5*sin(u.y*(37.+a*20.)+uT*(11.+a*4.)+a*70.); vec3 c=(uAs*.75+uLs*uLi*.55)*(.3+.75*s*a+.3*e*(1.-a)+.35*(1.-u.y)); gl_FragColor=film(fogged(c,w),1.); }').replace('FOGFOG', G.FOG) }))); f.position.set(4, 18, -190);
    rocks(k, [[-9, 9, -193, 12, 1.5], [17, 8, -193, 12, 1.6], [-16, 20, -199, 14, 1.4], [25, 21, -200, 15, 1.4], [4, 34, -205, 16, .55], [-5, 1, -186, 3.4], [13, 1, -186, 3], [4, .3, -183, 2]], '#5a5a50', '#7d7b6e');
  };
  P.tick = (t, dt) => { if (Math.random() < dt * 2.2) { const s = G.pick(stones); if (Math.hypot(s[0] - G.U.uCam.value.x, s[2] - G.U.uCam.value.z) < 38) G.splash(s[0] - .3, s[2] - .5, 3, .45); } };
}

// ---- mangrove -----------------------------------------------------------------
{
  const isl = [[-17, -18, 6], [17, -27, 7], [-31, -45, 9], [3, -55, 7], [35, -60, 10], [-15, -84, 9], [22, -96, 9], [-46, -78, 8], [0, -122, 8]], shore = a => 70 + 8 * Math.sin(a * 2 + 1.4) + 5 * Math.sin(a * 5 + .4) + 2.5 * Math.sin(a * 9 + 2) - 2.4 * Math.exp(-((a - Math.PI / 2) ** 2) * 4), CZ = -62;
  // signed distance: positive in water
  const sd = (x, z) => { let d = shore(Math.atan2(z - CZ, x)) - Math.hypot(x, z - CZ); const n = (noise(x * .3, z * .3) - .5) * 2.6; for (const [a, b, r] of isl) d = Math.min(d, Math.hypot(x - a, z - b) - r + n); return d; };
  const holes = [[-3, -36, 9, 3.4], [-36, -96, 11, 5], [38, -84, 9, 4.6], [6, -88, 9, 4.8]];
  const depth = (x, z) => { const d = sd(x, z); if (d <= 0) return 0; let h = 3.3 * (1 - Math.exp(-d / 5.5)); for (const [a, b, r, e] of holes) h += e * bump(x, z, a, b, r) * smooth(0, 4, d); return h; };
  const P = G.PLACES.mangrove = {
    id: 'mangrove', name: 'Mangrove', short: 'Mangrove', note: 'Still, brown water between roots. Strong fish that dive for cover.', depth, map: [0, -62, 190, 208], water: [0, -62, 130], first: 'belanak', tint: ['#26352a', '#6a6f4a'], petals: ['#c9a53c', '#8a8a3c', .6], wind: .55, flow: null,
    ground: (x, z) => { const d = sd(x, z); if (d > 0) return -depth(x, z) - .1; const out = Math.hypot(x, z - CZ) > shore(Math.atan2(z - CZ, x)) - 3; return Math.min(-d * .2, .75) + (out ? Math.pow(Math.max(0, -d - 6), 1.1) * .07 * fbm(x * .03, z * .03, 2) : 0) - .1; },
    range: (x, z) => Math.hypot(x, z - CZ) < shore(Math.atan2(z - CZ, x)) - 1, zone: (x, z) => { const h = depth(x, z); return h > 4.5 ? 'channel' : sd(x, z) < 4.6 && !(Math.abs(x) < 9 && z > -8) ? 'roots' : h < 2.1 ? 'mud' : 'open'; },
    zones: { channel: 'deep channel', roots: 'mangrove roots', mud: 'mud flat', open: 'open lagoon' }, spots: [[-36, -96, 'Hidden Channel'], [6, -88, 'The Bend'], [38, -84, 'Crab Hole']],
    shoal: { channel: [-3, -34, 5], roots: [-10, -12, 3], mud: [0, -6, 4], open: [2, -20, 7] }, school: ['belanak', 'sumpit', 'belanak', 'bandeng', 'belanak', 'kakapmerah', 'sumpit', 'bulan', 'bandeng', 'kerapu', 'barramundi', 'belanak']
  };
  G.berth(P); P.build = k => {
    const M4 = G.M4, C = k.C, mud = C('#584b3d'), g1 = C('#626c3c'), g2 = C('#48582f'), bed = C('#4c4a36');
    const r = k.R, R = (a, b) => a + r() * (b - a), root = (a, q, h, n = 5) => G.tube(Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [Math.cos(a + u * .25) * q * u, h * (1 - u * u) - .75 * smooth(.7, 1, u), Math.sin(a + u * .25) * q * u]; }), .06, .038, '#5a4b3e', '#7d6c59', 5);
    const make = (nr, per, size, seg) => { const blobs = [[0, 4.3, 0, 1.35], [1.3, 3.8, .3, 1.05], [-1.2, 3.9, -.5, 1.1], [.2, 3.7, 1.25, 1], [-.1, 3.8, -1.25, 1]], mid = [0, 3.7, 0]; return G.weld([...Array.from({ length: nr }, (_, i) => root(i / nr * 6.28 + R(-.2, .2), R(1.1, 1.9), R(1.3, 2.3), seg)).flat(), ...G.tube([[0, 1.4, 0], [.08, 2.4, .05], [.02, 3.9, 0]], .16, .08, '#5a4b3e', '#7d6c59', 7), ...blobs.slice(1).flatMap(b => G.tube([[.05, 2.7, 0], [b[0] * .6, 3.2, b[2] * .6], [b[0], b[1], b[2]]], .07, .03, '#5a4b3e', '#7d6c59', 4)), ...blobs.flatMap(([x, y, z, q]) => Array.from({ length: per }, () => { const a = R(0, 6.28), u = R(-.6, 1), s = Math.sqrt(1 - u * u), d = q * R(.62, 1), g = G.card(0, size * R(.85, 1.2), size * R(.85, 1.2)); g.applyMatrix4(M4([x + Math.cos(a) * s * d, y + u * d * .7, z + Math.sin(a) * s * d], [R(-1.1, 1.1), R(0, 6.28), R(0, 6.28)])); return { g: G.round(g, mid, 2.1), c: '#3f522b', c2: '#74853c', k: 8 }; }))]); };
    k.kinds.mangrove ||= make(13, 12, 1.4, 5); k.kinds.mangroveFar ||= make(6, 6, 2, 3);
    terrain(k, P, 200, CZ, 92, (x, z, y, t) => { if (y < .12) return t.copy(mud).lerp(bed, smooth(0, -1.4, y)); t.copy(g1).lerp(g2, noise(x * .1, z * .1)).lerp(mud, smooth(.6, .15, y) * .8); });
    k.mirror(new THREE.Mesh(k.ridge(210, 13, 8.3, '#3a4a2c', '#586638'), k.hills)); k.mirror(new THREE.Mesh(k.ridge(340, 58, 15.7, '#42523a', '#66704b'), k.hills));
    const rim = (a, b) => (x, z) => { const d = sd(x, z); return d > a && d < b && !(Math.abs(x) < 4.5 && z > -7); };
    const y = (x, z) => .1 + clamp(-P.ground(x, z), 0, .5) + .05, lift = l => l.map(([x, z, s]) => [x, z, s, y(x, z)]);
    k.plant('mangrove', lift([...scatter(k, 44, -42, 46, -72, 6, rim(-2.8, 1.5), .9, 1.5), [-13, 3, 1.1], [12.5, 2.5, 1.2]])); k.plant('mangroveFar', lift([...scatter(k, 80, -85, 85, -150, -40, rim(-4, 1.2), 1.1, 1.8), ...scatter(k, 40, -100, 100, -160, 30, rim(-14, -3), 1.3, 2.1)])); k.forest(scatter(k, 560, -130, 130, -190, 40, rim(-60, -8), 5, 10)); k.grass(scatter(k, 420, -46, 50, -74, 14, (x, z) => sd(x, z) < -1 && sd(x, z) > -9 && (Math.abs(x) > 2 || z < 0), .7, 1.5));
    k.plant('palm', scatter(k, 18, -90, 90, -150, 26, (x, z) => sd(x, z) < -6 && clear(x, z), 1.1, 1.7)); k.plant('bush', scatter(k, 40, -40, 46, -70, 16, rim(-7, -1), .7, 1.4));
    // breathing roots poking out of the mud
    const sp = scatter(k, 330, -30, 32, -62, 6, rim(-1.2, 2.2), .6, 1.5), pn = new THREE.InstancedMesh(G.weld([{ g: k.cone(.032, .5, 6), c: '#4c3f33', c2: '#81705b', k: k.BARK }]), k.solid, sp.length); sp.forEach(([x, z, s], i) => pn.setMatrixAt(i, M4([x, Math.max(P.ground(x, z), -.25) + .16 * s, z], [0, i, 0], s))); pn.frustumCulled = false; k.still(pn);
    // a line of fishing stakes
    const st = Array.from({ length: 34 }, (_, i) => { const s = i % 2 ? 1 : -1, t = (i >> 1) / 16; return [4 + s * (1.2 + t * 7), -40 + t * 9]; }), pm = new THREE.InstancedMesh(G.weld([{ g: k.cyl(.032, .045, 3.4, 8), c: '#5e4f3e', c2: '#9a8768', k: k.WOOD }]), k.solid, st.length); st.forEach(([x, z], i) => pm.setMatrixAt(i, M4([x, .1 + (i % 3) * .14, z], [.05 * ((i % 5) - 2), 0, .04 * ((i % 4) - 1.5)]))); pm.frustumCulled = false; k.still(pm);
  };
}

// ---- open sea ---------------------------------------------------------------------
{
  const line = x => 7 + 2.4 * Math.sin(x * .05 + .2) - .5 - Math.pow(Math.max(0, Math.abs(x + 6) - 46) / 13, 2) * 3.1 - 2.2 * (1 - Math.exp(-x * x / 900));
  const isl = [[46, -98, 13], [-66, -122, 17], [20, -190, 9]], reefs = [[-11, -20, 6.5], [13, -26, 7.5], [-28, -34, 8], [36, -38, 8]];
  const off = (x, z) => { let s = line(x) - z; for (const [a, b, r] of isl) s = Math.min(s, (Math.hypot(x - a, z - b) - r + (noise(x * .2, z * .2) - .5) * 4) * 2.6); return s; };
  const depth = (x, z) => { const s = off(x, z); if (s <= 0) return 0; let h = 2.3 * (1 - Math.exp(-s / 6)) + 2.6 * smooth(10, 42, s) + 15 * smooth(43, 66, s); for (const [a, b, r] of reefs) h = lerp(h, 1.35, .82 * bump(x, z, a, b, r)); return h; };
  const P = G.PLACES.sea = {
    id: 'sea', name: 'Open sea', short: 'Sea', note: 'Coral close in, blue water past the drop-off. The biggest fish of all.', depth, map: [0, -70, 260, 224], water: [0, -60, 890], first: 'kembung', tint: ['#0c3a5c', '#3f9a90'], petals: ['#f4efdf', '#a8a05a', .28], wind: 1.5, flow: null,
    ground: (x, z) => { const s = off(x, z); if (s > 0) return -depth(x, z) - .1; const on = isl.some(i => Math.hypot(x - i[0], z - i[1]) < i[2] + 3), r = on ? -s / 2.6 : -s; return Math.min(r * .11, 1.5) + Math.pow(Math.max(0, r - 12), 1.1) * .16 * (.3 + fbm(x * .03, z * .03, 3)) + (on ? Math.pow(r, 1.15) * .28 : 0) - .1; },
    range: (x, z) => Math.abs(x) < 118 && z > -165, zone: (x, z) => reefs.some(r => near(r, x, z, 0)) ? 'reef' : depth(x, z) > 13 ? 'blue' : depth(x, z) > 5.1 ? 'edge' : depth(x, z) < 2.5 ? 'sand' : 'open',
    zones: { reef: 'coral reef', blue: 'blue water', edge: 'drop-off', sand: 'sandy shallows', open: 'lagoon' }, spots: [[2, -78, 'The Drop'], [-20, -112, 'Island Channel'], [84, -128, 'Far Blue']],
    foam: (x, z) => { const s = off(x, z); return s > 0 ? .62 * Math.exp(-((s - 2.2) ** 2) / 5) + reefs.reduce((f, [a, b, r]) => f + .3 * bump(x, z, a, b - r * .8, 3), 0) : 0; },
    shoal: { reef: [-10, -18, 5], blue: [0, -60, 12], edge: [2, -42, 7], sand: [0, -6, 4], open: [3, -17, 7] }, school: ['kembung', 'baronang', 'kakatua', 'kembung', 'kembung', 'baronang', 'merah', 'kakatua', 'kembung', 'cakalang', 'kuwe', 'baronang', 'tenggiri']
  };
  P.build = k => {
    const M4 = G.M4, C = k.C, sand = C('#cdbd9b'), wet = C('#a8977a'), g1 = C('#6f7844'), g2 = C('#505f36'), bed = C('#b3aa85'), blue = C('#4c7274');
    terrain(k, P, 240, -40, 104, (x, z, y, t) => { if (y < 0) return t.copy(wet).lerp(bed, smooth(0, -.7, y)).lerp(blue, smooth(-2.6, -5, y)); t.copy(wet).lerp(sand, smooth(.05, .45, y)); t.lerp(C(0).copy(g1).lerp(g2, noise(x * .1, z * .1)), smooth(1.35, 1.9, y + noise(x * .2, z * .2) * .5)); });
    k.mirror(new THREE.Mesh(k.ridge(230, 40, 4.1, '#3c4b30', '#5a6840', 110, a => smooth(1.02, 1.7, Math.abs(a + Math.PI / 2))), k.hills)); k.mirror(new THREE.Mesh(k.ridge(420, 62, 9.7, '#4c5c4c', '#6f7a60', 90, a => smooth(.62, 1.15, Math.abs(a + 1.35)) + .34 * Math.exp(-((a + 1.9) ** 2) * 60)), k.hills));
    const land = (a, b) => (x, z) => { const s = -off(x, z); return s > a && s < b && clear(x, z); };
    k.plant('palm', [...scatter(k, 40, -100, 100, -60, 30, land(5, 18), .95, 1.6), ...scatter(k, 12, 34, 58, -110, -86, land(2, 12), 1, 1.5), ...scatter(k, 16, -82, -50, -138, -106, land(2, 16), 1, 1.6), [-8, 12, 1.15], [9.5, 13, 1.3], [-13, 15, 1.4]]);
    k.plant('broad', scatter(k, 26, -120, 120, -70, 60, land(18, 44), 1.3, 2.2)); k.forest([...scatter(k, 320, -170, 170, -90, 90, land(26, 110), 5.5, 11), ...scatter(k, 26, -82, -50, -138, -106, land(6, 18), 4, 7), ...scatter(k, 14, 34, 58, -110, -86, land(5, 14), 4, 6)]); k.grass(scatter(k, 420, -70, 70, -40, 34, land(8, 22), .7, 1.6)); k.plant('bush', [...scatter(k, 46, -90, 90, -50, 34, land(10, 24), .8, 1.6), ...scatter(k, 14, -80, 58, -138, -86, land(3, 14), .8, 1.6)]);
    rocks(k, [...scatter(k, 26, -110, 110, -60, 8, (x, z) => { const s = off(x, z); return Math.abs(x) > 24 && s > -1.5 && s < 3; }, .7, 2.6).map(([x, z, s]) => [x, P.ground(x, z) + s * .15, z, s]), [38, .2, -88, 3], [55, .4, -92, 2.6], [-52, .3, -112, 3.4], [20, 1.5, -190, 9, 1.3], [26, .8, -186, 5, 1.1]], '#6d675c', '#938b7a');
    // coral heads, bright under the water
    const cols = ['#b4614c', '#b98a50', '#8d5a80', '#5f8d80', '#b5a25a', '#a14f5c'], cs = reefs.flatMap(([a, b, r]) => Array.from({ length: 26 }, () => { const q = k.R() * 6.28, d = Math.sqrt(k.R()) * r; return [a + Math.cos(q) * d, b + Math.sin(q) * d, .35 + k.R() * .75]; }));
    const head = G.weld([{ g: boulder(3), c: '#a9a298', c2: '#eeeae2', k: k.ROCK, m: M4([0, .3, 0], [0, 0, 0], [1, .7, 1]) }, ...[0, 1, 2, 3, 4].map(i => ({ g: k.cyl(.07, .16, 1.1, 8), c: '#a9a298', c2: '#ffffff', m: M4([Math.cos(i * 1.26) * .75, .75, Math.sin(i * 1.26) * .75], [Math.sin(i * 1.26) * .5, 0, -Math.cos(i * 1.26) * .5]) }))]), cm = new THREE.InstancedMesh(head, k.solid, cs.length), t = C(0); cs.forEach(([x, z, s], i) => { cm.setMatrixAt(i, M4([x, P.ground(x, z) + .05, z], [0, i, 0], [s, s * .8, s])); cm.setColorAt(i, t.set(cols[i % 6])); }); cm.frustumCulled = false; k.mirror(cm);
    // lighthouse on the right-hand island
    const y0 = P.ground(46, -98) - .5, lh = k.still(new THREE.Mesh(G.weld([{ g: k.cyl(1.5, 2.2, 13, 24), c: '#cfc8b8', c2: '#dad4c6', k: k.LACQUER, m: M4([0, 6.5, 0]) }, { g: k.cyl(1.83, 1.98, 2.6, 24), c: '#8f3a2c', k: k.LACQUER, m: M4([0, 4.6, 0]) }, { g: k.cyl(1.57, 1.72, 2.4, 24), c: '#8f3a2c', k: k.LACQUER, m: M4([0, 9.8, 0]) }, { g: k.cyl(2.1, 2.1, .3, 12), c: '#3b4144', k: k.METAL, m: M4([0, 13.1, 0]) }, { g: k.cone(1.5, 1.4, 12), c: '#8f3a2c', k: k.LACQUER, m: M4([0, 16, 0]) }]), k.two)), gl = k.mirror(new THREE.Mesh(G.weld([{ g: k.cyl(1.05, 1.05, 2.1, 10), c: '#ffe08a' }]), G.lampMat)); lh.position.set(46, y0, -98); gl.position.set(46, y0 + 14.2, -98);
  };
}
}
