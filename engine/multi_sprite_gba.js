/* Multi-Source Sprites (NightCatSama/pokedex + pokemon-gif pattern) & GBA 16-Color 4bpp Quantizer (Porypal style) */
(function (global) {
  "use strict";

  const NIGHTCAT_BASE = "https://cdn.jsdelivr.net/gh/NightCatSama/pokedex@master";
  const POKEAPI_BW_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated";
  const SHOWDOWN_BASE = "https://play.pokemonshowdown.com/sprites";

  let nightCatDexCache = null;

  function pad3(id) {
    const n = Math.max(1, parseInt(id, 10) || 25);
    return String(n).padStart(3, "0");
  }

  function slugifyName(name) {
    return String(name || "pikachu")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  async function fetchNightCatPokedex() {
    if (nightCatDexCache) return nightCatDexCache;
    const res = await fetch(`${NIGHTCAT_BASE}/pokemon.json`);
    if (!res.ok) throw new Error(`NightCatSama pokemon.json HTTP ${res.status}`);
    const data = await res.json();
    nightCatDexCache = Array.isArray(data) ? data : (data.pokemon || Object.values(data));
    return nightCatDexCache;
  }

  function findNightCatEntry(idOrName) {
    if (!Array.isArray(nightCatDexCache)) return null;
    const num = parseInt(idOrName, 10);
    if (Number.isFinite(num)) {
      return nightCatDexCache.find((p) => Number(p.id) === num) || null;
    }
    const q = String(idOrName || "").trim().toLowerCase();
    return nightCatDexCache.find((p) =>
      String(p.name || "").toLowerCase() === q ||
      String(p.name_en || "").toLowerCase() === q ||
      String(p.name_jp || "").toLowerCase() === q
    ) || null;
  }

  function getNightCatSpriteUrl(id, variant) {
    const id3 = pad3(id);
    switch (variant) {
      case "nc_gif": return `${NIGHTCAT_BASE}/images/gif/${id3}.gif`;
      case "nc_normal": return `${NIGHTCAT_BASE}/images/normal/${id3}.png`;
      case "nc_pixel": return `${NIGHTCAT_BASE}/images/pixel/${id3}.png`;
      case "nc_forward": return `${NIGHTCAT_BASE}/images/sprite/forward/${id3}.png`;
      case "nc_back": return `${NIGHTCAT_BASE}/images/sprite/back/${id3}.png`;
      case "nc_shiny_forward": return `${NIGHTCAT_BASE}/images/sprite/shiny-forward/${id3}.png`;
      case "nc_shiny_back": return `${NIGHTCAT_BASE}/images/sprite/shiny-back/${id3}.png`;
      default: return `${NIGHTCAT_BASE}/images/pixel/${id3}.png`;
    }
  }

  /**
   * Mirrors jackrzhang/pokemon-gif API (getPokemonGifUrl by ID or name),
   * backed by live PokeAPI BW, Showdown ANI, and NightCatSama GIF sources.
   */
  function getPokemonGifUrl(idOrName, opts) {
    const o = opts || {};
    const source = o.source || "pokeapi_bw";
    const back = !!o.back;
    const shiny = !!o.shiny;
    const num = parseInt(idOrName, 10);
    const id = Number.isFinite(num) ? num : 25;
    const slug = slugifyName(o.nameEn || (Number.isFinite(num) ? "" : idOrName) || "pikachu");

    if (source === "showdown_ani") {
      const folder = back ? (shiny ? "ani-back-shiny" : "ani-back") : (shiny ? "ani-shiny" : "ani");
      return `${SHOWDOWN_BASE}/${folder}/${slug}.gif`;
    }
    if (source === "nc_gif") {
      return getNightCatSpriteUrl(id, "nc_gif");
    }
    const sub = [];
    if (back) sub.push("back");
    if (shiny) sub.push("shiny");
    const prefix = sub.length ? `${sub.join("/")}/` : "";
    return `${POKEAPI_BW_BASE}/${prefix}${id}.gif`;
  }

  /**
   * Porypal-style 16-color (4bpp) quantizer via Median-Cut:
   * Index 0 is reserved for transparent [0,0,0], indices 1..15 are the quantized RGB palette.
   */
  function quantizeTo16Colors(rgba, width, height) {
    const total = width * height;
    const opaquePixels = [];
    for (let i = 0; i < total; i++) {
      const idx = i * 4;
      if (rgba[idx + 3] > 32) {
        opaquePixels.push([rgba[idx], rgba[idx + 1], rgba[idx + 2]]);
      }
    }

    const palette = [[0, 0, 0]]; // Index 0 = transparent
    if (opaquePixels.length === 0) {
      while (palette.length < 16) palette.push([0, 0, 0]);
      return { palette, outRgba: new Uint8ClampedArray(rgba) };
    }

    // Deduplicate exact colors first
    const uniqMap = new Map();
    for (const c of opaquePixels) {
      const k = (c[0] << 16) | (c[1] << 8) | c[2];
      if (!uniqMap.has(k)) uniqMap.set(k, c);
    }

    let buckets = [Array.from(uniqMap.values())];
    while (buckets.length < 15) {
      // Pick bucket with largest color range
      let bestIdx = -1;
      let bestRange = -1;
      let bestChan = 0;
      for (let b = 0; b < buckets.length; b++) {
        const arr = buckets[b];
        if (arr.length <= 1) continue;
        let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
        for (const p of arr) {
          if (p[0] < minR) minR = p[0]; if (p[0] > maxR) maxR = p[0];
          if (p[1] < minG) minG = p[1]; if (p[1] > maxG) maxG = p[1];
          if (p[2] < minB) minB = p[2]; if (p[2] > maxB) maxB = p[2];
        }
        const rR = maxR - minR, rG = maxG - minG, rB = maxB - minB;
        const m = Math.max(rR, rG, rB);
        if (m > bestRange) {
          bestRange = m;
          bestIdx = b;
          bestChan = m === rR ? 0 : (m === rG ? 1 : 2);
        }
      }
      if (bestIdx === -1 || bestRange === 0) break;
      const target = buckets.splice(bestIdx, 1)[0];
      target.sort((a, b) => a[bestChan] - b[bestChan]);
      const mid = Math.floor(target.length / 2);
      buckets.push(target.slice(0, mid), target.slice(mid));
    }

    for (const b of buckets) {
      let sr = 0, sg = 0, sb = 0;
      for (const p of b) { sr += p[0]; sg += p[1]; sb += p[2]; }
      const n = Math.max(1, b.length);
      // Snap to GBA 5-bit per channel (multiples of 8) for authentic 15-bit RGB hardware look
      const qr = Math.min(248, Math.round((sr / n) / 8) * 8);
      const qg = Math.min(248, Math.round((sg / n) / 8) * 8);
      const qb = Math.min(248, Math.round((sb / n) / 8) * 8);
      palette.push([qr, qg, qb]);
    }
    while (palette.length < 16) palette.push([0, 0, 0]);

    const outRgba = new Uint8ClampedArray(rgba.length);
    for (let i = 0; i < total; i++) {
      const idx = i * 4;
      if (rgba[idx + 3] <= 32) {
        outRgba[idx] = 0; outRgba[idx + 1] = 0; outRgba[idx + 2] = 0; outRgba[idx + 3] = 0;
        continue;
      }
      const r = rgba[idx], g = rgba[idx + 1], b = rgba[idx + 2];
      let bestP = 1;
      let bestDist = Infinity;
      for (let p = 1; p < palette.length; p++) {
        const dr = r - palette[p][0];
        const dg = g - palette[p][1];
        const db = b - palette[p][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestDist) {
          bestDist = d;
          bestP = p;
        }
      }
      outRgba[idx] = palette[bestP][0];
      outRgba[idx + 1] = palette[bestP][1];
      outRgba[idx + 2] = palette[bestP][2];
      outRgba[idx + 3] = 255;
    }
    return { palette, outRgba };
  }

  function buildJascPalText(palette) {
    const lines = ["JASC-PAL", "0100", "16"];
    for (let i = 0; i < 16; i++) {
      const c = palette[i] || [0, 0, 0];
      lines.push(`${c[0]} ${c[1]} ${c[2]}`);
    }
    return lines.join("\r\n") + "\r\n";
  }

  global.PG1_MULTI_SPRITE_GBA = {
    NIGHTCAT_BASE,
    POKEAPI_BW_BASE,
    SHOWDOWN_BASE,
    pad3,
    slugifyName,
    fetchNightCatPokedex,
    findNightCatEntry,
    getNightCatSpriteUrl,
    getPokemonGifUrl,
    quantizeTo16Colors,
    buildJascPalText
  };
})(typeof window !== "undefined" ? window : globalThis);
