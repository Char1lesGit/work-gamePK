const CACHE = "pg1-studio-v21";
const PRECACHE = [
  "./",
  "./index.html",
  "./essentials_sprites.js",
  "./essentials_anims.js",
  "./essentials_renderer.js",
  "./pmdcollab_loader.js",
  "./multi_sprite_gba.js",
  "./nano_banana_anim.js",
  "./farm_assets_25d.js",
  "./farm_shadows_25d.js",
  "./world_25d_engine.js"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
      if (res && res.status === 200) {
        const cl = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, cl));
      }
      return res;
    }).catch(() => caches.match(e.request)))
  );
});
