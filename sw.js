const CACHE = "pg1-studio-v112j";
const PRECACHE = [
  "./",
  "./index.html",
  "./engine/world_25d_engine.js?v=v112j",
  "./engine/collision_pipeline.js?v=v112j",
  "./engine/essentials_renderer.js?v=v112j",
  "./engine/pmdcollab_loader.js?v=v112j",
  "./engine/multi_sprite_gba.js?v=v112j",
  "./engine/nano_banana_anim.js?v=v112j",
  "./data/farm_assets_25d.js?v=v112j",
  "./data/farm_shadows_25d.js?v=v112j",
  "./data/forest_asuris_assets.js?v=v112j",
  "./data/gen1_overworld_sprites.js?v=v112j",
  "./data/essentials_anims.js?v=v112j",
  "./data/essentials_sprites.js?v=v112j",
  "./data/poke_rigs_data.js?v=v112j"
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
