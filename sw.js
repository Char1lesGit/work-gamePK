const CACHE = "pg1-studio-v365";
const PRECACHE = [
  "./",
  "./index.html",
  "./engine/sfx_engine.js?v=v365",
  "./engine/CriesArena2d.js?v=v365",
  "./engine/world_25d_engine.js?v=v365",
  "./engine/pg1_idle_patch.js?v=v365",
  "./engine/dawn_8dir_patch.js?v=v365",
  "./engine/lucas_8dir_patch.js?v=v365",
  "./engine/building_perspectives.js?v=v365",
  "./engine/collision_pipeline.js?v=v365",
  "./engine/essentials_renderer.js?v=v365",
  "./data/pmd_tracker_catalog.js?v=v365",
  "./engine/pmdcollab_loader.js?v=v365",
  "./engine/multi_sprite_gba.js?v=v365",
  "./engine/nano_banana_anim.js?v=v365",
  "./engine/Cloud_Save_Supabase.js?v=v365",
  "./data/farm_assets_25d.js?v=v365",
  "./data/farm_shadows_25d.js?v=v365",
  "./data/forest_asuris_assets.js?v=v365",
  "./data/pk_world_props_data.js?v=v365",
  "./data/gen1_overworld_sprites.js?v=v365",
  "./data/essentials_anims.js?v=v365",
  "./data/essentials_sprites.js?v=v365"
];
const MAX_RUNTIME_ENTRIES = 400;
async function _trimCache(c) {
  try {
    const keys = await c.keys();
    const extra = keys.length - (PRECACHE.length + MAX_RUNTIME_ENTRIES);
    if (extra > 0) {
      const precacheSet = new Set(PRECACHE.map((p) => new URL(p, self.location.href).href));
      let removed = 0;
      for (let i = 0; i < keys.length && removed < extra; i++) {
        if (!precacheSet.has(keys[i].url)) {
          await c.delete(keys[i]);
          removed++;
        }
      }
    }
  } catch (_) {}
}
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.allSettled(PRECACHE.map((u) => c.add(u)))
    ).catch((err) => { console.warn("[SW] precache parcial:", err); })
  );
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const _isSpriteCollabCdn = e.request.url.startsWith("https://cdn.jsdelivr.net/gh/PMDCollab/SpriteCollab@master/sprite/");
  if (_isSpriteCollabCdn) {
    // Cache-first for SpriteCollab CDN sheets & AnimData.xml (pg1-studio-v365)
    e.respondWith(
      caches.open(CACHE).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        if (res && res.status === 200) {
          c.put(e.request, res.clone());
          _trimCache(c);
        }
        return res;
      }).catch(() => hit)))
    );
    return;
  }
  if (!e.request.url.startsWith(self.location.origin)) return;
  let _url;
  try { _url = new URL(e.request.url); } catch (_) { return; }
  const _reqPath = _url.pathname;
  const _isAudio = (_reqPath.includes("/assets/sfx/") || _reqPath.includes("/assets/bgm/") || _reqPath.includes("/CriesArena2d/")) && _reqPath.endsWith(".mp3");
  const _isVersioned = _url.searchParams.has("v") && (_reqPath.endsWith(".js") || _reqPath.endsWith(".css"));
  // Cache-first for immutable ?v= JS/CSS bundles and audio SFX (ignore Safari 206 partial responses)
  if (_isAudio || _isVersioned) {
    e.respondWith(
      caches.open(CACHE).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        if (res && res.status === 200) {
          c.put(e.request, res.clone());
          if (_isAudio) _trimCache(c);
        }
        return res;
      })))
    );
    return;
  }
  // Network-first for HTML & unversioned requests with bounded cache fallback
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res && res.status === 200) {
        const cl = res.clone();
        caches.open(CACHE).then((c) => {
          c.put(e.request, cl);
          _trimCache(c);
        });
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
