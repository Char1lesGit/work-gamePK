const CACHE = "pg1-studio-v185";
const PRECACHE = [
  "./",
  "./index.html",
  "./engine/sfx_engine.js?v=v185",
  "./engine/CriesArena2d.js?v=v185",
  "./engine/world_25d_engine.js?v=v185",
  "./engine/pg1_idle_patch.js?v=v185",
  "./engine/building_perspectives.js?v=v185",
  "./engine/collision_pipeline.js?v=v185",
  "./engine/essentials_renderer.js?v=v185",
  "./engine/pmdcollab_loader.js?v=v185",
  "./engine/multi_sprite_gba.js?v=v185",
  "./engine/nano_banana_anim.js?v=v185",
  "./data/farm_assets_25d.js?v=v185",
  "./data/farm_shadows_25d.js?v=v185",
  "./data/forest_asuris_assets.js?v=v185",
  "./data/pk_world_props_data.js?v=v185",
  "./data/gen1_overworld_sprites.js?v=v185",
  "./data/essentials_anims.js?v=v185",
  "./data/essentials_sprites.js?v=v185"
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
  // Cache-first for assets/sfx/*.mp3 (ignore Safari 206 partial responses)
  if ((e.request.url.includes("/assets/sfx/") || e.request.url.includes("/CriesArena2d/")) && e.request.url.endsWith(".mp3")) {
    e.respondWith(
      caches.open(CACHE).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        if (res && res.status === 200) c.put(e.request, res.clone());
        return res;
      })))
    );
    return;
  }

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
