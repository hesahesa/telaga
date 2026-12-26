// The shared world: sky, light, weather, water with a live reflection, jetty, boat, plants. The lake is built here too; the other places are in places.js.
{
const C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z);
const { clamp, lerp, smooth, noise, fbm } = G;

// ---- shape of the lake -------------------------------------------------
const LX = 0, LZ = -56;                       // centre; the jetty is on the near shore, at z = +7
const shoreR = a => 63 + 7 * Math.sin(a * 2 + .6) + 4 * Math.sin(a * 3 + 2) + 2 * Math.sin(a * 7) - 5.5 * Math.exp(-((a - Math.PI / 2) ** 2) * 3);
const uOf = (x, z) => Math.hypot(x - LX, z - LZ) / shoreR(Math.atan2(z - LZ, x - LX));
const lakeDepth = (x, z) => { const u = uOf(x, z); return u >= 1 ? 0 : 9 * Math.pow(1 - u, .62) * (1 - .12 * noise(x * .2, z * .2)) + 4.6 * Math.exp(-((x - 27) ** 2 + (z + 82) ** 2) / 110) + 4.6 * Math.exp(-((x + 34) ** 2 + (z + 84) ** 2) / 110); };
const terr = (a, r) => smooth(.5, .92, Math.cos(a - 3.95)) * smooth(7, 15, r) * smooth(66, 50, r);
const landH = (x, z) => {
  const u = uOf(x, z); if (u < 1) return -lakeDepth(x, z) - .12;
  const r = (u - 1) * 63, a = Math.atan2(z - LZ, x - LX);
  let h = Math.min(r * .16, .9) + Math.pow(Math.max(0, r - 6), 1.18) * .16 * (.35 + 1.1 * fbm(x * .018 + 9, z * .018 + 4, 3));
  const tr = terr(a, r); h *= 1 + tr * .7;
  // rice terraces on the slopes to the left
  if (tr > 0) { const st = 2.3, q = h / st, f = q - Math.floor(q); h = lerp(h, (Math.floor(q) + smooth(.72, 1, f)) * st, tr); }
  return h - .12;
};

// Every place gives a depth, a ground height, and a rule for which kind of water a spot is.
G.PLACES = {}; G.PLACE_IDS = ['lake', 'river', 'mangrove', 'sea'];
const near = ([a, b, r], x, z, m = 1) => Math.hypot(x - a, z - b) < r + m;
G.LILY = [-11, -13, 6.5]; G.SNAG = [13, -20, 6];
G.PLACES.lake = {
  id: 'lake', name: 'Highland lake', short: 'Lake', note: 'Quiet water under a volcano. The place to learn.', depth: lakeDepth, ground: landH, map: [0, -56, 170, 128], water: [0, -56, 110], first: 'nila',
  tint: null, wind: 1, flow: null, range: (x, z) => uOf(x, z) < .97,
  zone: (x, z) => near(G.LILY, x, z) ? 'lily' : near(G.SNAG, x, z) ? 'snag' : lakeDepth(x, z) > 6.1 ? 'deep' : Math.hypot(x, z) < 11 || lakeDepth(x, z) < 2.4 ? 'shallow' : 'open',
  zones: { lily: 'lotus bed', snag: 'drowned tree', deep: 'deep water', shallow: 'shallows', open: 'open water' },
  spots: [[-6, -60, 'The Well'], [27, -82, 'Far Deep'], [-34, -84, 'Terrace Hole']],
  shoal: { lily: G.LILY, snag: G.SNAG, shallow: [0, -6, 5], open: [2, -19, 9], deep: [-2, -36, 12] },
  school: ['nila', 'tawes', 'mas', 'nila', 'tawes', 'gurame', 'gabus', 'nila', 'mas', 'patin', 'tawes', 'baung', 'belida', 'nila']
};
// A dredged berth beside the jetty, so the boat floats everywhere.
G.berth = P => { const d = P.depth, g = P.ground, r = P.range, c = (x, z) => x > -11 && x < 3 && z > -13 && z < 5 ? 1.75 * Math.exp(-((x + 4) ** 2 / 15 + (z + 3.4) ** 2 / 24)) - .22 : 0; P.depth = (x, z) => Math.max(d(x, z), c(x, z)); P.ground = (x, z) => { const k = c(x, z); return k > 0 ? Math.min(g(x, z), -k - .1) : g(x, z); }; P.range = (x, z) => r(x, z) || c(x, z) > .3; return P; };
G.berth(G.PLACES.lake);
let cur = G.PLACES.lake; G.place = cur;
G.depth = (x, z) => cur.depth(x, z); G.landH = (x, z) => cur.ground(x, z); G.inWater = (x, z) => cur.range(x, z) && cur.depth(x, z) > .35;

// ---- palettes for the time of day ---------------------------------------
const PAL = {
  dawn: { top: '#4f7ba6', mid: '#c3a896', hor: '#f7cf9c', sun: '#ffc98a', sd: [-.36, .15, -1], ls: '#ffd2a2', li: 1.05, as: '#8ea6c4', ag: '#5b5a54', haze: '#b3a69e', deep: '#173a3c', shal: '#4b6f5f', cloud: '#ffe3c4', cs: '#a58c97', mist: 1, star: 0, lamp: .5 },
  day: { top: '#2b6aa6', mid: '#86b3d2', hor: '#dde6df', sun: '#fff0d0', sd: [-.72, .62, -.62], ls: '#ffeccb', li: 1.32, as: '#a3c0dc', ag: '#6a6f58', haze: '#9db3bf', deep: '#173b42', shal: '#4f7263', cloud: '#ffffff', cs: '#9db0be', mist: .25, star: 0, lamp: 0 },
  dusk: { top: '#2e3d66', mid: '#a0707a', hor: '#e8915f', sun: '#ff9248', sd: [.25, .1, -1], ls: '#ffa870', li: 1.0, as: '#74779f', ag: '#4c4246', haze: '#8d6a69', deep: '#2b3b46', shal: '#66726a', cloud: '#ffae78', cs: '#6e4a5e', mist: .6, star: .2, lamp: .8 },
  night: { top: '#081222', mid: '#10273d', hor: '#1d3546', sun: '#b9cfe4', sd: [-.3, .42, -1], ls: '#9dbbe0', li: .3, as: '#35506f', ag: '#1a2630', haze: '#152a3a', deep: '#0c2530', shal: '#1b444c', cloud: '#2c4054', cs: '#0e1d2b', mist: .55, star: 1, lamp: 1.1 }
};
G.TIMES = ['dawn', 'day', 'dusk', 'night'];
const U = G.U;
const COLS = { top: 'uTop', mid: 'uMid', hor: 'uHor', sun: 'uSun', ls: 'uLs', as: 'uAs', ag: 'uAg', haze: 'uHaze', deep: 'uDeep', shal: 'uShal', cloud: 'uCloud', cs: 'uCs' };
for (const k in COLS) U[COLS[k]] = { value: C(PAL.dawn[k]) }; const LINEAR = c => c.setRGB(Math.pow(Math.max(0, c.r), 2.2), Math.pow(Math.max(0, c.g), 2.2), Math.pow(Math.max(0, c.b), 2.2));
const GRADE = [[1.1, 1.0, .9], [.97, 1.0, 1.04], [1.14, .97, .96], [.82, .98, 1.2]], EXPO = [.95, .88, .98, 1.38];
for (const n in PAL) for (const k in COLS) PAL[n][k] = C(PAL[n][k]);
G.day = .05;                                  // 0 dawn, 1 day, 2 dusk, 3 night, then round again
G.timeName = () => G.TIMES[Math.floor(G.day) % 4];
G.setTime = d => {
  G.day = ((d % 4) + 4) % 4;
  const i = Math.floor(G.day), f = smooth(.72, 1, G.day - i), a = PAL[G.TIMES[i]], b = PAL[G.TIMES[(i + 1) % 4]];
  for (const k in COLS) U[COLS[k]].value.copy(a[k]).lerp(b[k], f);
  const w = f < .5 ? 1 - f * 2 : f * 2 - 1;   // the old sun sets before the new light rises
  const s = f < .5 ? a.sd : b.sd;
  U.uSunDir.value.set(s[0], s[1] * lerp(-.25, 1, smooth(0, 1, w)) , s[2]).normalize();
  for (const [k, u] of [['mist', 'uMist'], ['star', 'uStar'], ['lamp', 'uLamp'], ['li', 'uLi']]) U[u].value = lerp(a[k], b[k], f);
  // each place has its own water colour, dimmed with the light
  const lum = lerp([.86, 1, .55, .34][i], [.86, 1, .55, .34][(i + 1) % 4], f);
  if (cur.tint) { U.uDeep.value.lerp(tc.set(cur.tint[0]).multiplyScalar(lum), .72); U.uShal.value.lerp(tc.set(cur.tint[1]).multiplyScalar(lum), .72); }
  // clouds take the colour and the hard light out of everything
  const W = G.W, g = W.cloud * .82, l = lerp(.62, .5, W.dark) * Math.pow(lum, .8); tc.setRGB(l * .93, l * 1.0, l * 1.06);
  for (const k of ['top', 'mid', 'hor', 'haze']) U[COLS[k]].value.lerp(tc, g * (k === 'top' ? .95 : .86));
  U.uHaze.value.lerp(tc.setRGB(l * 1.2, l * 1.26, l * 1.3), W.fog * .75); U.uHor.value.lerp(tc, W.fog * .6);
  tc.setRGB(l * .92, l * .97, l * 1.02); U.uCloud.value.lerp(tc, g); tc.multiplyScalar(.62); U.uCs.value.lerp(tc, g); U.uSun.value.multiplyScalar(1 - g * .93); U.uLs.value.lerp(tc.setRGB(.8, .87, .95), g * .7);
  U.uDeep.value.lerp(tc.setRGB(l * .22, l * .36, l * .42), g * .5); U.uShal.value.lerp(tc.setRGB(l * .4, l * .62, l * .64), g * .5);
  U.uLi.value *= 1 - g * .5; U.uStar.value *= 1 - W.cloud; U.uMist.value = lerp(U.uMist.value, 1, W.fog); U.uLamp.value = Math.max(U.uLamp.value, W.cloud * .6, W.fog * .7);
  for (const k in COLS) LINEAR(U[COLS[k]].value); U.uSun.value.multiplyScalar(1.7); U.uLs.value.multiplyScalar(1.25);
  // the light that casts shadows is the sun itself, never lower than a hand above the hills
  const sv = U.uSunDir.value; U.uKey.value.set(s[0], Math.max(.2, s[1]) * 1.05, s[2]).normalize(); U.uLi.value *= smooth(-.02, .05, sv.y);
  U.uGrade.value.set(...[0, 1, 2].map(n => lerp(lerp(GRADE[i][n], GRADE[(i + 1) % 4][n], f), 1, g * .8))); U.uExp.value = lerp(EXPO[i], EXPO[(i + 1) % 4], f) * (1 + g * .12); U.uWet.value = W.rain;
  G.night = lerp(a.star, b.star, f); U.uFog.value = W.fog * .026 + W.rain * .0055; U.uRain.value = W.rain; U.uCloudy.value = W.cloud;
};

// ---- weather ---------------------------------------------------------------
const tc = C(0);
G.WEATHERS = [
  { id: 'clear', name: 'Clear', rain: 0, fog: 0, cloud: 0, wind: 1, dark: 0, next: 'The sky is clearing' },
  { id: 'rain', name: 'Rain', rain: .6, fog: 0, cloud: .8, wind: 1.25, dark: .3, next: 'Rain is coming' },
  { id: 'fog', name: 'Fog', rain: 0, fog: 1, cloud: .55, wind: .55, dark: 0, next: 'Fog is rolling in' },
  { id: 'storm', name: 'Storm', rain: 1, fog: .12, cloud: 1, wind: 2.1, dark: 1, next: 'A storm is building' }
];
G.W = { rain: 0, fog: 0, cloud: 0, wind: 1, dark: 0, i: 0, left: 100 };
// What follows what: a storm only grows out of rain.
const CHAIN = [[0, .52, .3, .0], [.45, 0, .15, .4], [.7, .3, 0, 0], [.35, .65, 0, 0]];
G.setWeather = (i, now) => { const W = G.W; W.i = i; W.left = [150, 130, 120, 105][i] * (.75 + Math.random() * .6); if (now) for (const k of ['rain', 'fog', 'cloud', 'wind', 'dark']) W[k] = G.WEATHERS[i][k]; };
let bolt = 6;
G.tickWeather = dt => {
  const W = G.W, w = G.WEATHERS[W.i]; for (const k of ['rain', 'fog', 'cloud', 'wind', 'dark']) W[k] += (w[k] - W[k]) * (1 - Math.exp(-dt / 5));
  W.left -= dt; if (W.left < 0) { let r = Math.random(), n = 0; for (n = 0; n < 4; n++) if ((r -= CHAIN[W.i][n]) < 0) break; G.setWeather(n % 4); G.onWeather?.(G.WEATHERS[W.i]); }
  // lightning: one soft flash at a time, never when reduced motion is asked for
  U.uFlash.value = Math.max(0, U.uFlash.value - dt * 1.9); if (W.dark > .7) { bolt -= dt; if (bolt < 0) { bolt = 9 + Math.random() * 13; if (!G.calm) U.uFlash.value = .75; G.later = .5 + Math.random() * 2; } } if (G.later > 0 && (G.later -= dt) <= 0) G.sfx('thunder');
};

const M4 = G.M4, WOOD = 1, METAL = 2, SKIN = 3, CLOTH = 4, BARK = 5, ROCK = 6, LACQUER = 7, THATCH = 9;
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 9, o = false) => new THREE.CylinderGeometry(a, b, h, n, 1, o), cone = (r, h, n = 9) => new THREE.ConeGeometry(r, h, n), ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

G.buildWorld = scene => {
  let R = G.rng(7); const rr = (a, b) => a + R() * (b - a);
  let into = scene; const mirror = o => { o.traverse(x => x.layers.enable(1)); into.add(o); return o; };
  // what stands still also casts a shadow
  const still = o => { o.traverse(x => x.layers.enable(2)); return mirror(o); };
  G.makeTextures(); const solid = G.mat(), two = G.mat({ side: THREE.DoubleSide }), sway = G.mat({ side: THREE.DoubleSide, defines: { SWAY: '.0011', PLANT: 1 } }), field = G.mat({ side: THREE.DoubleSide, defines: { GRASS: 1, PLANT: 1 } }), bill = G.mat({ side: THREE.DoubleSide, defines: { BILL: 1, PLANT: 1 } }), ground = G.mat({ side: THREE.DoubleSide, defines: { TER: 1, HB: '1.' } }), hills = G.mat({ side: THREE.DoubleSide, defines: { FAR: 1, NOLAMP: 1, NOSH: 1, HB: '.05', ROCKY: '.55' } }), crag = G.mat({ side: THREE.DoubleSide, defines: { FAR: 1, NOLAMP: 1, NOSH: 1, HB: '.02', ROCKY: '1.' } });

  // textures made in code: clouds and water ripples
  const cloudT = G.tex(256, (x, y) => { const w = fbm(x * 4 + 2, y * 4, 3, 4), a = fbm(x * 5 + w * .9, y * 5 + w * .7, 6, 5), b = fbm(x * 11 + 3, y * 11 + 8, 5, 11); return [clamp((a - .28) * 2), b, fbm(x * 3, y * 26, 4, 0) * (.5 + .5 * Math.cos(6.283 * (y - .5))), 1]; });
  const waves = []; for (let i = 0; i < 40; i++) { const k = 2 + Math.floor(Math.pow(R(), 1.5) * 26), a = 1.25 + (R() + R() + R() - 1.5) * 1.15 + (R() < .5 ? Math.PI : 0); const kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); waves.push([kx * 6.2832, ky * 6.2832, R() * 6.283, .8 / Math.pow(Math.hypot(kx, ky) || 1, .42)]); }
  const rippleT = G.tex(512, (x, y) => { let sx = 0, sy = 0; for (const [kx, ky, p, a] of waves) { const c = Math.cos(kx * x + ky * y + p) * a / Math.hypot(kx, ky || .01); sx += c * kx; sy += c * ky; } return [clamp(.5 + sx * .1), clamp(.5 + sy * .1), 0]; });
  rippleT.anisotropy = 8;

  // sky
  const sky = mirror(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 18), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...U, ct: { value: cloudT } },
    vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
    fragmentShader: `varying vec3 d; uniform vec3 uTop,uMid,uCloud,uCs; uniform float uT,uStar,uCloudy,uFlash; uniform sampler2D ct; ${G.FOG}
    float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float cov(vec2 q,float k){ float n=texture2D(ct,q*.052+vec2(uT*.0011,0.)).r, m=texture2D(ct,q*.15+vec2(uT*.0019,.3)).g; return smoothstep(.33-uCloudy*.43,.92-uCloudy*.32,n+(m-.5)*k); }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(dot(v,uSunDir),0.);
      vec3 c=mix(uHor,uMid,smoothstep(0.,.17,y)); c=mix(c,uTop,1.-exp(-max(y-.03,0.)*3.4));
      float low=1.-smoothstep(0.,.5,uSunDir.y); c+=uSun*(pow(s,5.)*.13*(1.+low)+pow(s,40.)*.35+pow(s,420.)*1.6)*(1.-uCloudy*.75)*(1.-.72*uStar);
      if(uStar>.05&&y>.05){ vec2 g=v.xz/(v.y+.25)*46.; vec2 i=floor(g); float r=h1(i); vec2 o=fract(g)-.5-(vec2(h1(i+3.),h1(i+7.))-.5)*.6; float st=smoothstep(.075,.0,length(o))*step(.84,r); c+=st*uStar*smoothstep(.05,.3,y)*(.35+.65*fract(r*77.))*(.75+.25*sin(uT*2.+r*90.))*vec3(.8,.9,1.); vec2 mw=vec2(dot(v,normalize(vec3(.7,.35,.5))),v.x); c+=uStar*vec3(.035,.045,.07)*exp(-mw.x*mw.x*22.)*texture2D(ct,v.xz*.9).g*smoothstep(.1,.4,y); }
      vec2 q=v.xz/(v.y+.14), sd=normalize(uSunDir.xz+1e-4)*.55; float a=cov(q,.62)*smoothstep(.012,.13,v.y), b=cov(q+sd*(.6+.6*y),.45);
      float lit=clamp(1.-b*.85+(a-b)*.55,0.,1.); vec3 cc=mix(uCs,uCloud*(1.05+.5*pow(s,3.)),lit); cc+=uSun*pow(s,9.)*(1.-a)*1.5*(1.-uCloudy);
      float wisp=smoothstep(.42,.8,texture2D(ct,vec2(q.x*.05+q.y*.02,q.y*.021)+uT*.0004).b*1.5)*smoothstep(.06,.4,y)*.32*(1.-uCloudy); c=mix(c,uCloud*1.05,wisp);
      float disc=smoothstep(.99935,.99962,s); vec3 dc=mix(uSun*11.,vec3(1.5,1.6,1.7)*(.75+.5*texture2D(ct,(v.xy-uSunDir.xy)*14.+.3).g),uStar);
      c=mix(c,dc,disc*(1.-a*.9)*(1.-uCloudy)); c=mix(c,cc,a*.94);
      vec3 hz=mix(uHaze,uHor*.7+uSun*.35,pow(max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(uSunDir.x,0.,uSunDir.z))),0.),5.)*.62); c=mix(c,hz,clamp(uFog*38.,0.,1.)*smoothstep(.8,.0,y)); c=mix(c,hz,(.35+.35*uMist)*exp(-y*22.)); c+=vec3(.55,.62,.8)*uFlash*(.3+lit*.8);
      gl_FragColor=film(c,1.); }` })));
  sky.frustumCulled = false; sky.renderOrder = -2; // nearest first and sky last, so hidden pixels are never painted

  // distant ridges, paler the farther they are, and one volcano
  const ridge = (rad, h, seed, c1, c2, n = 200, mask = null) => {
    const P = [], I = [], K = [], T = [], rows = 15, a1 = C(c1), a2 = C(c2), t = C(0); n = Math.max(n, 170);
    const crest = a => { const x = Math.cos(a) * 3.2 + seed, z = Math.sin(a) * 3.2 + seed, f = fbm(x, z, 6), q = 1 - Math.abs(fbm(x * 2.1 + 7, z * 2.1, 5) * 2 - 1); return h * (.24 + .7 * Math.pow(f, 1.25) + .36 * Math.pow(q, 3) * f); };
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, top = crest(a) * (mask ? mask(Math.atan2(Math.sin(a), Math.cos(a))) : 1); for (let j = 0; j < rows; j++) { const v = j / (rows - 1), sp = 1 - Math.abs(fbm(a * 14 + seed + v * .9, v * 1.6 + seed, 4) * 2 - 1), r = rad + v * h * 1.25 - sp * sp * h * .55 * Math.sin(Math.PI * Math.min(1, v * .85 + .08)), y = -3 + top * (Math.pow(v, 1.18) - (1 - sp) * .16 * Math.sin(Math.PI * v)); P.push(LX + Math.cos(a) * r, y, LZ + Math.sin(a) * r); T.push(a * rad, y * 1.6 + v * h * .5); t.copy(a1).lerp(a2, v * .8 + sp * .2); K.push(t.r, t.g, t.b); if (i < n && j < rows - 1) { const p = i * rows + j; I.push(p, p + rows, p + 1, p + 1, p + rows, p + rows + 1); } } }
    return mesh(P, K, T, I);
  };
  // one smooth indexed sheet from raw lists
  const mesh = (P, K, T, I, kind = 0) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T || new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return G.setKind(g, kind); };

  // trees, planted as instances
  const kinds = G.makePlants();
  const plant = (kind, spots, o = {}) => { if (!spots.length) return; const m = new THREE.InstancedMesh(kinds[kind], o.mat || sway, spots.length), t = C(0); spots.forEach(([x, z, s, dy = 0], i) => { m.setMatrixAt(i, M4([x, G.landH(x, z) - .1 + dy, z], [0, o.mat === bill ? 0 : R() * 6.28, 0], [s, s * rr(.86, 1.18), s])); const b = rr(.72, 1.18), y = Math.pow(R(), 3) * .35; m.setColorAt(i, t.setRGB(b * (1 + y), b * (1 + y * .3), b * (.98 - y * .4))); }); m.frustumCulled = false; m.userData.full = spots.length; if (o.thin || o.mat === bill) G.thin.push(m); if (o.flat) into.add(m); else if (o.mat === bill) mirror(m); else still(m); return m; };
  G.thin = [];
  // tall grass bends in the wind; the far shore is filled with drawings of trees that turn to face you
  const grass = (spots, kind = 'grass') => plant(kind, spots, { mat: field, thin: 1, flat: kind !== 'plume' }), forest = spots => plant('far', spots.map(([x, z, s, dy]) => [x, z, s, dy ?? -s * (.12 + R() * .2)]), { mat: bill });
  const around = (n, a0, a1, r0, r1, s0, s1) => Array.from({ length: n }, () => { const a = rr(a0, a1), r = shoreR(a) + rr(r0, r1); return [LX + Math.cos(a) * r, LZ + Math.sin(a) * r, rr(s0, s1)]; });
  const reeds = s => plant('plume', s.map(([x, z]) => [x, z, rr(.6, 1.05), Math.max(0, -.45 - G.landH(x, z)) + .1]), { mat: field });

  // jetty
  { const parts = [], planks = ['#8b7b68', '#9a8a76', '#7d6e5e', '#a3937d'], post = '#5b4c3e', post2 = '#8a7a67';
    for (let i = 0; i < 34; i++) { const w = rr(2.46, 2.7), z = 8.1 - i * .3; parts.push({ g: new THREE.BoxGeometry(w, .062, .268), c: planks[Math.floor(R() * 4)], m: M4([rr(-.04, .04), .62 + rr(-.006, .006), z], [rr(-.012, .012), rr(-.014, .014), rr(-.01, .01)]) }); for (const x of [-1.05, 1.05]) for (const o of [-.07, .07]) parts.push({ g: cyl(.011, .011, .012, 6), c: '#3b2f28', k: METAL, m: M4([x, .656, z + o]) }); }
    for (const x of [-1.05, 1.05]) { parts.push({ g: box(.13, .15, 10.4), c: '#6b5a49', m: M4([x, .5, 3.1]) }); for (const z of [7, 4, 1, -1.75]) { parts.push({ g: cyl(.085, .11, z < 0 ? 4.4 : 3.6, 11), c: post, c2: post2, k: BARK, m: M4([x * 1.16, z < 0 ? -.75 : -.9, z], [rr(-.02, .02), 0, rr(-.02, .02)]) }); for (let q = 0; q < 4; q++) parts.push({ g: new THREE.TorusGeometry(.108, .013, 6, 14), c: '#a08a62', c2: '#b59d72', k: CLOTH, m: M4([x * 1.16, .4 + q * .024, z], [1.57 + rr(-.08, .08), 0, 0]) }); } }
    parts.push({ g: cyl(.05, .06, 1.9, 9), c: post, c2: post2, k: BARK, m: M4([1.22, 1.55, -1.75]) }, { g: cyl(.02, .024, .5, 7), c: '#6b5a49', m: M4([1.3, 2.44, -1.6], [1.45, 0, .5]) });
    for (let i = 0; i < 12; i++) { const y = t => 1.02 - Math.sin(t * Math.PI) * .24, t = i / 12, u = (i + 1) / 12; parts.push(...G.tube([[-1.22, y(t), -1.7 + t * 2.7], [-1.22, y(u), -1.7 + u * 2.7]], .018, .018, '#a08a62', '#b59d72', 7, CLOTH)); }
    parts.push({ g: cyl(.075, .085, .75, 10), c: post, c2: post2, k: BARK, m: M4([-1.22, .92, -1.75]) }, { g: cyl(.075, .085, .75, 10), c: post, c2: post2, k: BARK, m: M4([-1.22, .92, 1]) });
    // a wooden tackle box with iron bands, a tin bucket and a coil of rope
    parts.push({ g: box(.5, .22, .29), c: '#5f4630', c2: '#7a5c3f', m: M4([-.82, .77, -.75], [0, .35, 0]) }, { g: box(.52, .045, .31), c: '#866546', m: M4([-.82, .905, -.75], [0, .35, 0]) }); for (const e of [-.17, .17]) parts.push({ g: box(.035, .28, .318), c: '#54504a', k: METAL, m: M4([-.82 + e * .94, .79, -.75 - e * .343], [0, .35, 0]) });
    parts.push({ g: cyl(.2, .155, .34, 20, true), c: '#7d8482', c2: '#a9aeaa', k: METAL, m: M4([.86, .83, -.95]) }, { g: new THREE.TorusGeometry(.2, .009, 6, 22), c: '#b5b9b4', k: METAL, m: M4([.86, 1, -.95], [1.57, 0, 0]) }, { g: new THREE.CircleGeometry(.18, 16), c: '#20383a', k: LACQUER, m: M4([.86, .95, -.95], [-Math.PI / 2, 0, 0]) });
    for (let q = 0; q < 5; q++) parts.push({ g: new THREE.TorusGeometry(.17 - (q % 2) * .02, .02, 7, 22), c: '#978158', c2: '#b8a076', k: CLOTH, m: M4([.8, .67 + q * .034, .35], [1.57 + rr(-.06, .06), rr(-.05, .05), 0]) });
    still(new THREE.Mesh(G.weld(parts, WOOD), two));
    // a bamboo and paper lantern
    const glow = G.mat({ side: THREE.DoubleSide, defines: { GLOW: 1, NOLAMP: 1 }, uniforms: { uGlow: { value: 0 } } }); G.lampMat = glow; const ribs = [];
    for (let q = 0; q < 7; q++) { const y = (q - 3) / 3.4, rad = .132 * Math.sqrt(1 - y * y * .72); ribs.push({ g: new THREE.TorusGeometry(rad, .0032, 5, 18), c: '#4a3524', m: M4([0, y * .155, 0], [1.57, 0, 0]) }); }
    const lampG = G.weld([{ g: new THREE.SphereGeometry(.13, 18, 14), c: '#ee9a45', c2: '#ffd694', m: M4([0, 0, 0], [0, 0, 0], [1, 1.25, 1]), shade: (x, y) => .55 + .75 * Math.exp(-(y + .03) * (y + .03) * 60) }, ...ribs, { g: cyl(.06, .08, .035, 10), c: '#2d211a', m: M4([0, .16, 0]) }, { g: cyl(.08, .06, .035, 10), c: '#2d211a', m: M4([0, -.16, 0]) }, { g: cyl(.004, .004, .16, 4), c: '#2d211a', m: M4([0, .25, 0]) }]);
    G.lamp = mirror(new THREE.Mesh(lampG, glow)); G.lamp.position.set(1.44, 2.2, -1.7); G.lamp.scale.setScalar(.85); U.uLampPos.value.set(1.4, 2.1, -1.65); }

  // rowing boat: planked hull, floor boards, a bow lantern. The bow points to -Z.
  { const n = 30, P = [], I = [], prof = [[-1, 1], [-1.0, .82], [-.965, .66], [-.93, .5], [-.8, .3], [-.6, .13], [-.3, .035], [0, 0], [.3, .035], [.6, .13], [.8, .3], [.93, .5], [.965, .66], [1.0, .82], [1, 1]], K = prof.length, F = []; const wd = t => .66 * Math.pow(1 - Math.pow(Math.abs(t), t < 0 ? 2.1 : 3.4), .72);
    for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = wd(t), lift = (t < 0 ? .34 : .16) * t * t; prof.forEach(([x, y]) => P.push(x * w, y * (.5 + lift * .4) + lift * .7 - .14, t * 1.95)); if (i < n) for (let j = 0; j < K - 1; j++) { const p = i * K + j; I.push(p, p + K, p + 1, p + 1, p + K, p + K + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals();
    for (let i = 0; i < 7; i++) { const x = (i - 3) * .155, zl = 1.95 * Math.pow(1 - Math.pow(Math.min(.98, (Math.abs(x) + .1) / .66), 1.4), .5); F.push({ g: box(.147, .03, zl * 1.86), c: ['#8f785c', '#7f6a52', '#9c8566'][i % 3], m: M4([x, .1, 0]) }); }
    const ye = t => .5 + (t < 0 ? .34 : .16) * t * t * 1.1 - .14, rail = (k, dy, r0, c) => [1, -1].flatMap(q => G.tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return [q * wd(t) * k, ye(t) + dy, t * 1.95]; }), r0, r0, c, c, 6, WOOD));
    const ribs = [-.72, -.42, -.12, .18, .48, .76].flatMap(t => [1, -1].map(q => G.tube([[q * wd(t) * .97, ye(t) - .03, t * 1.95], [q * wd(t) * .9, .08 + .1, t * 1.95], [q * wd(t) * .55, .03, t * 1.95]], .02, .02, '#6b553f', '#6b553f', 5, WOOD)).flat());
    const B = G.boat = new THREE.Group(); B.add(new THREE.Mesh(G.weld([{ g, c: '#4b3a2f', c2: '#8a7860' }, ...F, ...rail(1, 0, .03, '#5f4a38'), ...rail(1.012, -.13, .016, '#4c3a2d'), ...ribs, { g: box(.09, .03, 3.4), c: '#6b553f', m: M4([0, .045, 0]) }, { g: box(1.16, .04, .28), c: '#94795a', m: M4([0, .3, .62]) }, { g: box(1.08, .04, .25), c: '#94795a', m: M4([0, .32, -.55]) }, { g: cyl(.018, .024, .75, 8), c: '#4c3a2d', m: M4([0, .85, -1.72]) }, { g: cyl(.012, .014, .24, 6), c: '#4c3a2d', m: M4([0, 1.215, -1.64], [1.45, 0, 0]) }, ...[0, 1, 2, 3].map(q => ({ g: new THREE.TorusGeometry(.13 - q * .008, .016, 6, 20), c: '#978158', c2: '#b8a076', k: CLOTH, m: M4([.12, .13 + q * .028, -1.12], [1.57, .05 * q, 0]) }))], WOOD), two));
    G.bowLamp = new THREE.Mesh(G.lamp.geometry, G.lampMat); G.bowLamp.scale.setScalar(.55); G.bowLamp.position.set(0, 1.05, -1.55); B.add(G.bowLamp);
    // one paddle, held in both hands while rowing; +Y is the grip, the blade is at the bottom
    const lat = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 16);
    G.paddle = new THREE.Mesh(G.weld([{ g: lat([[.0001, -1.55], [.0165, -1.5], [.0182, -1.1], [.0182, -.3], [.0178, .03], [.0174, .052], [.0150, .060], [.0085, .0645], [.0001, .066]]), c: '#6f573d', c2: '#8f7352' }, { g: new THREE.SphereGeometry(1, 16, 12), c: '#6d553d', c2: '#8d7353', m: M4([0, -1.6, 0], [0, 0, 0], [.105, .31, .016]) }], WOOD), two); G.paddle.visible = false; G.paddle.frustumCulled = false; scene.add(G.paddle);
    G.arms = [-1, 1].map(s => { const a = G.makeArm(s); a.visible = false; scene.add(a); return a; }); // left, right
    mirror(B); G.boat.position.set(-2.75, .03, -2.4); G.boat.rotation.y = .06; }

  // ---- the lake itself -----------------------------------------------------
  G.PLACES.lake.build = () => {
  mirror(new THREE.Mesh(ridge(205, 34, 3.1, '#3c4a2b', '#5b6638'), hills));
  mirror(new THREE.Mesh(ridge(330, 78, 11.7, '#42523a', '#66704b'), hills));
  { // volcano
    const n = 260, rows = 46, P = [], K = [], T = [], I = [], t = C(0), lo = C('#4b5a3a'), hi = C('#6f645a'); const H = 225, RB = 290;
    for (let i = 0; i <= n; i++) for (let j = 0; j < rows; j++) { const a = i / n * 6.2832, v = j / (rows - 1), ca = Math.cos(a), sa = Math.sin(a), gl = 1 - Math.abs(fbm(ca * 7 + 9 + v * .8, sa * 7 + 9, 5) * 2 - 1), g2 = 1 - Math.abs(fbm(ca * 11 + 3, sa * 11 + 3 + v * 2, 3) * 2 - 1), cut = (gl * gl * .15 + g2 * g2 * .03) * Math.sin(Math.PI * Math.min(1, v * .8 + .16)); const r = RB * (Math.pow(1 - v, 1.62) * .93 + .062) * (1 - cut), y = v * H * (1 - .035 * cut * 5) + (v > .97 ? (noise(ca * 2 + 5, sa * 2 + 5) - .5) * 16 : 0); P.push(ca * r, y - 6, sa * r); T.push(a * 200, y * 1.5 + r * .3); t.copy(lo).lerp(hi, smooth(.3, .72, v + (g2 - .5) * .35)); K.push(t.r, t.g, t.b); if (i < n && j < rows - 1) { const p = i * rows + j; I.push(p, p + rows, p + 1, p + 1, p + rows, p + rows + 1); } }
    const m = mirror(new THREE.Mesh(mesh(P, K, T, I), crag)); m.position.set(-60, 0, -560);
  }

  // land and lake bed
  {
    const na = 220, us = [0, .3, .55, .72, .84, .91, .955, .985, 1.0, 1.012, 1.03, 1.06, 1.1, ...Array.from({ length: 27 }, (_, i) => 1.13 + i * .0275), 1.92, 2.08, 2.3, 2.6, 3.0, 3.5, 4.1], P = [], K = [], I = [], t = C(0);
    const sand = C('#8f8168'), grass = C('#6d7040'), grass2 = C('#4c5a33'), rice = C('#8f9a45'), rice2 = C('#667a3c'), bed = C('#5f6048'), soil = C('#5a4734'), tc = C(0);
    for (let i = 0; i <= na; i++) { const a = i / na * Math.PI * 2, r0 = shoreR(a); us.forEach((u, j) => { const x = LX + Math.cos(a) * r0 * u, z = LZ + Math.sin(a) * r0 * u, y = G.landH(x, z); P.push(x, y, z); const g = noise(x * .09, z * .09); if (u < 1 || y < -.12) t.copy(sand).lerp(bed, smooth(1, .86, u)); else { t.copy(grass).lerp(grass2, g); const tr = terr(a, (u - 1) * 63); if (tr > 0) t.lerp(tc.copy(rice).lerp(rice2, noise(Math.floor((y + .3) / 2.3) * 3.7, i * .16)), smooth(.1, .8, tr)); t.lerp(sand, smooth(1.035, 1.0, u)); } K.push(t.r, t.g, t.b); }); }
    const nr = us.length; for (let i = 0; i < na; i++) for (let j = 0; j < nr - 1; j++) { const p = i * nr + j; I.push(p, p + nr, p + 1, p + 1, p + nr, p + nr + 1); }
    const g = mesh(P, K, null, I);
    // steep terrace faces show soil
    const n = g.attributes.normal, k = g.attributes.color, p = g.attributes.position; for (let i = 0; i < n.count; i++) { const s = Math.abs(n.getY(i)); if (p.getY(i) > .6 && s < .8) { t.fromBufferAttribute(k, i).lerp(soil, smooth(.8, .55, s) * .75); k.setXYZ(i, t.r, t.g, t.b); } }
    mirror(new THREE.Mesh(g, ground));
  }

  const T = Math.PI; // angles: -PI/2 is the far shore, +PI/2 is the jetty
  plant('broad', [...around(20, -2.4, -.2, 4, 26, 1.1, 1.9), ...around(12, -.2, 1.05, 4, 22, .9, 1.6), ...around(9, 2.15, 3.0, 5, 24, .9, 1.6)]);
  plant('tall', [...around(22, -2.6, -.3, 3, 20, 1, 1.8), ...around(8, .1, .8, 6, 18, 1, 1.5), ...around(6, 2.4, 3.1, 8, 20, 1, 1.5)]);
  plant('pine', [...around(26, -1.9, -.4, 5, 34, 1.2, 2.2), ...around(12, -.4, .7, 10, 40, 1.1, 1.9), [-15, 14, 1.2], [17, 13, 1.3]]);
  plant('palm', [...around(9, -.75, .6, 1, 7, .95, 1.35), ...around(7, 2.5, 3.6, 1, 7, .9, 1.3), [-9.5, 4.8, 1], [-12.5, 3.4, 1.2], [12, 5, 1.1]]);
  plant('bamboo', [...around(5, .75, 1.15, 2, 6, .9, 1.25), ...around(5, 2.05, 2.5, 2, 6, .9, 1.2), ...around(5, -2.9, -2.1, 2, 8, 1, 1.3)]);
  plant('bush', around(70, -3.14, 3.14, .8, 8, .8, 1.8).filter(p => !(Math.abs(p[0]) < 3 && p[1] > 0)));
  forest([...around(900, -3.14, .7, 20, 112, 4.5, 9.5), ...around(120, 2.1, 3.14, 24, 70, 5, 9)].filter(p => { const a = Math.atan2(p[1] - LZ, p[0] - LX), rr0 = Math.hypot(p[0] - LX, p[1] - LZ) - shoreR(a); return terr(a, rr0) < .25; }));
  grass([...around(520, .5, 2.7, .2, 9, .7, 1.4).filter(p => Math.abs(p[0]) > 1.9), ...around(260, -3.14, .5, .2, 6, 1, 1.9)]); plant('fern', around(90, .4, 2.8, .5, 9, .8, 1.5).filter(p => Math.abs(p[0]) > 2), { mat: field, flat: 1, thin: 1 });

  // reeds along the near shore
  {
    const s = [[-4.6, -6.5], [-5.3, -7.4], [-4.9, -8.6], [-6.2, -8], [5.2, -5.2], [6, -6.2], [6.8, -5.4], [-5.9, -5.6]]; for (let i = 0; i < 120; i++) { const a = rr(.35, 2.8), r = shoreR(a) * rr(.955, 1.008), x = LX + Math.cos(a) * r, z = LZ + Math.sin(a) * r; if (Math.abs(x) > 3.6 && !(x > 11 && x < 16)) s.push([x, z]); }
    reeds(s); }

  // lotus bed (left of the jetty)
  { const pad = new THREE.CircleGeometry(.5, 11, .25, 5.8); pad.rotateX(-Math.PI / 2);
    const s = Array.from({ length: 78 }, () => { const a = R() * 6.28, r = Math.pow(R(), .6) * 6.6; return [G.LILY[0] + Math.cos(a) * r * 1.25, G.LILY[1] + Math.sin(a) * r * .8, rr(.5, 1.35)]; });
    const m = new THREE.InstancedMesh(G.weld([{ g: pad, c: '#4f6b38' }]), two, s.length), t = C(0); s.forEach(([x, z, k], i) => { m.setMatrixAt(i, M4([x, .02 + i * .0004, z], [0, R() * 6, 0], k)); m.setColorAt(i, t.setRGB(rr(.8, 1.15), rr(.9, 1.1), .9)); }); m.frustumCulled = false; mirror(m);
    const petal = (n, r, l, o, c) => Array.from({ length: n }, (_, i) => ({ g: new THREE.SphereGeometry(1, 5, 4), c, c2: '#f8ebe2', flat: false, m: new THREE.Matrix4().makeRotationY(i / n * 6.283).multiply(M4([r, l * .55, 0], [0, 0, -o], [.05, l * .6, .1])) }));
    const fl = G.weld([...petal(8, .16, .32, .85, '#d28480'), ...petal(6, .08, .34, .38, '#efc4ba'), { g: ico(.07, 0), c: '#c79a3a', m: M4([0, .12, 0]) }]);
    const f = new THREE.InstancedMesh(fl, two, 13); s.filter((_, i) => i % 6 === 0).forEach(([x, z], i) => f.setMatrixAt(i, M4([x + .2, .06, z], [0, i, 0], rr(1, 1.5)))); f.frustumCulled = false; mirror(f); }

  // drowned tree (right of the jetty)
  { const w = '#5d5046', w2 = '#8d8172'; const br = (p, r, l, k, t = .5) => ({ g: cyl(k * t, k, l, 9), c: w, c2: w2, k: BARK, m: new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, l / 2, 0)) });
    const m = mirror(new THREE.Mesh(G.weld([br([0, -2.5, 0], [.1, 0, .34], 5.6, .36, .55), br([-1.0, .6, .2], [.2, 0, 1.0], 2.3, .15), br([-1.35, 1.7, .25], [-.5, 0, -.55], 2, .13), br([-1.75, 2.75, .3], [.3, 0, .9], 1.5, .1), br([-1.75, 2.75, .3], [.1, 0, -.2], 1.3, .09), br([-2.6, 1.7, .5], [0, 0, .2], .9, .06), br([1.8, -1.5, .5], [-.3, 0, -.8], 3.1, .2), br([3.0, -.2, .1], [.4, 0, .3], 1.3, .09)]), solid)); m.layers.enable(2); m.position.set(G.SNAG[0], 0, G.SNAG[1]); }

  // stilt house on the left shore, with lit windows at night
  { const parts = [], a = 2.72, r = shoreR(a) * .93, hx = LX + Math.cos(a) * r, hz = LZ + Math.sin(a) * r;
    for (const x of [-2.2, 0, 2.2]) for (const z of [-1.7, 1.7]) parts.push({ g: cyl(.12, .13, 4.4, 6), c: '#4c3f33', m: M4([x, -.4, z]) });
    parts.push({ g: box(5.6, .18, 4.6), c: '#7a6752', m: M4([0, 1.75, 0]) }, { g: box(3.9, 2.1, 3), c: '#8a7355', c2: '#a48b69', m: M4([0, 2.85, -.2]) }, { g: box(.9, 1.6, .06), c: '#4c3a2c', m: M4([-.9, 2.62, 1.32]) });
    for (const s of [1, -1]) parts.push({ g: box(6, .16, 3.35), c: '#5b4c3a', c2: '#8a785c', k: THATCH, m: M4([0, 4.75, s * 1.22], [s * .72, 0, 0]) });
    parts.push({ g: box(6.2, .22, .3), c: '#4c3a2c', m: M4([0, 5.78, 0]) }); for (const s of [-1, 1]) { const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([s * 1.94, 3.9, -1.7, s * 1.94, 3.9, 1.3, s * 1.94, 5.6, -.2], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2)); parts.push({ g: tri, c: '#8a7355', flat: true }); }
    for (let i = 0; i < 9; i++) parts.push({ g: box(.06, .75, .06), c: '#6a5743', m: M4([-2.7 + i * .675, 2.2, 2.2]) }); parts.push({ g: box(5.5, .07, .08), c: '#6a5743', m: M4([0, 2.56, 2.2]) });
    const h = still(new THREE.Mesh(G.weld(parts, WOOD), two)); h.position.set(hx, 0, hz); h.rotation.y = 1.0; h.scale.setScalar(1.15);
    const win = mirror(new THREE.Mesh(G.weld([{ g: box(1, .8, .06), c: '#f0a850', m: M4([.8, 2.95, 1.33]) }, { g: box(.06, .8, 1), c: '#f0a850', m: M4([1.97, 2.95, -.2]) }]), G.lampMat)); win.position.copy(h.position); win.rotation.copy(h.rotation); win.scale.copy(h.scale); }

  };

  // ---- water ---------------------------------------------------------------
  const rt = new THREE.WebGLRenderTarget(512, 512, { samples: 0 }); rt.texture.minFilter = THREE.LinearFilter; rt.texture.generateMipmaps = false;
  G.rip = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)); let ripI = 0;
  G.ripple = (x, z, amp = 1) => { G.rip[ripI++ % 6].set(x, z, U.uT.value, amp); };
  // depth map, so the shader knows shallow from deep
  const depthMap = P => { const [cx, cz, size, DN] = P.map, dd = new Uint8Array(DN * DN * 4); for (let y = 0; y < DN; y++) for (let x = 0; x < DN; x++) { const wx = cx + ((x + .5) / DN - .5) * size, wz = cz + ((y + .5) / DN - .5) * size, k = (y * DN + x) * 4; dd[k] = clamp(P.depth(wx, wz) / 9) * 255; dd[k + 1] = P.foam ? clamp(P.foam(wx, wz)) * 255 : 0; } const t = new THREE.DataTexture(dd, DN, DN); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const wu = { ...U, tR: { value: rt.texture }, tN: { value: rippleT }, tD: { value: null }, uD: { value: V(0, 0, 1) }, uFlow: { value: new THREE.Vector2() }, tm: { value: new THREE.Matrix4() }, rip: { value: G.rip }, uWind: { value: 1 } };
  const wg = new THREE.CircleGeometry(1, 56); wg.rotateX(-Math.PI / 2);
  const water = G.water = new THREE.Mesh(wg, new THREE.ShaderMaterial({
    transparent: true, uniforms: wu,
    vertexShader: `varying vec3 vW; varying vec4 vR; uniform mat4 tm; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=tm*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW; varying vec4 vR; uniform sampler2D tR,tN,tD; uniform float uT,uWind,uLamp,uRain,uFlash,uLi,uStar; uniform vec2 uFlow; uniform vec4 rip[6]; uniform vec3 uLampPos,uTop,uD,uLs,uAs,uKey; ${G.FOG}${G.SHADOW}
    float h1(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85); }
    void main(){ vec3 toC=uCam-vW; float d=length(toC); vec3 v=toC/d; vec2 q0=vW.xz, p=q0-uFlow*uT;
      vec2 big=(texture2D(tN,p*.0125+vec2(uT*.0052,uT*.0035)).xy-.5), mid=(texture2D(tN,mat2(.94,.34,-.34,.94)*p*.043-vec2(uT*.009,-uT*.007)).xy-.5), fine=(texture2D(tN,p*.135+vec2(-uT*.021,uT*.026)).xy-.5), tiny=(d<60.&&uLow<.5?texture2D(tN,mat2(.8,-.6,.6,.8)*p*.41+vec2(uT*.05,uT*.037)).xy-.5:vec2(0.));
      float gust=.35+.95*smoothstep(.3,.72,texture2D(tN,p*.0041+uT*.0014).x), wd=uWind*.58; float nf=smoothstep(55.,8.,d);
      vec2 s=(big*1.15*max(1.,uWind)+mid*1.1+(fine*.95*mix(.3,1.,smoothstep(85.,16.,d))+tiny*(.55+.5*nf)*nf)*gust)*wd*mix(1.,.42,smoothstep(60.,420.,d));
      if(uRain>.02&&d<34.){ for(int k=0;k<2;k++){ vec2 g=q0*(1.7+float(k)*.9)+float(k)*7.3, id=floor(g); float a=fract(uT*1.15+h1(id)*9.), n1=h1(id+floor(uT*1.15+h1(id)*9.)); vec2 o=fract(g)-.5-(vec2(n1,fract(n1*7.7))-.5)*.5; float r=length(o)+.001, e=r-a*.34; s+=o/r*sin(e*42.)*exp(-e*e*420.)*(1.-a)*step(n1,uRain)*.85*(1.-d/34.); } }
      float foam=0.;
      for(int i=0;i<6;i++){ float t=uT-rip[i].z; if(t<4.){ vec2 q=q0-rip[i].xy; float r=length(q)+.001, e=r-t*1.55; float a=rip[i].w*exp(-t*1.05)*exp(-e*e*3.2); float w=sin(e*8.5); s+=q/r*w*a*.36; foam+=a*max(w,0.)*.2; } }
      vec4 dm=texture2D(tD,(q0-uD.xy)/uD.z+.5); float dep=dm.r*9.;
      float fn=texture2D(tN,q0*.12-uFlow*uT*.35).x, f2=texture2D(tN,q0*.37-uFlow*uT*.6+vec2(uT*.02,0.)).y; foam+=dm.g*smoothstep(.42,.72,fn*.6+f2*.4+dm.g*.25)*1.1;
      vec3 n=normalize(vec3(-s.x,1.,-s.y)); float c=max(dot(n,v),.0);
      float F=.02+.98*pow(1.-c,5.); F=mix(F,min(F*1.25+.03,.94),smoothstep(10.,90.,d));
      vec2 uv=vR.xy/vR.w; uv+=s*vec2(.11,.30)*(1./(1.+d*.012)); vec3 rf=texture2D(tR,clamp(uv,.002,.998)).rgb, r2=uLow>.5?rf:texture2D(tR,clamp(uv+vec2(s.y,s.x)*vec2(.03,.12),.002,.998)).rgb; vec3 refl=(rf*rf+r2*r2)*2.;
      float sh=shadow(vW+uKey*.1); vec3 sky=uAs*.55+uLs*uLi*sh*max(uKey.y,.12)*1.5;
      vec3 body=mix(uShal,uDeep,smoothstep(.2,4.6,dep))*sky*.8; body+=uShal*sky*(max(dot(vec3(s.x,0.,s.y),-normalize(vec3(uSunDir.x,.001,uSunDir.z))),0.))*.7*(1.-uMist*.3);
      vec3 col=mix(body,refl,F);
      vec3 hr=reflect(-v,normalize(vec3(-s.x*1.25-tiny.x*.5*wd,1.,-s.y*1.25-tiny.y*.5*wd))); float sd=max(dot(hr,uSunDir),0.); float g=pow(sd,1100.)*24.+pow(sd,220.)*1.1+pow(sd,22.)*.07; g*=mix(1.,.35,uStar); g*=smoothstep(-.02,.06,uSunDir.y)*mix(1.,sh,smoothstep(40.,15.,d)); col+=uSun*g*mix(.4,1.,F); col+=vec3(.4,.46,.6)*uFlash*F;
      vec3 r=reflect(-v,n), ld=normalize(uLampPos-vW); col+=vec3(1.,.5,.16)*uLamp*uLamp*(pow(max(dot(r,ld),0.),90.)*3.+pow(max(dot(r,ld),0.),14.)*.12)/(1.+dot(uLampPos-vW,uLampPos-vW)*.01);
      col=mix(col,(uAs*.8+uLs*uLi*sh*.75),clamp(foam,0.,.85));
      float edge=1.-smoothstep(.0,.2,dep+.05*sin(uT*1.1+p.x*1.7+p.y)+(f2-.5)*.16); col=mix(col,(uAs*.8+uLs*uLi*sh*.7),edge*.3);
      float a=mix(1.-exp(-dep*.5/max(c,.22)-.1),1.,F); a=max(a,clamp(foam+g*.4+edge*.3,0.,1.));
      col=fogged(col,vW); gl_FragColor=film(col,clamp(a+smoothstep(18.,60.,d),0.,1.)); }` }));
  water.renderOrder = 2; water.frustumCulled = false; scene.add(water);

  // ---- going somewhere --------------------------------------------------------
  const kit = { R: null, mirror, still, plant, grass, forest, around, ridge, mesh, ground, hills, kinds, two, solid, sway, field, box, cyl, cone, ico, C, V, reeds, WOOD, METAL, CLOTH, BARK, ROCK, LACQUER, THATCH };
  const groups = {}, order = o => o.traverse(m => { const d = m.isMesh && m.material.defines; if (d && !m.renderOrder) m.renderOrder = d.BILL ? -5 : d.PLANT ? -7 : d.TER ? -6 : d.FAR ? (d.ROCKY === '1.' ? -3 : -4) : -8; });
  G.goPlace = id => {
    const P = cur = G.place = G.PLACES[id] || G.PLACES.lake; id = P.id; for (const k in groups) groups[k].visible = k === id;
    if (!groups[id]) { into = groups[id] = new THREE.Group(); scene.add(into); R = G.rng(11 + G.PLACE_IDS.indexOf(id) * 31); kit.R = R; P.build(kit); into = scene; order(groups[id]); P.tex = depthMap(P); }
    wu.tD.value = P.tex; wu.uD.value.set(P.map[0], P.map[1], P.map[2]); wu.uFlow.value.set(...(P.drift || [0, 0])); water.position.set(P.water[0], 0, P.water[1]); water.scale.set(P.water[2], 1, P.water[2]); G.setTime(G.day); G.shadowDirty?.(); G.thinOut();
  };
  // fewer blades of grass when the device is slow
  G.density = 1; G.thinOut = k => { if (k) G.density = k; for (const m of G.thin) m.count = Math.round(m.userData.full * (m.material === bill ? .4 + .6 * G.density : G.density)); };

  // planar reflection camera
  const rc = new THREE.PerspectiveCamera(); rc.layers.set(1);
  const look = V(), eye = V(), up = V(), q = new THREE.Matrix4();
  G.reflect = (renderer, cam) => {
    cam.updateMatrixWorld(); eye.setFromMatrixPosition(cam.matrixWorld); q.extractRotation(cam.matrixWorld); look.set(0, 0, -1).applyMatrix4(q); up.set(0, 1, 0).applyMatrix4(q);
    rc.position.set(eye.x, -eye.y, eye.z); rc.up.set(up.x, -up.y, up.z); rc.lookAt(eye.x + look.x, -(eye.y + look.y), eye.z + look.z); rc.near = cam.near; rc.far = cam.far; rc.updateMatrixWorld(); rc.projectionMatrix.copy(cam.projectionMatrix); rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    wu.tm.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
    // cut away what is under the surface
    const pl = clipPlane.setFromNormalAndCoplanarPoint(clipN, clipP).applyMatrix4(rc.matrixWorldInverse), cp = clipV.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = rc.projectionMatrix, e = pm.elements;
    qv.x = (Math.sign(cp.x) + e[8]) / e[0]; qv.y = (Math.sign(cp.y) + e[9]) / e[5]; qv.z = -1; qv.w = (1 + e[10]) / e[14]; cp.multiplyScalar(2 / cp.dot(qv)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    water.visible = false; const hz = U.uHaze.value; renderer.setClearColor(clr.setRGB(Math.sqrt(hz.r) / 2, Math.sqrt(hz.g) / 2, Math.sqrt(hz.b) / 2), 1); U.uRefl.value = 1; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, rc); renderer.setRenderTarget(null); U.uRefl.value = 0; renderer.setClearColor(0, 1); water.visible = true;
  };
  const clr = C(0), clipPlane = new THREE.Plane(), clipN = V(0, 1, 0), clipP = V(0, -.03, 0), clipV = new THREE.Vector4(), qv = new THREE.Vector4();
  G.reflSize = (w, h) => rt.setSize(Math.max(64, Math.round(w)), Math.max(64, Math.round(h)));

  // ---- small life: birds, fireflies, splash drops -----------------------------
  const wing = G.weld([{ g: new THREE.SphereGeometry(.1, 6, 5), c: '#ffffff', flat: false, m: M4([0, 0, 0], [0, 0, 0], [.8, .8, 2.8]) }]); const wl = new THREE.PlaneGeometry(.75, .26, 2, 1); wl.rotateX(-Math.PI / 2); wl.translate(.4, 0, 0);
  const birds = Array.from({ length: 6 }, (_, i) => { const b = new THREE.Group(), l = new THREE.Mesh(G.weld([{ g: wl, c: '#ffffff', flat: false }]), two), r = l.clone(); r.scale.x = -1; b.add(new THREE.Mesh(wing, two), l, r); b.userData = { l, r, a: i * .34 + (i % 2) * .1, h: 15 + (i % 3) * 1.4, R: 46 + i * 2.6 }; b.scale.setScalar(1.2); return mirror(b); });
  const PN = 260, pp = new Float32Array(PN * 3), pa = new Float32Array(PN), pv = Array.from({ length: PN }, () => V()), pl = new Float32Array(PN), pg = new THREE.BufferGeometry(); pp.fill(-50); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('a', new THREE.BufferAttribute(pa, 1));
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, px: { value: 600 } }, vertexShader: `attribute float a; uniform float px; varying float vA; void main(){ vA=a; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*.038*(.4+a)/-m.z,1.2,7.*px/900.); }`, fragmentShader: `varying float vA; uniform vec3 uCloud,uAs,uLs; uniform float uLi; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q); if(r>.5)discard; vec3 c=uAs*.7+uLs*uLi*.7; c=c/(1.+c*.35); gl_FragColor=vec4(pow(c,vec3(.4545))*(.85+.4*(.5-q.y)),smoothstep(.5,.15,r)*min(vA*1.2,.8)); }` })); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts); G.pts = pts;
  let pi = 0;
  G.splash = (x, z, n = 24, pow = 1, y = .05) => { for (let i = 0; i < n; i++) { const k = pi++ % PN, a = Math.random() * 6.283, s = Math.random(); pp.set([x + Math.cos(a) * .1 * pow, y, z + Math.sin(a) * .1 * pow], k * 3); pv[k].set(Math.cos(a) * (.4 + s * 1.3) * pow, (1.4 + Math.random() * 2.6) * pow, Math.sin(a) * (.4 + s * 1.3) * pow); pa[k] = .6 + Math.random() * .4; pl[k] = 1; } };
  const FN = 46, fp = new Float32Array(FN * 3), fs = []; for (let i = 0; i < FN; i++) fs.push([rr(-16, 16), rr(.5, 3.4), rr(-13, 7), R() * 9]); const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const flies = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, px: pts.material.uniforms.px }, vertexShader: `uniform float px,uT; varying float b; void main(){ b=.35+.65*pow(.5+.5*sin(uT*1.6+position.x*7.),2.); vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*.2/-m.z,3.,26.); }`, fragmentShader: `uniform float uStar; varying float b; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.86,.4)*(smoothstep(.5,.0,r)*.55+smoothstep(.16,.08,r)),b*uStar); }` })); flies.frustumCulled = false; flies.renderOrder = 4; scene.add(flies);

  // rain: short streaks in a box that follows the eye
  const RN = 520, rb = new Float32Array(RN * 6), re = new Float32Array(RN * 4); for (let i = 0; i < RN; i++) { const x = R() * 26, y = R() * 15, z = R() * 26, k = R(); rb.set([x, y, z, x, y, z], i * 6); re.set([0, k, 1, k], i * 4); } const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rb, 3)); rg.setAttribute('e', new THREE.BufferAttribute(re, 2));
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute vec2 e; uniform float uT,uRain; uniform vec3 uCam; varying float a; void main(){ vec3 p=position; p.xz+=vec2(.12,.05)*p.y*uRain*2.; p.y=mod(p.y-uT*(13.+e.y*5.),15.)-3.; p.x=mod(p.x-uCam.x,26.)-13.+uCam.x; p.z=mod(p.z-uCam.z,26.)-13.+uCam.z; p.y+=e.x*(.42+.3*uRain); p.x+=e.x*.13*uRain; a=step(e.y,uRain)*(.2+.32*uRain)*(1.-e.x*.7); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `uniform vec3 uCloud; varying float a; void main(){ gl_FragColor=vec4(pow(uCloud,vec3(.45))*.6+.3,a*.8); }` })); rain.frustumCulled = false; rain.renderOrder = 6; rain.visible = false; scene.add(rain);

  // petals and leaves on the wind, moved entirely by the graphics chip
  const DN = 90, dg = new THREE.InstancedBufferGeometry(); { const pl = new THREE.PlaneGeometry(1, 1, 2, 2), p = pl.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) ** 2 + p.getY(i) ** 2) * .9); dg.index = pl.index; dg.setAttribute('position', p); const a = new Float32Array(DN * 4); for (let i = 0; i < DN; i++) a.set([R(), R(), R(), R()], i * 4); dg.setAttribute('sd', new THREE.InstancedBufferAttribute(a, 4)); }
  const dm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...U, c1: { value: C('#fff') }, c2: { value: C('#fff') }, amt: { value: 1 }, dr: { value: 0 } }, vertexShader: `attribute vec4 sd; uniform float dr,uT; uniform vec3 uCam; varying vec2 q; varying vec4 s; varying vec3 w; void main(){ q=position.xy*2.; s=sd; float sp=.7+sd.w*.6; vec3 b=vec3(26.,8.5,26.); vec3 o=sd.xyz*b; o.x+=dr*sp; o.z+=dr*.42*sp; o.y-=uT*(.34+.3*sd.w)-sin(uT*1.1+sd.x*40.)*.35; o.x+=sin(uT*.9+sd.y*30.)*.5; o=mod(o-uCam+b*.5,b)-b*.5+uCam; o.y=mod(o.y,b.y); float a=uT*(1.4+sd.z*2.2)+sd.x*20., e=uT*(1.1+sd.y*1.7)+sd.y*20.; mat3 m=mat3(cos(a),sin(a),0.,-sin(a),cos(a),0.,0.,0.,1.)*mat3(1.,0.,0.,0.,cos(e),sin(e),0.,-sin(e),cos(e)); o+=m*vec3(position.x*(.62+.2*sd.w),position.yz)*(.05+.045*sd.z); w=o; gl_Position=projectionMatrix*viewMatrix*vec4(o,1.); }`, fragmentShader: `varying vec2 q; varying vec4 s; varying vec3 w; uniform vec3 c1,c2,uLs,uAs; uniform float amt,uLi; ${G.FOG} void main(){ if(s.w>amt) discard; float r=length(vec2(q.x*1.25,q.y+q.x*q.x*.25)); float a=smoothstep(1.,.86,r); if(a<.05) discard; vec3 c=mix(c1,c2,step(.62,s.z)); c=c*c*(uAs*.9+uLs*uLi*1.7)*(.75+.25*q.y); float d=distance(w,uCam); gl_FragColor=film(fogged(c,w),a*smoothstep(.5,1.6,d)*smoothstep(13.,9.,d)); }` });
  const drift = new THREE.Mesh(dg, dm); drift.frustumCulled = false; drift.renderOrder = 5; scene.add(drift);

  G.tickWorld = dt => {
    { const wd = G.W.wind * (.55 + .45 * cur.wind); dm.uniforms.dr.value += dt * 1.15 * wd * (G.calm ? .3 : 1); U.uGust.value = Math.min(3, .55 + wd * .6) * (G.calm ? .35 : 1); const p = cur.petals || ['#f4efdf', '#c9a14a', .8]; dm.uniforms.c1.value.set(p[0]); dm.uniforms.c2.value.set(p[1]); dm.uniforms.amt.value = p[2] * (U.uRain.value > .3 ? .45 : 1); }
    const t = U.uT.value += dt; G.lampMat.uniforms.uGlow.value = clamp(U.uLamp.value); wu.uWind.value = G.W.wind * cur.wind; G.lamp.rotation.z = Math.sin(t * .9) * .06;
    const wv = Math.min(2.6, G.W.wind * cur.wind) * (G.calm ? .4 : 1); G.boat.position.y = .03 + Math.sin(t * .8) * .022 * wv; G.boat.rotation.z = Math.sin(t * .7) * .024 * wv; G.boat.rotation.x = Math.cos(t * .55) * .014 * wv; rain.visible = U.uRain.value > .03; cur.tick?.(t, dt);
    const night = G.night; for (const b of birds) { const u = b.userData, a = u.a + t * .075, f = Math.sin(t * 5.5 + u.a * 9) * (Math.sin(t * .5 + u.a * 3) > -.1 ? .55 : .08); b.visible = night < .6 && G.W.rain < .5; b.position.set(Math.cos(a) * u.R + 5, u.h + Math.sin(t * .4 + u.a) * .8, -58 + Math.sin(a) * u.R * .8); b.rotation.y = -a + Math.PI; u.l.rotation.z = f; u.r.rotation.z = -f; }
    for (let i = 0; i < PN; i++) if (pl[i] > 0) { const v = pv[i]; v.y -= 9 * dt; pp[i * 3] += v.x * dt; pp[i * 3 + 1] += v.y * dt; pp[i * 3 + 2] += v.z * dt; if (pp[i * 3 + 1] < 0) { pl[i] = 0; pp[i * 3 + 1] = -50; } } pg.attributes.position.needsUpdate = pg.attributes.a.needsUpdate = true;
    flies.visible = night > .15 && G.W.rain < .3 && cur.id !== 'sea'; if (flies.visible) { fs.forEach(([x, y, z, p], i) => { fp[i * 3] = x + Math.sin(t * .4 + p) * 1.2; fp[i * 3 + 1] = y + Math.sin(t * .7 + p * 2) * .4; fp[i * 3 + 2] = z + Math.cos(t * .33 + p) * 1.2; }); fg.attributes.position.needsUpdate = true; }
  };
  scene.children.forEach(o => { if (o.isMesh && o.material.defines || o === G.boat) order(o); }); G.goPlace(G.startPlace || 'lake');
};
}
