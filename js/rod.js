// Rod, reel, hand, line and float.
{
const { clamp, lerp } = G, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
G.RODS = [
  { name: 'Bamboo pole', line: 1.0, reel: 1.0, cost: 0, note: 'Light. Good for fish up to a few kilos.', a: '#a9854c', b: '#7a5f35', w: '#6b2a1e' },
  { name: 'Glass rod', line: 1.45, reel: 1.15, cost: 120, note: 'Bends a lot and forgives mistakes.', a: '#2f5a5c', b: '#1f3c42', w: '#b08a3e' },
  { name: 'Carbon rod', line: 2.05, reel: 1.35, cost: 450, note: 'Stiff and quick. Turns big fish.', a: '#2b3338', b: '#14191c', w: '#8f9a8e' },
  { name: 'Lake rod', line: 2.75, reel: 1.5, cost: 1200, note: 'Made for the largest fish in lake and river.', a: '#6b2028', b: '#350f16', w: '#b8944e' },
  { name: 'Ocean rod', line: 3.75, reel: 1.75, cost: 2600, note: 'Thick and fast. For trevally, sailfish and kings.', a: '#1c3550', b: '#0d1b2c', w: '#c3c6c4' }
];
G.BAITS = [
  { name: 'Worm', cost: 0, note: 'Most fish take it, catfish above all.', c: '#a4594b' },
  { name: 'Corn', cost: 0, note: 'Barbs, carp, gourami, mullet and milkfish.', c: '#c99a36' },
  { name: 'Spoon', cost: 60, note: 'Hunters. Reel in short pulls to make it flash.', c: '#96a3a6' },
  { name: 'Glow bait', cost: 130, note: 'Night and deep water.', c: '#74b893' },
  { name: 'Shrimp', cost: 90, note: 'The best bait in the mangrove and on the reef.', c: '#c67d63' },
  { name: 'Squid', cost: 200, note: 'For the heavy fish of deep pools and blue water.', c: '#93819f' }
];
G.FLOATS = [
  { name: 'Classic float', cost: 0, note: 'Red and white. Does the job.', c: '#b63a28', d: '#e9e4d6' },
  { name: 'Quill float', cost: 90, note: 'Sensitive: fewer false nibbles and more time to strike.', c: '#c8973c', d: '#2f5a5c', thin: 1 },
  { name: 'Cork float', cost: 140, note: 'Heavy: casts 6 metres farther.', c: '#8a5a36', d: '#d9b183', fat: 1 },
  { name: 'Night light', cost: 200, note: 'Glows. Bites come sooner at night and in fog.', c: '#8dffc0', d: '#0f4650', glow: 1 },
  { name: 'Storm float', cost: 280, note: 'Bites come sooner in rain and storms, and it drifts less.', c: '#2a5478', d: '#d0a843', fat: 1 },
  { name: 'Lucky duck', cost: 480, note: 'Rare fish cannot leave it alone.', c: '#ffcf33', d: '#ffcf33', duck: 1 }
];
const N = 26, S = 10, LEN = 2.75;
G.buildRod = scene => {
  const pos = new Float32Array((N + 1) * S * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), uv = new Float32Array((N + 1) * S * 2), kd = new Float32Array((N + 1) * S).fill(7), I = []; for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; I.push(a, b, a + S, b, b + S, a + S); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I); g.setAttribute('k', new THREE.BufferAttribute(kd, 1));
  const shine = G.mat({ side: THREE.DoubleSide, defines: {} }), rod = new THREE.Mesh(g, shine); rod.frustumCulled = false; scene.add(rod);
  const rings = Array.from({ length: 6 }, (_, i) => { const r = new THREE.Mesh(G.weld([{ g: new THREE.TorusGeometry(.026 - i * .0028, .0026, 7, 20), c: '#8f8d84', k: 2 }, { g: new THREE.CylinderGeometry(.0018, .0018, .03, 5), c: '#8f8d84', k: 2, m: G.M4([0, -.03 + i * .002, .006], [.3, 0, 0]) }]), shine); r.frustumCulled = false; scene.add(r); return r; });
  const M4 = G.M4, cy = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
  // handle, reel and hand share one group whose +Y runs along the rod
  const grip = new THREE.Group(); grip.scale.setScalar(.78); scene.add(grip);
  const W = 1, ME = 2, SK = 3, CL = 4, LQ = 7, lathe = (p, n = 22) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), tor = (r, t, n = 26) => new THREE.TorusGeometry(r, t, 7, n);
  // cork grip with brass ends, then a reel with a spool of wound line
  grip.add(new THREE.Mesh(G.weld([{ g: lathe([[.0001, -.182], [.021, -.18], [.0245, -.165], [.0235, -.14], [.021, -.08], [.0205, 0], [.0185, .07], [.0195, .12], [.017, .152], [.012, .156]]), c: '#a07f56', c2: '#b8976b', k: 10 }, { g: lathe([[.0001, -.192], [.017, -.19], [.0245, -.182], [.0252, -.168], [.0235, -.163]]), c: '#8c7440', k: ME }, { g: lathe([[.0192, .14], [.0192, .158], [.0135, .166], [.0125, .19]]), c: '#8c7440', k: ME },
    { g: lathe([[.0125, .2], [.0178, .206], [.0192, .222], [.0186, .28], [.0192, .342], [.0172, .36], [.0125, .366]]), c: '#a07f56', c2: '#b8976b', k: 10 }, { g: lathe([[.0125, .359], [.0168, .361], [.0168, .369], [.0125, .376]]), c: '#8c7440', k: ME },
    { g: cy(.009, .012, .07), c: '#3a3f42', k: ME, m: M4([0, .1, .045], [Math.PI / 2, 0, 0]) }, { g: new THREE.BoxGeometry(.016, .12, .008), c: '#3a3f42', k: ME, m: M4([0, .1, .021]) }, { g: cy(.041, .041, .05, 26), c: '#c9c4b2', k: CL, m: M4([0, .1, .09], [0, 0, Math.PI / 2]) },
    ...[.031, -.031].flatMap(x => [{ g: cy(.057, .057, .007, 30), c: '#30363a', k: ME, m: M4([x, .1, .09], [0, 0, Math.PI / 2]) }, { g: tor(.057, .0042), c: '#9a8250', k: ME, m: M4([x, .1, .09], [0, Math.PI / 2, 0]) }, { g: tor(.028, .0025), c: '#9a8250', k: ME, m: M4([x * 1.13, .1, .09], [0, Math.PI / 2, 0]) }]), { g: cy(.011, .011, .076, 14), c: '#9a8250', k: ME, m: M4([0, .1, .09], [0, 0, Math.PI / 2]) }]), shine));
  const knob = y => ({ g: lathe([[.0001, -.024], [.0085, -.022], [.0108, -.008], [.0078, .008], [.0092, .02], [.0001, .024]], 14), c: '#4a3021', c2: '#6b4a32', k: LQ, m: M4([-.03, y, 0], [0, 0, Math.PI / 2]) });
  const crank = new THREE.Mesh(G.weld([{ g: new THREE.BoxGeometry(.006, .125, .013), c: '#a9a698', k: ME }, { g: cy(.0095, .0095, .009, 12), c: '#9a8250', k: ME, m: M4([0, 0, 0], [0, 0, Math.PI / 2]) }, knob(.056), knob(-.056)]), shine); crank.position.set(-.05, .1, .09); grip.add(crank);
  const hand = G.makeArm(1, .84), hp = V(), he = V(); scene.add(hand);
  // the left hand: on the crank's knob, on the grip above the reel, or out of sight below the view
  const left = G.makeArm(-1, .84), HL = { at: '', u: 1, from: V(), ft: V(1, 0, 0), p: V(), t: V(1, 0, 0) }, AWAY = V(-.3, -.8, -.5); left.visible = false;
  { const g = left.geometry.attributes.position, a = G.HAND.axis; for (let i = 0; i < g.count; i++) { const o = (g.getY(i) * a[1] + g.getZ(i) * a[2] - .36) * 2.4; if (o > 0) g.setXYZ(i, g.getX(i) + a[0] * o, g.getY(i) + a[1] * o, g.getZ(i) + a[2] * o); } } // a longer sleeve: with the rod held high, its end must stay out of view
  scene.add(left);
  const knobAt = (o, a) => grip.localToWorld(o.set(KX, .1 + Math.cos(a) * .056, .09 + Math.sin(a) * .056)), KX = -.1;
  const leftHand = (cam, dt) => {
    const to = R.left && grip.visible ? R.left : ''; if (to !== HL.at) { HL.from.copy(HL.p); HL.ft.copy(HL.t); if (!left.visible) { HL.from.copy(AWAY); HL.ft.set(1, 0, 0); } HL.at = to; HL.u = 0; }
    HL.u = Math.min(1, HL.u + dt / (to ? .2 : .34)); if (!to && HL.u >= 1 || !grip.visible) { left.visible = false; if (!grip.visible) { HL.at = ''; HL.u = 1; } return; }
    const k = G.smooth(0, 1, HL.u), wide = clamp((cam.aspect - .6) / .8); grip.updateMatrixWorld();
    if (to === 'reel') { knobAt(hp, R.crank); he.set(1, 0, 0).applyQuaternion(grip.quaternion); } else if (to === 'rod') { grip.localToWorld(hp.set(0, .305, 0)); he.copy(dir); } else { hp.copy(AWAY).applyMatrix4(cam.matrixWorld); he.set(1, 0, 0).applyQuaternion(cam.quaternion); }
    t1.copy(HL.from).applyMatrix4(cam.matrixWorld); hp.lerpVectors(t1, hp, k); t1.copy(HL.ft).applyQuaternion(cam.quaternion); he.lerpVectors(t1, he, k).normalize();
    HL.p.copy(hp).applyMatrix4(cam.matrixWorldInverse); HL.t.copy(he).applyQuaternion(t4.copy(cam.quaternion).invert());
    t2.set(lerp(-.3, -.53, wide), -.62, -.12).applyMatrix4(cam.matrixWorld); G.poseArm(left, hp, he, t2, left.visible ? 1 - Math.exp(-26 * dt) : 1); left.visible = true;
  };

  // line: a thin ribbon that always faces the camera
  const L = 30, lp = new Float32Array((L + 1) * 6), li = []; for (let i = 0; i < L; i++) { const a = i * 2; li.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setIndex(li);
  const line = new THREE.Mesh(lg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...G.U, warm: { value: 0 }, hot: { value: 0 } }, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float warm,hot; uniform vec3 uAs,uLs; void main(){ vec3 c=min(pow(uAs*.6+uLs*.45,vec3(.4545)),1.); c=mix(mix(c,vec3(.98,.68,.16),warm),vec3(.93,.16,.08),hot); gl_FragColor=vec4(c,mix(.72,1.,warm)); }' })); line.frustumCulled = false; line.renderOrder = 5; scene.add(line);

  // float: red cap, white body, thin antenna
  const fm = G.mat({ defines: { GLOW: 1 }, uniforms: { uGlow: { value: 0 } } });
  const bobGeo = o => o.duck ? G.weld([{ g: new THREE.SphereGeometry(.1, 12, 9), c: '#ffc21f', c2: '#ffdc5e', flat: false, m: M4([0, 0, 0], [0, 0, 0], [1.25, .85, .95]) }, { g: new THREE.SphereGeometry(.068, 12, 9), c: '#ffcf33', c2: '#ffe27a', flat: false, m: M4([.085, .115, 0]) }, { g: new THREE.ConeGeometry(.03, .07, 7), c: '#f0702e', flat: false, m: M4([.165, .11, 0], [0, 0, -1.57], [1, 1, 1.3]) }, { g: new THREE.SphereGeometry(.012, 6, 5), c: '#10181a', m: M4([.125, .14, .05]) }, { g: new THREE.SphereGeometry(.012, 6, 5), c: '#10181a', m: M4([.125, .14, -.05]) }, { g: new THREE.ConeGeometry(.05, .1, 6), c: '#ffc21f', flat: false, m: M4([-.13, .05, 0], [0, 0, .9]) }], 7) : G.weld([{ g: new THREE.SphereGeometry(.09, 14, 8, 0, 6.2832, 0, 1.6), c: o.c, flat: false, m: M4([0, 0, 0], [0, 0, 0], [1, 1.25, 1]) }, { g: new THREE.SphereGeometry(.09, 14, 8, 0, 6.2832, 1.55, 1.6), c: o.d, flat: false, m: M4([0, 0, 0], [0, 0, 0], [1, 1.45, 1]) }, { g: cy(.0905, .0905, .018, 14), c: '#1d2426', flat: false }, { g: cy(.007, .01, .2, 6), c: '#d9b45c', flat: false, m: M4([0, .2, 0]) }, { g: new THREE.SphereGeometry(.024, 8, 6), c: '#ff5a3a', flat: false, m: M4([0, .31, 0]) }], 7); const bob = new THREE.Mesh(bobGeo(G.FLOATS[0]), fm); bob.layers.enable(1); scene.add(bob);
  G.setFloat = i => { const o = G.FLOATS[i] || G.FLOATS[0]; bob.geometry.dispose(); bob.geometry = bobGeo(o); if (o.thin) bob.geometry.scale(.62, 1.25, .62); if (o.fat) bob.geometry.scale(1.25, 1, 1.25); bob.userData.glow = o.glow ? 1 : 0; };
  const tip = V(), base = V(), dir = V(0, 1, -1).normalize(), pull = V(), P = Array.from({ length: N + 1 }, () => V()), t1 = V(), t2 = V(), t3 = V(), T = V(), vv = V(), m = new THREE.Matrix4(), t4 = new THREE.Quaternion();
  const R = G.rod = { tip, base, dir, bob, line, bend: 0, vib: 0, crank: 0, slack: 1, warm: 0, hot: 0, show: true, left: '' };
  G.setRod = i => { const r = G.RODS[i], a = C(r.a), b = C(r.b), w = C(r.w), t = C(0); for (let k = 0; k <= N; k++) { const f = k / N; t.copy(a).lerp(b, f * .7); if (k % 5 === 3) t.copy(w); if (i === 0 && k % 3 === 1) t.copy(b); if (k > N - 2) t.set('#d8cfb8'); for (let j = 0; j < S; j++) t.toArray(col, (k * S + j) * 3); } g.attributes.color.needsUpdate = true; R.width = [.0115, .0105, .0098, .011, .0125][i]; }; G.setRod(0);
  R.visible = v => { for (const o of [rod, grip, hand, line, ...rings]) o.visible = v; };
  // Bend the blank toward whatever it is pulling, keeping its length.
  R.update = (cam, end, dt) => {
    const b = R.bend; pull.copy(end).sub(base).normalize(); pull.y -= b * 1.5; pull.normalize(); const w = Math.sin(performance.now() * .06) * R.vib * .02;
    P[0].copy(base); T.copy(dir); const seg = LEN / N; for (let i = 1; i <= N; i++) { const f = i / N; T.copy(dir).lerp(pull, clamp(b * Math.pow(f, 1.7) * .93)).normalize(); T.x += w * f; P[i].copy(P[i - 1]).addScaledVector(T.normalize(), seg); }
    t3.set(0, 0, 1); for (let i = 0; i <= N; i++) { t1.copy(P[Math.min(N, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); t2.copy(t1).cross(vv.set(1, 0, 0)).normalize(); t3.copy(t1).cross(t2); const f = i / N, r = lerp(R.width, .0028, Math.pow(f, .8)); for (let j = 0; j < S; j++) { const a = j / S * 6.2832, c = Math.cos(a), s = Math.sin(a), k = (i * S + j) * 3; const nx = t2.x * c + t3.x * s, ny = t2.y * c + t3.y * s, nz = t2.z * c + t3.z * s; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; pos[k] = P[i].x + nx * r; pos[k + 1] = P[i].y + ny * r; pos[k + 2] = P[i].z + nz * r; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; tip.copy(P[N]);
    grip.position.copy(base).addScaledVector(dir, .02); t1.copy(dir); t2.set(1, 0, 0).applyQuaternion(cam.quaternion); t2.addScaledVector(t1, -t2.dot(t1)).normalize(); t3.copy(t2).cross(t1); m.makeBasis(t2, t1, t3); grip.quaternion.setFromRotationMatrix(m); crank.rotation.x = R.crank;
    hp.copy(grip.position).addScaledVector(dir, -.03); he.set(.3, -.56, -.05).applyQuaternion(cam.quaternion).add(cam.position); G.poseArm(hand, hp, dir, he); leftHand(cam, dt);
    rings.forEach((o, i) => { const k = [4, 7, 10, 13, 16, 18][i]; t1.copy(P[k]).sub(P[k - 1]).normalize(); o.position.copy(P[k]); o.quaternion.setFromUnitVectors(vv.set(0, 0, 1), t1); vv.set(0, 1, 0).applyQuaternion(cam.quaternion); o.position.addScaledVector(t3, .022 - i * .002); });
    // line, sagging when slack; pale, then amber and thicker as it tightens, red before it snaps
    line.material.uniforms.warm.value = R.warm; line.material.uniforms.hot.value = R.hot;
    const d = tip.distanceTo(end), sag = R.slack * Math.min(1.9, d * .1), lw = .75 + .75 * R.warm + .3 * R.hot; for (let i = 0; i <= L; i++) { const f = i / L; t1.lerpVectors(tip, end, f); t1.y -= sag * 4 * f * (1 - f); if (R.floats && t1.y < .015) t1.y = .015; const nx = Math.min(1, f + .02); t2.lerpVectors(tip, end, nx).sub(t1); if (i === L) t2.copy(end).sub(tip); vv.copy(t1).sub(cam.position); const dist = vv.length(); t2.cross(vv).normalize().multiplyScalar(dist * R.px * lw); t2.toArray(lp, i * 6); lp[i * 6 + 3] = t1.x - t2.x; lp[i * 6 + 4] = t1.y - t2.y; lp[i * 6 + 5] = t1.z - t2.z; lp[i * 6] += t1.x; lp[i * 6 + 1] += t1.y; lp[i * 6 + 2] += t1.z; } lg.attributes.position.needsUpdate = true;
    fm.uniforms.uGlow.value = Math.max(bob.userData.glow ? .75 : 0, G.night * .32);
  };
};
}
