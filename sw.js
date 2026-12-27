// Keeps every file of the game on the device, so it starts and plays with no connection. build.mjs fills in the version and the list.
const VERSION = '5c585a52', FILES = {
 "": [
  "text/html; charset=utf-8",
  "af704f4920c79c605e6e364f847950c65b4de21b53c3c509d16675f71b5ebbd0"
 ],
 "fonts/alegreya-latin-500-italic.woff2": [
  "font/woff2",
  "89e803f1b582b614cc0130726380c1792e589fde2dfa50d8c5a8ffafc69f6139"
 ],
 "fonts/alegreya-latin-500-normal.woff2": [
  "font/woff2",
  "3b2bbb5d80b38fe06827eb8dc6d0482b15cfdda7f8e40482507ab7bb7c97e7ba"
 ],
 "fonts/alegreya-latin-700-normal.woff2": [
  "font/woff2",
  "0618d7aaa635a845103320d1c66107900784b5bb3cf0e36a8c937d7e18ac86fb"
 ],
 "fonts/alegreya-latin-800-italic.woff2": [
  "font/woff2",
  "81796499773d7668b5b0d1809150dee46fdaf70b7f135993886b9cf4f05ba401"
 ],
 "fonts/alegreya-sans-latin-400-normal.woff2": [
  "font/woff2",
  "4be76c7e9a0d18115b432e826d49bbc189021823874a970991b2a6360a9146b8"
 ],
 "fonts/alegreya-sans-latin-500-normal.woff2": [
  "font/woff2",
  "fc72dc42a44f87555b5e5adbc70866eb9731e1235b0efbae0425acdfa6d31bf7"
 ],
 "fonts/alegreya-sans-latin-700-normal.woff2": [
  "font/woff2",
  "a6577a2089eb3a1adad14b57087f815352a4ad907977a667ffc08769ac9a286b"
 ],
 "fonts/alegreya-sans-latin-800-normal.woff2": [
  "font/woff2",
  "887fbcf32be0bfe2d1d456b16cd1aacd221e3457bc92b548391b6605e3def23a"
 ],
 "fonts/fonts.css": [
  "text/css; charset=utf-8",
  "903dff9d8ff255a8fcfbf8907417e0773a6f3fdda69eac7fcf1934f401cf3057"
 ],
 "icons/apple-180.png": [
  "image/png",
  "7d5ac66a2e502f6bfa0421452debef326b46610d153a9108d7683cba30f52fe1"
 ],
 "icons/favicon-48.png": [
  "image/png",
  "9ea0e94704638c84baf4b4f86a3c8cff32e3bdee4172c52d250d76ca140206df"
 ],
 "icons/icon-192.png": [
  "image/png",
  "86c810021edf694f5900bba932f6ca755f0d376d0fb17e15e75d56049e507a5d"
 ],
 "icons/icon-512.png": [
  "image/png",
  "87dbb6aae1b80b5bf45040a8d2e937fb60c990babce4e36409a5e0514a2c84bb"
 ],
 "icons/maskable-512.png": [
  "image/png",
  "4c0bce543488c41f8b1fe5d53ee9a84f62c04c2b9e2d75d72f0c4186ee6e82de"
 ],
 "js/app.js": [
  "text/javascript; charset=utf-8",
  "eb9aab6af63106ecd2dacd147ecd71947b29b2f85b247f607b493ea437d2809c"
 ],
 "js/audio.js": [
  "text/javascript; charset=utf-8",
  "d7d8740c1fc6c9d7a96a9879bc7a117ff5b41b2ecea98e9fd2d1bb05b4538390"
 ],
 "js/config.js": [
  "text/javascript; charset=utf-8",
  "2a296cae600b25a9bbd89fa80bfc1de67e0f064aaf61a2f8e7ca9b0ed96181cf"
 ],
 "js/crank.js": [
  "text/javascript; charset=utf-8",
  "82aab0af3e300284ecf436d03525c44f45cc809a9313049b2507161a020f3be8"
 ],
 "js/fish.js": [
  "text/javascript; charset=utf-8",
  "f019324cff14e368cd53a1721ffb184fd4a0e6fabe516323604c82dd4d5053d3"
 ],
 "js/game.js": [
  "text/javascript; charset=utf-8",
  "b9890327f7bdad6d95e14a14a0d6f979a57fb0637a1d7e23f56a278346168947"
 ],
 "js/hand.js": [
  "text/javascript; charset=utf-8",
  "a7ee5d52a58091330a4e3561ad8611722db653845cb6a7270a9de1c5bda5f831"
 ],
 "js/ink.js": [
  "text/javascript; charset=utf-8",
  "0a847f6cfc99aeeb0eae1fb6ec0ec03b61b14be98fceeac690e3673e2195fafd"
 ],
 "js/items.js": [
  "text/javascript; charset=utf-8",
  "47c026b93a8a492c84f3d64328cc42c19c2cda78c1f66b2c6a4a342012371400"
 ],
 "js/link.js": [
  "text/javascript; charset=utf-8",
  "9ac2448e506b37d66e3c2f5fab2a1e517136a65264a601e7075042de0c841d8f"
 ],
 "js/look.js": [
  "text/javascript; charset=utf-8",
  "f702a28890222e24c18a389db95bdd0179dedd27a2d2c9a6a8830fa38f496323"
 ],
 "js/main.js": [
  "text/javascript; charset=utf-8",
  "e2942fb19d5ce60b9252b12694c7c4015c0c3b98df12325ebaadd1af6b24e585"
 ],
 "js/motion.js": [
  "text/javascript; charset=utf-8",
  "1376cbe7e2be8eb2ad037cc281984b1058c02ed3d563fae903731ad00393f98d"
 ],
 "js/move.js": [
  "text/javascript; charset=utf-8",
  "76d6c9d32aa7f288e49724c7986934d910fbe3b32e2ec025f9d0dfa0c87f183c"
 ],
 "js/places.js": [
  "text/javascript; charset=utf-8",
  "b1a495a5d40d6f5ed3b84a4e1bfe9cdc7b59b468b06d384e8d2a3ce7aa7d7870"
 ],
 "js/rod.js": [
  "text/javascript; charset=utf-8",
  "01d88ecf8634c2172b6d5368bd51924abd49ef8245ccc1d70b3fa82ec00ad207"
 ],
 "js/ui.js": [
  "text/javascript; charset=utf-8",
  "7b3374a500109f6cdfa1a0a249d7daa69f715eaeeb2d9ccaf9b34af16b721205"
 ],
 "js/util.js": [
  "text/javascript; charset=utf-8",
  "ef4508f9e3def2646c36c48f4a25264a9810ed49e7debd168eb6537c26c875df"
 ],
 "js/world.js": [
  "text/javascript; charset=utf-8",
  "1f47fa337c0dcebdc51b83f721bcfd76930405d7ad61722b846b0904d22bc00d"
 ],
 "lib/three.min.js": [
  "text/javascript; charset=utf-8",
  "170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa"
 ],
 "manifest.webmanifest": [
  "application/manifest+json",
  "790403a9dbc1a6a57c3da5844c5f719158e19f08b3d69a5623e9086e0c9ea40f"
 ]
}; // name: [type, sha256]; '' is the page itself
const HOME = new URL('./', self.location).href, MINE = 'telaga ' + new URL(HOME).pathname + ' ', CACHE = MINE + VERSION, NAMES = Object.keys(FILES);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
// Each file is fetched fresh and compared with the list, so half an upload never becomes the installed game.
const get = async name => { const r = await fetch(HOME + name + '?v=' + VERSION, { cache: 'no-store' }); if (!r.ok) throw new Error(name + ' ' + r.status); const body = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', body)) !== FILES[name][1]) throw new Error(name + ' is from another version'); return new Response(body, { headers: { 'Content-Type': FILES[name][0] } }); };
const tell = async m => { for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(m); };
const fill = async names => { let done = 0; const got = await Promise.all(names.map(async n => { const r = await get(n); tell({ type: 'progress', done: ++done, all: names.length }); return [n, r]; })), cache = await caches.open(CACHE); await Promise.all(got.map(([n, r]) => cache.put(HOME + n, r))); };
const missing = async () => { const cache = await caches.open(CACHE), have = new Set((await cache.keys()).map(r => r.url)); return NAMES.filter(n => !have.has(HOME + n)); };
self.addEventListener('install', e => e.waitUntil(fill(NAMES)));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith(MINE) && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => {
  if (e.data === 'use the new version') return self.skipWaiting();
  if (e.data === 'check') e.waitUntil((async () => { let ready = false; try { const m = await missing(); if (m.length) await fill(m); ready = !(await missing()).length; } catch { } e.ports[0]?.postMessage({ ready, version: VERSION }); })());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(HOME)) return;
  let name = e.request.url.slice(HOME.length).split(/[?#]/)[0]; if (name === 'index.html') name = '';
  if (!Object.hasOwn(FILES, name)) return;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(HOME + name)) || fetch(e.request))());
});
