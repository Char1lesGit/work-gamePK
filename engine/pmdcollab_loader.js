/* PMDCollab (SpriteCollab) + Tracker Catalog (80 animaciones, Gen 1 151/151) + Foot-Anchor + 2.5D 8-Dir Loader */
(function (global) {
  "use strict";

  const RAW_BASE = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite";

  // Orden fijo oficial de SpriteCollab (SpriteBot Constants.DIRECTIONS)
  const DIRS_8 = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"];

  // Fallback canónico por grupo semántico (se complementa con window.PG1_PMD_TRACKER si está cargado)
  const DEFAULT_STATE_FALLBACKS = {
    idle: ["Idle", "Walk", "Pose", "Sit"],
    walk: ["Walk", "CarefulWalk", "Idle", "Hover", "Float"],
    movement: ["Walk", "CarefulWalk", "Idle", "Hover", "Float"],
    attack: ["Attack", "Strike", "Swing", "Double", "QuickStrike", "MultiStrike", "MultiScratch", "Scratch", "Bite", "Jab", "Punch", "Kick", "Uppercut", "Chop", "Slice", "Slam", "Slap", "Lick", "Stomp", "TailWhip", "LeapForth", "Head", "Walk", "Idle"],
    special_attack: ["SpAttack", "Shoot", "Charge", "Twirl", "Shock", "Emit", "Gas", "Swell", "Sound", "Sing", "Appeal", "Rumble", "Ricochet", "RearUp", "Hover", "Withdraw", "Dance", "FlapAround", "Shake", "Rotate", "DigIn", "DigOut", "Attack", "Strike", "Idle"],
    hurt: ["Hurt", "Pain", "Injured", "Cringe", "LostBalance", "Trip", "Tumble", "TumbleBack", "HitGround", "Faint", "Fainted", "Idle"],
    sleep: ["Sleep", "EventSleep", "Laying", "Sink", "Yawn", "Idle"],
    emote: ["Pose", "Hop", "Nod", "Sit", "LookUp", "Eat", "DeepBreath", "Wake", "Float", "Pull", "RaiseArms", "StandingUp", "Wiggle", "Idle", "Walk"]
  };

  const DEFAULT_ALIASES = {
    movement: "Walk",
    walk: "Walk",
    caminar: "Walk",
    idle: "Idle",
    reposo: "Idle",
    attack: "Attack",
    atacar: "Attack",
    special_attack: "SpAttack",
    ataque_especial: "SpAttack",
    hurt: "Hurt",
    danio: "Hurt",
    "daño": "Hurt",
    sleep: "Sleep",
    dormir: "Sleep",
    emote: "Pose",
    faint: "Faint",
    fainted: "Fainted"
  };

  function getTracker() {
    return (global && global.PG1_PMD_TRACKER) ? global.PG1_PMD_TRACKER : null;
  }

  function padDex4(id) {
    const n = Math.max(1, parseInt(id, 10) || 25);
    return String(n).padStart(4, "0");
  }

  function buildSpriteBaseUrl(pokeId, shiny) {
    const dex = padDex4(pokeId);
    return shiny ? `${RAW_BASE}/${dex}/0000/0001` : `${RAW_BASE}/${dex}`;
  }

  function getTrackerEntry(pokeId) {
    const tr = getTracker();
    if (!tr || !tr.gen1) return null;
    const id = String(parseInt(pokeId, 10) || 0);
    return tr.gen1[id] || null;
  }

  function getAvailableAnims(pokeId) {
    const entry = getTrackerEntry(pokeId);
    return (entry && Array.isArray(entry.a)) ? entry.a.slice() : [];
  }

  function getAllStateNames() {
    const tr = getTracker();
    if (tr && Array.isArray(tr.animations)) {
      return {
        animations: tr.animations.slice(),
        groups: tr.stateGroups ? Object.keys(tr.stateGroups) : Object.keys(DEFAULT_STATE_FALLBACKS),
        total: tr.animations.length
      };
    }
    const set = new Set();
    Object.values(DEFAULT_STATE_FALLBACKS).forEach((arr) => arr.forEach((n) => set.add(n)));
    return { animations: Array.from(set).sort(), groups: Object.keys(DEFAULT_STATE_FALLBACKS), total: set.size };
  }

  function normalizeStateKey(rawState) {
    if (!rawState || typeof rawState !== "string") return "idle";
    const s = rawState.trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (s === "caminar" || s === "movement") return "walk";
    if (s === "reposo") return "idle";
    if (s === "atacar") return "attack";
    if (s === "ataque_especial" || s === "spattack" || s === "sp_attack") return "special_attack";
    if (s === "danio" || s === "daño") return "hurt";
    if (s === "dormir") return "sleep";
    return s;
  }

  function getFallbackChain(requestedState) {
    const tr = getTracker();
    const norm = normalizeStateKey(requestedState);
    const out = [];
    const pushUnique = (name) => { if (name && out.indexOf(name) === -1) out.push(name); };

    // 1. Nombre exacto o alias directo
    if (typeof requestedState === "string") {
      const trimmed = requestedState.trim();
      const aliasMap = (tr && tr.aliases) || DEFAULT_ALIASES;
      const mapped = aliasMap[trimmed.toLowerCase()] || aliasMap[norm];
      if (mapped) pushUnique(mapped);
      pushUnique(trimmed);
    }

    // 2. Grupo semántico desde tracker.json o defaults
    const grpKey = (norm === "movement") ? "walk" : norm;
    if (tr && tr.stateGroups && tr.stateGroups[grpKey]) {
      const g = tr.stateGroups[grpKey];
      if (Array.isArray(g.fallbacks)) g.fallbacks.forEach(pushUnique);
      if (Array.isArray(g.anims)) g.anims.forEach(pushUnique);
    }
    const defList = DEFAULT_STATE_FALLBACKS[grpKey] || DEFAULT_STATE_FALLBACKS[norm];
    if (defList) defList.forEach(pushUnique);

    // 3. Red de seguridad final
    pushUnique("Idle");
    pushUnique("Walk");
    return out;
  }

  function resolveAnimName(pokeId, requestedState, xmlData) {
    const chain = getFallbackChain(requestedState);
    const availTracker = getAvailableAnims(pokeId);
    const hasXml = !!(xmlData && xmlData.anims && Object.keys(xmlData.anims).length > 0);
    const findInXml = (nm) => {
      if (!hasXml) return null;
      if (xmlData.anims[nm]) return xmlData.anims[nm].name || nm;
      const low = nm.toLowerCase();
      for (const k of Object.keys(xmlData.anims)) {
        if (k.toLowerCase() === low) return k;
      }
      return null;
    };

    if (hasXml) {
      for (let i = 0; i < chain.length; i++) {
        const hit = findInXml(chain[i]);
        if (hit) return hit;
      }
    }
    if (availTracker.length > 0) {
      const lowMap = {};
      for (let i = 0; i < availTracker.length; i++) lowMap[availTracker[i].toLowerCase()] = availTracker[i];
      for (let i = 0; i < chain.length; i++) {
        const hit = lowMap[chain[i].toLowerCase()];
        if (hit) return hit;
      }
      return availTracker[0];
    }
    return chain[0] || "Idle";
  }

  function parseAnimDataXml(xmlText) {
    const result = { shadowSize: 1, anims: {} };
    if (!xmlText || typeof xmlText !== "string") return result;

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

    // Fallback regex parser (Node VM / headless sin DOMParser)
    const shM = xmlText.match(/<ShadowSize>(\d+)<\/ShadowSize>/);
    if (shM) result.shadowSize = parseInt(shM[1], 10) || 1;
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
      const rushM = blk.match(/<RushFrame>(-?\d+)<\/RushFrame>/);
      const hitM = blk.match(/<HitFrame>(-?\d+)<\/HitFrame>/);
      const retM = blk.match(/<ReturnFrame>(-?\d+)<\/ReturnFrame>/);
      result.anims[name] = {
        name,
        frameWidth: fw,
        frameHeight: fh,
        durations: durs.length ? durs : [4],
        rushFrame: rushM ? parseInt(rushM[1], 10) : NaN,
        hitFrame: hitM ? parseInt(hitM[1], 10) : NaN,
        returnFrame: retM ? parseInt(retM[1], 10) : NaN
      };
    }
    return resolveCopyOf(result);
  }

  function resolveCopyOf(parsed) {
    const out = { shadowSize: parsed.shadowSize, anims: {} };
    const resolveTarget = (name, depth) => {
      if (depth > 6) return null;
      const entry = parsed.anims[name];
      if (!entry) return null;
      if (!entry.copyOf) return entry;
      return resolveTarget(entry.copyOf, depth + 1);
    };
    for (const [k, v] of Object.entries(parsed.anims)) {
      if (v.copyOf) {
        const target = resolveTarget(v.copyOf, 0);
        if (target) {
          out.anims[k] = Object.assign({}, target, { name: k, copiedFrom: target.name });
        }
      } else {
        out.anims[k] = v;
      }
    }
    return out;
  }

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
    const resolvedName = resolveAnimName(pokeId, actionName, xmlData);
    const anim = xmlData.anims[resolvedName] || xmlData.anims.Walk || xmlData.anims.Idle;
    if (!anim) throw new Error(`Acción ${actionName} no disponible en AnimData.xml`);
    const realName = anim.copiedFrom || anim.name;
    const img = await loadSheetImage(`${base}/${realName}-Anim.png`);
    const footAnchors = computeFootAnchors(img, anim.frameWidth, anim.frameHeight);
    const entry = {
      pokeId,
      action: actionName,
      resolvedName: anim.name,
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
    DIRS_8,
    padDex4,
    buildSpriteBaseUrl,
    getTrackerEntry,
    getAvailableAnims,
    getAllStateNames,
    normalizeStateKey,
    getFallbackChain,
    resolveAnimName,
    parseAnimDataXml,
    computeFootAnchorsFromImageData,
    computeFootAnchors,
    dirIndexFromCamera,
    fetchAnimData,
    loadActionSheet
  };
})(typeof window !== "undefined" ? window : globalThis);
