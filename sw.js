const CACHE = "pg1-studio-v111h";
const PRECACHE = [
  "./",
  "./index.html",
  "./poke_rigs_data.js?v=111h",
  "./essentials_sprites.js",
  "./essentials_anims.js",
  "./essentials_renderer.js",
  "./pmdcollab_loader.js",
  "./multi_sprite_gba.js",
  "./nano_banana_anim.js",
  "./farm_assets_25d.js?v=111h",
  "./farm_shadows_25d.js?v=111h",
  "./gen1_overworld_sprites.js?v=111h",
  "./collision_pipeline.js?v=111h",
  "./world_25d_engine.js?v=111h"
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
    fetch(e.request).then((res) => {
      if (res && res.status === 200) {
        const cl = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, cl));
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
