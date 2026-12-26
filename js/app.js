// The installable copy: keeps the whole game on the device, says when it is ready to play offline, and offers to install it.
{
const { $ } = G, A = G.app = { state: 'get', done: 0, all: 1, prompt: null, update: null }, alone = () => ['fullscreen', 'standalone', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches && !document.fullscreenElement) || navigator.standalone === true;
const el = document.createElement('div'); el.id = 'app'; $('title').append(el);
const SAY = { get: () => `Saving the game on this device: ${Math.round(A.done / A.all * 100)}%`, ready: () => 'Ready to play offline', part: () => 'Not ready for offline yet. Stay online and reload.', off: () => 'This browser can’t keep the game for offline play' };
const line = () => `<p class="offl ${A.state}"><i></i>${SAY[A.state]()}</p>`, inst = () => A.prompt && !alone() ? '<button class="tag brush" data-app="install">Install Telaga</button>' : '', upd = () => A.update ? '<button class="tag brush" data-app="update">Get the new version</button>' : '';
const bring = () => G.save.xp || G.known() ? '' : '<button class="tag brush" data-app="bring">Bring my save</button>';
const draw = () => { el.innerHTML = line() + `<div>${upd()}${inst()}${bring()}</div>`; const s = $('appset'); if (s) s.innerHTML = body(); };
const how = () => alone() ? '<p>Telaga is installed on this device.</p>' : A.prompt ? '' : '<p><b>To install:</b> open the browser’s menu and choose <b>Install app</b> or <b>Add to Home screen</b>. If you already did, open Telaga from your home screen.</p>';
const body = () => `${line()}${how()}<div class="row2">${A.prompt && !alone() ? '<button class="btn" data-app="install">Install Telaga</button>' : ''}${A.update ? '<button class="btn" data-app="update">Get the new version</button>' : ''}</div><p class="ver">Version ${G.APP}</p>`;
G.appSettings = () => `<div class="sub">Offline</div><div id="appset">${body()}</div>`;
G.appDo = async what => {
  if (what === 'bring') return G.ui.sheet('move');
  if (what === 'install' && A.prompt) { const p = A.prompt; A.prompt = null; try { await p.prompt(); await p.userChoice; } catch { } keep(); return draw(); }
  if (what === 'update' && A.update) { going = true; A.update.postMessage('use the new version'); }
};
el.onclick = e => { const b = e.target.closest('[data-app]'); if (b) G.appDo(b.dataset.app); };
const keep = () => navigator.storage?.persist?.().catch(() => { }); // ask the browser not to clear the save when space runs low
addEventListener('beforeinstallprompt', e => { e.preventDefault(); A.prompt = e; draw(); });
addEventListener('appinstalled', () => { A.prompt = null; draw(); });
let going = false; const w = navigator.serviceWorker, set = s => { A.state = s; draw(); };
// Ask the worker to look at every file it should hold, and to fetch any that is missing.
const check = sw => { const c = new MessageChannel(); c.port1.onmessage = e => set(e.data.ready ? 'ready' : 'part'); sw.postMessage('check', [c.port2]); };
if (!w || !isSecureContext) A.state = 'off'; else {
  const first = !w.controller; w.addEventListener('message', e => { const d = e.data; if (d?.type === 'progress' && first) { A.done = d.done; A.all = d.all; draw(); } });
  w.addEventListener('controllerchange', () => { if (going) location.reload(); });
  const watch = (sw, reg) => { const see = () => { if (sw.state === 'installed' && w.controller) { A.update = sw; draw(); } if (sw.state === 'activated') check(sw); if (sw.state === 'redundant' && !reg.active) set('part'); }; sw.addEventListener('statechange', see); see(); };
  w.register('sw.js', { updateViaCache: 'none' }).then(reg => { if (reg.active) check(reg.active); if (reg.waiting) watch(reg.waiting, reg); if (reg.installing) watch(reg.installing, reg); reg.addEventListener('updatefound', () => { if (reg.installing) watch(reg.installing, reg); }); }, () => set(w.controller ? 'ready' : 'part')); // offline, the page itself came from the kept copy
}
A.draw = draw; if (alone()) keep(); draw();
}
