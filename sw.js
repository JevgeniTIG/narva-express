// Keeps the whole game on the device, so it opens without internet.
// The two lines below are written by `node make_offline.mjs`: run it after changing any file of the game (test.mjs checks that).
const VERSION = '2e1a026ff2d6';
const FILES = ["./","manifest.webmanifest","art.js","game.js","heroes.js","install.js","levels.js","sim.js","sound.js","heroes/hero1.png","heroes/hero10.png","heroes/hero10_face.webp","heroes/hero11.png","heroes/hero11_face.webp","heroes/hero12.png","heroes/hero12_face.webp","heroes/hero1_face.webp","heroes/hero2.png","heroes/hero2_face.webp","heroes/hero3.png","heroes/hero3_face.webp","heroes/hero4.png","heroes/hero4_face.webp","heroes/hero5.png","heroes/hero5_face.webp","heroes/hero6.png","heroes/hero6_face.webp","heroes/hero7.png","heroes/hero7_face.webp","heroes/hero8.png","heroes/hero8_face.webp","heroes/hero9.png","heroes/hero9_face.webp","icons/180.png","icons/192.png","icons/512.png"];

const NAME = 'narva-' + VERSION; // the cache storage is shared with everything else on this github.io address, hence the prefix

// A version is kept only when every one of its files has arrived. The page that is open goes on as it is, the next start gets the new version.
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  await Promise.all(FILES.map(async f => {
    const r = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' }); // ?v= gets past the site's ten-minute cache
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    await c.put(f, r);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('narva-') && k !== NAME) await caches.delete(k);
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME);
    return await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) ?? fetch(e.request);
  })());
});
