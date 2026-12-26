// Start-up, frame loop and picture quality.
{
const { $ } = G, bad = m => { $('bootmsg').textContent = m; };
const boot = () => {
  if (!window.THREE) return bad('The 3D library did not load. Check your connection and reload.');
  const cv = $('view'); let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { return bad('This browser can’t show 3D graphics (WebGL is off).'); }
  G.renderer = R; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = true;
  const scene = new THREE.Scene(), cam = G.cam = new THREE.PerspectiveCamera(52, 1, .08, 1400);
  G.buildWorld(scene); G.buildShoal(scene); G.buildRod(scene); G.buildGame(scene); G.setRod(G.save.rod); G.setFloat(G.save.float); G.setTime(.05); scene.traverse(m => { if (m.isMesh && m.material.defines && !m.renderOrder) m.renderOrder = -9; });
  // Quality steps down by itself when frames take too long.
  G.makeShadows(R, scene); // [sharpness, reflection size, draw it every n frames, shadow size, share of the grass]
  const Q = [[2, .5, 1, 2048, 1], [1.5, .42, 1, 1024, 1], [1.2, .34, 1, 1024, .6], [1, .28, 2, 1024, .35], [.8, .24, 2, 0, .2], [.62, .2, 3, 0, .12]]; let q = Math.max(G.touch ? 1 : 0, Math.min(Q.length - 2, (+G.store.get('q', 0) || 0) - 1)), skip = 12, slow = 0, count = 0, frame = 0, w = 0, h = 0;
  const size = () => { w = innerWidth; h = innerHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, Q[q][0]); R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 64 : 50; cam.updateProjectionMatrix(); G.reflSize(w * d * Q[q][1], h * d * Q[q][1]); G.rod.px = 2 * Math.tan(cam.fov * Math.PI / 360) / h; G.pts.material.uniforms.px.value = h * d; G.shadowSize(Q[q][3]); G.thinOut(Q[q][4]); G.U.uLow.value = q > 2 ? 1 : 0; };
  addEventListener('resize', size); size(); G.quality = () => q; G.setQuality = n => { q = G.clamp(n, 0, Q.length - 1); size(); };
  G.step = (dt, draw = true) => { G.tickWorld(dt); G.tickShoal(dt); G.tick(dt, cam); G.tickAudio(dt, { reel: G.g.reel || 0, drag: G.g.dragging || 0, busy: G.g.phase === 'fight' }); G.ui.frame(dt); if (draw && !G.still) { G.drawShadows(dt); if (frame++ % Q[q][2] === 0) G.reflect(R, cam); R.render(scene, cam); } };
  let last = performance.now();
  const loop = now => {
    requestAnimationFrame(loop); if (G.manual) return; const ms = now - last; last = now; if (document.hidden) return;
    G.step(Math.min(ms / 1000, .05));
    if (!G.still && ms < 400 && skip-- < 0) { slow += ms; if (++count === 60 || count === 24 && slow > 24 * 42) { const avg = slow / count; slow = count = 0; if (avg > 24.5 && q < Q.length - 1) { q = Math.min(Q.length - 1, q + (avg > 42 ? 2 : 1)); skip = 6; G.store.set('q', q); size(); } } } // remembered, and tried one step sharper on the next visit
  };
  G.step(.016); G.ui.title(); $('title').hidden = false; requestAnimationFrame(t => { last = t; loop(t); }); $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 520); G.ui.resume(); G.warmItems();
};
requestAnimationFrame(() => setTimeout(() => { try { boot(); } catch (e) { console.error(e); bad('The lake could not be drawn here. Reload to try again.'); } }, 30));
}
