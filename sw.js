const CACHE = "pg1-studio-v127";
const PRECACHE = [
  "./",
  "./index.html",
  "./engine/world_25d_engine.js?v=v127",
  "./engine/pg1_idle_patch.js?v=v127",
  "./engine/building_perspectives.js?v=v127",
  "./engine/collision_pipeline.js?v=v127",
  "./engine/essentials_renderer.js?v=v127",
  "./engine/pmdcollab_loader.js?v=v127",
  "./engine/multi_sprite_gba.js?v=v127",
  "./engine/nano_banana_anim.js?v=v127",
  "./data/farm_assets_25d.js?v=v127",
  "./data/farm_shadows_25d.js?v=v127",
  "./data/forest_asuris_assets.js?v=v127",
  "./data/pk_world_props_data.js?v=v127",
  "./data/gen1_overworld_sprites.js?v=v127",
  "./data/essentials_anims.js?v=v127",
  "./data/essentials_sprites.js?v=v127"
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
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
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
