/* Nano Banana Sprite-Sheet Animation Creator (Gen 1 151 Front/Back · Black & White Style · Transparent BG) */
(function (global) {
  "use strict";

  function pad3(id) {
    return String(Math.max(1, Math.min(151, parseInt(id, 10) || 1))).padStart(3, "0");
  }

  /**
   * Parses custom animation specification like:
   * "Idle:6, Attack:6, Hurt:4" or simple list "Idle, Attack, Walk" with defaultFrames.
   */
  function parseAnimSpec(specText, defaultFrames) {
    const defF = Math.max(2, Math.min(24, parseInt(defaultFrames, 10) || 6));
    const raw = String(specText || "").trim();
    if (!raw) {
      return [
        { name: "Idle", frames: defF },
        { name: "Attack", frames: defF }
      ];
    }
    const parts = raw.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
    const out = [];
    for (const p of parts) {
      const m = p.match(/^(.+?)\s*[:=\-x×]\s*(\d+)\s*f?$/i) || p.match(/^(.+?)\s+(\d+)\s*f?$/i);
      if (m) {
        out.push({ name: m[1].trim(), frames: Math.max(2, Math.min(24, parseInt(m[2], 10) || defF)) });
      } else {
        out.push({ name: p, frames: defF });
      }
    }
    return out.length ? out : [{ name: "Idle", frames: defF }];
  }

  /**
   * Builds a single unified prompt/script for Nano Banana preserving exact sprite identity,
   * Gen 5 Black & White dynamic pixel-art motion, grid layout, and 100% transparent background.
   */
  function buildNanoBananaPrompt(opts) {
    const o = opts || {};
    const pokeId = Math.max(1, Math.min(151, parseInt(o.pokeId, 10) || 1));
    const pokeName = String(o.pokeName || `#${pad3(pokeId)}`).trim();
    const view = o.view === "back" ? "BACK view (rear over-the-shoulder battle perspective)"
      : o.view === "both" ? "BOTH FRONT view and BACK view"
      : "FRONT view (classic battle stance facing left-down)";
    const anims = Array.isArray(o.anims) && o.anims.length
      ? o.anims
      : parseAnimSpec(o.specText, o.framesPerAnim);
    const maxCols = Math.max(...anims.map((a) => a.frames), 2);
    const rows = anims.length;
    const cellSize = parseInt(o.cellSize, 10) || 96;
    const totalW = maxCols * cellSize;
    const totalH = rows * cellSize;
    const hasCustomRef = !!o.hasCustomRef;

    const rowDesc = anims.map((a, idx) =>
      `- Row ${idx + 1} (${a.name}, ${a.frames} frames): ${describeMotion(a.name, a.frames)}`
    ).join("\n");

    return [
      `Using the attached ${hasCustomRef ? "custom reference sprite" : `Gen 1 Pokémon #${pad3(pokeId)} (${pokeName}) reference sprite`}, generate ONE single unified sprite sheet in authentic Pokémon Black & White (Gen 5 DS) animated pixel-art style.`,
      `Perspective & Identity: ${view}. Keep 100% faithful silhouette, exact color palette, pixel-art proportions, and details of the attached sprite with crisp hard pixel edges (nearest-neighbor, zero anti-aliasing, zero blur).`,
      `Style & Motion: Dynamic Pokémon Black & White (Gen 5) continuous breathing/bouncing pixel-art motion, secondary limb/ear/tail follow-through, and expressive battle energy.`,
      `Strict Grid Layout: ${maxCols} columns × ${rows} rows (${cellSize}×${cellSize}px per cell, total ${totalW}×${totalH}px). Center each frame horizontally and anchor feet consistently on the bottom baseline of its cell with zero overlap between cells.`,
      `Animation Sequences (${rows} rows total):`,
      rowDesc,
      `Background & Cleanliness: 100% PURE TRANSPARENT ALPHA BACKGROUND (RGBA alpha=0 everywhere outside the sprite). NO checkerboard pattern, NO white/black/green background box, NO ground shadow baked onto the floor, NO grid lines, NO text, NO numbers, NO borders.`
    ].join("\n\n");
  }

  function describeMotion(name, frames) {
    const low = String(name || "").toLowerCase();
    if (low.includes("idle") || low.includes("stand") || low.includes("reposo")) {
      return `Loopable ${frames}-frame Gen 5 BW idle breathing cycle (subtle chest expansion, squash & stretch, ear/tail sway).`;
    }
    if (low.includes("atk") || low.includes("ataq") || low.includes("attack")) {
      return `${frames}-frame battle attack lunge (anticipation crouch -> forward strike/release -> snappy recovery).`;
    }
    if (low.includes("hurt") || low.includes("hit") || low.includes("dañ") || low.includes("dan")) {
      return `${frames}-frame hit recoil reaction (impact flinch backward -> flash -> stabilize stance).`;
    }
    if (low.includes("walk") || low.includes("run") || low.includes("cam")) {
      return `${frames}-frame looping walk/stride cycle with rhythmic leg and body bobbing.`;
    }
    if (low.includes("spec") || low.includes("cast") || low.includes("mag")) {
      return `${frames}-frame special move charge & release pose with glowing energy posture.`;
    }
    return `${frames}-frame smooth pixel-art "${name}" animation loop matching Gen 5 BW sprite motion.`;
  }

  /**
   * Removes solid/near-solid background color (sampled from corners) to create clean alpha=0 PNGs
   * when an image generator outputs a solid backdrop instead of true alpha transparency.
   */
  function removeSolidBackgroundFromImageData(rgba, width, height, tolerance) {
    const tol = Math.max(4, Math.min(90, parseInt(tolerance, 10) || 26));
    const out = new Uint8ClampedArray(rgba);
    // Sample 4 corners to find background color
    const corners = [
      0,
      (width - 1) * 4,
      ((height - 1) * width) * 4,
      ((height - 1) * width + (width - 1)) * 4
    ];
    let bgR = rgba[0], bgG = rgba[1], bgB = rgba[2], bgA = rgba[3];
    if (bgA < 16) return out; // Already transparent

    // Pick most common corner color
    for (const idx of corners) {
      if (rgba[idx + 3] >= 200) {
        bgR = rgba[idx]; bgG = rgba[idx + 1]; bgB = rgba[idx + 2];
        break;
      }
    }

    const tolSq = tol * tol * 3;
    for (let i = 0; i < width * height; i++) {
      const k = i * 4;
      if (out[k + 3] === 0) continue;
      const dr = out[k] - bgR;
      const dg = out[k + 1] - bgG;
      const db = out[k + 2] - bgB;
      if (dr * dr + dg * dg + db * db <= tolSq) {
        out[k + 3] = 0;
      }
    }
    return out;
  }

  global.PG1_NANO_BANANA = {
    pad3,
    parseAnimSpec,
    buildNanoBananaPrompt,
    removeSolidBackgroundFromImageData
  };
})(typeof window !== "undefined" ? window : globalThis);
