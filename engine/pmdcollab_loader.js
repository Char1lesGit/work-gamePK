/* PMDCollab (SpriteCollab) + TamaPoke Foot-Anchor + 2.5D 8-Dir Loader */
(function (global) {
  "use strict";

  const RAW_BASE = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite";

  function padDex4(id) {
    const n = Math.max(1, parseInt(id, 10) || 25);
    return String(n).padStart(4, "0");
  }

  function buildSpriteBaseUrl(pokeId, shiny) {
    const dex = padDex4(pokeId);
    return shiny ? `${RAW_BASE}/${dex}/0000/0001` : `${RAW_BASE}/${dex}`;
  }

  function parseAnimDataXml(xmlText) {
    const result = { shadowSize: 1, anims: {} };
    if (!xmlText || typeof xmlText !== "string") return result;

    // Lightweight regex/DOM parser so it works in both Browser (DOMParser) and Node VM
    if (typeof DOMParser !== "undefined") {
      try {
        const doc = new DOMParser().parseFromString(xmlText, "text/xml");
        const sh = doc.querySelector("ShadowSize");
        if (sh) result.shadowSize = parseInt(sh.textContent, 10) || 1;
        doc.querySelectorAll("Anims > Anim").forEach((node) => {
          const nameEl = node.querySelector("Name");
          if (!nameEl) return;
          const name = nameEl.textContent.trim();
          const copyOf = node.querySelector("CopyOf");
          if (copyOf) {
            result.anims[name] = { name, copyOf: copyOf.textContent.trim() };
            return;
          }
          const fw = parseInt((node.querySelector("FrameWidth") || {}).textContent, 10) || 32;
          const fh = parseInt((node.querySelector("FrameHeight") || {}).textContent, 10) || 32;
          const durations = [];
          node.querySelectorAll("Durations > Duration").forEach((d) => {
            durations.push(Math.max(1, parseInt(d.textContent, 10) || 4));
          });
          result.anims[name] = {
            name,
            frameWidth: fw,
            frameHeight: fh,
            durations: durations.length ? durations : [4],
            rushFrame: parseInt((node.querySelector("RushFrame") || {}).textContent, 10),
            hitFrame: parseInt((node.querySelector("HitFrame") || {}).textContent, 10),
            returnFrame: parseInt((node.querySelector("ReturnFrame") || {}).textContent, 10)
          };
        });
        return resolveCopyOf(result);
      } catch (_) {}
    }

    // Fallback regex parser (Node VM / headless without DOMParser)
    const animBlocks = xmlText.match(/<Anim>[\s\S]*?<\/Anim>/g) || [];
    for (const blk of animBlocks) {
      const nameM = blk.match(/<Name>([^<]+)<\/Name>/);
      if (!nameM) continue;
      const name = nameM[1].trim();
      const copyM = blk.match(/<CopyOf>([^<]+)<\/CopyOf>/);
      if (copyM) {
        result.anims[name] = { name, copyOf: copyM[1].trim() };
        continue;
      }
      const fw = parseInt((blk.match(/<FrameWidth>(\d+)<\/FrameWidth>/) || [])[1], 10) || 32;
      const fh = parseInt((blk.match(/<FrameHeight>(\d+)<\/FrameHeight>/) || [])[1], 10) || 32;
      const durs = [...blk.matchAll(/<Duration>(\d+)<\/Duration>/g)].map((m) => Math.max(1, parseInt(m[1], 10)));
      result.anims[name] = {
        name,
        frameWidth: fw,
        frameHeight: fh,
        durations: durs.length ? durs : [4]
      };
    }
    return resolveCopyOf(result);
  }

  function resolveCopyOf(parsed) {
    const out = { shadowSize: parsed.shadowSize, anims: {} };
    for (const [k, v] of Object.entries(parsed.anims)) {
      if (v.copyOf && parsed.anims[v.copyOf]) {
        out.anims[k] = Object.assign({}, parsed.anims[v.copyOf], { name: k, copiedFrom: v.copyOf });
      } else if (!v.copyOf) {
        out.anims[k] = v;
      }
    }
    return out;
  }

  /**
   * TamaPoke-style foot anchor: scans alpha channel bottom-up per frame
   * to find the lowest visible pixel row (footY) so creatures stand on y=0 without floating.
   */
  function computeFootAnchorsFromImageData(rgba, imgW, imgH, fw, fh) {
    const cols = Math.max(1, Math.floor(imgW / fw));
    const rows = Math.max(1, Math.floor(imgH / fh));
    const anchors = [];
    for (let r = 0; r < rows; r++) {
      const rowAnchors = [];
      for (let c = 0; c < cols; c++) {
        let footY = fh - 1;
        let found = false;
        for (let py = fh - 1; py >= 0; py--) {
          const gy = r * fh + py;
          for (let px = 0; px < fw; px++) {
            const gx = c * fw + px;
            const alpha = rgba[(gy * imgW + gx) * 4 + 3];
            if (alpha > 16) {
              footY = py + 1;
              found = true;
              break;
            }
          }
          if (found) break;
        }
        rowAnchors.push(found ? footY : fh);
      }
      anchors.push(rowAnchors);
    }
    return anchors;
  }

  function computeFootAnchors(img, fw, fh) {
    try {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth || img.width || fw;
      c.height = img.naturalHeight || img.height || fh;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      return computeFootAnchorsFromImageData(data, c.width, c.height, fw, fh);
    } catch (_) {
      return [[fh]];
    }
  }

  /**
   * Maps relative angle between 3D camera forward and entity movement direction
   * into PMDCollab 8-direction row index (0=South/Front .. 4=North/Back .. 7=SW).
   */
  function dirIndexFromCamera(camYaw, moveDx, moveDz) {
    if (Math.hypot(moveDx, moveDz) < 1e-4) return 0;
    const entityAngle = Math.atan2(moveDx, moveDz);
    let rel = entityAngle - camYaw;
    while (rel < 0) rel += Math.PI * 2;
    while (rel >= Math.PI * 2) rel -= Math.PI * 2;
    return Math.round((rel / (Math.PI * 2)) * 8) % 8;
  }

  const cache = {
    xml: new Map(),
    sheets: new Map()
  };

  async function fetchAnimData(pokeId, shiny) {
    const base = buildSpriteBaseUrl(pokeId, shiny);
    if (cache.xml.has(base)) return cache.xml.get(base);
    const res = await fetch(`${base}/AnimData.xml`);
    if (!res.ok) throw new Error(`AnimData.xml HTTP ${res.status}`);
    const txt = await res.text();
    const parsed = parseAnimDataXml(txt);
    cache.xml.set(base, parsed);
    return parsed;
  }

  function loadSheetImage(url) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error(`No se pudo cargar ${url}`));
      im.src = url;
    });
  }

  async function loadActionSheet(pokeId, actionName, shiny) {
    const base = buildSpriteBaseUrl(pokeId, shiny);
    const key = `${base}/${actionName}`;
    if (cache.sheets.has(key)) return cache.sheets.get(key);
    const xmlData = await fetchAnimData(pokeId, shiny);
    const anim = xmlData.anims[actionName] || xmlData.anims.Walk || xmlData.anims.Idle;
    if (!anim) throw new Error(`Acción ${actionName} no disponible en AnimData.xml`);
    const realName = anim.copiedFrom || anim.name;
    const img = await loadSheetImage(`${base}/${realName}-Anim.png`);
    const footAnchors = computeFootAnchors(img, anim.frameWidth, anim.frameHeight);
    const entry = {
      pokeId,
      action: actionName,
      anim,
      img,
      cols: Math.max(1, Math.floor((img.naturalWidth || anim.frameWidth) / anim.frameWidth)),
      rows: Math.max(1, Math.floor((img.naturalHeight || anim.frameHeight) / anim.frameHeight)),
      footAnchors,
      url: `${base}/${realName}-Anim.png`
    };
    cache.sheets.set(key, entry);
    return entry;
  }

  global.PG1_PMD_LOADER = {
    RAW_BASE,
    padDex4,
    buildSpriteBaseUrl,
    parseAnimDataXml,
    computeFootAnchorsFromImageData,
    computeFootAnchors,
    dirIndexFromCamera,
    fetchAnimData,
    loadActionSheet
  };
})(typeof window !== "undefined" ? window : globalThis);
