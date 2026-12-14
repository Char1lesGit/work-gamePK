// Mundo 2.5D: Casa Interior RPG 2 Pisos, Límites con Doble Fila de Árboles, Sombras Ancladas con Estiramiento Solar 360°, Círculos de Bioma en Batalla & Horizonte Parallax 360°
(function (global) {
  "use strict";

  const PG1_WORLD_25D = {
    enabled: true,
    playerPos: null,
    playerDir: 0, // 0=down, 1=left, 2=up, 3=right
    walkTime: 0,
    isRunning: false,
    joyVec: { active: false, x: 0, y: 0, mag: 0 },
    playerMesh: null,
    playerShadow: null,
    _lucasBattleTex: null,
    _lucasIdleTex: null,
    _lucasWalkTex: null,
    _dawnIdleTex: null,
    _dawnWalkTex: null,
    _dawnRunTex: null,
    _dawnCheerTex: null,
    _dawnFistTex: null,
    _bushStrips: {},
    dirLight: null,
    hemiLight: null,
    exteriorGroup: null,
    interiorGroup: null,
    obstacles: [],
    polyColliders: [],
    envProps: [],
    northGrassTufts: [],
    northInteractables: [],
    _northWaterfallAnim: null,
    _northWaterfallMesh: null,
    _northLakeWaterBg: null,
    _northLakeWaterBgTex: null,
    camFreeLook: false,
    camYaw: 0,
    camPitch: 0,
    camZoom: 1.0,
    pixel3DMode: false,
    battleAntiAliasMode: false,
    _camDragBound: false,
    _pixelRT: null,
    _postScene: null,
    _postCam: null,
    _postMat: null,
    northLakeActive: false,
    southForestActive: false,
    southForestGroup: null,
    _pendingSouthForest: null,
    _southForestColliders: null,
    _southForestObstacles: null,
    southGrassTufts: [],
    palletGrassTufts: [],
    overworldPokemon: [],
    _activeOverworldEncounter: null,
    _overworldEncounterCd: 0,
    northLakeGroup: null,
    _zoneTransitionCd: 0,
    _exteriorColliders: null,
    _exteriorObstacles: null,
    _northLakeColliders: null,
    _northLakeObstacles: null,
    _prevZoneName: "",
    _lastNorthSignText: "",
    _lastNorthSignAt: 0,
    lanternLights: [],
    sunShadows: [],
    sunAzimuthDeg: 38,
    sunAutoOrbit: false,
    parallaxHorizon: null,
    houseState: null,
    giantTreeState: null,
    palletSanctuaryHub: null,
    sanctuaryBall: null,
    battleState: null,
    _buildingCamOverride: null,
    _teleTrans: null,
    _dioramaStickProps: [],
    _zoneRadii: { exterior: 16.0, southForest: 15.8, northLake: 13.4 },
    _turntableProps: [],
    _turntableBaseTexCache: {},
    _loadTurntableTex(propKey) {
      const dict = global.PG1_WORLD_PROPS_8 || {};
      const def = dict[propKey];
      if (!def || !def.b64 || typeof THREE === "undefined") return null;
      let baseTex = this._turntableBaseTexCache[propKey];
      if (!baseTex) {
        baseTex = this._loadB64Tex(`turntable8_${propKey}`, def.b64);
        if (!baseTex) return null;
        baseTex.magFilter = THREE.NearestFilter;
        baseTex.minFilter = THREE.NearestFilter;
        baseTex.generateMipmaps = false;
        if (THREE.SRGBColorSpace) baseTex.colorSpace = THREE.SRGBColorSpace;
        if (THREE.ClampToEdgeWrapping !== undefined) {
          baseTex.wrapS = THREE.ClampToEdgeWrapping;
          baseTex.wrapT = THREE.ClampToEdgeWrapping;
        }
        baseTex.anisotropy = 1;
        this._turntableBaseTexCache[propKey] = baseTex;
      }
      const tex = typeof baseTex.clone === "function" ? baseTex.clone() : baseTex;
      if (tex.repeat && typeof tex.repeat.set === "function") tex.repeat.set(1 / (def.frames || 8), 1);
      if (tex.offset && typeof tex.offset.set === "function") tex.offset.set(0, 0);
      tex.needsUpdate = true;
      return { tex, def };
    },
    debugConfig: {
      walkSpeed: 6.2,
      runSpeed: 10.0,
      popRadius: 8.6,
      camZoomScale: 1.0,
      circleMargin: 0.55,
      telekinesisDur: 1.40,
      horizonCurveK: 0.011
    },
    setDebugConst(key, val) {
      const n = parseFloat(val);
      if (!Number.isFinite(n) || !this.debugConfig || !(key in this.debugConfig)) return;
      this.debugConfig[key] = n;
    },
    resetDebugConfig() {
      this.debugConfig = {
        walkSpeed: 6.2, runSpeed: 10.0, popRadius: 8.6,
        camZoomScale: 1.0, circleMargin: 0.55, telekinesisDur: 1.40, horizonCurveK: 0.011
      };
    },
    teleportZone(zoneKey, state) {
      if (zoneKey === "northLake") {
        this._setNorthLakeActive(true, state);
        if (this.playerPos) this.playerPos.set(0, 0, 8.2);
      } else if (zoneKey === "southForest") {
        this._setSouthForestActive(true, state);
        if (this.playerPos) this.playerPos.set(0, 0, -10.5);
      } else {
        this._setNorthLakeActive(false, state);
        this._setSouthForestActive(false, state);
        if (this.playerPos) this.playerPos.set(2.0, 0, 4.0);
      }
      this._resetZonePapercraft(zoneKey === "northLake" ? "northLake" : (zoneKey === "southForest" ? "southForest" : "exterior"));
    },
    _camCurPos: null,
    _camCurLook: null,
    _lastKey: "",
    _texCache: {},
    _normalCache: {},
    _emissiveCache: {},
    _softShadowCache: {},
    playerHitbox: { radius: 0.45, height: 1.75, halfW: 0.38, halfD: 0.32 },
    interactiveChests: [],
    companion: null,
    _lastBridgeY: 0,
    _reflectionState: { dirty: true, lastPx: 999, lastPz: 999, lastSun: -1, meshes: [], uniforms: [], lakeGroup: null, waterUniforms: null },
    _baseSkyHex: 0x87ceeb,
    _baseSunPal: null,
    weatherMode: "clear",
    wetness: 0.0,
    snowAmount: 0.0,
    mistIntensity: 0.0,
    rainIntensity: 0.0,
    _weatherTime: 0.0,
    _lightningFlash: 0.0,
    _nextLightningAt: 4.5,
    _weatherUniforms: null,
    _rainBatch: null,
    _rippleBatch: null,
    _mistBatch: null,
    _ripplePool: null,

    // 1 & 2. Procedural Normal Map + Orthogonal Surface Normal Orientation (BuildingNormalTools + BuildingSurfaceNormal)
    _ensureSpriteNormalAndEmissive(key, b64, onReady) {
      if (typeof document === "undefined" || typeof Image === "undefined" || typeof THREE === "undefined") return;
      if (this._normalCache[key]) {
        if (onReady) onReady(this._normalCache[key], this._emissiveCache[key] || null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const nw = Math.min(128, Math.max(24, img.width || 64));
          const nh = Math.min(128, Math.max(24, img.height || 64));
          const c = document.createElement("canvas");
          c.width = nw; c.height = nh;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, nw, nh);
          const src = ctx.getImageData(0, 0, nw, nh).data;

          const nCan = document.createElement("canvas");
          nCan.width = nw; nCan.height = nh;
          const nCtx = nCan.getContext("2d");
          const nImg = nCtx.createImageData(nw, nh);
          const nd = nImg.data;

          const isWarmKey = (key === "lantern" || key === "house");
          let eCan = null, eCtx = null, eImg = null, ed = null;
          if (isWarmKey) {
            eCan = document.createElement("canvas");
            eCan.width = nw; eCan.height = nh;
            eCtx = eCan.getContext("2d");
            eImg = eCtx.createImageData(nw, nh);
            ed = eImg.data;
          }

          const lum = (x, y) => {
            const cx = Math.max(0, Math.min(nw - 1, x));
            const cy = Math.max(0, Math.min(nh - 1, y));
            const idx = (cy * nw + cx) * 4;
            const a = src[idx + 3] / 255;
            return ((0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255) * a;
          };

          const strength = (key === "house" || key === "tree" || key === "lantern") ? 2.6 : 1.9;
          for (let y = 0; y < nh; y++) {
            for (let x = 0; x < nw; x++) {
              const i4 = (y * nw + x) * 4;
              const a = src[i4 + 3];
              const dx = (lum(x + 1, y) - lum(x - 1, y)) * strength;
              const dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
              let nx = -dx, ny = dy, nz = 1.0;
              const inv = 1.0 / Math.hypot(nx, ny, nz);
              nx *= inv; ny *= inv; nz *= inv;
              nd[i4]     = Math.round((nx * 0.5 + 0.5) * 255);
              nd[i4 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
              nd[i4 + 2] = Math.round((nz * 0.5 + 0.5) * 255);
              nd[i4 + 3] = 255;

              if (ed) {
                const r = src[i4] / 255, g = src[i4 + 1] / 255, b = src[i4 + 2] / 255;
                // Selective warm lantern/window mask: step(0.6, r) * step(b * 1.4, g)
                const isLamp = (a > 80 && r >= 0.6 && g >= b * 1.4) ? 1 : 0;
                ed[i4]     = isLamp ? src[i4] : 0;
                ed[i4 + 1] = isLamp ? src[i4 + 1] : 0;
                ed[i4 + 2] = isLamp ? src[i4 + 2] : 0;
                ed[i4 + 3] = isLamp ? a : 255;
              }
            }
          }
          nCtx.putImageData(nImg, 0, 0);
          const nTex = new THREE.CanvasTexture(nCan);
          nTex.magFilter = THREE.NearestFilter;
          nTex.minFilter = THREE.NearestFilter;
          nTex.needsUpdate = true;
          this._normalCache[key] = nTex;

          let eTex = null;
          if (eCan && eCtx && eImg) {
            eCtx.putImageData(eImg, 0, 0);
            eTex = new THREE.CanvasTexture(eCan);
            eTex.magFilter = THREE.NearestFilter;
            eTex.minFilter = THREE.NearestFilter;
            eTex.needsUpdate = true;
            this._emissiveCache[key] = eTex;
          }
          if (onReady) onReady(nTex, eTex);
        } catch (_) {}
      };
      img.src = b64;
    },

    _loadB64Tex(key, b64, smooth = false) {
      if (this._texCache[key]) return this._texCache[key];
      const tex = new THREE.Texture();
      tex.generateMipmaps = false;
      tex.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
      tex.minFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
      if (b64) {
        const img = new Image();
        img.onload = () => { tex.image = img; tex.needsUpdate = true; };
        img.src = b64.startsWith("data:") ? b64 : `data:image/png;base64,${b64}`;
      }
      this._texCache[key] = tex;
      return tex;
    },

    _ensureDawnTextures() {
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      if (!this._lucasBattleTex && assets.lucas_battle_intro) {
        this._lucasBattleTex = this._loadB64Tex("lucas_battle_hd", assets.lucas_battle_intro, false);
        this._lucasBattleTex.repeat.set(1 / 5, 1 / 4);
        this._lucasBattleTex.offset.set(0, 3 / 4);
      }
      if (!this._lucasIdleTex && assets.lucas_idle) {
        this._lucasIdleTex = this._loadB64Tex("lucas_idle_hd", assets.lucas_idle, false);
        this._lucasIdleTex.repeat.set(1, 1 / 4);
        this._lucasIdleTex.offset.set(0, 3 / 4);
      }
      if (!this._lucasWalkTex && assets.lucas_walk) {
        this._lucasWalkTex = this._loadB64Tex("lucas_walk_hd", assets.lucas_walk, false);
        this._lucasWalkTex.repeat.set(1 / 4, 1 / 4);
        this._lucasWalkTex.offset.set(0, 3 / 4);
      }
      if (!this._dawnIdleTex && assets.dawn_idle) {
        this._dawnIdleTex = this._loadB64Tex("dawn_idle_hd", assets.dawn_idle, false);
        this._dawnIdleTex.repeat.set(1, 1 / 4);
        this._dawnIdleTex.offset.set(0, 3 / 4);
      }
      if (!this._dawnWalkTex && assets.dawn_walk) {
        this._dawnWalkTex = this._loadB64Tex("dawn_walk_hd", assets.dawn_walk, false);
        this._dawnWalkTex.repeat.set(1 / 4, 1 / 4);
        this._dawnWalkTex.offset.set(0, 3 / 4);
      }
      if (!this._dawnRunTex && assets.dawn_run) {
        this._dawnRunTex = this._loadB64Tex("dawn_run_hd", assets.dawn_run, false);
        this._dawnRunTex.repeat.set(1 / 4, 1 / 4);
        this._dawnRunTex.offset.set(0, 3 / 4);
      }
      const cheerCols = assets.dawn_battle_cheer_cols || 7;
      const cheerRows = assets.dawn_battle_cheer_rows || 3;
      const fistCols = assets.dawn_battle_fist_cols || 5;
      const fistRows = assets.dawn_battle_fist_rows || 4;
      if (!this._dawnCheerTex && assets.dawn_battle_cheer) {
        this._dawnCheerTex = this._loadB64Tex("dawn_battle_cheer_hd", assets.dawn_battle_cheer, true);
        this._dawnCheerTex.repeat.set(1 / cheerCols, 1 / cheerRows);
        this._dawnCheerTex.offset.set(0, 1 - 1 / cheerRows);
      }
      if (!this._dawnFistTex && assets.dawn_battle_fist) {
        this._dawnFistTex = this._loadB64Tex("dawn_battle_fist_hd", assets.dawn_battle_fist, true);
        this._dawnFistTex.repeat.set(1 / fistCols, 1 / fistRows);
        this._dawnFistTex.offset.set(0, 1 - 1 / fistRows);
      }
      return this._dawnIdleTex || this._dawnWalkTex;
    },

    _prepareBush16Strip(key, b64, onReady) {
      if (this._bushStrips[key]) { onReady(this._bushStrips[key]); return; }
      const img = new Image();
      img.onload = () => {
        const w = Math.max(64, img.width || 96);
        const h = Math.max(64, img.height || 96);
        const padX = 8;
        const cw = w + padX * 2;
        const ch = h + 6;
        const TOTAL = 16;

        const srcCan = document.createElement("canvas");
        srcCan.width = w; srcCan.height = h;
        const sctx = srcCan.getContext("2d");
        sctx.imageSmoothingEnabled = false;
        sctx.drawImage(img, 0, 0, w, h);

        const strip = document.createElement("canvas");
        strip.width = cw * TOTAL;
        strip.height = ch;
        const stctx = strip.getContext("2d");
        stctx.imageSmoothingEnabled = false;

        for (let f = 0; f < TOTAL; f++) {
          const phase = (f / TOTAL) * Math.PI * 2;
          const ox = f * cw;
          const stripH = 2;
          for (let sy = 0; sy < h; sy += stripH) {
            const sh = Math.min(stripH + 2, h - sy);
            const normTop = 1 - (sy / h);
            const weight = Math.max(0, (normTop - 0.18) / 0.82);
            const dx = Math.round(Math.sin(phase + normTop * 2.1) * 3.5 * weight);
            const dy = Math.round(Math.cos(phase * 2 + normTop * 1.4) * 1.0 * weight);
            stctx.drawImage(srcCan, 0, sy, w, sh, ox + padX + dx, 4 + sy + dy, w, sh);
          }
        }

        const baseTex = new THREE.CanvasTexture(strip);
        baseTex.magFilter = THREE.NearestFilter;
        baseTex.minFilter = THREE.NearestFilter;
        baseTex.wrapS = THREE.ClampToEdgeWrapping;
        baseTex.wrapT = THREE.ClampToEdgeWrapping;
        this._bushStrips[key] = baseTex;
        onReady(baseTex);
      };
      img.src = `data:image/png;base64,${b64}`;
    },

    _createLeafTexture(colorHex) {
      const c = document.createElement("canvas");
      c.width = 16; c.height = 16;
      const ctx = c.getContext("2d");
      ctx.fillStyle = colorHex || "#4ade80";
      ctx.fillRect(5, 3, 6, 3);
      ctx.fillRect(3, 5, 10, 5);
      ctx.fillRect(5, 10, 6, 3);
      ctx.fillStyle = "#bef264";
      ctx.fillRect(6, 5, 4, 3);
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      return tex;
    },

    mountAnalogJoystick() {
      const jZone = document.getElementById("nippleJoyZone");
      if (!jZone || jZone.dataset.pg1CustomJoy === "1") return;
      jZone.dataset.pg1CustomJoy = "1";
      jZone.dataset.mounted = "1";
      jZone.innerHTML = "";
      jZone.style.touchAction = "none";
      jZone.style.userSelect = "none";
      jZone.style.webkitUserSelect = "none";

      const ring = document.createElement("div");
      ring.style.cssText = "position:absolute;inset:8px;border-radius:9999px;border:2px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.45);pointer-events:none;";
      const knob = document.createElement("div");
      knob.style.cssText = "position:absolute;left:50%;top:50%;width:38px;height:38px;margin-left:-19px;margin-top:-19px;border-radius:9999px;background:radial-gradient(circle at 35% 35%, #7dd3fc, #0284c7);border:2px solid rgba(255,255,255,0.85);box-shadow:0 4px 12px rgba(2,132,199,0.55);pointer-events:none;";
      jZone.appendChild(ring);
      jZone.appendChild(knob);

      let activePid = null;
      const maxR = 34;

      const updateFromEvent = (e) => {
        const rect = jZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        this.joyVec = { active: true, x: dx / maxR, y: -dy / maxR, mag: Math.min(1, dist / maxR) };
      };

      const resetJoy = (e) => {
        if (activePid !== null && e && e.pointerId !== undefined && e.pointerId !== activePid) return;
        activePid = null;
        knob.style.transform = "translate(0px, 0px)";
        this.joyVec = { active: false, x: 0, y: 0, mag: 0 };
      };

      jZone.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (activePid !== null) return;
        activePid = e.pointerId;
        try { jZone.setPointerCapture(e.pointerId); } catch (_) {}
        updateFromEvent(e);
      });
      jZone.addEventListener("pointermove", (e) => {
        if (activePid === null || e.pointerId !== activePid) return;
        e.preventDefault();
        updateFromEvent(e);
      });
      jZone.addEventListener("pointerup", resetJoy);
      jZone.addEventListener("pointercancel", resetJoy);
      jZone.addEventListener("lostpointercapture", resetJoy);
      if (typeof window !== "undefined") window.addEventListener("blur", () => resetJoy());
    },

    createFarmGroundTexture(zone, pal, rand) {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 1024;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      // Hue Shifting (CUP_NOOBLE): lights shift warm yellow, shadows shift cool blue-green
      const baseGreen = zone.isDistortion ? "#2e1065" : (zone.id === "mtmoon" ? "#4b5563" : "#6ab547");
      const darkGreen = zone.isDistortion ? "#1e0845" : (zone.id === "mtmoon" ? "#374151" : "#448248");
      const lightGreen = zone.isDistortion ? "#4c1d95" : (zone.id === "mtmoon" ? "#64748b" : "#89d152");
      ctx.fillStyle = baseGreen;
      ctx.fillRect(0, 0, 1024, 1024);

      const pxRng = (n) => {
        const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
        return s - Math.floor(s);
      };

      for (let i = 0; i < 1600; i++) {
        const x = Math.floor(pxRng(i * 3 + 1) * 256) * 4;
        const y = Math.floor(pxRng(i * 3 + 2) * 256) * 4;
        const r = pxRng(i * 3 + 3);
        if (r < 0.48) {
          ctx.fillStyle = darkGreen;
          ctx.fillRect(x, y, 4, 4);
          ctx.fillRect(x + 4, y + 4, 4, 4);
        } else if (r < 0.88) {
          ctx.fillStyle = lightGreen;
          ctx.fillRect(x, y, 4, 4);
          ctx.fillRect(x + 4, y - 4, 4, 4);
        } else if (!zone.isDistortion && zone.id !== "mtmoon") {
          ctx.fillStyle = r < 0.94 ? "#fef08a" : "#f8fafc";
          ctx.fillRect(x, y, 4, 4);
        }
      }

      const ts = 64;
      const grid = Array.from({ length: 16 }, () => Array(16).fill(0));
      const setRect = (x0, y0, x1, y1, val) => {
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            if (x >= 0 && x < 16 && y >= 0 && y < 16) grid[y][x] = val;
          }
        }
      };
      setRect(6, 5, 9, 7, 2);
      setRect(7, 8, 8, 14, 1);
      setRect(2, 8, 6, 9, 1);
      setRect(9, 8, 13, 9, 1);
      setRect(10, 4, 13, 5, 1);
      setRect(10, 11, 13, 12, 1);

      const isGrass = (x, y) => x < 0 || x >= 16 || y < 0 || y >= 16 || grid[y][x] === 0;

      for (let gy = 0; gy < 16; gy++) {
        for (let gx = 0; gx < 16; gx++) {
          const t = grid[gy][gx];
          if (t === 0) continue;
          const ox = gx * ts;
          const oy = gy * ts;

          if (t === 1) {
            ctx.fillStyle = "#d5af6e";
            ctx.fillRect(ox, oy, ts, ts);
            for (let k = 0; k < 22; k++) {
              const rx = Math.floor(pxRng((gx * 31 + gy * 17 + k) * 5) * 15) * 4;
              const ry = Math.floor(pxRng((gx * 19 + gy * 43 + k) * 7) * 15) * 4;
              ctx.fillStyle = k % 3 === 0 ? "#e2c082" : (k % 3 === 1 ? "#c49b57" : "#b88c48");
              ctx.fillRect(ox + rx, oy + ry, 4, 4);
            }
          } else {
            ctx.fillStyle = "#8a8175";
            ctx.fillRect(ox, oy, ts, ts);
            const stones = [
              [2, 2, 26, 18], [32, 2, 28, 16],
              [4, 24, 22, 18], [30, 22, 30, 20],
              [2, 46, 28, 16], [34, 46, 26, 16]
            ];
            stones.forEach(([sx, sy, sw, sh], si) => {
              ctx.fillStyle = (gx + gy + si) % 2 === 0 ? "#b8b0a2" : "#a69e90";
              ctx.fillRect(ox + sx, oy + sy, sw, sh);
              ctx.fillStyle = "#cac2b5";
              ctx.fillRect(ox + sx, oy + sy, sw, 3);
            });
          }

          const nG = isGrass(gx, gy - 1);
          const sG = isGrass(gx, gy + 1);
          const wG = isGrass(gx - 1, gy);
          const eG = isGrass(gx + 1, gy);
          // How To Grass 4-layer border: jagged tufts -> dark Hue-shifted overhang -> pebbles & cast shadow on dirt
          for (let p = 0; p < ts; p += 4) {
            const j = 4 + ((Math.floor(pxRng(gx * 41 + gy * 29 + p) * 6)) | 0);
            if (nG) {
              ctx.fillStyle = "rgba(36, 28, 18, 0.35)"; ctx.fillRect(ox + p, oy + j, 4, 3);
              if (p % 12 === 0) { ctx.fillStyle = "#7a6d5d"; ctx.fillRect(ox + p + 1, oy + j + 1, 3, 2); }
              ctx.fillStyle = darkGreen; ctx.fillRect(ox + p, oy + 2, 4, j - 1);
              ctx.fillStyle = baseGreen; ctx.fillRect(ox + p, oy, 4, Math.max(2, j - 3));
            }
            if (sG) {
              ctx.fillStyle = darkGreen; ctx.fillRect(ox + p, oy + ts - j - 1, 4, j + 1);
              ctx.fillStyle = baseGreen; ctx.fillRect(ox + p, oy + ts - Math.max(2, j - 2), 4, Math.max(2, j - 2));
            }
            if (wG) {
              ctx.fillStyle = "rgba(36, 28, 18, 0.28)"; ctx.fillRect(ox + j, oy + p, 2, 4);
              ctx.fillStyle = darkGreen; ctx.fillRect(ox + 2, oy + p, j - 1, 4);
              ctx.fillStyle = baseGreen; ctx.fillRect(ox, oy + p, Math.max(2, j - 3), 4);
            }
            if (eG) {
              ctx.fillStyle = darkGreen; ctx.fillRect(ox + ts - j - 1, oy + p, j + 1, 4);
              ctx.fillStyle = baseGreen; ctx.fillRect(ox + ts - Math.max(2, j - 2), oy + p, Math.max(2, j - 2), 4);
            }
          }
        }
      }

      // Extra ground micro-detail: clover clusters, small stones, and soft path ruts
      if (!zone.isDistortion && zone.id !== "mtmoon") {
        for (let i = 0; i < 420; i++) {
          const gx = Math.floor(pxRng(i * 11 + 5) * 16);
          const gy = Math.floor(pxRng(i * 11 + 9) * 16);
          const px = gx * ts + Math.floor(pxRng(i * 13 + 3) * 14) * 4;
          const py = gy * ts + Math.floor(pxRng(i * 13 + 7) * 14) * 4;
          if (grid[gy][gx] === 0) {
            ctx.fillStyle = i % 3 === 0 ? "#3c733e" : (i % 3 === 1 ? "#9ce05d" : "#7cc84b");
            ctx.fillRect(px, py, 6, 4);
            ctx.fillRect(px + 2, py - 2, 4, 4);
          } else if (grid[gy][gx] === 1) {
            ctx.fillStyle = i % 2 === 0 ? "#9e7c49" : "#ecd09b";
            ctx.fillRect(px, py, 5, 3);
          }
        }
      }

      if (zone.isDistortion) {
        ctx.fillStyle = "rgba(88, 28, 135, 0.45)";
        ctx.fillRect(0, 0, 1024, 1024);
      } else if (zone.id === "mtmoon") {
        ctx.fillStyle = "rgba(51, 65, 85, 0.35)";
        ctx.fillRect(0, 0, 1024, 1024);
      } else if (pal && pal.tint) {
        ctx.fillStyle = pal.tint;
        ctx.globalAlpha = 0.14;
        ctx.fillRect(0, 0, 1024, 1024);
        ctx.globalAlpha = 1;
      }

      const tex = new THREE.CanvasTexture(c);
      tex.generateMipmaps = false;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.needsUpdate = true;

      // Upgrade Pueblo Paleta floor with seamless Nano Banana meadow + clean pebble dirt + cobble plaza (zero tile grid seams)
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      if (!zone.isDistortion && zone.id !== "mtmoon" && typeof Image !== "undefined" && (assets.lake_meadow_ground || assets.tile_cobble)) {
        const loadTile = (b64) => new Promise((resolve) => {
          if (!b64) { resolve(null); return; }
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = b64.startsWith("data:") ? b64 : `data:image/png;base64,${b64}`;
        });
        Promise.all([loadTile(assets.lake_meadow_ground), loadTile(assets.tile_cobble)]).then(([imMeadow, imC]) => {
          if (!imMeadow && !imC) return;
          if (imMeadow) {
            const pat = ctx.createPattern(imMeadow, "repeat");
            if (pat) {
              ctx.save();
              ctx.fillStyle = pat;
              ctx.fillRect(0, 0, 1024, 1024);
              ctx.fillStyle = "rgba(128, 210, 82, 0.14)";
              ctx.fillRect(0, 0, 1024, 1024);
              ctx.restore();
            }
          }
          for (let gy = 0; gy < 16; gy++) {
            for (let gx = 0; gx < 16; gx++) {
              const t = grid[gy][gx];
              if (t === 0) continue;
              const ox = gx * ts, oy = gy * ts;
              if (t === 1) {
                // Continuous warm sandy-dirt road without grid-edge grass seams
                ctx.fillStyle = "#d8b878";
                ctx.fillRect(ox, oy, ts, ts);
                for (let k = 0; k < 16; k++) {
                  const rx = Math.floor(pxRng((gx * 31 + gy * 17 + k) * 5) * 14) * 4;
                  const ry = Math.floor(pxRng((gx * 19 + gy * 43 + k) * 7) * 14) * 4;
                  ctx.fillStyle = k % 3 === 0 ? "#e3c78c" : (k % 3 === 1 ? "#caa665" : "#b99454");
                  ctx.fillRect(ox + rx, oy + ry, 6, 4);
                }
                for (let k = 0; k < 10; k++) {
                  const rx = Math.floor(pxRng((gx * 37 + gy * 13 + k) * 7) * 14) * 4;
                  const ry = Math.floor(pxRng((gx * 11 + gy * 41 + k) * 9) * 14) * 4;
                  ctx.fillStyle = k % 2 === 0 ? "#8d7856" : "#a8916b";
                  ctx.fillRect(ox + rx, oy + ry, 3, 2);
                }
              } else if (t === 2) {
                if (imC) ctx.drawImage(imC, ox, oy, ts, ts);
              }
              const nG = isGrass(gx, gy - 1), sG = isGrass(gx, gy + 1), wG = isGrass(gx - 1, gy), eG = isGrass(gx + 1, gy);
              for (let p = 0; p < ts; p += 4) {
                const j = 4 + ((Math.floor(pxRng(gx * 41 + gy * 29 + p) * 6)) | 0);
                if (nG) {
                  ctx.fillStyle = "rgba(36, 28, 18, 0.35)"; ctx.fillRect(ox + p, oy + j, 4, 3);
                  ctx.fillStyle = "#487c3b"; ctx.fillRect(ox + p, oy + 2, 4, j - 1);
                  ctx.fillStyle = "#76b84b"; ctx.fillRect(ox + p, oy, 4, Math.max(2, j - 3));
                }
                if (sG) {
                  ctx.fillStyle = "#487c3b"; ctx.fillRect(ox + p, oy + ts - j - 1, 4, j + 1);
                  ctx.fillStyle = "#76b84b"; ctx.fillRect(ox + p, oy + ts - Math.max(2, j - 2), 4, Math.max(2, j - 2));
                }
                if (wG) {
                  ctx.fillStyle = "rgba(36, 28, 18, 0.28)"; ctx.fillRect(ox + j, oy + p, 2, 4);
                  ctx.fillStyle = "#487c3b"; ctx.fillRect(ox + 2, oy + p, j - 1, 4);
                  ctx.fillStyle = "#76b84b"; ctx.fillRect(ox, oy + p, Math.max(2, j - 3), 4);
                }
                if (eG) {
                  ctx.fillStyle = "#487c3b"; ctx.fillRect(ox + ts - j - 1, oy + p, j + 1, 4);
                  ctx.fillStyle = "#76b84b"; ctx.fillRect(ox + ts - Math.max(2, j - 2), oy + p, Math.max(2, j - 2), 4);
                }
              }
            }
          }
          tex.needsUpdate = true;
        });
      }

      return tex;
    },

    getLightingPalette(zone, season) {
      const hr = new Date().getHours();
      const isNight = hr >= 20 || hr < 6;
      const isEve = hr >= 17 && hr < 20;
      if (zone.isDistortion) {
        return { sunColor: 0xe879f9, sunInt: 0.72, skyHemi: 0x7e22ce, groundHemi: 0x0f0728, hemiInt: 0.45 };
      }
      if (isNight) {
        return { sunColor: 0x93c5fd, sunInt: 0.56, skyHemi: 0x3b82f6, groundHemi: 0x0f172a, hemiInt: 0.42 };
      }
      if (isEve || season === "autumn") {
        return { sunColor: 0xfdba74, sunInt: 0.78, skyHemi: 0xfde68a, groundHemi: 0x3f2e1e, hemiInt: 0.46 };
      }
      if (season === "winter") {
        return { sunColor: 0xe0f2fe, sunInt: 0.68, skyHemi: 0xf8fafc, groundHemi: 0x334155, hemiInt: 0.48 };
      }
      return { sunColor: 0xfff5e6, sunInt: 0.74, skyHemi: 0xdbeafe, groundHemi: 0x1e3a1e, hemiInt: 0.46 };
    },

    // Soft feathered shadow texture (eliminates harsh black pixel cutouts)
    _loadSoftShadowTex(key, b64) {
      const cKey = `softsh_${key}`;
      if (this._softShadowCache[cKey]) return this._softShadowCache[cKey];
      const baseTex = this._loadB64Tex(`sh_${key}`, b64, true);
      if (typeof document === "undefined" || typeof Image === "undefined") {
        this._softShadowCache[cKey] = baseTex;
        return baseTex;
      }
      const tex = baseTex;
      const img = new Image();
      img.onload = () => {
        try {
          const cw = 96, ch = 96;
          const c = document.createElement("canvas");
          c.width = cw; c.height = ch;
          const g = c.getContext("2d");
          if (typeof g.filter === "string") g.filter = "blur(3.2px)";
          g.drawImage(img, 8, 8, cw - 16, ch - 16);
          if (typeof g.filter === "string") g.filter = "none";
          const id = g.getImageData(0, 0, cw, ch);
          const d = id.data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] > 0) {
              d[i] = 12; d[i + 1] = 18; d[i + 2] = 36;
              // Fade shadow gently toward the far tip (top of texture)
              const row = Math.floor((i / 4) / cw);
              const tipFade = Math.min(1.0, 0.35 + (row / ch) * 0.65);
              d[i + 3] = Math.round(d[i + 3] * 0.72 * tipFade);
            }
          }
          g.putImageData(id, 0, 0);
          tex.image = c;
          if (typeof THREE !== "undefined") {
            tex.magFilter = THREE.LinearFilter;
            tex.minFilter = THREE.LinearFilter;
          }
          tex.needsUpdate = true;
        } catch (_) {}
      };
      img.src = b64;
      this._softShadowCache[cKey] = tex;
      return tex;
    },

    // Vertex-sheared ground shadow: base stays planted at feet while tip leans naturally with the sun!
    _makeShearedShadowMat(tex, baseOpacity) {
      if (typeof THREE !== "undefined" && THREE.ShaderMaterial) {
        const uniforms = {
          uMap: { value: tex },
          uSkewX: { value: -0.35 },
          uStretchZ: { value: 0.85 },
          uOpacity: { value: baseOpacity }
        };
        const mat = new THREE.ShaderMaterial({
          uniforms,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          vertexShader: `
            uniform float uSkewX;
            uniform float uStretchZ;
            varying vec2 vUv;
            void main() {
              vUv = uv;
              vec3 pos = position;
              float hNorm = clamp(uv.y, 0.0, 1.0);
              pos.x += hNorm * uSkewX;
              pos.y = pos.y * uStretchZ;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
          `,
          fragmentShader: `
            uniform sampler2D uMap;
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              vec4 c = texture2D(uMap, vUv);
              if (c.a < 0.02) discard;
              float tip = smoothstep(1.0, 0.25, vUv.y);
              gl_FragColor = vec4(vec3(0.05, 0.08, 0.16), c.a * uOpacity * (0.45 + 0.55 * tip));
            }
          `
        });
        mat._shearUniforms = uniforms;
        return mat;
      }
      return new THREE.MeshBasicMaterial({
        map: tex, transparent: true, opacity: baseOpacity, depthWrite: false, side: THREE.DoubleSide
      });
    },

    _addSilhouetteShadow(targetGroup, key, x, z, w, h, opts = {}) {
      const shadows = global.PG1_FARM_SHADOWS || {};
      const shKey = key === "forest_oak_tree" ? "tree" : key;
      const b64 = shadows[shKey] || shadows[key];
      if (!b64) return null;
      const tex = this._loadSoftShadowTex(key, b64);
      const isCompact = key.startsWith("rock") || key.startsWith("bush") || key === "barrel" || key === "bench" || key === "well" || key === "sign" || key === "dawn";
      const sx = opts.scaleX || (isCompact ? 0.92 : 0.98);
      const sy = opts.scaleY || (isCompact ? 0.36 : 0.52);
      const sw = w * sx;
      const sh = h * sy;
      const baseOpacity = opts.opacity || (isCompact ? 0.44 : 0.48);
      const mat = this._makeShearedShadowMat(tex, baseOpacity);
      const geo = new THREE.PlaneGeometry(sw, sh);
      if (typeof geo.translate === "function") geo.translate(0, sh * 0.5, 0);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, opts.y || 0.025, z);
      targetGroup.add(mesh);
      this.sunShadows.push({ mesh, mat, key, baseX: x, baseZ: z, sw, sh, isCompact, baseOpacity, isHouse: key === "house" });
      return mesh;
    },

    setSunAzimuth(deg) {
      const num = Number(deg);
      if (!Number.isFinite(num)) return;
      this.sunAzimuthDeg = ((num % 360) + 360) % 360;
      this._applySunLighting();
      this._syncBattleAAVisuals();
      if (typeof document !== "undefined") {
        const sl = document.getElementById("sunAzimuthSlider");
        const val = document.getElementById("sunAzimuthVal");
        if (sl && Math.abs(Number(sl.value) - this.sunAzimuthDeg) > 0.5) sl.value = String(Math.round(this.sunAzimuthDeg));
        if (val) val.textContent = `${Math.round(this.sunAzimuthDeg)}°`;
      }
    },

    setSunAutoOrbit(on) {
      this.sunAutoOrbit = !!on;
      if (typeof document !== "undefined") {
        const btn = document.getElementById("sunAutoBtn");
        if (btn) {
          btn.textContent = this.sunAutoOrbit ? "Auto ON" : "Auto";
          btn.className = this.sunAutoOrbit
            ? "px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[10px]"
            : "px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 border border-amber-400/30 font-semibold text-[10px]";
        }
      }
    },

    // 5. WorldLighting2D.KeyLightAt: Smooth Daylight -> Sunset -> Cool Moonlight transition
    _computeSunMoonPhase(deg) {
      const d = ((deg % 360) + 360) % 360;
      let nightFactor = 0.0, sunsetFactor = 0.0;
      if (d >= 255 && d <= 330) {
        const mid = (d - 255) / 75;
        nightFactor = Math.min(1.0, Math.sin(mid * Math.PI) * 1.35);
      } else if (d >= 205 && d < 255) {
        sunsetFactor = (d - 205) / 50;
      } else if (d > 330 && d <= 355) {
        sunsetFactor = (355 - d) / 25;
      }
      return { nightFactor, sunsetFactor, isMoon: nightFactor > 0.35 };
    },

    _applySunLighting() {
      const rad = (this.sunAzimuthDeg * Math.PI) / 180;
      const sx = Math.cos(rad);
      const sz = Math.sin(rad);
      const oppX = -sx;
      const oppZ = -sz;

      const phase = this._computeSunMoonPhase(this.sunAzimuthDeg);
      const isDist = !!(this._webgpu && this._webgpu.isDistortion);

      if (this.dirLight) {
        const inBat = !!(this.battleState && this.battleState.active);
        const tx = inBat ? this.battleState.cx : (this.playerPos ? this.playerPos.x : 0);
        const tz = inBat ? this.battleState.cz : (this.playerPos ? this.playerPos.z : 0);
        this.dirLight.position.set(tx + sx * 18, 16.5, tz + Math.max(5.5, sz * 18));
        if (this.dirLight.target && this.dirLight.target.position) {
          this.dirLight.target.position.set(tx, 0, tz);
        }
        if (!isDist && this._baseSunPal) {
          const bp = this._baseSunPal;
          if (phase.nightFactor > 0.05) {
            this.dirLight.color.setHex(0x8bb6ff);
            this.dirLight.intensity = 0.54 + (1.0 - phase.nightFactor) * 0.28;
            if (this.hemiLight) {
              this.hemiLight.color.setHex(0x6388d8);
              this.hemiLight.groundColor.setHex(0x1e293b);
              this.hemiLight.intensity = 0.62;
            }
          } else if (phase.sunsetFactor > 0.05) {
            // Hue Shifting: warm golden-orange light + cool violet-blue shadow
            this.dirLight.color.setHex(0xffc978);
            this.dirLight.intensity = bp.sunInt * (0.96 - phase.sunsetFactor * 0.10);
            if (this.hemiLight) {
              this.hemiLight.color.setHex(0xffe099);
              this.hemiLight.groundColor.setHex(0x2d244d);
              this.hemiLight.intensity = bp.hemiInt;
            }
          } else {
            // Hue Shifting (CUP_NOOBLE): warm yellow-shifted sunlight + cool blue-shifted shadow fill
            this.dirLight.color.setHex(0xfff1bf);
            this.dirLight.intensity = bp.sunInt;
            if (this.hemiLight) {
              this.hemiLight.color.setHex(0x9ec5ff);
              this.hemiLight.groundColor.setHex(0x24345c);
              this.hemiLight.intensity = bp.hemiInt;
            }
          }
        }
      }

      if (this.southForestActive && !isDist) {
        if (this.dirLight) {
          this.dirLight.color.setHex(0x4b6b5a);
          this.dirLight.intensity = 0.22;
        }
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0x23382e);
          this.hemiLight.groundColor.setHex(0x070c09);
          this.hemiLight.intensity = 0.24;
        }
        if (this._sceneRef && this._sceneRef.fog) {
          this._sceneRef.fog.color.setHex(0x060b08);
          this._sceneRef.fog.density = 0.028;
        }
      } else if (!isDist && this._sceneRef && this._sceneRef.fog) {
        this._sceneRef.fog.density = 0.007;
      }

      if (this._webgpu && !isDist) {
        this._webgpu.zoneMode = phase.nightFactor > 0.35 ? 1 : (phase.sunsetFactor > 0.25 ? 2 : 0);
      }

      if (Array.isArray(this.envProps)) {
        const emInt = 0.28 + phase.nightFactor * 0.85 + phase.sunsetFactor * 0.35;
        for (let i = 0; i < this.envProps.length; i++) {
          const ep = this.envProps[i];
          if (ep && ep.mat && ep.mat.emissiveMap) ep.mat.emissiveIntensity = emInt;
        }
      }

      if (this._weatherUniforms) {
        this._weatherUniforms.uNightFactor.value = phase.nightFactor;
        this._weatherUniforms.uSunsetFactor.value = phase.sunsetFactor;
        this._weatherUniforms.uLightning.value = this._lightningFlash || 0.0;
      }
      if (this._reflectionState && this._reflectionState.waterUniforms) {
        this._reflectionState.waterUniforms.uNightFactor.value = phase.nightFactor;
        this._reflectionState.waterUniforms.uSunsetFactor.value = phase.sunsetFactor;
      }
      if (this._reflectionState && Array.isArray(this._reflectionState.uniforms)) {
        for (let i = 0; i < this._reflectionState.uniforms.length; i++) {
          const ru = this._reflectionState.uniforms[i];
          if (ru && ru.uNightFactor) ru.uNightFactor.value = phase.nightFactor;
        }
      }

      // Vertex-sheared cast shadows: feet stay grounded, far tip leans opposite the sun!
      const skewX = oppX * 1.15;
      const stretchZ = Math.max(0.42, Math.abs(oppZ) * 1.15 + 0.45) * (oppZ >= 0 ? -1.0 : 1.0);
      const shadowFade = 1.0 - phase.nightFactor * 0.36;

      if (Array.isArray(this.sunShadows)) {
        for (let i = 0; i < this.sunShadows.length; i++) {
          const entry = this.sunShadows[i];
          if (!entry || !entry.mesh) continue;
          entry.mesh.position.x = entry.baseX;
          entry.mesh.position.z = entry.baseZ;
          entry.mesh.rotation.z = 0;
          if (entry.mat && entry.mat._shearUniforms) {
            entry.mat._shearUniforms.uSkewX.value = skewX * (entry.isCompact ? 0.65 : 1.15);
            entry.mat._shearUniforms.uStretchZ.value = stretchZ;
            entry.mat._shearUniforms.uOpacity.value = (entry.baseOpacity || 0.46) * shadowFade;
          } else if (entry.mat) {
            entry.mat.opacity = (entry.baseOpacity || 0.46) * shadowFade;
          }
        }
      }

      if (this.playerShadow && this.playerPos && (!this.battleState || !this.battleState.active)) {
        this.playerShadow.position.set(this.playerPos.x, (this.playerPos.y || 0) + 0.03, this.playerPos.z);
        this.playerShadow.rotation.z = 0;
        if (this.playerShadow.material && this.playerShadow.material._shearUniforms) {
          this.playerShadow.material._shearUniforms.uSkewX.value = skewX * 0.72;
          this.playerShadow.material._shearUniforms.uStretchZ.value = stretchZ * 0.88;
          this.playerShadow.material._shearUniforms.uOpacity.value = 0.46 * shadowFade;
        }
      }
    },

    _webgpu: {
      ready: false, failed: false, device: null, ctx: null, pipe: null,
      uBuf: null, bGroup: null, cvs: null, host: null,
      uData: typeof Float32Array !== "undefined" ? new Float32Array(12) : null,
      pulse: 0, px: 0.5, py: 0.5, pr: 1.0, pg: 0.85, pb: 0.35,
      zoneMode: 0, lastW: 0, lastH: 0
    },

    async _initWebGPU() {
      if (this._webgpu.ready || this._webgpu.failed) return;
      const badge = typeof document !== "undefined" ? document.getElementById("gpuModeBadge") : null;
      if (typeof navigator === "undefined" || !navigator.gpu || typeof document === "undefined") {
        this._webgpu.failed = true;
        if (badge) badge.textContent = "WebGL";
        return;
      }
      try {
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
        if (!adapter) throw new Error("No WebGPU adapter");
        const device = await adapter.requestDevice();
        const vp = document.getElementById("viewport3d");
        const host = vp && vp.parentElement;
        if (!host) throw new Error("No viewport host");

        let cvs = document.getElementById("pg1WebGpuCanvas");
        if (!cvs) {
          cvs = document.createElement("canvas");
          cvs.id = "pg1WebGpuCanvas";
          cvs.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;";
          host.appendChild(cvs);
        }
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const cw = Math.max(320, Math.round((host.clientWidth || 640) * dpr));
        const ch = Math.max(200, Math.round((host.clientHeight || 420) * dpr));
        cvs.width = cw; cvs.height = ch;

        const ctx = cvs.getContext("webgpu");
        const format = navigator.gpu.getPreferredCanvasFormat();
        ctx.configure({ device, format, alphaMode: "premultiplied" });

        // Optimized single-triangle fullscreen pass (zero quad-diagonal overdraw) with 48-byte aligned uniform block
        const wgsl = `
          struct Uniforms {
            uTime: f32, uSunDeg: f32, uPx: f32, uPy: f32,
            uPulse: f32, uR: f32, uG: f32, uB: f32,
            uLanternX: f32, uLanternY: f32, uZoneMode: f32, uInHouse: f32
          };
          @group(0) @binding(0) var<uniform> u: Uniforms;
          struct VSOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
          @vertex fn vs(@builtin(vertex_index) idx: u32) -> VSOut {
            var p = array<vec2<f32>, 3>(
              vec2<f32>(-1.0, -1.0),
              vec2<f32>(3.0, -1.0),
              vec2<f32>(-1.0, 3.0)
            );
            var out: VSOut;
            let xy = p[idx];
            out.pos = vec4<f32>(xy, 0.0, 1.0);
            out.uv = vec2<f32>(xy.x * 0.5 + 0.5, 0.5 - xy.y * 0.5);
            return out;
          }
          @fragment fn fs(in: VSOut) -> @location(0) vec4<f32> {
            let sunRad = u.uSunDeg * 0.01745329;
            let sunPos = vec2<f32>(0.5 + cos(sunRad) * 0.45, 0.12 + sin(sunRad) * 0.09);
            let toSun = in.uv - sunPos;
            let dSun = length(toSun);
            let ang = atan2(toSun.y, toSun.x);
            // Soft directional sun shafts & atmospheric scatter
            let shaft = 0.65 + 0.35 * sin(ang * 7.0 + u.uTime * 0.35);
            let sunBloom = exp(-dSun * 3.8) * (0.09 + 0.05 * shaft) * (1.0 - u.uInHouse * 0.75);

            // Warm lantern / interior hearth halo
            let dLantern = distance(in.uv, vec2<f32>(u.uLanternX, u.uLanternY));
            let flicker = 0.92 + 0.08 * sin(u.uTime * 5.2);
            let lanternGlow = exp(-dLantern * 5.2) * (0.12 + u.uInHouse * 0.08) * flicker;

            // Battle WebGPU shockwave ring
            let dPulse = distance(in.uv, vec2<f32>(u.uPx, u.uPy));
            let ring = smoothstep(0.20, 0.0, abs(dPulse - (1.0 - u.uPulse) * 0.25)) * u.uPulse * 0.44;

            // Biome / time-of-day subtle grading & soft vignette
            var sunTint = vec3<f32>(1.0, 0.88, 0.62);
            if (u.uZoneMode > 2.5) {
              sunTint = vec3<f32>(0.85, 0.45, 1.0);
            } else if (u.uZoneMode > 1.5) {
              sunTint = vec3<f32>(1.0, 0.68, 0.42);
            } else if (u.uZoneMode > 0.5) {
              sunTint = vec3<f32>(0.55, 0.75, 1.0);
            }
            let dCenter = distance(in.uv, vec2<f32>(0.5, 0.52));
            let vig = smoothstep(0.46, 0.85, dCenter) * 0.14;

            let rgb = sunTint * sunBloom
                    + vec3<f32>(1.0, 0.72, 0.34) * lanternGlow
                    + vec3<f32>(u.uR, u.uG, u.uB) * ring
                    + vec3<f32>(0.03, 0.05, 0.10) * vig;
            let alpha = clamp(sunBloom + lanternGlow + ring + vig, 0.0, 0.58);
            return vec4<f32>(rgb, alpha);
          }
        `;
        const mod = device.createShaderModule({ code: wgsl });
        const pipe = device.createRenderPipeline({
          layout: "auto",
          vertex: { module: mod, entryPoint: "vs" },
          fragment: {
            module: mod, entryPoint: "fs",
            targets: [{
              format,
              blend: {
                color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
                alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" }
              }
            }]
          },
          primitive: { topology: "triangle-list" }
        });
        const uBuf = device.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
        const bGroup = device.createBindGroup({
          layout: pipe.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: { buffer: uBuf } }]
        });
        this._webgpu.device = device;
        this._webgpu.ctx = ctx;
        this._webgpu.pipe = pipe;
        this._webgpu.uBuf = uBuf;
        this._webgpu.bGroup = bGroup;
        this._webgpu.cvs = cvs;
        this._webgpu.host = host;
        this._webgpu.lastW = cw;
        this._webgpu.lastH = ch;
        this._webgpu.ready = true;
        if (badge) badge.textContent = "WebGPU Opt";
      } catch (_) {
        this._webgpu.failed = true;
        if (badge) badge.textContent = "WebGL";
      }
    },

    emitWebGpuPulse(nx = 0.5, ny = 0.5, r = 0.4, g = 0.85, b = 1.0) {
      this._webgpu.px = Math.max(0, Math.min(1, nx));
      this._webgpu.py = Math.max(0, Math.min(1, ny));
      this._webgpu.pr = r; this._webgpu.pg = g; this._webgpu.pb = b;
      this._webgpu.pulse = 1.0;
    },

    _renderWebGPU(now, dt) {
      const wg = this._webgpu;
      if (!wg.ready || !wg.device || !wg.ctx || !wg.uData) return;
      if (wg.host && wg.cvs) {
        const dpr = Math.min((typeof window !== "undefined" ? window.devicePixelRatio : 1) || 1, 1.5);
        const nw = Math.max(320, Math.round((wg.host.clientWidth || 640) * dpr));
        const nh = Math.max(200, Math.round((wg.host.clientHeight || 420) * dpr));
        if (nw !== wg.lastW || nh !== wg.lastH) {
          wg.lastW = nw; wg.lastH = nh;
          wg.cvs.width = nw; wg.cvs.height = nh;
        }
      }
      if (wg.pulse > 0) wg.pulse = Math.max(0, wg.pulse - dt * 2.4);

      // Project primary lantern (-1.5, 1.5, -4.4) to screen UV for real-time WebGPU point halo
      let lx = 0.5, ly = 0.42;
      if (this._lastCamera && typeof THREE !== "undefined" && THREE.Vector3) {
        const lv = this.houseState && this.houseState.floor > 0
          ? new THREE.Vector3(0, 2.2, -5.5)
          : new THREE.Vector3(-4.4, 1.5, -4.4);
        lv.project(this._lastCamera);
        lx = Math.max(-0.2, Math.min(1.2, lv.x * 0.5 + 0.5));
        ly = Math.max(-0.2, Math.min(1.2, -lv.y * 0.5 + 0.5));
      }

      const d = wg.uData;
      d[0] = now * 0.001;
      d[1] = this.sunAzimuthDeg;
      d[2] = wg.px;
      d[3] = wg.py;
      d[4] = wg.pulse;
      d[5] = wg.pr;
      d[6] = wg.pg;
      d[7] = wg.pb;
      d[8] = lx;
      d[9] = ly;
      d[10] = wg.zoneMode || 0;
      d[11] = (this.houseState && this.houseState.floor > 0) ? 1.0 : 0.0;

      wg.device.queue.writeBuffer(wg.uBuf, 0, d);
      const enc = wg.device.createCommandEncoder();
      const pass = enc.beginRenderPass({
        colorAttachments: [{
          view: wg.ctx.getCurrentTexture().createView(),
          clearValue: { r: 0, g: 0, b: 0, a: 0 },
          loadOp: "clear",
          storeOp: "store"
        }]
      });
      pass.setPipeline(wg.pipe);
      pass.setBindGroup(0, wg.bGroup);
      pass.draw(3, 1, 0, 0);
      pass.end();
      wg.device.queue.submit([enc.finish()]);
    },

    dioramaMode: true,

    setDioramaMode(enabled) {
      this.dioramaMode = !!enabled;
      if (typeof document !== "undefined") {
        const tsEl = document.getElementById("pg1Hd2dTiltShift");
        const wEl = document.getElementById("pg1DioramaWarmth");
        const inBat = !!(this.battleState && this.battleState.active);
        const vis = (this.dioramaMode && !inBat) ? "1" : "0";
        if (tsEl) tsEl.style.opacity = vis;
        if (wEl) wEl.style.opacity = vis;
        const btn = document.getElementById("btnDioramaMode");
        if (btn) {
          btn.className = this.dioramaMode
            ? "px-1.5 py-0.5 rounded bg-amber-600 text-white border border-amber-300/40 font-semibold transition-colors"
            : "px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600/40 font-semibold transition-colors";
        }
      }
    },

    _mountTiltShiftOverlay() {
      if (typeof document === "undefined") return;
      const vp = document.getElementById("viewport3d");
      const host = vp && vp.parentElement;
      if (!host) return;
      if (!document.getElementById("pg1Hd2dTiltShift")) {
        const ov = document.createElement("div");
        ov.id = "pg1Hd2dTiltShift";
        ov.style.cssText = [
          "position:absolute", "inset:0", "pointer-events:none", "z-index:4",
          "transition:opacity 0.25s ease",
          "backdrop-filter:blur(6.5px) saturate(1.12)", "-webkit-backdrop-filter:blur(6.5px) saturate(1.12)",
          "mask-image:linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.55) 14%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.55) 86%, rgba(0,0,0,0.96) 100%)",
          "-webkit-mask-image:linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.55) 14%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.55) 86%, rgba(0,0,0,0.96) 100%)"
        ].join(";");
        host.appendChild(ov);
      }
      if (!document.getElementById("pg1DioramaWarmth")) {
        const wm = document.createElement("div");
        wm.id = "pg1DioramaWarmth";
        wm.style.cssText = [
          "position:absolute", "inset:0", "pointer-events:none", "z-index:4",
          "transition:opacity 0.25s ease",
          "background:radial-gradient(ellipse at 50% 52%, rgba(255,224,160,0.08) 0%, rgba(255,205,120,0.04) 48%, rgba(24,14,6,0.28) 100%)"
        ].join(";");
        host.appendChild(wm);
      }
      this.setDioramaMode(this.dioramaMode);
    },

    _addLanternGlow(targetGroup, scene, x, z, colorHex = 0xffaa44, intensity = 1.25, radius = 8.5) {
      if (THREE.PointLight && (targetGroup || scene)) {
        const pt = new THREE.PointLight(colorHex, intensity, radius, 1.8);
        pt.position.set(x, 2.2, z);
        (targetGroup || scene).add(pt);
        this.lanternLights.push({ light: pt, baseInt: intensity, phase: x * 0.7 + z * 0.5 });
      }
      if (typeof document !== "undefined") {
        const c = document.createElement("canvas");
        c.width = 128; c.height = 128;
        const g = c.getContext("2d");
        const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
        grad.addColorStop(0, "rgba(255, 200, 110, 0.42)");
        grad.addColorStop(0.45, "rgba(255, 165, 70, 0.16)");
        grad.addColorStop(1, "rgba(255, 150, 60, 0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        const tex = new THREE.CanvasTexture(c);
        const pool = new THREE.Mesh(
          new THREE.PlaneGeometry(4.2, 3.2),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(x, 0.032, z + 0.4);
        targetGroup.add(pool);
      }
    },

    _createWoodPlankTexture(warmTint = "#9a6b42") {
      if (typeof document === "undefined") return this._getPlaceholderTex();
      const c = document.createElement("canvas");
      c.width = 256; c.height = 256;
      const g = c.getContext("2d");
      g.fillStyle = warmTint;
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 16) {
        g.fillStyle = y % 32 === 0 ? "rgba(0,0,0,0.14)" : "rgba(255,230,190,0.08)";
        g.fillRect(0, y, 256, 14);
        g.fillStyle = "rgba(45,25,10,0.35)";
        g.fillRect(0, y + 14, 256, 2);
        const joint = ((y * 37) % 192) + 24;
        g.fillRect(joint, y, 2, 16);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 2.5);
      return tex;
    },

    _createRoomFurnitureTex(kind) {
      if (typeof document === "undefined") return this._getPlaceholderTex();
      const c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      const g = c.getContext("2d");
      if (kind === "rug") {
        g.fillStyle = "#991b1b"; g.fillRect(4, 8, 56, 48);
        g.strokeStyle = "#fbbf24"; g.lineWidth = 3; g.strokeRect(8, 12, 48, 40);
        g.fillStyle = "#b91c1c"; g.fillRect(14, 18, 36, 28);
      } else if (kind === "bed_red" || kind === "bed_blue") {
        g.fillStyle = "#5c3a21"; g.fillRect(8, 4, 48, 56);
        g.fillStyle = "#f8fafc"; g.fillRect(14, 10, 36, 14);
        g.fillStyle = kind === "bed_red" ? "#dc2626" : "#2563eb";
        g.fillRect(12, 26, 40, 30);
      } else if (kind === "stairs") {
        g.fillStyle = "#452712"; g.fillRect(4, 4, 56, 56);
        for (let i = 0; i < 6; i++) {
          g.fillStyle = i % 2 === 0 ? "#8b5a2b" : "#a46d38";
          g.fillRect(8, 6 + i * 9, 48, 7);
        }
      } else if (kind === "tv") {
        g.fillStyle = "#334155"; g.fillRect(10, 12, 44, 34);
        g.fillStyle = "#38bdf8"; g.fillRect(15, 17, 34, 22);
        g.fillStyle = "#78350f"; g.fillRect(6, 46, 52, 12);
      } else if (kind === "desk") {
        g.fillStyle = "#78350f"; g.fillRect(6, 16, 52, 34);
        g.fillStyle = "#f8fafc"; g.fillRect(20, 22, 20, 14);
        g.fillStyle = "#fbbf24"; g.fillRect(44, 18, 8, 8);
      } else {
        g.fillStyle = "#7c2d12"; g.fillRect(6, 16, 52, 36);
        g.fillStyle = "#b45309"; g.fillRect(12, 22, 40, 22);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      return tex;
    },

    // Build spacious true-RPG 2-story interior (14x10 Floor 1 + 12x8.5 Floor 2 with windows looking over the village)
    _buildInteractiveHouse(worldGroup, scene, x, z, w, h) {
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const ttHouse = this._loadTurntableTex("house");
      const tex = ttHouse ? ttHouse.tex : this._loadB64Tex("prop_house", assets.house);
      const manifest = (typeof global.PG1_COLLISION_25D !== "undefined")
        ? global.PG1_COLLISION_25D.buildPropManifestEntry("house", x, z, w, h, 2.8)
        : null;

      const houseMat = new THREE.MeshStandardMaterial({
        map: tex, transparent: true, alphaTest: 0.35, roughness: 0.86, metalness: 0.04, side: THREE.DoubleSide
      });
      this._applyPropSnowShader(houseMat, { texelY: 1.0 / 64.0, minV: 0.46 });
      if (typeof THREE.Vector2 !== "undefined") houseMat.normalScale = new THREE.Vector2(1.25, 1.25);
      if (assets.house) {
        this._ensureSpriteNormalAndEmissive("house", assets.house, (nTex, eTex) => {
          houseMat.normalMap = nTex;
          if (eTex) {
            houseMat.emissiveMap = eTex;
            houseMat.emissive = new THREE.Color(0xffb84d);
            houseMat.emissiveIntensity = 0.32;
          }
          houseMat.needsUpdate = true;
        });
      }
      const housePivot = new THREE.Group();
      housePivot.position.set(x, 0, z);
      const houseMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), houseMat);
      houseMesh.position.set(0, h * 0.48, 0);
      houseMesh.rotation.x = -0.18;
      housePivot.add(houseMesh);
      this.exteriorGroup.add(housePivot);

      const shadowMesh = this._addSilhouetteShadow(this.exteriorGroup, "house", x, z, w, h);
      this.envProps.push({ mesh: houseMesh, mat: houseMat, x, z, w, h, shMesh: shadowMesh, isHouse: true });
      if (ttHouse) this._turntableProps.push({ key: "house", mesh: houseMesh, pivot: housePivot, tex: ttHouse.tex, frames: ttHouse.def.frames || 8, x, z });
      if (manifest) this.polyColliders.push(manifest);

      // Spacious RPG Interior Group (18 x 12 on Floor 1, 16 x 11 on Floor 2 — surrounded by black void)
      const intGroup = new THREE.Group();
      intGroup.visible = false;
      worldGroup.add(intGroup);
      this.interiorGroup = intGroup;

      const woodTex = this._createWoodPlankTexture("#9c6b43");
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9, side: THREE.DoubleSide });
      const beamMat = new THREE.MeshStandardMaterial({ color: 0x3f2614, roughness: 0.92, side: THREE.DoubleSide });

      // --- FLOOR 1 (Spacious 18x12: Sala central + Cuarto Izquierdo + Cuarto Derecho + Escaleras) ---
      const f1Group = new THREE.Group();
      intGroup.add(f1Group);

      const f1Floor = new THREE.Mesh(
        new THREE.PlaneGeometry(18.0, 12.0),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88, side: THREE.DoubleSide })
      );
      f1Floor.rotation.x = -Math.PI / 2;
      f1Floor.position.set(0, 0.02, -6.0);
      f1Group.add(f1Floor);

      // Upright 3D back wall & side walls
      const f1BackWall = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 3.6), wallMat);
      f1BackWall.position.set(0, 1.8, -12.0);
      f1Group.add(f1BackWall);

      const f1LeftWall = new THREE.Mesh(new THREE.PlaneGeometry(12.0, 3.6), wallMat);
      f1LeftWall.rotation.y = Math.PI / 2;
      f1LeftWall.position.set(-9.0, 1.8, -6.0);
      f1Group.add(f1LeftWall);

      const f1RightWall = new THREE.Mesh(new THREE.PlaneGeometry(12.0, 3.6), wallMat);
      f1RightWall.rotation.y = -Math.PI / 2;
      f1RightWall.position.set(9.0, 1.8, -6.0);
      f1Group.add(f1RightWall);

      // Room dividers separating Left Bedroom & Right Bedroom from Central Living Room (with doorways!)
      [[-3.4, -10.2, 3.6], [-3.4, -1.9, 3.8], [3.4, -10.2, 3.6], [3.4, -1.9, 3.8]].forEach(([wx, wz, len]) => {
        const div = new THREE.Mesh(new THREE.PlaneGeometry(len, 3.0), beamMat);
        div.rotation.y = Math.PI / 2;
        div.position.set(wx, 1.5, wz);
        f1Group.add(div);
      });

      const addFlatProp = (grp, kind, px, py, pz, pw, pd, yRot = 0) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(pw, pd),
          new THREE.MeshStandardMaterial({ map: this._createRoomFurnitureTex(kind), transparent: true, alphaTest: 0.1, side: THREE.DoubleSide })
        );
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = yRot;
        m.position.set(px, py, pz);
        grp.add(m);
      };

      const addInteriorSprite = (grp, key, px, py, pz, pw, ph, tilt = -0.22, flat = false) => {
        const b64 = assets[key];
        if (!b64) return null;
        const stex = this._loadB64Tex(`int_${key}`, b64);
        const smat = new THREE.MeshStandardMaterial({
          map: stex, transparent: true, alphaTest: 0.35, roughness: 0.84, metalness: 0.04, side: THREE.DoubleSide
        });
        if (typeof THREE.Vector2 !== "undefined") smat.normalScale = new THREE.Vector2(1.15, 1.15);
        this._ensureSpriteNormalAndEmissive(key, b64, (nTex) => { smat.normalMap = nTex; smat.needsUpdate = true; });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), smat);
        m.position.set(px, flat ? py : (py + ph * 0.45), pz);
        m.rotation.x = flat ? (-Math.PI / 2) : tilt;
        grp.add(m);
        return m;
      };

      // Sala (Center), Cuarto 1 (Left), Cuarto 2 (Right), Nano Banana Beds & Stairs + Exit Mat
      addFlatProp(f1Group, "rug", 0, 0.04, -5.2, 4.2, 3.2);
      addFlatProp(f1Group, "tv", 0, 0.05, -8.6, 2.0, 1.3);
      addFlatProp(f1Group, "sofa", -1.7, 0.05, -5.2, 1.4, 2.4);
      addInteriorSprite(f1Group, "bed", -6.4, 0.06, -9.2, 2.2, 2.8, 0, true);
      addFlatProp(f1Group, "desk", -6.4, 0.05, -2.8, 2.0, 1.4);
      addInteriorSprite(f1Group, "bed", 6.4, 0.06, -9.2, 2.2, 2.8, 0, true);
      addFlatProp(f1Group, "desk", 6.4, 0.05, -2.8, 2.0, 1.4);
      addInteriorSprite(f1Group, "stairs", 1.6, 0.02, -10.6, 2.2, 2.8);
      addFlatProp(f1Group, "rug", 0, 0.04, -0.6, 2.2, 1.1); // Exit doormat

      // --- FLOOR 2 (Cuarto Superior Espacioso 16x11 + Balcón Central) ---
      const f2Group = new THREE.Group();
      f2Group.visible = false;
      intGroup.add(f2Group);

      const f2Floor = new THREE.Mesh(
        new THREE.PlaneGeometry(16.0, 11.0),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.86, side: THREE.DoubleSide })
      );
      f2Floor.rotation.x = -Math.PI / 2;
      f2Floor.position.set(-1.5, 2.8, -9.5);
      f2Group.add(f2Floor);

      const f2BackWall = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 3.2), wallMat);
      f2BackWall.position.set(-1.5, 4.4, -15.0);
      f2Group.add(f2BackWall);

      const f2LeftWall = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 3.2), wallMat);
      f2LeftWall.rotation.y = Math.PI / 2;
      f2LeftWall.position.set(-9.5, 4.4, -9.5);
      f2Group.add(f2LeftWall);

      const f2RightWall = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 3.2), wallMat);
      f2RightWall.rotation.y = -Math.PI / 2;
      f2RightWall.position.set(6.5, 4.4, -9.5);
      f2Group.add(f2RightWall);

      // Divider wall between Floor 2 Bedroom (left) and Stair Landing (right)
      const f2Div = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.0), beamMat);
      f2Div.rotation.y = Math.PI / 2;
      f2Div.position.set(-1.1, 4.3, -12.4);
      f2Group.add(f2Div);

      // Solid front walls on left & right; small centered balcony alcove in the middle (x: -3.5..0.5)
      const f2FrontLeft = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 3.2), wallMat);
      f2FrontLeft.position.set(-6.5, 4.4, -5.4);
      f2Group.add(f2FrontLeft);

      const f2FrontRight = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 3.2), wallMat);
      f2FrontRight.position.set(3.5, 4.4, -5.4);
      f2Group.add(f2FrontRight);

      // Centered balcony railing (x = -1.5, width = 4.0, strictly non-exitable!)
      addInteriorSprite(f2Group, "balcony_rail", -1.5, 2.8, -4.2, 4.0, 1.4, -0.10);

      // Floor 2 Bedroom furniture (bed flat on floor!) + Stairs back down
      addInteriorSprite(f2Group, "bed", -6.8, 2.85, -12.0, 2.2, 2.8, 0, true);
      addFlatProp(f2Group, "desk", -3.2, 2.84, -13.6, 2.2, 1.4);
      addFlatProp(f2Group, "rug", -5.2, 2.83, -9.4, 3.6, 2.6);
      addInteriorSprite(f2Group, "stairs", 4.2, 2.82, -12.8, 2.2, 2.8);

      let interiorLight = null;
      if (THREE.PointLight && scene) {
        interiorLight = new THREE.PointLight(0xffd28a, 0, 18, 1.4);
        interiorLight.position.set(0, 5.5, -5.5);
        scene.add(interiorLight);
        this.lanternLights.push({ light: interiorLight, baseInt: 0, phase: 0, isInterior: true });
      }

      this.houseState = {
        x, z,
        doorX: x - 0.35, // Aligned directly with the wooden door on the house sprite!
        doorZ: z + 1.05,
        floor: 0, // 0=outside, 1=Floor 1, 2=Floor 2
        stairCooldown: 0,
        housePivot, houseMesh, houseMat,
        intGroup, f1Group, f2Group,
        interiorLight, shadowMesh,
        paperTrans: null
      };
    },

    _clampHouseInterior(floor, nx, nz) {
      if (floor === 1) {
        // Spacious 18x12 Floor 1 with walls separating the 2 bedrooms (doorway gaps at z in [-7.6, -3.8])
        const regions = [
          { x0: -3.1, x1: 3.1, z0: -11.3, z1: -0.4 },  // Sala central + entrada + escaleras
          { x0: -8.4, x1: -3.7, z0: -11.3, z1: -0.6 }, // Cuarto izquierdo
          { x0: -3.8, x1: -3.0, z0: -7.6, z1: -3.8 },  // Puerta cuarto izquierdo
          { x0: 3.7, x1: 8.4, z0: -11.3, z1: -0.6 },   // Cuarto derecho
          { x0: 3.0, x1: 3.8, z0: -7.6, z1: -3.8 }     // Puerta cuarto derecho
        ];
        const inAny = (x, z) => regions.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
        if (inAny(nx, nz)) return { x: nx, z: nz };
        if (inAny(nx, this.playerPos.z)) return { x: nx, z: this.playerPos.z };
        if (inAny(this.playerPos.x, nz)) return { x: this.playerPos.x, z: nz };
        return { x: this.playerPos.x, z: this.playerPos.z };
      }
      // Floor 2: Spacious 16x11 Bedroom + Landing (z <= -5.9) + Small Centered Balcony Alcove (x in [-3.3, 0.3], z <= -4.8)
      const regions2 = [
        { x0: -8.8, x1: -1.1, z0: -14.2, z1: -5.9 }, // Cuarto del 2° piso
        { x0: -1.2, x1:  5.8, z0: -14.2, z1: -5.9 }, // Descanso / escaleras
        { x0: -3.3, x1:  0.3, z0: -6.1,  z1: -4.8 }  // Pequeño balcón central (solo al medio, bloqueado por barandal)
      ];
      const inR2 = (x, z) => regions2.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
      if (inR2(nx, nz)) return { x: nx, z: nz };
      if (inR2(nx, this.playerPos.z)) return { x: nx, z: this.playerPos.z };
      if (inR2(this.playerPos.x, nz)) return { x: this.playerPos.x, z: nz };
      return { x: this.playerPos.x, z: this.playerPos.z };
    },

    _addProp(targetGroup, key, x, z, w, h, opts = {}) {
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const fAssets = global.PG1_FOREST_ASURIS_ASSETS || {};
      const manifest = (typeof global.PG1_COLLISION_25D !== "undefined")
        ? global.PG1_COLLISION_25D.buildPropManifestEntry(key, x, z, w, h, opts.radius || 0.8)
        : null;

      const ttKey = key.startsWith("rock") ? "rock" : null;
      const ttLoaded = ttKey ? this._loadTurntableTex(ttKey) : null;
      const b64 = assets[key] || fAssets[key];
      if (!b64 && !ttLoaded) return null;
      const tex = ttLoaded ? ttLoaded.tex : this._loadB64Tex(`prop_${key}`, b64);

      const tilt = opts.tilt !== undefined ? opts.tilt : -0.22;
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.35,
        roughness: 0.86,
        metalness: 0.04,
        side: THREE.DoubleSide
      });
      this._applyPropSnowShader(mat, { texelY: key.startsWith("rock") ? (1.0 / 32.0) : (1.0 / 64.0), minV: (key === "tree" || key === "forest_oak_tree") ? 0.32 : (key.startsWith("rock") ? 0.08 : 0.24), isGroundProp: key.startsWith("rock") });
      if (typeof THREE.Vector2 !== "undefined") mat.normalScale = new THREE.Vector2(1.2, 1.2);
      this._ensureSpriteNormalAndEmissive(key, b64, (nTex, eTex) => {
        mat.normalMap = nTex;
        if (eTex) {
          mat.emissiveMap = eTex;
          mat.emissive = new THREE.Color(0xffb84d);
          mat.emissiveIntensity = 0.35;
        }
        mat.needsUpdate = true;
      });
      const crossKeys = {};
      let mesh = null;
      const popPivot = new THREE.Group();
      popPivot.position.set(x, 0, z);
      const isOuterBorder = !!(opts && (opts.noPop || opts.isOuterBorder));
      const flatRot = -Math.PI * 0.48;
      const initRot = isOuterBorder ? 0 : flatRot;
      popPivot.rotation.x = initRot;

      mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(0, h * 0.48, 0);
      mesh.rotation.x = tilt;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      popPivot.add(mesh);
      targetGroup.add(popPivot);

      const shMesh = this._addSilhouetteShadow(targetGroup, key, x, z, w, h);
      const inNorthLake = !!(opts && opts.inNorthLake);
      const inSouthForest = !!(opts && opts.inSouthForest);
      this.envProps.push({
        mesh, popPivot, baseY: 0, curPopRot: initRot, isPopped: isOuterBorder,
        noPop: isOuterBorder, isOuterBorder,
        mat, x, z, w, h, shMesh, inNorthLake, inSouthForest
      });

      const targetCols = (opts && opts.zoneColliders) || this.polyColliders;
      const targetObs = (opts && opts.zoneObstacles) || this.obstacles;
      if (manifest && !opts.noCollide) targetCols.push(manifest);
      if (opts.radius && opts.radius > 0 && !opts.noCollide) targetObs.push({ x, z, r: opts.radius });
      if (ttLoaded) this._turntableProps.push({ key: ttKey, mesh, pivot: popPivot, tex: ttLoaded.tex, frames: ttLoaded.def.frames || 8, x, z });
      return popPivot;
    },

    // 3, 4 & 6. Pixel-Perfect Lake + Zero-Camera Foot-Anchored Reflections + Dirty Flags + Selective Lantern Glow
    _buildLakeAndReflections(targetGroup, cx, cz, w, d) {
      if (typeof THREE === "undefined" || !THREE.ShaderMaterial) return;
      const minX = cx - w * 0.5, maxX = cx + w * 0.5;
      const minZ = cz - d * 0.5, maxZ = cz + d * 0.5;

      // Split lake water collider into North & South basins with real omegaMove polygons so the wooden bridge across the middle is walkable and lake water + bridge rails block cleanly!
      const bridgeHalfZ = 0.96;
      const lMinX = minX - 0.25, lMaxX = maxX + 0.25;
      const nMinZ = minZ - 0.20, nMaxZ = cz - bridgeHalfZ;
      const sMinZ = cz + bridgeHalfZ, sMaxZ = maxZ + 0.20;
      const mkBox = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      this.polyColliders.push({
        assetId: "lake_n", template: "PRISM",
        omegaMove: [mkBox(lMinX, lMaxX, nMinZ, nMaxZ)]
      });
      this.polyColliders.push({
        assetId: "lake_s", template: "PRISM",
        omegaMove: [mkBox(lMinX, lMaxX, sMinZ, sMaxZ)]
      });
      this._lakeBounds = { minX, maxX, minZ, maxZ, cx, cz };
      this._lakeBridgeBounds = { minX: minX - 0.45, maxX: maxX + 0.45, minZ: cz - bridgeHalfZ, maxZ: cz + bridgeHalfZ };

      const lakeGroup = new THREE.Group();
      targetGroup.add(lakeGroup);

      const rimMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.95, metalness: 0.0 });
      const rim = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.72, d + 0.72), rimMat);
      rim.rotation.x = -Math.PI / 2;
      rim.position.set(cx, 0.011, cz);
      lakeGroup.add(rim);

      const sandMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92, metalness: 0.0 });
      const sand = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.32, d + 0.32), sandMat);
      sand.rotation.x = -Math.PI / 2;
      sand.position.set(cx, 0.015, cz);
      lakeGroup.add(sand);

      const waterUniforms = {
        uTime: { value: 0 },
        uNightFactor: { value: 0 },
        uSunsetFactor: { value: 0 }
      };
      const waterMat = new THREE.ShaderMaterial({
        uniforms: waterUniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uNightFactor;
          uniform float uSunsetFactor;
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            vec2 p = (floor(vWorld.xz * 16.0) + 0.5) / 16.0;
            float wave = floor(sin(p.y * 10.0 + uTime * 2.0) * 0.7 + sin(p.x * 6.0 - uTime * 1.4) * 0.45 + 0.5);
            float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
            float foam = step(edge, 0.045 + wave * 0.012);

            vec3 dayShallow = vec3(0.22, 0.68, 0.84);
            vec3 dayDeep    = vec3(0.11, 0.42, 0.68);
            vec3 nightCol   = vec3(0.06, 0.16, 0.34);
            vec3 sunsetCol  = vec3(0.32, 0.42, 0.62);

            vec3 base = mix(dayDeep, dayShallow, smoothstep(0.0, 0.22, 0.22 - edge));
            base = mix(base, sunsetCol, uSunsetFactor * 0.55);
            base = mix(base, nightCol, uNightFactor * 0.85);
            base += vec3(0.06, 0.10, 0.14) * max(0.0, wave) * (1.0 - uNightFactor * 0.5);
            vec3 col = mix(base, vec3(0.75, 0.90, 0.98) * (1.0 - uNightFactor * 0.45), foam * 0.65);
            gl_FragColor = vec4(col, 0.90);
          }
        `
      });
      const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(cx, 0.020, cz);
      lakeGroup.add(waterMesh);

      this._reflectionState = {
        dirty: true, lastPx: 999, lastPz: 999, lastSun: -1,
        meshes: [], uniforms: [], lakeGroup, waterUniforms,
        bounds: { minX, maxX, minZ, maxZ, cx, cz }
      };

      const reflectCandidates = [];
      for (let i = 0; i < this.envProps.length; i++) {
        const ep = this.envProps[i];
        if (!ep || !ep.mat || !ep.mat.map) continue;
        if (ep.x >= minX - 2.6 && ep.x <= maxX + 2.6 && ep.z >= minZ - 4.2 && ep.z <= maxZ + 1.2) {
          reflectCandidates.push(ep);
        }
      }

      for (let i = 0; i < reflectCandidates.length; i++) {
        const ep = reflectCandidates[i];
        const ru = {
          uMap: { value: ep.mat.map },
          uTime: waterUniforms.uTime,
          uNightFactor: waterUniforms.uNightFactor,
          uLakeBounds: { value: new THREE.Vector4(minX, maxX, minZ, maxZ) },
          uTexelX: { value: 1.0 / 64.0 }
        };
        const rMat = new THREE.ShaderMaterial({
          uniforms: ru,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          vertexShader: `
            varying vec2 vUv;
            varying vec3 vWorld;
            void main() {
              vUv = uv;
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorld = wp.xyz;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            uniform sampler2D uMap;
            uniform float uTime;
            uniform float uNightFactor;
            uniform vec4 uLakeBounds;
            uniform float uTexelX;
            varying vec2 vUv;
            varying vec3 vWorld;
            void main() {
              if (vWorld.x < uLakeBounds.x || vWorld.x > uLakeBounds.y ||
                  vWorld.z < uLakeBounds.z || vWorld.z > uLakeBounds.w) discard;
              vec2 p = (floor(vWorld.xz * 16.0) + 0.5) / 16.0;
              float shift = floor(sin(p.y * 13.0 + uTime * 2.2) * 0.7 + sin(p.y * 5.0 - uTime * 1.4) * 0.45 + 0.5);
              vec2 rUv = vec2(vUv.x + shift * uTexelX, 1.0 - vUv.y);
              vec4 src = texture2D(uMap, clamp(rUv, 0.0, 1.0));
              if (src.a < 0.25) discard;
              float lamp = step(0.6, src.r) * step(src.b * 1.4, src.g);
              float baseAlpha = src.a * 0.29;
              float alpha = mix(baseAlpha, src.a * 0.65, lamp * max(0.35, uNightFactor));
              vec3 tint = mix(src.rgb * (1.0 - uNightFactor * 0.45), src.rgb * vec3(1.15, 1.05, 0.85), lamp);
              gl_FragColor = vec4(tint, alpha);
            }
          `
        });
        const rH = ep.h * 0.82;
        const rGeo = new THREE.PlaneGeometry(ep.w, rH);
        const rMesh = new THREE.Mesh(rGeo, rMat);
        rMesh.rotation.x = -Math.PI / 2;
        rMesh.position.set(ep.x, 0.025, ep.z + rH * 0.5);
        lakeGroup.add(rMesh);
        this._reflectionState.meshes.push(rMesh);
        this._reflectionState.uniforms.push(ru);
      }

      // Nano Banana wooden bridge spanning across the lake!
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      if (assets.bridge) {
        const bTex = this._loadB64Tex("prop_bridge", assets.bridge);
        const bMat = new THREE.MeshStandardMaterial({
          map: bTex, transparent: true, alphaTest: 0.25, roughness: 0.85, metalness: 0.04, side: THREE.DoubleSide
        });
        this._applyPropSnowShader(bMat, { texelY: 1.0 / 64.0, isBridge: true });
        if (typeof THREE.Vector2 !== "undefined") bMat.normalScale = new THREE.Vector2(1.2, 1.2);
        this._ensureSpriteNormalAndEmissive("bridge", assets.bridge, (nTex) => { bMat.normalMap = nTex; bMat.needsUpdate = true; });
        const bridgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.9, 2.75), bMat);
        bridgeMesh.rotation.x = -Math.PI / 2 + 0.14;
        bridgeMesh.position.set(cx, 0.15, cz);
        lakeGroup.add(bridgeMesh);
      }
    },



    setCameraFreeLook(free) {
      const canFree = !!this.northLakeActive;
      this.camFreeLook = canFree ? !!free : false;
      if (!this.camFreeLook) {
        this.camYaw = 0;
        this.camPitch = 0;
        this.camZoom = 1.0;
      }
      if (typeof document !== "undefined") {
        const bFree = document.getElementById("btnCamFreeLook");
        const bLock = document.getElementById("btnCamLock");
        if (bFree && bLock) {
          bFree.disabled = !canFree;
          if (!canFree) {
            bFree.title = "Vista 3D disponible solo en Lago Cristal";
            bFree.className = "px-2 py-0.5 rounded bg-slate-900 text-slate-500 border border-slate-700/60 font-semibold opacity-50 cursor-not-allowed transition-colors";
            bLock.className = "px-2 py-0.5 rounded bg-cyan-600 text-white border border-cyan-300/40 font-semibold transition-colors";
          } else if (this.camFreeLook) {
            bFree.title = "Arrastra sobre el mapa para girar la cámara 360°";
            bFree.className = "px-2 py-0.5 rounded bg-cyan-600 text-white border border-cyan-300/40 font-semibold transition-colors";
            bLock.className = "px-2 py-0.5 rounded bg-slate-800 hover:bg-cyan-700 text-cyan-200 border border-cyan-400/30 font-semibold transition-colors";
          } else {
            bFree.title = "Arrastra sobre el mapa para girar la cámara 360°";
            bFree.className = "px-2 py-0.5 rounded bg-slate-800 hover:bg-cyan-700 text-cyan-200 border border-cyan-400/30 font-semibold transition-colors";
            bLock.className = "px-2 py-0.5 rounded bg-cyan-600 text-white border border-cyan-300/40 font-semibold transition-colors";
          }
        }
      }
    },

    _ensureWeatherUniforms() {
      if (this._weatherUniforms) return this._weatherUniforms;
      const v2 = (x, z) => (typeof THREE !== "undefined" && THREE.Vector2) ? new THREE.Vector2(x, z) : { x, y: z };
      const v4 = (a, b, c, d) => (typeof THREE !== "undefined" && THREE.Vector4) ? new THREE.Vector4(a, b, c, d) : { x: a, y: b, z: c, w: d };
      this._weatherUniforms = {
        uWetness: { value: this.wetness || 0.0 },
        uSnowAmount: { value: this.snowAmount || 0.0 },
        uMistIntensity: { value: this.mistIntensity || 0.0 },
        uRainIntensity: { value: this.rainIntensity || 0.0 },
        uWeatherTime: { value: this._weatherTime || 0.0 },
        uNightFactor: { value: 0.0 },
        uSunsetFactor: { value: 0.0 },
        uLightning: { value: 0.0 },
        uSeed: { value: 42.0 },
        uHouseRect: { value: v4(-8.5, -0.3, -11.8, -2.6) },
        uLakeRect: { value: v4(7.4, 15.0, -9.5, -4.1) },
        uBridgeRect: { value: v4(7.05, 15.35, -7.92, -5.68) },
        uLamp0: { value: v2(-6.8, -4.5) },
        uLamp1: { value: v2(-1.0, -4.5) },
        uLamp2: { value: v2(5.6, -3.5) },
        uLamp3: { value: v2(15.6, -4.8) },
        uLamp4: { value: v2(-0.2, 6.8) }
      };
      return this._weatherUniforms;
    },

    // Homologous CPU/GPU hash & dual-frequency value noise (zero GPU->CPU readback)
    _wHash2(ix, iz, seed) {
      const s = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453123;
      return s - Math.floor(s);
    },

    _wValueNoise(x, z, seed) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = x - ix;
      const fz = z - iz;
      const ux = fx * fx * (3.0 - 2.0 * fx);
      const uz = fz * fz * (3.0 - 2.0 * fz);
      const a = this._wHash2(ix, iz, seed);
      const b = this._wHash2(ix + 1, iz, seed);
      const c = this._wHash2(ix, iz + 1, seed);
      const d = this._wHash2(ix + 1, iz + 1, seed);
      return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uz;
    },

    _puddleNoiseCPU(x, z, seed) {
      const s = seed || 42.0;
      return 0.72 * this._wValueNoise(x * 0.32, z * 0.32, s)
           + 0.28 * this._wValueNoise(x * 0.79, z * 0.79, s + 17.0);
    },

    _isUnderBuilding(x, z) {
      if (this.houseState && this.houseState.floor > 0) return true;
      if (!this.northLakeActive && x >= -8.5 && x <= -0.3 && z >= -11.8 && z <= -2.6) return true;
      return false;
    },

    _isOnBridgeDeck(x, z) {
      if (!this.northLakeActive && this._lakeBridgeBounds) {
        const b = this._lakeBridgeBounds;
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return true;
      }
      return false;
    },

    _isOnLakeWater(x, z) {
      if (!this.northLakeActive) {
        const lb = this._lakeBounds || { minX: 7.3, maxX: 14.1, minZ: -9.5, maxZ: -4.1 };
        return x >= lb.minX && x <= lb.maxX && z >= lb.minZ && z <= lb.maxZ && !this._isOnBridgeDeck(x, z);
      }
      return x >= -5.6 && x <= 6.2 && z >= -5.8 && z <= 2.8;
    },

    _puddleAmountCPU(x, z, wetness) {
      if (wetness <= 0.04) return 0.0;
      if (this._isUnderBuilding(x, z) || this._isOnBridgeDeck(x, z) || this._isOnLakeWater(x, z)) return 0.0;
      const level = 0.26 + (0.51 - 0.26) * Math.max(0.0, Math.min(1.0, wetness));
      const n = 1.0 - this._puddleNoiseCPU(x, z, 42.0);
      const t = Math.max(0.0, Math.min(1.0, (n - (1.0 - level - 0.06)) / 0.14));
      return t * t * (3.0 - 2.0 * t);
    },

    _canEmitRippleAt(x, z) {
      // 4 pre-emit probes: !IsUnderBuilding, floorZ == 0, !BridgeDeck, OnWaterOrActivePuddle
      if (this._isUnderBuilding(x, z)) return { ok: false, isLake: false };
      const floorZ = (this.houseState && this.houseState.floor) ? this.houseState.floor : 0;
      if (floorZ !== 0) return { ok: false, isLake: false };
      if (this._isOnBridgeDeck(x, z)) return { ok: false, isLake: false };
      const isLake = this._isOnLakeWater(x, z);
      if (isLake) return { ok: true, isLake: true };
      const pud = this._puddleAmountCPU(x, z, this.wetness);
      return { ok: pud > 0.12, isLake: false };
    },

    setWeather(mode, opts) {
      const m = ["clear", "mist", "rain", "storm", "snow"].includes(mode) ? mode : "clear";
      this.weatherMode = m;
      if (opts && opts.instant) {
        const targets = { clear: 0.0, mist: 0.26, rain: 0.78, storm: 1.0, snow: 0.0 };
        this.wetness = targets[m];
        this.snowAmount = m === "snow" ? 1.0 : 0.0;
        this.mistIntensity = m === "mist" ? 1.0 : 0.0;
        this.rainIntensity = (m === "storm" || m === "snow") ? 1.0 : (m === "rain" ? 0.72 : 0.0);
      }
      this._syncWeatherUI();
      return this.weatherMode;
    },

    getWeatherState() {
      let activeRipples = 0;
      if (Array.isArray(this._ripplePool)) {
        for (let i = 0; i < this._ripplePool.length; i++) if (this._ripplePool[i].active) activeRipples++;
      }
      return {
        mode: this.weatherMode,
        wetness: Math.round((this.wetness || 0) * 1000) / 1000,
        snowAmount: Math.round((this.snowAmount || 0) * 1000) / 1000,
        rainIntensity: Math.round((this.rainIntensity || 0) * 1000) / 1000,
        drawCalls: 2,
        rainStreaks: 360,
        rippleSlots: 72,
        activeRipples
      };
    },

    _syncWeatherUI() {
      if (typeof document === "undefined") return;
      const map = {
        clear: { btn: "btnWeatherClear", label: "Despejado", badge: "☀️ DESPEJADO", cls: "px-1.5 py-0.5 rounded text-[10px] bg-sky-500/20 text-sky-200 border border-sky-400/30" },
        mist:  { btn: "btnWeatherMist",  label: "Rocío",     badge: "🌫️ ROCÍO",     cls: "px-1.5 py-0.5 rounded text-[10px] bg-teal-500/20 text-teal-200 border border-teal-400/30" },
        rain:  { btn: "btnWeatherRain",  label: "Lluvia",    badge: "🌧️ LLUVIA",    cls: "px-1.5 py-0.5 rounded text-[10px] bg-blue-500/25 text-blue-200 border border-blue-400/40" },
        storm: { btn: "btnWeatherStorm", label: "Tormenta",  badge: "⛈️ TORMENTA",  cls: "px-1.5 py-0.5 rounded text-[10px] bg-indigo-500/30 text-indigo-200 border border-indigo-400/45" },
        snow:  { btn: "btnWeatherSnow",  label: "Nieve",     badge: "❄️ NIEVE",     cls: "px-1.5 py-0.5 rounded text-[10px] bg-slate-100/25 text-white border border-white/50" }
      };
      Object.keys(map).forEach((k) => {
        const el = document.getElementById(map[k].btn);
        if (!el) return;
        const active = this.weatherMode === k;
        el.className = active
          ? "px-1.5 py-0.5 rounded bg-cyan-600 text-white border border-cyan-300/60 font-semibold transition-colors cursor-pointer"
          : "px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 font-semibold transition-colors cursor-pointer";
      });
      const hb = document.getElementById("hudWeatherBadge");
      if (hb && map[this.weatherMode]) {
        hb.textContent = map[this.weatherMode].badge;
        hb.className = map[this.weatherMode].cls;
      }
      const hw = document.getElementById("hudWetnessVal");
      if (hw) {
        if (this.weatherMode === "snow" || (this.snowAmount || 0) > (this.wetness || 0)) {
          hw.textContent = `❄️ ${Math.round((this.snowAmount || 0) * 100)}%`;
        } else {
          hw.textContent = `💧 ${Math.round((this.wetness || 0) * 100)}%`;
        }
      }
    },

    _buildWeatherBatches(worldGroup) {
      if (typeof THREE === "undefined" || !worldGroup) return;
      if (this._rainBatch && this._rainBatch.parent) this._rainBatch.parent.remove(this._rainBatch);
      if (this._rippleBatch && this._rippleBatch.parent) this._rippleBatch.parent.remove(this._rippleBatch);

      // DrawCall #1: 360 slanted rain streaks in a single dynamic BufferGeometry (0 ParticleSystem, 0 per-frame alloc)
      const RAIN_COUNT = 360;
      const rPos = new Float32Array(RAIN_COUNT * 4 * 3);
      const rCol = new Float32Array(RAIN_COUNT * 4 * 4);
      const rIdx = new Uint16Array(RAIN_COUNT * 6);
      for (let i = 0; i < RAIN_COUNT; i++) {
        const b = i * 4, o = i * 6;
        rIdx[o] = b; rIdx[o + 1] = b + 1; rIdx[o + 2] = b + 2;
        rIdx[o + 3] = b; rIdx[o + 4] = b + 2; rIdx[o + 5] = b + 3;
      }
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
      rGeo.setAttribute("color", new THREE.BufferAttribute(rCol, 4));
      rGeo.setIndex(new THREE.BufferAttribute(rIdx, 1));
      const rMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const rainMesh = new THREE.Mesh(rGeo, rMat);
      rainMesh.frustumCulled = false;
      rainMesh.renderOrder = 30;
      rainMesh.visible = false;
      worldGroup.add(rainMesh);
      this._rainBatch = rainMesh;
      this._rainGeomData = { count: RAIN_COUNT, pos: rPos, col: rCol, geo: rGeo };

      // DrawCall #2: 72 double-ring ripples (EmitRippleRing + InnerEcho 0.58*r) in 1 ShaderMaterial batch
      const RIP_COUNT = 72;
      const pPos = new Float32Array(RIP_COUNT * 4 * 3);
      const pUv = new Float32Array(RIP_COUNT * 4 * 2);
      const pProg = new Float32Array(RIP_COUNT * 4);
      const pAlpha = new Float32Array(RIP_COUNT * 4);
      const pIdx = new Uint16Array(RIP_COUNT * 6);
      for (let i = 0; i < RIP_COUNT; i++) {
        const b = i * 4, o = i * 6;
        pIdx[o] = b; pIdx[o + 1] = b + 1; pIdx[o + 2] = b + 2;
        pIdx[o + 3] = b; pIdx[o + 4] = b + 2; pIdx[o + 5] = b + 3;
        const uo = i * 8;
        pUv[uo] = 0; pUv[uo + 1] = 0;
        pUv[uo + 2] = 1; pUv[uo + 3] = 0;
        pUv[uo + 4] = 1; pUv[uo + 5] = 1;
        pUv[uo + 6] = 0; pUv[uo + 7] = 1;
      }
      const ripGeo = new THREE.BufferGeometry();
      ripGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      ripGeo.setAttribute("uv", new THREE.BufferAttribute(pUv, 2));
      ripGeo.setAttribute("aProg", new THREE.BufferAttribute(pProg, 1));
      ripGeo.setAttribute("aAlpha", new THREE.BufferAttribute(pAlpha, 1));
      ripGeo.setIndex(new THREE.BufferAttribute(pIdx, 1));

      const ripMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
          attribute float aProg;
          attribute float aAlpha;
          varying vec2 vUv;
          varying float vProg;
          varying float vAlpha;
          void main() {
            vUv = uv;
            vProg = aProg;
            vAlpha = aAlpha;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          varying float vProg;
          varying float vAlpha;
          void main() {
            if (vAlpha <= 0.005) discard;
            vec2 p = vUv * 2.0 - 1.0;
            float d = length(p);
            float rOuter = mix(0.16, 0.92, vProg);
            float rInner = rOuter * 0.58;
            float w = 0.085;
            float ring1 = smoothstep(w, 0.0, abs(d - rOuter));
            float ring2 = smoothstep(w * 0.85, 0.0, abs(d - rInner)) * 0.65;
            float a = clamp(ring1 + ring2, 0.0, 1.0) * vAlpha;
            if (a < 0.02) discard;
            vec3 col = mix(vec3(0.76, 0.92, 0.99), vec3(0.95, 0.99, 1.0), ring1);
            gl_FragColor = vec4(col, a);
          }
        `
      });
      const ripMesh = new THREE.Mesh(ripGeo, ripMat);
      ripMesh.frustumCulled = false;
      ripMesh.renderOrder = 6;
      ripMesh.visible = false;
      worldGroup.add(ripMesh);
      this._rippleBatch = ripMesh;
      this._rippleGeomData = { count: RIP_COUNT, pos: pPos, prog: pProg, alpha: pAlpha, geo: ripGeo };
      this._ripplePool = Array.from({ length: RIP_COUNT }, () => ({
        active: false, x: 0, z: 0, age: 0, life: 0.72, maxR: 0.42, isLake: false
      }));

      // White Smoke / Mist Fog Batch (1 DrawCall: 16 drifting procedural-noise white fog wisps)
      if (this._mistBatch && this._mistBatch.parent) this._mistBatch.parent.remove(this._mistBatch);
      const MIST_COUNT = 16;
      const mPos = new Float32Array(MIST_COUNT * 4 * 3);
      const mUv = new Float32Array(MIST_COUNT * 4 * 2);
      const mSeed = new Float32Array(MIST_COUNT * 4);
      const mIdx = new Uint16Array(MIST_COUNT * 6);
      for (let i = 0; i < MIST_COUNT; i++) {
        const b = i * 4, o = i * 6;
        mIdx[o] = b; mIdx[o + 1] = b + 1; mIdx[o + 2] = b + 2;
        mIdx[o + 3] = b; mIdx[o + 4] = b + 2; mIdx[o + 5] = b + 3;
        const uo = i * 8;
        mUv[uo] = 0; mUv[uo + 1] = 0;
        mUv[uo + 2] = 1; mUv[uo + 3] = 0;
        mUv[uo + 4] = 1; mUv[uo + 5] = 1;
        mUv[uo + 6] = 0; mUv[uo + 7] = 1;
        const sd = this._wHash2(i, 9, 53.0);
        mSeed[b] = sd; mSeed[b + 1] = sd; mSeed[b + 2] = sd; mSeed[b + 3] = sd;
      }
      const mGeo = new THREE.BufferGeometry();
      mGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
      mGeo.setAttribute("uv", new THREE.BufferAttribute(mUv, 2));
      mGeo.setAttribute("aSeed", new THREE.BufferAttribute(mSeed, 1));
      mGeo.setIndex(new THREE.BufferAttribute(mIdx, 1));
      const wU = this._ensureWeatherUniforms();
      const mMat = new THREE.ShaderMaterial({
        uniforms: {
          uMistIntensity: wU.uMistIntensity,
          uWeatherTime: wU.uWeatherTime
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
          attribute float aSeed;
          varying vec2 vUv;
          varying float vSeed;
          void main() {
            vUv = uv;
            vSeed = aSeed;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uMistIntensity;
          uniform float uWeatherTime;
          varying vec2 vUv;
          varying float vSeed;
          float mHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float mNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mHash(i), mHash(i + vec2(1.0, 0.0)), u.x),
              mix(mHash(i + vec2(0.0, 1.0)), mHash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }
          void main() {
            if (uMistIntensity <= 0.005) discard;
            vec2 centered = vUv * 2.0 - 1.0;
            float radial = smoothstep(1.0, 0.12, length(centered));
            vec2 flow = vUv * 3.2 + vec2(uWeatherTime * (0.14 + vSeed * 0.08), -uWeatherTime * 0.04 + vSeed * 11.0);
            float n1 = mNoise(flow);
            float n2 = mNoise(flow * 2.15 + vec2(4.2, 1.7));
            float wisp = smoothstep(0.28, 0.82, 0.65 * n1 + 0.35 * n2);
            float alpha = radial * wisp * uMistIntensity * 0.38;
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(0.97, 0.99, 1.0, alpha);
          }
        `
      });
      const mistMesh = new THREE.Mesh(mGeo, mMat);
      mistMesh.frustumCulled = false;
      mistMesh.renderOrder = 25;
      mistMesh.visible = false;
      worldGroup.add(mistMesh);
      this._mistBatch = mistMesh;
      this._mistGeomData = { count: MIST_COUNT, pos: mPos, geo: mGeo };
    },

    // 5-stage (every 20%) pixel-art top-edge snow cap shader for world sprites
    _applyPropSnowShader(mat, opts) {
      if (!mat || mat._propSnowShaded) return mat;
      mat._propSnowShaded = true;
      const wU = this._ensureWeatherUniforms();
      const texelY = (opts && opts.texelY) ? opts.texelY : (1.0 / 64.0);
      const minV = (opts && opts.minV !== undefined) ? opts.minV : 0.22;
      const isBridge = !!(opts && opts.isBridge);
      const isGroundProp = !!(opts && opts.isGroundProp);

      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uSnowAmount = wU.uSnowAmount;
        shader.uniforms.uSnowTexelY = { value: texelY };
        shader.uniforms.uSnowMinV = { value: minV };
        shader.uniforms.uSnowBridge = { value: isBridge ? 1.0 : 0.0 };
        shader.uniforms.uSnowGround = { value: isGroundProp ? 1.0 : 0.0 };

        shader.vertexShader = "varying vec2 vSnowLocalUv;\n" + shader.vertexShader.replace(
          "#include <uv_vertex>",
          "#include <uv_vertex>\nvSnowLocalUv = uv;"
        );

        shader.fragmentShader = `
          uniform float uSnowAmount;
          uniform float uSnowTexelY;
          uniform float uSnowMinV;
          uniform float uSnowBridge;
          uniform float uSnowGround;
          varying vec2 vSnowLocalUv;
        ` + shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          #ifdef USE_MAP
          if (uSnowAmount >= 0.20 && diffuseColor.a > 0.35 && (uSnowBridge > 0.5 || vSnowLocalUv.y > uSnowMinV)) {
            // Discrete 20% steps: 0.2, 0.4, 0.6, 0.8, 1.0 -> 1 to 5 pixel layers on top edges
            float snowStep = floor(uSnowAmount * 5.0 + 0.001) / 5.0;
            float maxDepth = snowStep * 5.0;

            float topDist = 99.0;
            for (int k = 1; k <= 5; k++) {
              float fk = float(k);
              if (fk <= maxDepth + 0.01 && topDist > 90.0) {
                vec2 sampleUv = vUv + vec2(0.0, fk * uSnowTexelY);
                float aboveA = (sampleUv.y > 0.995) ? 0.0 : texture2D(map, sampleUv).a;
                if (aboveA < 0.35) {
                  topDist = fk;
                }
              }
            }

            vec2 pCell = floor(vSnowLocalUv * 48.0);
            float pHash = fract(sin(dot(pCell, vec2(12.9898, 78.233))) * 43758.5453);
            bool painted = false;
            if (topDist <= maxDepth + 0.01) {
              float effDepth = max(1.0, maxDepth - step(0.72, pHash));
              if (topDist <= effDepth) {
                float isBottomRim = step(effDepth - 0.5, topDist) * step(1.5, effDepth);
                vec3 snowCapCol = mix(vec3(1.0, 1.0, 1.0), vec3(0.84, 0.91, 0.99), isBottomRim * 0.85);
                diffuseColor.rgb = mix(diffuseColor.rgb, snowCapCol, 0.94);
                painted = true;
              }
            }
            // Ground-lying rocks, pebbles, fallen logs, and cliff ledges also gather snow on upper-facing surfaces
            if (!painted && uSnowGround > 0.5) {
              float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
              float patchNoise = fract(sin(dot(floor(vSnowLocalUv * 18.0), vec2(37.1, 91.7))) * 43758.5453);
              float upperMask = smoothstep(0.36, 0.68, vSnowLocalUv.y + (lum - 0.38) * 0.45);
              float cov = step(1.0 - snowStep * 0.82, upperMask * 0.72 + patchNoise * 0.36);
              if (cov > 0.5) {
                vec3 gSnowCol = mix(vec3(0.88, 0.93, 0.99), vec3(1.0, 1.0, 1.0), step(0.45, patchNoise));
                diffuseColor.rgb = mix(diffuseColor.rgb, gSnowCol, 0.90);
              }
            }
          }
          #endif`
        );
      };
      mat.customProgramCacheKey = () => `prop_snow_v2_${texelY}_${minV}_${isBridge ? 1 : 0}_${isGroundProp ? 1 : 0}`;
      mat.needsUpdate = true;
      return mat;
    },

    _updateWeatherSystem(dt, now, ctx) {
      const wU = this._ensureWeatherUniforms();
      this._weatherTime += dt;

      const isDist = !!(this._webgpu && this._webgpu.isDistortion);
      const inHouse = !!(this.houseState && this.houseState.floor > 0);
      const inBat = !!(this.battleState && this.battleState.active);
      const mode = isDist ? "clear" : (this.weatherMode || "clear");

      const rainTargetWet = mode === "storm" ? 1.0 : (mode === "rain" ? 0.78 : (mode === "mist" ? 0.26 : 0.0));
      const snowTarget = mode === "snow" ? 1.0 : 0.0;
      const rainTargetVis = (mode === "storm" || mode === "snow") ? 1.0 : (mode === "rain" ? 0.72 : 0.0);

      // SurfaceWetness.cs state machine: +0.045/s (~22s fill), -0.0133/s (~75s dry)
      const wetRate = rainTargetWet > this.wetness ? 0.045 : 0.0133;
      if (rainTargetWet > this.wetness) {
        this.wetness = Math.min(rainTargetWet, this.wetness + dt * wetRate);
      } else if (rainTargetWet < this.wetness) {
        this.wetness = Math.max(rainTargetWet, this.wetness - dt * wetRate);
      }

      // Snow accumulation (+0.055/s) & melt (-0.015/s clear, -0.06/s under rain/storm)
      const snowRate = snowTarget > this.snowAmount ? 0.055 : ((mode === "rain" || mode === "storm") ? 0.06 : 0.015);
      if (snowTarget > this.snowAmount) {
        this.snowAmount = Math.min(snowTarget, this.snowAmount + dt * snowRate);
      } else if (snowTarget < this.snowAmount) {
        this.snowAmount = Math.max(snowTarget, this.snowAmount - dt * snowRate);
      }

      const visRate = rainTargetVis > this.rainIntensity ? 1.4 : 1.1;
      if (rainTargetVis > this.rainIntensity) {
        this.rainIntensity = Math.min(rainTargetVis, this.rainIntensity + dt * visRate);
      } else {
        this.rainIntensity = Math.max(rainTargetVis, this.rainIntensity - dt * visRate);
      }

      // Storm lightning pulse
      if (mode === "storm" && !inHouse && !inBat) {
        this._nextLightningAt -= dt;
        if (this._nextLightningAt <= 0) {
          this._lightningFlash = 1.0;
          this._nextLightningAt = 3.4 + ((Math.sin(now * 0.013) * 0.5 + 0.5) * 4.8);
        }
      }
      this._lightningFlash = Math.max(0.0, this._lightningFlash - dt * 4.5);

      const mistTarget = mode === "mist" ? 1.0 : 0.0;
      const mistRate = mistTarget > this.mistIntensity ? 0.85 : 1.1;
      if (mistTarget > this.mistIntensity) {
        this.mistIntensity = Math.min(mistTarget, this.mistIntensity + dt * mistRate);
      } else if (mistTarget < this.mistIntensity) {
        this.mistIntensity = Math.max(mistTarget, this.mistIntensity - dt * mistRate);
      }

      wU.uWetness.value = this.wetness;
      wU.uSnowAmount.value = this.snowAmount;
      wU.uMistIntensity.value = this.mistIntensity;
      wU.uRainIntensity.value = this.rainIntensity;
      wU.uWeatherTime.value = this._weatherTime;
      wU.uLightning.value = this._lightningFlash;

      // Sync sky/fog atmosphere gently
      if (this._sceneRef && !isDist && !inHouse) {
        const sky = new THREE.Color(this._outsideSkyColor || 0x87ceeb);
        const stormTint = new THREE.Color(0x4a5b73);
        const mistTint = new THREE.Color(0xeef4f8);
        const snowTint = new THREE.Color(0xdbe6f0);
        const fMix = mode === "storm" ? 0.58 : (mode === "snow" ? 0.68 : (mode === "rain" ? 0.42 : (mode === "mist" ? 0.72 : 0.0)));
        if (fMix > 0.01) sky.lerp(mode === "snow" ? snowTint : (mode === "mist" ? mistTint : stormTint), fMix);
        if (this._lightningFlash > 0.02) sky.lerp(new THREE.Color(0xdbeafe), this._lightningFlash * 0.55);
        this._sceneRef.background = sky;
        if (this._sceneRef.fog) {
          this._sceneRef.fog.color.copy(sky);
          this._sceneRef.fog.density = mode === "mist" ? 0.022 : (mode === "storm" ? 0.015 : (mode === "snow" ? 0.013 : (mode === "rain" ? 0.012 : 0.007)));
        }
      }

      // Update White Smoke / Mist Fog Batch (1 DrawCall)
      if (this._mistBatch && this._mistGeomData) {
        const showMist = this.mistIntensity > 0.01 && !inHouse && !inBat && !isDist;
        this._mistBatch.visible = showMist;
        if (showMist && this.playerPos) {
          const { count, pos, geo } = this._mistGeomData;
          const px = this.playerPos.x;
          const pz = this.playerPos.z;
          const spanX = 32.0, spanZ = 24.0;
          for (let i = 0; i < count; i++) {
            const pOff = i * 12;
            const h1 = this._wHash2(i, 4, 13.0);
            const h2 = this._wHash2(i, 5, 29.0);
            const h3 = this._wHash2(i, 6, 47.0);
            const drift = this._weatherTime * (0.45 + h3 * 0.35);
            const rawX = (h1 - 0.5) * spanX + drift;
            const rawZ = (h2 - 0.5) * spanZ;
            const wx = px + ((((rawX) % spanX) + spanX * 1.5) % spanX - spanX * 0.5);
            const wz = pz + ((((rawZ) % spanZ) + spanZ * 1.5) % spanZ - spanZ * 0.5);
            const wy = 0.28 + h3 * 1.15;
            const hw = 4.2 + h1 * 2.4;
            const hd = 3.2 + h2 * 1.8;

            pos[pOff]     = wx - hw; pos[pOff + 1]  = wy; pos[pOff + 2]  = wz - hd;
            pos[pOff + 3] = wx + hw; pos[pOff + 4]  = wy; pos[pOff + 5]  = wz - hd;
            pos[pOff + 6] = wx + hw; pos[pOff + 7]  = wy + 0.55; pos[pOff + 8]  = wz + hd;
            pos[pOff + 9] = wx - hw; pos[pOff + 10] = wy + 0.55; pos[pOff + 11] = wz + hd;
          }
          geo.attributes.position.needsUpdate = true;
        }
      }

      // Update DrawCall #1: 360-streak RainBatch (Rain/Storm streaks OR pure white Snowflakes)
      if (this._rainBatch && this._rainGeomData) {
        const showRain = this.rainIntensity > 0.01 && !inHouse && !inBat && !isDist;
        this._rainBatch.visible = showRain;
        if (showRain && this.playerPos) {
          const { count, pos, col, geo } = this._rainGeomData;
          const isSnow = mode === "snow";
          const activeCount = Math.max(60, Math.round(count * Math.min(1.0, this.rainIntensity * 1.05)));
          const px = this.playerPos.x;
          const pz = this.playerPos.z;
          const spanX = 28.0, spanZ = 22.0, topY = 14.5;
          const fallSpeed = isSnow ? 2.6 : (mode === "storm" ? 21.0 : 15.5);
          const slantX = isSnow ? 0.0 : (mode === "storm" ? -0.34 : -0.18);
          const streakLen = isSnow ? 0.11 : (mode === "storm" ? 1.45 : 1.12);
          const halfW = isSnow ? 0.055 : 0.022;
          const aHead = (isSnow ? 0.96 : (mode === "storm" ? 0.72 : 0.56)) * this.rainIntensity;
          const aTail = isSnow ? aHead * 0.88 : aHead * 0.16;

          for (let i = 0; i < count; i++) {
            const pOff = i * 12;
            const cOff = i * 16;
            if (i >= activeCount) {
              for (let k = 0; k < 12; k++) pos[pOff + k] = 0;
              for (let k = 0; k < 16; k++) col[cOff + k] = 0;
              continue;
            }
            const h1 = this._wHash2(i, 1, 7.0);
            const h2 = this._wHash2(i, 2, 19.0);
            const h3 = this._wHash2(i, 3, 31.0);
            const speed = fallSpeed * (0.85 + h3 * 0.35);
            const cy = topY - (((this._weatherTime * speed + h3 * topY) % topY));
            const driftX = isSnow ? Math.sin(this._weatherTime * 1.6 + h1 * 12.56) * 0.65 : slantX * (topY - cy);
            const rawX = (h1 - 0.5) * spanX + driftX;
            const rawZ = (h2 - 0.5) * spanZ;
            const wx = px + ((((rawX) % spanX) + spanX * 1.5) % spanX - spanX * 0.5);
            const wz = pz + ((((rawZ) % spanZ) + spanZ * 1.5) % spanZ - spanZ * 0.5);
            const tx = wx - slantX * streakLen;
            const ty = cy + streakLen;

            pos[pOff]     = wx - halfW; pos[pOff + 1]  = cy; pos[pOff + 2]  = wz;
            pos[pOff + 3] = wx + halfW; pos[pOff + 4]  = cy; pos[pOff + 5]  = wz;
            pos[pOff + 6] = tx + halfW; pos[pOff + 7]  = ty; pos[pOff + 8]  = wz;
            pos[pOff + 9] = tx - halfW; pos[pOff + 10] = ty; pos[pOff + 11] = wz;

            if (isSnow) {
              // Pure white snow flakes
              col[cOff]     = 1.0;  col[cOff + 1]  = 1.0;  col[cOff + 2]  = 1.0;  col[cOff + 3]  = aHead;
              col[cOff + 4] = 1.0;  col[cOff + 5]  = 1.0;  col[cOff + 6]  = 1.0;  col[cOff + 7]  = aHead;
              col[cOff + 8] = 0.96; col[cOff + 9]  = 0.98; col[cOff + 10] = 1.0;  col[cOff + 11] = aTail;
              col[cOff + 12]= 0.96; col[cOff + 13] = 0.98; col[cOff + 14] = 1.0;  col[cOff + 15] = aTail;
            } else {
              col[cOff]     = 0.86; col[cOff + 1]  = 0.94; col[cOff + 2]  = 1.0;  col[cOff + 3]  = aHead;
              col[cOff + 4] = 0.86; col[cOff + 5]  = 0.94; col[cOff + 6]  = 1.0;  col[cOff + 7]  = aHead;
              col[cOff + 8] = 0.78; col[cOff + 9]  = 0.88; col[cOff + 10] = 0.98; col[cOff + 11] = aTail;
              col[cOff + 12]= 0.78; col[cOff + 13] = 0.88; col[cOff + 14] = 0.98; col[cOff + 15] = aTail;
            }
          }
          geo.attributes.position.needsUpdate = true;
          geo.attributes.color.needsUpdate = true;
        }
      }

      // Update DrawCall #2: 72 Double-Ring Ripples with 4 probes
      if (this._rippleBatch && this._rippleGeomData && Array.isArray(this._ripplePool)) {
        const showRipples = !inHouse && !inBat && !isDist && (this.rainIntensity > 0.05 || this.wetness > 0.18);
        const { count, pos, prog, alpha, geo } = this._rippleGeomData;
        const pool = this._ripplePool;
        let anyActive = false;

        if (showRipples && this.playerPos && this.rainIntensity > 0.05 && mode !== "snow") {
          const spawnAttempts = mode === "storm" ? 4 : 2;
          for (let a = 0; a < spawnAttempts; a++) {
            const slot = pool.find(s => !s.active);
            if (!slot) break;
            const rx = this.playerPos.x + (Math.random() - 0.5) * 24.0;
            const rz = this.playerPos.z + (Math.random() - 0.5) * 18.0;
            const probe = this._canEmitRippleAt(rx, rz);
            if (probe.ok) {
              slot.active = true;
              slot.x = rx;
              slot.z = rz;
              slot.age = 0.0;
              slot.life = 0.58 + Math.random() * 0.28;
              slot.maxR = probe.isLake ? (0.34 + Math.random() * 0.16) : (0.24 + Math.random() * 0.12);
              slot.isLake = probe.isLake;
            }
          }
        }

        for (let i = 0; i < count; i++) {
          const s = pool[i];
          const pOff = i * 12;
          const vOff = i * 4;
          if (!s.active || inHouse || inBat || isDist) {
            for (let k = 0; k < 4; k++) alpha[vOff + k] = 0.0;
            continue;
          }
          s.age += dt;
          if (s.age >= s.life) {
            s.active = false;
            for (let k = 0; k < 4; k++) alpha[vOff + k] = 0.0;
            continue;
          }
          anyActive = true;
          const t = s.age / s.life;
          const fade = (1.0 - t) * (s.isLake ? 0.65 : 0.78);
          const y = s.isLake ? 0.026 : 0.014;
          const r = s.maxR;
          pos[pOff]     = s.x - r; pos[pOff + 1]  = y; pos[pOff + 2]  = s.z - r;
          pos[pOff + 3] = s.x + r; pos[pOff + 4]  = y; pos[pOff + 5]  = s.z - r;
          pos[pOff + 6] = s.x + r; pos[pOff + 7]  = y; pos[pOff + 8]  = s.z + r;
          pos[pOff + 9] = s.x - r; pos[pOff + 10] = y; pos[pOff + 11] = s.z + r;
          for (let k = 0; k < 4; k++) {
            prog[vOff + k] = t;
            alpha[vOff + k] = fade;
          }
        }
        this._rippleBatch.visible = anyActive;
        if (anyActive) {
          geo.attributes.position.needsUpdate = true;
          geo.attributes.aProg.needsUpdate = true;
          geo.attributes.aAlpha.needsUpdate = true;
        }
      }

      const hw = typeof document !== "undefined" ? document.getElementById("hudWetnessVal") : null;
      if (hw) {
        if (mode === "snow" || (this.snowAmount || 0) > (this.wetness || 0)) {
          hw.textContent = `❄️ ${Math.round((this.snowAmount || 0) * 100)}%`;
        } else {
          hw.textContent = `💧 ${Math.round((this.wetness || 0) * 100)}%`;
        }
      }
    },

    _applyWetGroundShader(mat, opts) {
      if (!mat || mat._wetGroundShaded) return mat;
      mat._wetGroundShaded = true;
      const curved = !!(opts && opts.curved);
      if (!this._acUniforms) {
        this._acUniforms = { uPlayerZ: { value: 0 }, uAcCurve: { value: 0.011 } };
      }
      const acU = this._acUniforms;
      const wU = this._ensureWeatherUniforms();
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uAcPlayerZ = acU.uPlayerZ;
        shader.uniforms.uAcCurve = acU.uAcCurve;
        shader.uniforms.uWetness = wU.uWetness;
        shader.uniforms.uSnowAmount = wU.uSnowAmount;
        shader.uniforms.uWeatherTime = wU.uWeatherTime;
        shader.uniforms.uNightFactor = wU.uNightFactor;
        shader.uniforms.uSunsetFactor = wU.uSunsetFactor;
        shader.uniforms.uLightning = wU.uLightning;
        shader.uniforms.uSeed = wU.uSeed;
        shader.uniforms.uHouseRect = wU.uHouseRect;
        shader.uniforms.uLakeRect = wU.uLakeRect;
        shader.uniforms.uBridgeRect = wU.uBridgeRect;
        shader.uniforms.uLamp0 = wU.uLamp0;
        shader.uniforms.uLamp1 = wU.uLamp1;
        shader.uniforms.uLamp2 = wU.uLamp2;
        shader.uniforms.uLamp3 = wU.uLamp3;
        shader.uniforms.uLamp4 = wU.uLamp4;

        let vs = "varying vec3 vWetWorld;\n";
        if (curved) vs = "uniform float uAcPlayerZ;\nuniform float uAcCurve;\n" + vs;
        vs += shader.vertexShader;
        if (curved) {
          vs = vs.replace(
            "#include <project_vertex>",
            `vec4 acWorldPos = modelMatrix * vec4( transformed, 1.0 );
            vWetWorld = acWorldPos.xyz;
            float acDz = acWorldPos.z - uAcPlayerZ;
            acWorldPos.y -= uAcCurve * acDz * acDz;
            vec4 mvPosition = viewMatrix * acWorldPos;
            gl_Position = projectionMatrix * mvPosition;`
          );
        } else {
          vs = vs.replace(
            "#include <worldpos_vertex>",
            "#include <worldpos_vertex>\nvWetWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;"
          );
        }
        shader.vertexShader = vs;

        const wetHelpers = `
          varying vec3 vWetWorld;
          uniform float uWetness;
          uniform float uSnowAmount;
          uniform float uWeatherTime;
          uniform float uNightFactor;
          uniform float uSunsetFactor;
          uniform float uLightning;
          uniform float uSeed;
          uniform vec4 uHouseRect;
          uniform vec4 uLakeRect;
          uniform vec4 uBridgeRect;
          uniform vec2 uLamp0;
          uniform vec2 uLamp1;
          uniform vec2 uLamp2;
          uniform vec2 uLamp3;
          uniform vec2 uLamp4;

          float wHash2(vec2 p, float seed) {
            return fract(sin(dot(p, vec2(127.1, 311.7)) + seed * 74.7) * 43758.5453123);
          }
          float wValueNoise(vec2 p, float seed) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            float a = wHash2(i, seed);
            float b = wHash2(i + vec2(1.0, 0.0), seed);
            float c = wHash2(i + vec2(0.0, 1.0), seed);
            float d = wHash2(i + vec2(1.0, 1.0), seed);
            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
          }
          float puddleNoise(vec2 p, float seed) {
            return 0.72 * wValueNoise(p * 0.32, seed)
                 + 0.28 * wValueNoise(p * 0.79, seed + 17.0);
          }
        `;

        shader.fragmentShader = wetHelpers + shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          vec2 wp = vWetWorld.xz;
          float inHouse = step(uHouseRect.x, wp.x) * step(wp.x, uHouseRect.y) * step(uHouseRect.z, wp.y) * step(wp.y, uHouseRect.w);
          float inLake = step(uLakeRect.x, wp.x) * step(wp.x, uLakeRect.y) * step(uLakeRect.z, wp.y) * step(wp.y, uLakeRect.w);
          float inBridge = step(uBridgeRect.x, wp.x) * step(wp.x, uBridgeRect.y) * step(uBridgeRect.z, wp.y) * step(wp.y, uBridgeRect.w);
          float allowPuddle = 1.0 - clamp(inHouse + inLake + inBridge, 0.0, 1.0);

          if (uWetness > 0.005) {
            // Layer 1: Cool damp darkening
            vec3 damp = diffuseColor.rgb * mix(vec3(1.0), vec3(0.90, 0.87, 0.91), uWetness);

            // Layer 2: Homologous puddle noise
            float level = mix(0.26, 0.51, clamp(uWetness, 0.0, 1.0));
            float n = 1.0 - puddleNoise(wp, uSeed);
            float puddle = smoothstep(1.0 - level - 0.06, 1.0 - level + 0.08, n) * allowPuddle * smoothstep(0.04, 0.24, uWetness);

            // Layer 3: Rim highlight (0.12) + horizontal wave reflection + warm lamp glow
            float edge = clamp((0.12 - puddle) * 8.0, 0.0, 1.0) * step(0.005, puddle);
            vec2 qp = floor(wp * 16.0) / 16.0;
            float wave = floor(sin(qp.y * 13.0 + uWeatherTime * 2.2) * 0.7 + sin(qp.x * 6.0 - uWeatherTime * 1.4) * 0.45 + 0.5);
            vec3 skyRefl = mix(vec3(0.18, 0.34, 0.46), vec3(0.10, 0.16, 0.28), uNightFactor);
            skyRefl = mix(skyRefl, vec3(0.36, 0.30, 0.42), uSunsetFactor * 0.5);
            skyRefl += vec3(0.04, 0.06, 0.09) * max(0.0, wave);
            skyRefl += vec3(0.24, 0.30, 0.38) * uLightning;

            float lampAlpha = max(0.25, uNightFactor * 0.95 + uSunsetFactor * 0.55);
            float dL = min(min(length(wp - uLamp0), length(wp - uLamp1)), min(min(length(wp - uLamp2), length(wp - uLamp3)), length(wp - uLamp4)));
            float lampGlow = smoothstep(3.4, 0.35, dL) * lampAlpha;
            vec3 poolCol = mix(skyRefl, vec3(0.95, 0.72, 0.36) * 0.9, lampGlow * 0.72);

            diffuseColor.rgb = mix(damp, poolCol + edge * 0.08, puddle * 0.82);
          }

          if (uSnowAmount > 0.005) {
            float sn = puddleNoise(wp, uSeed + 33.0);
            float snowThreshold = mix(0.92, 0.04, clamp(uSnowAmount, 0.0, 1.0));
            float snowCov = smoothstep(snowThreshold - 0.14, snowThreshold + 0.10, sn) * allowPuddle;
            vec3 snowWhite = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 1.0, 1.0), smoothstep(0.35, 0.75, sn));
            diffuseColor.rgb = mix(diffuseColor.rgb, snowWhite, snowCov * 0.94);
          }`
        );
      };
      mat.customProgramCacheKey = () => curved ? "ac_wet_ground_v1" : "wet_ground_v1";
      mat.needsUpdate = true;
      return mat;
    },

    _applyAnimalCrossingCurve(mat) {
      return this._applyWetGroundShader(mat, { curved: true });
    },

    _applyLakeWaterShader(mat, maskTex) {
      if (!mat || mat._lakeWaterShaded) return mat;
      mat._lakeWaterShaded = true;
      if (!this._acUniforms) {
        this._acUniforms = { uPlayerZ: { value: 0 }, uAcCurve: { value: 0.011 } };
      }
      if (!this._northLakeWaterUniforms) {
        this._northLakeWaterUniforms = { uWaterTime: { value: 0 }, uLakeMask: { value: null }, uHasMask: { value: 0 } };
      }
      this._northLakeWaterUniforms.uLakeMask.value = maskTex || null;
      this._northLakeWaterUniforms.uHasMask.value = maskTex ? 1.0 : 0.0;
      const acU = this._acUniforms;
      const wU = this._northLakeWaterUniforms;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uAcPlayerZ = acU.uPlayerZ;
        shader.uniforms.uAcCurve = acU.uAcCurve;
        shader.uniforms.uWaterTime = wU.uWaterTime;
        shader.uniforms.uLakeMask = wU.uLakeMask;
        shader.uniforms.uHasMask = wU.uHasMask;
        shader.vertexShader =
          "uniform float uAcPlayerZ;\nuniform float uAcCurve;\nvarying vec2 vLakeUv;\n" +
          shader.vertexShader
            .replace(
              "#include <uv_vertex>",
              "#include <uv_vertex>\nvLakeUv = uv;"
            )
            .replace(
              "#include <project_vertex>",
              `vec4 acWorldPos = modelMatrix * vec4( transformed, 1.0 );
              float acDz = acWorldPos.z - uAcPlayerZ;
              acWorldPos.y -= uAcCurve * acDz * acDz;
              vec4 mvPosition = viewMatrix * acWorldPos;
              gl_Position = projectionMatrix * mvPosition;`
            );
        shader.fragmentShader =
          "uniform float uWaterTime;\nuniform sampler2D uLakeMask;\nuniform float uHasMask;\nvarying vec2 vLakeUv;\n" +
          shader.fragmentShader.replace(
            "#include <map_fragment>",
            `#include <map_fragment>
            float lwMask = (uHasMask > 0.5) ? texture2D(uLakeMask, vLakeUv).r : 1.0;
            if (lwMask < 0.02) discard;
            vec2 lwRes = vec2(360.0, 340.0);
            vec2 lwCell = floor(vLakeUv * lwRes);
            vec2 lwP = lwCell / lwRes;
            vec3 lwDeep = vec3(0.227, 0.490, 0.549);
            vec3 lwMid = vec3(0.294, 0.588, 0.651);
            vec3 lwShallow = vec3(0.408, 0.690, 0.671);
            vec3 lwFoam = vec3(0.840, 0.975, 0.985);
            vec3 lwCol = mix(lwShallow, lwMid, smoothstep(0.05, 0.34, lwP.y));
            lwCol = mix(lwCol, lwDeep, smoothstep(0.34, 0.56, lwP.y));
            float lwT = floor(uWaterTime * 12.0) / 12.0;
            float lwW1 = sin(lwP.x * 68.0 + lwT * 1.9 + cos(lwP.y * 46.0 - lwT * 1.4) * 1.6);
            float lwW2 = sin(lwP.x * 36.0 - lwT * 1.3 + sin(lwP.y * 58.0 + lwT * 1.7) * 1.8);
            float lwCaustic = (lwW1 + lwW2) * 0.5;
            if (lwCaustic < -0.45) lwCol *= 0.89;
            if (lwCaustic > 0.52) lwCol = mix(lwCol, lwShallow * 1.15, 0.52);
            if (lwCaustic > 0.83) lwCol = mix(lwCol, lwFoam, 0.70);

            float lwHash = fract(sin(dot(lwCell, vec2(127.1, 311.7))) * 43758.5453);
            float lwTwinkle = step(0.988, lwHash) * step(0.45, sin(lwT * 3.2 + lwHash * 62.83));
            lwCol = mix(lwCol, lwFoam, lwTwinkle * 0.80);
            diffuseColor.rgb = lwCol;
            diffuseColor.a = lwMask;`
          );
      };
      mat.customProgramCacheKey = () => "ac_lake_water_v2";
      mat.needsUpdate = true;
      return mat;
    },

    setPixel3DMode(on) {
      this.pixel3DMode = !!on;
      if (typeof document !== "undefined") {
        const b = document.getElementById("btnPixel3D");
        if (b) {
          b.className = this.pixel3DMode
            ? "px-1.5 py-0.5 rounded bg-emerald-600 text-white border border-emerald-300/40 font-semibold transition-colors"
            : "px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600 font-semibold transition-colors";
        }
      }
    },

    _applyBattleAAShader(mat) {
      if (!mat || mat.userData._hasBattleAAShader) return mat;
      mat.userData._hasBattleAAShader = true;
      mat.userData.uBattleAA = { value: 0.0 };
      mat.userData.uTexSize = { value: new THREE.Vector2(96, 96) };
      mat.extensions = Object.assign({}, mat.extensions || {}, { derivatives: true });
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uBattleAA = mat.userData.uBattleAA;
        shader.uniforms.uTexSize = mat.userData.uTexSize;
        shader.fragmentShader =
          "uniform float uBattleAA;\nuniform vec2 uTexSize;\n" +
          shader.fragmentShader.replace(
            "#include <map_fragment>",
            `#ifdef USE_MAP
              vec2 aaSampleUv = vUv;
              if (uBattleAA > 0.5 && uTexSize.x > 1.0 && uTexSize.y > 1.0) {
                vec2 uvTex = vUv * uTexSize;
                vec2 seam = floor(uvTex + 0.5);
                vec2 dudv = max(abs(dFdx(uvTex)) + abs(dFdy(uvTex)), vec2(0.0001));
                vec2 offset = clamp((uvTex - seam) / dudv, -0.5, 0.5);
                aaSampleUv = (seam + offset) / uTexSize;
              }
              vec4 texelColor = texture2D( map, aaSampleUv );
              texelColor = mapTexelToLinear( texelColor );
              diffuseColor *= texelColor;
            #endif`
          );
      };
      mat.customProgramCacheKey = () => "battle_pixel_aa_v1";
      mat.needsUpdate = true;
      return mat;
    },

    _syncBattleAAVisuals() {
      if (typeof THREE === "undefined") return;
      const inBattle = !!(this.battleState && this.battleState.active);
      const active = !!(this.battleAntiAliasMode && inBattle);
      const applyTo = (mesh, mat, origAlpha, origTilt) => {
        if (!mat) return;
        if (active) this._applyBattleAAShader(mat);
        const tex = mat.map;
        const wantFilter = active ? THREE.LinearFilter : THREE.NearestFilter;
        if (tex && (tex.magFilter !== wantFilter || tex.minFilter !== wantFilter)) {
          tex.magFilter = wantFilter;
          tex.minFilter = wantFilter;
          tex.needsUpdate = true;
        }
        if (mat.userData && mat.userData.uBattleAA) {
          mat.userData.uBattleAA.value = active ? 1.0 : 0.0;
          if (tex && tex.image && mat.userData.uTexSize) {
            const tw = tex.image.naturalWidth || tex.image.width || 96;
            const th = tex.image.naturalHeight || tex.image.height || 96;
            mat.userData.uTexSize.value.set(tw, th);
          }
        }
        const wantAlpha = active ? 0.06 : origAlpha;
        if (Math.abs(mat.alphaTest - wantAlpha) > 0.001) {
          mat.alphaTest = wantAlpha;
          mat.needsUpdate = true;
        }
        if (mesh && !inBattle) {
          mesh.rotation.x = origTilt;
        }
      };

      if (this.playerMesh) {
        applyTo(this.playerMesh, this.playerMesh.material, 0.42, -0.18);
      }
      if (inBattle && this.battleState) {
        const bs = this.battleState;
        if (bs.allyObj && bs.allyObj.mesh && bs.allyObj.mat) {
          applyTo(bs.allyObj.mesh, bs.allyObj.mat, 0.42, -0.28);
        }
        if (bs.enemyObj && bs.enemyObj.mesh && bs.enemyObj.mat) {
          applyTo(bs.enemyObj.mesh, bs.enemyObj.mat, 0.42, -0.28);
        }
      }
    },

    setLakeWaterBackground(source) {
      if (!this._northLakeWaterBg || !this._northLakeWaterBg.material || typeof THREE === "undefined") return false;
      const mat = this._northLakeWaterBg.material;
      const applyTex = (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        if ("encoding" in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
        tex.needsUpdate = true;
        mat.map = tex;
        mat.color.setHex(0xffffff);
        mat.needsUpdate = true;
        this._northLakeWaterBgTex = tex;
      };
      if (typeof source === "string" && typeof Image !== "undefined") {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const tex = new THREE.Texture(img);
          applyTex(tex);
        };
        img.src = source;
        return true;
      } else if (source && (source.tagName === "CANVAS" || source.tagName === "IMG" || (typeof HTMLCanvasElement !== "undefined" && source instanceof HTMLCanvasElement) || (typeof HTMLImageElement !== "undefined" && source instanceof HTMLImageElement))) {
        const tex = new THREE.Texture(source);
        applyTex(tex);
        return true;
      }
      return false;
    },

    setBattleAntiAlias(on) {
      this.battleAntiAliasMode = !!on;
      if (typeof document !== "undefined") {
        const b = document.getElementById("btnBattleAA");
        if (b) {
          b.className = this.battleAntiAliasMode
            ? "px-1.5 py-0.5 rounded bg-violet-600 text-white border border-violet-300/50 font-semibold transition-colors"
            : "px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600 font-semibold transition-colors";
        }
        const bo = document.getElementById("btnBattleAAOpt");
        if (bo) {
          bo.textContent = this.battleAntiAliasMode ? "✨ AA Batalla: ON" : "✨ AA Batalla: OFF";
          bo.className = this.battleAntiAliasMode
            ? "px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white border border-violet-300/50 text-xs font-bold cursor-pointer col-span-2"
            : "px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold cursor-pointer col-span-2";
        }
      }
      this._syncBattleAAVisuals();
    },

    _bindCameraDrag(domEl) {
      if (this._camDragBound || !domEl || typeof domEl.addEventListener !== "function") return;
      this._camDragBound = true;
      let dragging = false, lastX = 0, lastY = 0, activePid = null;
      domEl.addEventListener("pointerdown", (e) => {
        if (!this.camFreeLook || !this.northLakeActive || e.target !== domEl) return;
        if (this.joyVec && this.joyVec.active) return;
        dragging = true;
        activePid = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
      });
      if (typeof window !== "undefined") {
        window.addEventListener("pointermove", (e) => {
          if (!dragging || !this.camFreeLook || !this.northLakeActive || (activePid !== null && e.pointerId !== activePid)) return;
          if (this.joyVec && this.joyVec.active) { dragging = false; return; }
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          this.camYaw -= dx * 0.0085;
          this.camPitch = Math.max(-0.22, Math.min(0.36, this.camPitch + dy * 0.005));
        });
        window.addEventListener("pointerup", (e) => { if (activePid === null || e.pointerId === activePid) { dragging = false; activePid = null; } });
        window.addEventListener("pointercancel", () => { dragging = false; activePid = null; });
      }
      domEl.addEventListener("wheel", (e) => {
        if (!this.camFreeLook || !this.northLakeActive) return;
        this.camZoom = Math.max(0.72, Math.min(1.42, this.camZoom + (e.deltaY > 0 ? 0.06 : -0.06)));
      }, { passive: true });
    },

    _makePixel32Tex(kind) {
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      const key = `px32_${kind}`;
      if (this._texCache[key]) return this._texCache[key];
      const c = document.createElement("canvas");
      c.width = 32; c.height = 32;
      const ctx = c.getContext("2d");
      if (kind === "wood") {
        ctx.fillStyle = "#8b5a2b"; ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y += 8) {
          ctx.fillStyle = "#5c3818"; ctx.fillRect(0, y, 32, 1);
          ctx.fillStyle = "#a36d3b"; ctx.fillRect(0, y + 1, 32, 2);
        }
        ctx.fillStyle = "#4a2c11";
        ctx.fillRect(10, 0, 1, 16); ctx.fillRect(22, 16, 1, 16);
      } else if (kind === "hay") {
        ctx.fillStyle = "#eab308"; ctx.fillRect(0, 0, 32, 32);
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#ca8a04";
          ctx.fillRect((i * 7) % 28, (i * 11) % 30, 5, 2);
        }
      } else if (kind === "pine") {
        ctx.fillStyle = "#166534"; ctx.fillRect(0, 0, 32, 32);
        for (let i = 0; i < 48; i++) {
          ctx.fillStyle = i % 3 === 0 ? "#22c55e" : (i % 3 === 1 ? "#15803d" : "#14532d");
          ctx.fillRect((i * 7) % 28, (i * 11) % 28, 4, 4);
        }
        ctx.fillStyle = "#4ade80";
        for (let i = 0; i < 10; i++) ctx.fillRect((i * 9 + 3) % 29, (i * 5 + 2) % 29, 2, 2);
      } else if (kind === "bark") {
        ctx.fillStyle = "#5c3a21"; ctx.fillRect(0, 0, 32, 32);
        for (let x = 0; x < 32; x += 4) {
          ctx.fillStyle = x % 8 === 0 ? "#432818" : "#784b2a";
          ctx.fillRect(x, 0, 2, 32);
        }
        ctx.fillStyle = "#3b2314";
        ctx.fillRect(4, 8, 2, 6); ctx.fillRect(18, 18, 2, 8);
      } else if (kind === "roof") {
        ctx.fillStyle = "#b45309"; ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y += 8) {
          ctx.fillStyle = "#78350f"; ctx.fillRect(0, y, 32, 1);
          const off = (y / 8) % 2 === 0 ? 0 : 4;
          for (let x = off; x < 32; x += 8) {
            ctx.fillStyle = "#d97706"; ctx.fillRect(x + 1, y + 2, 6, 4);
            ctx.fillStyle = "#92400e"; ctx.fillRect(x, y + 1, 1, 7);
          }
        }
      } else if (kind === "wall") {
        ctx.fillStyle = "#fef3c7"; ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = "#fde68a";
        ctx.fillRect(2, 4, 8, 4); ctx.fillRect(18, 14, 10, 4); ctx.fillRect(6, 22, 8, 4);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(0, 0, 32, 3); ctx.fillRect(0, 29, 32, 3);
        ctx.fillRect(0, 0, 3, 32); ctx.fillRect(29, 0, 3, 32);
      } else if (kind === "stone") {
        ctx.fillStyle = "#6b7280"; ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y += 8) {
          ctx.fillStyle = "#374151"; ctx.fillRect(0, y, 32, 1);
          const off = (y / 8) % 2 === 0 ? 0 : 6;
          for (let x = off; x < 32; x += 12) {
            ctx.fillStyle = "#9ca3af"; ctx.fillRect(x + 1, y + 2, 9, 4);
            ctx.fillStyle = "#4b5563"; ctx.fillRect(x, y + 1, 1, 7);
          }
        }
      } else if (kind === "window") {
        ctx.fillStyle = "#78350f"; ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = "#fde047"; ctx.fillRect(3, 3, 12, 12); ctx.fillRect(17, 3, 12, 12);
        ctx.fillRect(3, 17, 12, 12); ctx.fillRect(17, 17, 12, 12);
        ctx.fillStyle = "#fef9c3"; ctx.fillRect(4, 4, 5, 5); ctx.fillRect(18, 4, 5, 5);
      } else if (kind === "door") {
        ctx.fillStyle = "#5c3818"; ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = "#8b5a2b"; ctx.fillRect(3, 2, 26, 28);
        ctx.fillStyle = "#4a2c11"; ctx.fillRect(15, 2, 2, 28);
        ctx.fillStyle = "#facc15"; ctx.fillRect(22, 15, 3, 3);
      } else {
        ctx.fillStyle = "#4b5563"; ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = "#374151"; ctx.fillRect(0, 6, 32, 3); ctx.fillRect(0, 22, 32, 3);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
      this._texCache[key] = tex;
      return tex;
    },

    _make3DSign(w, h) {
      if (typeof THREE === "undefined" || !THREE.BoxGeometry) return null;
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("wood"), roughness: 0.9, metalness: 0.04 });
      const barkMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("bark"), roughness: 0.94, metalness: 0.02 });
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, h * 0.72, 0.22), barkMat);
      post.position.set(0, h * 0.36, 0);
      g.add(post);
      const board = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, h * 0.42, 0.16), woodMat);
      board.position.set(0, h * 0.7, 0);
      g.add(board);
      return g;
    },

    _make3DBench(w, h) {
      if (typeof THREE === "undefined" || !THREE.BoxGeometry) return null;
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("wood"), roughness: 0.88, metalness: 0.04 });
      const ironMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("iron"), roughness: 0.7, metalness: 0.35 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.16, 0.65), woodMat);
      seat.position.set(0, 0.48, 0);
      g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.46, 0.14), woodMat);
      back.position.set(0, 0.78, -0.26);
      g.add(back);
      [-w * 0.36, w * 0.36].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.58), ironMat);
        leg.position.set(lx, 0.24, 0);
        g.add(leg);
      });
      return g;
    },

    _make3DLantern(w, h) {
      if (typeof THREE === "undefined" || !THREE.BoxGeometry) return null;
      const g = new THREE.Group();
      const ironMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("iron"), roughness: 0.65, metalness: 0.45 });
      const glowMat = new THREE.MeshStandardMaterial({
        map: this._makePixel32Tex("window"),
        emissive: new THREE.Color(0xffc966),
        emissiveIntensity: 0.85,
        roughness: 0.35
      });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.45), ironMat);
      base.position.set(0, 0.14, 0);
      g.add(base);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.18, h * 0.78, 0.18), ironMat);
      pole.position.set(0, h * 0.39, 0);
      g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.12), ironMat);
      arm.position.set(0.22, h * 0.78, 0);
      g.add(arm);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.36), glowMat);
      lamp.position.set(0.44, h * 0.66, 0);
      g.add(lamp);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.44), ironMat);
      cap.position.set(0.44, h * 0.76, 0);
      g.add(cap);
      return g;
    },

    _make3DWell(w, h) {
      if (typeof THREE === "undefined" || !THREE.BoxGeometry || !THREE.CylinderGeometry) return null;
      const g = new THREE.Group();
      const stoneMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("stone"), roughness: 0.94, metalness: 0.02 });
      const woodMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("wood"), roughness: 0.88, metalness: 0.04 });
      const roofMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("roof"), roughness: 0.84, metalness: 0.04 });
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.38, w * 0.4, 0.82, 10), stoneMat);
      rim.position.set(0, 0.41, 0);
      g.add(rim);
      [-w * 0.32, w * 0.32].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.16), woodMat);
        post.position.set(px, 1.15, 0);
        g.add(post);
      });
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.14, w * 0.72), roofMat);
      r1.position.set(-w * 0.2, 2.02, 0); r1.rotation.z = 0.55;
      g.add(r1);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.14, w * 0.72), roofMat);
      r2.position.set(w * 0.2, 2.02, 0); r2.rotation.z = -0.55;
      g.add(r2);
      return g;
    },

    _make3DChest(w, h) {
      if (typeof THREE === "undefined" || !THREE.BoxGeometry) return null;
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("wood"), roughness: 0.85, metalness: 0.06 });
      const ironMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("iron"), roughness: 0.6, metalness: 0.45 });
      const goldMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("hay"), roughness: 0.4, metalness: 0.6 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, h * 0.48, w * 0.56), woodMat);
      body.position.set(0, h * 0.24, 0);
      g.add(body);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, h * 0.24, w * 0.6), ironMat);
      lid.position.set(0, h * 0.54, 0);
      g.add(lid);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.1), goldMat);
      lock.position.set(0, h * 0.42, w * 0.3);
      g.add(lock);
      return g;
    },

    _make3DRock(w, h, withMoss = false) {
      if (typeof THREE === "undefined" || !THREE.BoxGeometry) return null;
      const g = new THREE.Group();
      const stoneMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("stone"), roughness: 0.95, metalness: 0.02 });
      const main = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.62, w * 0.66), stoneMat);
      main.position.set(0, h * 0.31, 0);
      main.rotation.y = 0.35;
      g.add(main);
      const side = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, h * 0.42, w * 0.46), stoneMat);
      side.position.set(w * 0.24, h * 0.21, w * 0.14);
      side.rotation.y = -0.45;
      g.add(side);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, h * 0.32, w * 0.42), stoneMat);
      top.position.set(-w * 0.06, h * 0.66, -w * 0.05);
      top.rotation.y = 0.2;
      g.add(top);
      if (withMoss) {
        const mossMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("pine"), roughness: 0.9, metalness: 0.0 });
        const moss = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, h * 0.16, w * 0.44), mossMat);
        moss.position.set(-w * 0.06, h * 0.84, -w * 0.05);
        g.add(moss);
      }
      return g;
    },

    _make3DBush(w, h) {
      if (typeof THREE === "undefined" || !THREE.BoxGeometry) return null;
      const g = new THREE.Group();
      const pineMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("pine"), roughness: 0.9, metalness: 0.0 });
      const flowerMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("hay"), roughness: 0.85, metalness: 0.0 });
      const blobs = [
        [0, h * 0.28, 0, w * 0.56, h * 0.48, w * 0.52],
        [-w * 0.24, h * 0.22, w * 0.1, w * 0.36, h * 0.36, w * 0.36],
        [w * 0.24, h * 0.22, -w * 0.08, w * 0.36, h * 0.36, w * 0.36],
        [0, h * 0.52, 0, w * 0.38, h * 0.32, w * 0.36]
      ];
      blobs.forEach(([bx, by, bz, bw, bh, bd], idx) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), pineMat);
        m.position.set(bx, by, bz);
        m.rotation.y = idx * 0.45;
        g.add(m);
      });
      [[-0.3, h * 0.46, 0.35], [0.28, h * 0.42, 0.3], [0.05, h * 0.66, -0.15]].forEach(([fx, fy, fz]) => {
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), flowerMat);
        fl.position.set(fx, fy, fz);
        g.add(fl);
      });
      return g;
    },

    _makeLakeMeadowTex() {
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      if (this._texCache["lake_meadow_rich"]) return this._texCache["lake_meadow_rich"];
      const c = document.createElement("canvas");
      c.width = 128; c.height = 128;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#4c943b"; ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 160; i++) {
        const x = (i * 29) % 124;
        const y = (i * 47) % 124;
        ctx.fillStyle = i % 3 === 0 ? "#3b7a2e" : (i % 3 === 1 ? "#63ad49" : "#2f6524");
        ctx.fillRect(x, y, 6 + (i % 5), 4 + (i % 4));
      }
      for (let i = 0; i < 90; i++) {
        const x = (i * 19 + 7) % 126;
        const y = (i * 37 + 11) % 126;
        ctx.fillStyle = i % 4 === 0 ? "#78be56" : (i % 4 === 1 ? "#8b6f47" : "#6b7280");
        ctx.fillRect(x, y, 3, 2);
      }
      for (let i = 0; i < 24; i++) {
        const x = (i * 41 + 13) % 124;
        const y = (i * 53 + 17) % 124;
        ctx.fillStyle = i % 2 === 0 ? "#fef08a" : "#ffffff";
        ctx.fillRect(x, y, 2, 2);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(14, 14);
      tex.needsUpdate = true;
      this._texCache["lake_meadow_rich"] = tex;
      return tex;
    },

    _make3DTree(w, h) {
      if (typeof THREE === "undefined" || !THREE.ConeGeometry || !THREE.CylinderGeometry) return null;
      const g = new THREE.Group();
      const barkMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("bark"), roughness: 0.94, metalness: 0.02 });
      const pineMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("pine"), roughness: 0.88, metalness: 0.02 });
      const trunkH = h * 0.36;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.08, w * 0.12, trunkH, 7), barkMat);
      trunk.position.set(0, trunkH * 0.5, 0);
      g.add(trunk);

      const tiers = [
        { r: w * 0.42, ch: h * 0.38, y: trunkH * 0.95 + h * 0.15 },
        { r: w * 0.34, ch: h * 0.34, y: trunkH * 0.95 + h * 0.34 },
        { r: w * 0.24, ch: h * 0.30, y: trunkH * 0.95 + h * 0.52 }
      ];
      for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.ch, 7), pineMat);
        cone.position.set(0, t.y, 0);
        g.add(cone);
      }
      return g;
    },

    _make3DFence(key, w, h) {
      if (typeof THREE === "undefined" || !THREE.BoxGeometry) return null;
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("wood"), roughness: 0.9, metalness: 0.04 });
      const postH = h * 0.92;
      if (key === "fence_turn") {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.26, postH, 0.26), woodMat);
        corner.position.set(0, postH * 0.5, 0);
        g.add(corner);
        const px = new THREE.Mesh(new THREE.BoxGeometry(0.22, postH * 0.92, 0.22), woodMat);
        px.position.set(w * 0.42, postH * 0.46, 0);
        g.add(px);
        const pz = new THREE.Mesh(new THREE.BoxGeometry(0.22, postH * 0.92, 0.22), woodMat);
        pz.position.set(0, postH * 0.46, w * 0.42);
        g.add(pz);
        [0.36, 0.7].forEach((ry) => {
          const rx = new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, 0.14, 0.1), woodMat);
          rx.position.set(w * 0.22, postH * ry, 0);
          g.add(rx);
          const rz = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, w * 0.46), woodMat);
          rz.position.set(0, postH * ry, w * 0.22);
          g.add(rz);
        });
      } else {
        [-w * 0.36, 0, w * 0.36].forEach((px) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, postH, 0.22), woodMat);
          post.position.set(px, postH * 0.5, 0);
          g.add(post);
        });
        [0.36, 0.72].forEach((ry) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.14, 0.1), woodMat);
          rail.position.set(0, postH * ry, 0);
          g.add(rail);
        });
      }
      return g;
    },

    _make3DBarrel(w, h) {
      if (typeof THREE === "undefined" || !THREE.CylinderGeometry) return null;
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("wood"), roughness: 0.88, metalness: 0.05 });
      const ironMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("iron"), roughness: 0.65, metalness: 0.4 });
      const r = Math.min(w, h) * 0.34;
      const bh = h * 0.72;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.84, bh, 10), woodMat);
      body.position.set(0, bh * 0.5, 0);
      g.add(body);
      [0.24, 0.76].forEach((hy) => {
        const hoop = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.09, 10), ironMat);
        hoop.position.set(0, bh * hy, 0);
        g.add(hoop);
      });
      return g;
    },

    _make3DHouseExterior(w, h) {
      const g = new THREE.Group();
      const stoneMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("stone"), roughness: 0.95, metalness: 0.02 });
      const wallMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("wall"), roughness: 0.88, metalness: 0.02 });
      const roofMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("roof"), roughness: 0.85, metalness: 0.04 });
      const doorMat = new THREE.MeshStandardMaterial({ map: this._makePixel32Tex("door"), roughness: 0.82, metalness: 0.05 });
      const winMat = new THREE.MeshStandardMaterial({
        map: this._makePixel32Tex("window"),
        emissive: new THREE.Color(0xffb84d),
        emissiveIntensity: 0.48,
        roughness: 0.45
      });

      const hw = w * 0.88;
      const hd = w * 0.74;
      const baseH = 0.52;
      const bodyH = h * 0.52;

      const base = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.3, baseH, hd + 0.3), stoneMat);
      base.position.set(0, baseH * 0.5, 0);
      g.add(base);

      const body = new THREE.Mesh(new THREE.BoxGeometry(hw, bodyH, hd), wallMat);
      body.position.set(0, baseH + bodyH * 0.5, 0);
      g.add(body);

      // Pitched terracotta roof
      const roofY = baseH + bodyH;
      const slopeW = hw * 0.58;
      const slopeTilt = 0.64;
      const leftRoof = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.28, hd + 0.75), roofMat);
      leftRoof.position.set(-hw * 0.24, roofY + 1.15, 0);
      leftRoof.rotation.z = slopeTilt;
      g.add(leftRoof);

      const rightRoof = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.28, hd + 0.75), roofMat);
      rightRoof.position.set(hw * 0.24, roofY + 1.15, 0);
      rightRoof.rotation.z = -slopeTilt;
      g.add(rightRoof);

      // Stepped gable fill under roof
      [0.45, 1.05, 1.55].forEach((gy, idx) => {
        const gw = hw * (0.72 - idx * 0.22);
        const gable = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.6, hd * 0.94), wallMat);
        gable.position.set(0, roofY + gy, 0);
        g.add(gable);
      });

      // Stone chimney
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.3, 0.9), stoneMat);
      chimney.position.set(hw * 0.28, roofY + 1.75, -hd * 0.22);
      g.add(chimney);

      // Front door & porch step
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.05, 0.16), doorMat);
      door.position.set(0, baseH + 1.02, hd * 0.5 + 0.06);
      g.add(door);
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.85), stoneMat);
      step.position.set(0, 0.11, hd * 0.5 + 0.45);
      g.add(step);

      // Glowing windows (front & sides)
      [
        [-hw * 0.28, baseH + bodyH * 0.36, hd * 0.5 + 0.05, 0],
        [hw * 0.28, baseH + bodyH * 0.36, hd * 0.5 + 0.05, 0],
        [-hw * 0.24, baseH + bodyH * 0.76, hd * 0.5 + 0.05, 0],
        [hw * 0.24, baseH + bodyH * 0.76, hd * 0.5 + 0.05, 0],
        [-hw * 0.5 - 0.05, baseH + bodyH * 0.52, 0, Math.PI / 2],
        [hw * 0.5 + 0.05, baseH + bodyH * 0.52, 0, Math.PI / 2]
      ].forEach(([wx, wy, wz, ry]) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.12), winMat);
        win.position.set(wx, wy, wz);
        win.rotation.y = ry;
        g.add(win);
      });

      return g;
    },

    _build3D25DProps(targetGroup) {
      if (!targetGroup || typeof THREE === "undefined" || !THREE.BoxGeometry) return;
      const woodTex = this._makePixel32Tex("wood");
      const hayTex = this._makePixel32Tex("hay");
      const ironTex = this._makePixel32Tex("iron");
      const boxPoly = (xMin, xMax, zMin, zMax) => [[xMin, zMin], [xMax, zMin], [xMax, zMax], [xMin, zMax]];

      // 3D Hay Cart (DrunkyFrogGames style) with 32x32 pixel textures
      const cart = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9, metalness: 0.05 });
      const hayMat = new THREE.MeshStandardMaterial({ map: hayTex, roughness: 0.95, metalness: 0.0 });
      const ironMat = new THREE.MeshStandardMaterial({ map: ironTex, roughness: 0.7, metalness: 0.35 });

      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 1.35), woodMat);
      bed.position.set(0, 0.58, 0);
      cart.add(bed);
      const hay = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.52, 1.15), hayMat);
      hay.position.set(0, 1.02, 0);
      cart.add(hay);
      if (THREE.CylinderGeometry) {
        [[-0.75, -0.72], [0.75, -0.72], [-0.75, 0.72], [0.75, 0.72]].forEach(([wx, wz]) => {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10), ironMat);
          wh.rotation.x = Math.PI / 2;
          wh.position.set(wx, 0.32, wz);
          cart.add(wh);
        });
      }
      cart.position.set(5.4, 0, 2.6);
      cart.rotation.y = -0.25;
      targetGroup.add(cart);
      this.polyColliders.push({ assetId: "carreta_3d", template: "PRISM", omegaMove: [boxPoly(4.1, 6.7, 1.7, 3.5)] });
      this.obstacles.push({ kind: "carreta_3d", x: 5.4, z: 2.6, r: 1.25 });

      // 3D Wooden Crates / Barrels with 32x32 pixel textures
      [[-6.2, -3.6], [6.4, -0.8]].forEach(([cx, cz], idx) => {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), woodMat);
        crate.position.set(cx, 0.48, cz);
        targetGroup.add(crate);
        this.polyColliders.push({ assetId: `caja_3d_${idx}`, template: "PRISM", omegaMove: [boxPoly(cx - 0.55, cx + 0.55, cz - 0.55, cz + 0.55)] });
        this.obstacles.push({ kind: `caja_3d_${idx}`, x: cx, z: cz, r: 0.65 });
      });
    },

    renderScene(renderer, scene, camera) {
      if (!renderer || !scene || !camera) return;
      this._bindCameraDrag(renderer.domElement);
      if (!this.pixel3DMode || typeof THREE === "undefined" || !THREE.WebGLRenderTarget || !THREE.DepthTexture) {
        renderer.render(scene, camera);
        return;
      }
      try {
        const dom = renderer.domElement;
        const w = Math.max(1, dom.clientWidth || dom.width || 640);
        const h = Math.max(1, dom.clientHeight || dom.height || 360);
        const targetH = 360;
        const targetW = Math.max(320, Math.round(targetH * (w / h)));

        if (!this._pixelRT || this._pixelRT.width !== targetW || this._pixelRT.height !== targetH) {
          if (this._pixelRT) this._pixelRT.dispose();
          const dtTex = new THREE.DepthTexture(targetW, targetH);
          this._pixelRT = new THREE.WebGLRenderTarget(targetW, targetH, {
            minFilter: THREE.NearestFilter,
            magFilter: THREE.NearestFilter,
            format: THREE.RGBAFormat,
            depthBuffer: true,
            depthTexture: dtTex
          });
        }
        if (!this._postScene) {
          this._postScene = new THREE.Scene();
          this._postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
          this._postMat = new THREE.ShaderMaterial({
            uniforms: {
              tDiffuse: { value: this._pixelRT.texture },
              tDepth: { value: this._pixelRT.depthTexture },
              uTexel: { value: new THREE.Vector2(1 / targetW, 1 / targetH) },
              uCamNear: { value: camera.near || 0.1 },
              uCamFar: { value: camera.far || 150 }
            },
            vertexShader: `
              varying vec2 vUv;
              void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
            `,
            fragmentShader: `
              uniform sampler2D tDiffuse;
              uniform sampler2D tDepth;
              uniform vec2 uTexel;
              uniform float uCamNear;
              uniform float uCamFar;
              varying vec2 vUv;
              float linDepth(vec2 uv) {
                float z = texture2D(tDepth, uv).x;
                return (2.0 * uCamNear) / (uCamFar + uCamNear - z * (uCamFar - uCamNear));
              }
              void main() {
                vec4 col = texture2D(tDiffuse, vUv);
                float d0 = linDepth(vUv);
                float dx = abs(linDepth(vUv + vec2(uTexel.x, 0.0)) - d0);
                float dy = abs(linDepth(vUv + vec2(0.0, uTexel.y)) - d0);
                float edge = step(0.018, max(dx, dy));
                // Manual de Apple + Hue Shifting: colored dark sel-out (blue-shifted) instead of flat black + crisp highlight sheen
                vec3 selOutCol = col.rgb * vec3(0.32, 0.36, 0.54);
                float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));
                vec3 polished = col.rgb + vec3(0.045, 0.038, 0.010) * smoothstep(0.74, 0.98, lum);
                gl_FragColor = vec4(mix(polished, selOutCol, edge * 0.62), col.a);
              }
            `,
            depthTest: false, depthWrite: false
          });
          const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this._postMat);
          this._postScene.add(quad);
        }
        this._postMat.uniforms.tDiffuse.value = this._pixelRT.texture;
        this._postMat.uniforms.tDepth.value = this._pixelRT.depthTexture;
        this._postMat.uniforms.uTexel.value.set(1 / targetW, 1 / targetH);
        this._postMat.uniforms.uCamNear.value = camera.near || 0.1;
        this._postMat.uniforms.uCamFar.value = camera.far || 150;

        const prevRT = renderer.getRenderTarget ? renderer.getRenderTarget() : null;
        renderer.setRenderTarget(this._pixelRT);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.setRenderTarget(prevRT);
        renderer.render(this._postScene, this._postCam);
      } catch (e) {
        this.pixel3DMode = false;
        renderer.render(scene, camera);
      }
    },

    _buildNorthLakeZone(worldGroup, pal) {
      if (!worldGroup) return;
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const boxPoly = (xMin, xMax, zMin, zMax) => [[xMin, zMin], [xMax, zMin], [xMax, zMax], [xMin, zMax]];

      // Save exterior colliders and build isolated colliders for Lago Cristal zone
      this._exteriorColliders = this.polyColliders.slice();
      this._exteriorObstacles = this.obstacles.slice();
      const zoneColliders = [];
      const zoneObstacles = [];

      const g = new THREE.Group();
      g.visible = false;
      worldGroup.add(g);
      this.northLakeGroup = g;

      // Ground meadow for Lago Cristal using Nano Banana seamless meadow texture
      let meadowTex = null;
      if (assets.lake_meadow_ground) {
        meadowTex = this._loadB64Tex("north_lake_meadow_ground", assets.lake_meadow_ground, true);
        if (meadowTex) {
          meadowTex.wrapS = THREE.RepeatWrapping;
          meadowTex.wrapT = THREE.RepeatWrapping;
          if (meadowTex.repeat) meadowTex.repeat.set(10, 10);
          meadowTex.needsUpdate = true;
        }
      }
      if (!meadowTex) meadowTex = this._makeLakeMeadowTex();
      const meadowMat = this._applyAnimalCrossingCurve(new THREE.MeshStandardMaterial({
          map: meadowTex || null,
          color: meadowTex ? 0xffffff : ((pal && pal.grass) ? pal.grass : 0x5aa844),
          roughness: 0.96, metalness: 0.0
        }));
      const meadow = new THREE.Mesh(
        new THREE.PlaneGeometry(70, 70, 36, 36),
        meadowMat
      );
      meadow.rotation.x = -Math.PI / 2;
      meadow.position.y = -0.01;
      meadow.receiveShadow = true;
      g.add(meadow);
      this._buildCircularDioramaStage(g, "northLake", this._getZoneCircleRadius("northLake"), { zoneColliders, zoneObstacles });



      // Organic blended dirt/sandstone path with mossy grass edges matching Lago Cristal's painted terrain
      let pathTex = null;
      if (typeof document !== "undefined" && typeof THREE !== "undefined") {
        const W = 128, H = 256;
        const pc = document.createElement("canvas");
        pc.width = W; pc.height = H;
        const pctx = pc.getContext("2d");
        pctx.clearRect(0, 0, W, H);

        // Deterministic pseudo-random helper
        const hash = (a, b) => {
          const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
          return n - Math.floor(n);
        };

        const imgData = pctx.createImageData(W, H);
        const d = imgData.data;
        for (let y = 0; y < H; y++) {
          const vNorm = y / (H - 1);
          // Organic gentle S-curve + natural width variation
          const centerX = W * 0.5 + Math.sin(vNorm * Math.PI * 2.2) * 5.5 + Math.cos(vNorm * Math.PI * 4.5) * 2.5;
          const halfW = 36 + Math.sin(vNorm * Math.PI * 3.1) * 4.5 + Math.cos(vNorm * Math.PI * 5.7) * 2.5;
          // Smooth fade at northern tip (near signpost/lake) and southern edge
          const endFade = Math.min(1, Math.min(y / 22, (H - 1 - y) / 14));
          for (let x = 0; x < W; x++) {
            const dx = Math.abs(x - centerX);
            const wobble = (hash(Math.floor(x / 3), Math.floor(y / 3)) - 0.5) * 7.5;
            const distNorm = (dx + wobble) / halfW;
            if (distNorm >= 1.18 || endFade <= 0.02) continue;

            let r, gC, b, a;
            const n1 = hash(Math.floor(x / 2), Math.floor(y / 2));
            const n2 = hash(x, y);

            if (distNorm < 0.82) {
              // Warm muted sandy dirt harmonized with Lago Cristal terrain
              r = 178 + Math.round((n1 - 0.5) * 22);
              gC = 160 + Math.round((n1 - 0.5) * 20);
              b = 114 + Math.round((n1 - 0.5) * 16);
              // Scattered organic pebbles & darker dirt patches
              if (n2 > 0.945) { r = 108; gC = 94; b = 66; }
              else if (n2 < 0.05) { r = 138; gC = 122; b = 84; }
              else if (n1 > 0.82) { r -= 14; gC -= 14; b -= 12; }
              a = Math.round(245 * endFade);
            } else if (distNorm < 1.02) {
              // Mossy grass & pebble transition rim
              const edgeT = (distNorm - 0.82) / 0.20;
              if (n1 > 0.35) {
                r = 88 + Math.round(n2 * 18);
                gC = 108 + Math.round(n2 * 22);
                b = 64 + Math.round(n2 * 12);
              } else {
                r = 122; gC = 109; b = 77;
              }
              a = Math.round((1 - edgeT * 0.55) * 230 * endFade);
            } else {
              // Soft outer grass tufts fading into meadow
              const outerT = (distNorm - 1.02) / 0.16;
              r = 78 + Math.round(n2 * 16);
              gC = 98 + Math.round(n2 * 18);
              b = 58 + Math.round(n2 * 10);
              a = Math.round(Math.max(0, 1 - outerT) * 145 * endFade);
            }
            const idx = (y * W + x) * 4;
            d[idx] = Math.max(0, Math.min(255, r));
            d[idx + 1] = Math.max(0, Math.min(255, gC));
            d[idx + 2] = Math.max(0, Math.min(255, b));
            d[idx + 3] = Math.max(0, Math.min(255, a));
          }
        }
        pctx.putImageData(imgData, 0, 0);

        pathTex = new THREE.CanvasTexture(pc);
        pathTex.magFilter = THREE.NearestFilter;
        pathTex.minFilter = THREE.LinearFilter;
        pathTex.wrapS = THREE.ClampToEdgeWrapping;
        pathTex.wrapT = THREE.ClampToEdgeWrapping;
        pathTex.needsUpdate = true;
      }
      const pathMat = this._applyAnimalCrossingCurve(new THREE.MeshStandardMaterial({
        map: pathTex || null,
        color: pathTex ? 0xffffff : 0xb2a072,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        roughness: 0.96,
        metalness: 0.0
      }));
      const pathMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 8.2, 8, 20), pathMat);
      pathMesh.rotation.x = -Math.PI / 2;
      pathMesh.position.set(0, 0.008, 7.9);
      g.add(pathMesh);

      // Helper to add prop + hitbox specifically to Lago Cristal zone
      const addZoneProp = (key, x, z, w, h, radius) => {
        const origPoly = this.polyColliders;
        const origObs = this.obstacles;
        this.polyColliders = zoneColliders;
        this.obstacles = zoneObstacles;
        this._addProp(g, key, x, z, w, h, { radius, tilt: key === "tree" ? -0.2 : 0, inNorthLake: true });
        this.polyColliders = origPoly;
        this.obstacles = origObs;
      };

      // Perimeter trees for Lago Cristal are now placed densely along the circular green rim in _buildCircularDioramaStage.

      // 1. Named Signpost ("Cartel: Lago Cristal")
      addZoneProp("sign", -2.4, 6.4, 1.55, 1.85, 0.65);
      this.northInteractables.push({
        id: "cartel_lago_norte",
        name: "Lago Cristal · Cascada Norte",
        desc: "Cartel: Lago Cristal — Cascada detrás del mini lago y río cristalino.",
        x: -2.4, z: 6.4, r: 2.1
      });

      // 2a. Shader GLSL de agua pixel-art enmascarado exactamente al recorte del lago y río (y=0.010)
      this._northLakeWaterBg = null;
      this._northLakeWaterBgTex = null;
      {
        const lakeMaskTex = assets.lake_water_mask ? this._loadB64Tex("north_lake_water_mask", assets.lake_water_mask, true) : null;
        if (lakeMaskTex) {
          lakeMaskTex.wrapS = THREE.ClampToEdgeWrapping;
          lakeMaskTex.wrapT = THREE.ClampToEdgeWrapping;
          lakeMaskTex.minFilter = THREE.LinearFilter;
          lakeMaskTex.magFilter = THREE.LinearFilter;
          lakeMaskTex.needsUpdate = true;
        }
        let waterBgMat = null;
        if (assets.lake_water_bg) {
          const waterBgTex = this._loadB64Tex("north_lake_water_bg", assets.lake_water_bg, true);
          if (waterBgTex) {
            waterBgTex.wrapS = THREE.RepeatWrapping;
            waterBgTex.wrapT = THREE.RepeatWrapping;
            if (waterBgTex.repeat) waterBgTex.repeat.set(3, 2.5);
            waterBgTex.needsUpdate = true;
          }
          waterBgMat = this._applyAnimalCrossingCurve(new THREE.MeshStandardMaterial({
            map: waterBgTex || null,
            alphaMap: lakeMaskTex || null,
            transparent: true,
            alphaTest: 0.02,
            depthWrite: false,
            color: 0xffffff,
            roughness: 0.28,
            metalness: 0.06,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1,
            side: THREE.DoubleSide
          }));
          this._northLakeWaterBgTex = waterBgTex;
        } else {
          waterBgMat = this._applyLakeWaterShader(new THREE.MeshStandardMaterial({
            color: 0xffffff,
            transparent: true,
            alphaTest: 0.02,
            depthWrite: false,
            roughness: 0.24,
            metalness: 0.08,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1,
            side: THREE.DoubleSide
          }), lakeMaskTex);
        }
        const waterBgMesh = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 15.0, 24, 24), waterBgMat);
        waterBgMesh.rotation.x = -Math.PI / 2;
        waterBgMesh.position.set(0.2, 0.010, -1.2);
        waterBgMesh.receiveShadow = true;
        waterBgMesh.renderOrder = 1;
        waterBgMesh.frustumCulled = false;
        g.add(waterBgMesh);
        this._northLakeWaterBg = waterBgMesh;
      }

      // 2b. Nano Banana Circular Mini Lake + River stream cutout overlay (transparent hole over the lake, feathered outer grass)
      if (assets.lake_waterfall_river) {
        const lwTex = this._loadB64Tex("north_lake_waterfall_river", assets.lake_waterfall_river, true);
        const lwMat = this._applyAnimalCrossingCurve(new THREE.MeshStandardMaterial({
          map: lwTex, transparent: true, alphaTest: 0.01, depthWrite: false, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide
        }));
        const lwMesh = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 15.0, 24, 24), lwMat);
        lwMesh.rotation.x = -Math.PI / 2;
        lwMesh.position.set(0.2, 0.025, -1.2);
        lwMesh.receiveShadow = true;
        lwMesh.renderOrder = 2;
        lwMesh.frustumCulled = false;
        g.add(lwMesh);
      }
      // Cordillera rocosa 2.5D expandida horizontalmente (reemplaza el peñasco anterior)
      if (assets.lake_cliff_ridge_wide) {
        const ridgeTex = this._loadB64Tex("north_lake_cliff_ridge_wide", assets.lake_cliff_ridge_wide, false);
        const ridgeMat = new THREE.MeshStandardMaterial({
          map: ridgeTex, transparent: true, alphaTest: 0.30, roughness: 0.90, metalness: 0.0, side: THREE.DoubleSide
        });
        this._applyPropSnowShader(ridgeMat, { texelY: 1.0 / 32.0, minV: 0.18, isGroundProp: true });
        const ridgeW = 21.5, ridgeH = 4.8;
        const rPivot = new THREE.Group();
        rPivot.position.set(0.32, 0, -2.45);
        rPivot.rotation.x = -Math.PI * 0.48;
        const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(ridgeW, ridgeH), ridgeMat);
        rMesh.rotation.x = -0.22;
        rMesh.position.set(0, ridgeH * 0.44, 0);
        rMesh.castShadow = true;
        rMesh.receiveShadow = true;
        rMesh.renderOrder = 6;
        rPivot.add(rMesh);
        g.add(rPivot);
        this.envProps.push({
          mesh: rMesh, popPivot: rPivot, baseY: 0, curPopRot: -Math.PI * 0.48,
          isPopped: false, mat: ridgeMat, x: 0.32, z: -2.45, w: ridgeW, h: ridgeH,
          inNorthLake: true, noFade: true
        });
      }

      // Cascada 2.5D retirada a petición del usuario; se conserva únicamente el lago
      this._northWaterfallLayers = [];
      this._northWaterfallMesh = null;
      this._northSplashMesh = null;
      this._northWaterfallAnim = null;

      // Rocks inside & along the circular mini lake shoreline
      const lakeRockSpecs = [
        [0, -2.4, -1.6, 1.65, 1.45, 0.65],
        [2,  2.5, -1.2, 1.75, 1.55, 0.68],
        [3,  2.2,  1.1, 1.70, 1.50, 0.65],
        [0, -3.4,  0.1, 1.50, 1.35, 0.55],
        [2,  3.4,  0.0, 1.50, 1.35, 0.55]
      ];
      lakeRockSpecs.forEach(([bIdx, rx, rz, rw, rh, rr], idx) => {
        const bKey = `boulder_wall_${bIdx}`;
        if (assets[bKey]) {
          const rTex = this._loadB64Tex(bKey, assets[bKey], false);
          const rMat = new THREE.MeshStandardMaterial({
            map: rTex, transparent: true, alphaTest: 0.30, roughness: 0.90, metalness: 0.0, side: THREE.DoubleSide
          });
          this._applyPropSnowShader(rMat, { texelY: 1.0 / 32.0, minV: 0.08, isGroundProp: true });
          const rPivot = new THREE.Group();
          rPivot.position.set(rx, 0, rz);
          rPivot.rotation.x = -Math.PI * 0.48;
          const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(rw, rh), rMat);
          rMesh.rotation.x = -0.22;
          rMesh.position.set(0, rh * 0.38, 0);
          rPivot.add(rMesh);
          g.add(rPivot);
          this._northWaterfallLayers.push(rMesh);
          this.envProps.push({ mesh: rMesh, popPivot: rPivot, baseY: 0, curPopRot: -Math.PI * 0.48, isPopped: false, mat: rMat, x: rx, z: rz, w: rw, h: rh, inNorthLake: true, noFade: true });
        }
        zoneColliders.push({
          assetId: `roca_lago_${idx}`,
          template: "PRISM",
          omegaMove: [boxPoly(rx - rr, rx + rr, rz - rr * 0.75, rz + rr * 0.75)]
        });
        zoneObstacles.push({ kind: `roca_lago_${idx}`, x: rx, z: rz, r: rr });
      });

      // 2b. Large piled-up Nano Banana boulders (rock, grassy rock, vine rock, stacked rocks) blocking the path behind!
      const boulderSpecs = [
        [0, -10.8, -8.8, 4.2, 3.8, 1.55],
        [2,  -7.8, -9.2, 4.4, 4.0, 1.60],
        [3,  -4.6, -8.6, 4.3, 4.0, 1.55],
        [1,  -2.2, -9.4, 4.0, 3.7, 1.50],
        [3,   2.4, -9.4, 4.1, 3.8, 1.50],
        [2,   5.0, -8.5, 4.4, 4.0, 1.60],
        [1,   8.2, -9.0, 4.2, 3.8, 1.55],
        [0,  11.0, -8.6, 4.2, 3.8, 1.55],
        [2,  -9.6, -6.4, 3.9, 3.6, 1.45],
        [1,  -6.6, -6.2, 3.8, 3.5, 1.40],
        [3,   6.8, -6.2, 3.9, 3.6, 1.45],
        [0,   9.8, -6.5, 4.0, 3.7, 1.45],
        [3, -11.4, -3.8, 3.8, 3.5, 1.40],
        [2,  11.4, -3.8, 3.8, 3.5, 1.40],
        [1,  -5.4, -5.6, 3.6, 3.3, 1.25],
        [2,  -7.6, -4.4, 3.5, 3.2, 1.20],
        [0,  -5.1, -4.1, 3.1, 2.9, 1.10],
        [3,  -8.8, -5.2, 3.4, 3.1, 1.15],
        [2,   5.6, -4.6, 3.4, 3.1, 1.15],
        [0,   7.4, -4.3, 3.2, 2.9, 1.10],
        [1,   5.1, -4.1, 3.0, 2.8, 1.05]
      ];
      boulderSpecs.forEach(([bIdx, bx, bz, bw, bh, br], idx) => {
        const bKey = `boulder_wall_${bIdx}`;
        const bB64 = assets[bKey];
        if (bB64) {
          const bTex = this._loadB64Tex(bKey, bB64, false);
          const bMat = new THREE.MeshStandardMaterial({
            map: bTex, transparent: true, alphaTest: 0.30, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
          });
          this._applyPropSnowShader(bMat, { texelY: 1.0 / 32.0, minV: 0.10, isGroundProp: true });
          const bPivot = new THREE.Group();
          bPivot.position.set(bx, 0, bz);
          bPivot.rotation.x = -Math.PI * 0.48;
          const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), bMat);
          bMesh.rotation.x = -0.22;
          bMesh.position.set(0, bh * 0.44, 0);
          bPivot.add(bMesh);
          g.add(bPivot);
          this._northWaterfallLayers.push(bMesh);
          this.envProps.push({ mesh: bMesh, popPivot: bPivot, baseY: 0, curPopRot: -Math.PI * 0.48, isPopped: false, mat: bMat, x: bx, z: bz, w: bw, h: bh, inNorthLake: true, noFade: true });
        }
        zoneColliders.push({
          assetId: `roca_bloqueo_${idx}`,
          template: "PRISM",
          omegaMove: [boxPoly(bx - br, bx + br, bz - br * 0.72, bz + br * 0.72)]
        });
        zoneObstacles.push({ kind: `roca_bloqueo_${idx}`, x: bx, z: bz, r: br });
      });

      // 2c. Nano Banana Small Pebbles & Fallen Wooden Logs in outer Lago Cristal meadow
      if (assets.small_pebbles) {
        const pebTex = this._loadB64Tex("north_small_pebbles", assets.small_pebbles, false);
        const pebMat = new THREE.MeshStandardMaterial({
          map: pebTex, transparent: true, alphaTest: 0.28, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
        });
        this._applyPropSnowShader(pebMat, { texelY: 1.0 / 28.0, minV: 0.05, isGroundProp: true });
        [
          [-6.2, 3.6, 1.35, 1.05, 0.42], [6.4, 3.2, 1.45, 1.15, 0.45],
          [-8.4, 6.2, 1.40, 1.10, 0.44], [8.2, 6.8, 1.50, 1.15, 0.46],
          [4.4, 8.6, 1.30, 1.00, 0.40], [-4.8, 8.8, 1.35, 1.05, 0.42],
          [-7.6, -1.2, 1.45, 1.12, 0.45], [7.8, -1.4, 1.45, 1.12, 0.45],
          [-2.15, 5.2, 0.95, 0.78, 0.25], [2.15, 5.6, 0.95, 0.78, 0.25],
          [-2.20, 8.4, 1.00, 0.80, 0.25], [2.20, 8.8, 1.00, 0.80, 0.25],
          [-10.2, 2.8, 1.35, 1.05, 0.42], [10.4, 3.4, 1.35, 1.05, 0.42],
          [-6.2, 10.2, 1.30, 1.00, 0.38], [6.2, 10.2, 1.30, 1.00, 0.38]
        ].forEach(([px, pz, pw, ph, pr], idx) => {
          const pPivot = new THREE.Group();
          pPivot.position.set(px, 0, pz);
          pPivot.rotation.x = -Math.PI * 0.48;
          const pm = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), pebMat);
          pm.rotation.x = -0.22;
          pm.position.set(0, ph * 0.36, 0);
          pPivot.add(pm);
          g.add(pPivot);
          this._northWaterfallLayers.push(pm);
          this.envProps.push({ mesh: pm, popPivot: pPivot, baseY: 0, curPopRot: -Math.PI * 0.48, isPopped: false, mat: pebMat, x: px, z: pz, w: pw, h: ph, inNorthLake: true, noFade: true });
          zoneColliders.push({
            assetId: `piedritas_lago_${idx}`,
            template: "PRISM",
            omegaMove: [boxPoly(px - pr, px + pr, pz - pr * 0.7, pz + pr * 0.7)]
          });
          zoneObstacles.push({ kind: `piedritas_lago_${idx}`, x: px, z: pz, r: pr });
        });
      }
      if (assets.fallen_log) {
        const logTex = this._loadB64Tex("north_fallen_log", assets.fallen_log, false);
        const logMat = new THREE.MeshStandardMaterial({
          map: logTex, transparent: true, alphaTest: 0.28, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
        });
        this._applyPropSnowShader(logMat, { texelY: 1.0 / 28.0, minV: 0.05, isGroundProp: true });
        [
          [-8.6, 1.6, 3.1, 1.75, 1.15, 0.65],
          [ 8.4, 1.8, 3.1, 1.75, 1.15, 0.65],
          [ 6.6, 7.6, 2.9, 1.65, 1.05, 0.60],
          [-7.0, 8.2, 2.9, 1.65, 1.05, 0.60]
        ].forEach(([lx, lz, lw, lh, rx, rz], idx) => {
          const lPivot = new THREE.Group();
          lPivot.position.set(lx, 0, lz);
          lPivot.rotation.x = -Math.PI * 0.48;
          const lm = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), logMat);
          lm.rotation.x = -0.22;
          lm.position.set(0, lh * 0.38, 0);
          lPivot.add(lm);
          g.add(lPivot);
          this._northWaterfallLayers.push(lm);
          this.envProps.push({ mesh: lm, popPivot: lPivot, baseY: 0, curPopRot: -Math.PI * 0.48, isPopped: false, mat: logMat, x: lx, z: lz, w: lw, h: lh, inNorthLake: true, noFade: true });
          zoneColliders.push({
            assetId: `tronco_caido_${idx}`,
            template: "PRISM",
            omegaMove: [boxPoly(lx - rx, lx + rx, lz - rz, lz + rz)]
          });
          zoneObstacles.push({ kind: `tronco_caido_${idx}`, x: lx, z: lz, r: Math.max(rx, rz) });
        });
      }

      // Hitbox: Circular Mini Lake + river outlet matching painted shoreline (x=[-4.0, 5.4], z=[-1.6, 4.6])
      const lakeCx = 0.70, lakeCz = 1.45, lakeRx = 4.65, lakeRz = 3.05;
      const lakePts = [];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        lakePts.push([lakeCx + Math.cos(a) * lakeRx, lakeCz + Math.sin(a) * lakeRz]);
      }
      zoneColliders.push({ assetId: "mini_lago_circular", template: "ELLIPSE", omegaMove: [lakePts] });
      zoneColliders.push({
        assetId: "mini_lago_rio",
        template: "PRISM",
        omegaMove: [boxPoly(-4.85, -2.05, 4.10, 5.85)]
      });
      zoneObstacles.push({ kind: "mini_lago_circular", x: lakeCx, z: lakeCz, r: 3.1 });
      zoneObstacles.push({ kind: "mini_lago_orilla_izq", x: -2.5, z: 1.3, r: 2.0 });
      zoneObstacles.push({ kind: "mini_lago_orilla_der", x:  3.6, z: 1.3, r: 2.0 });
      zoneObstacles.push({ kind: "mini_lago_rio", x: -3.4, z: 4.9, r: 1.35 });
      this.northInteractables.push({
        id: "mini_lago_circular",
        name: "Mini Lago Circular",
        desc: "Orilla del Mini Lago Circular — El agua refleja la cascada.",
        x: lakeCx, z: lakeCz, r: 5.85
      });

      // Hitbox: Invisible wall across entire northern rocky cliff & waterfall alcove (prevents walking onto cliff rocks)
      zoneColliders.push({
        assetId: "cascada_norte",
        template: "PRISM",
        omegaMove: [boxPoly(-12.8, 12.8, -9.8, -1.60)]
      });
      zoneObstacles.push({ kind: "cascada_norte", x: 0.35, z: -3.6, r: 2.8 });
      this.northInteractables.push({
        id: "cascada_norte",
        name: "Cascada Norte",
        desc: "Cascada Norte — El agua cae por la parte superior detrás del mini lago.",
        x: 0.35, z: -1.6, r: 2.4
      });

      // Hitbox: Winding bottom-left river exit segments matching painted river (z=2.6..6.4)
      zoneColliders.push({ assetId: "rio_norte_1", template: "PRISM", omegaMove: [boxPoly(-3.9, -1.3, 2.55, 4.35)] });
      zoneColliders.push({ assetId: "rio_norte_2", template: "PRISM", omegaMove: [boxPoly(-4.9, -2.2, 4.20, 6.45)] });
      zoneObstacles.push({ kind: "rio_norte_1", x: -2.6, z: 3.45, r: 1.2 });
      zoneObstacles.push({ kind: "rio_norte_2", x: -3.55, z: 5.30, r: 1.2 });

      // 3. Nano Banana Animated Clumped Tall Grass (6 frames: 0-2 idle breeze, 3-5 stepped-on parting)
      const grassAnimB64 = assets.clumped_tall_grass_anim || assets.clumped_tall_grass;
      if (grassAnimB64) {
        const baseGTex = this._loadB64Tex("north_clumped_tall_grass_anim", grassAnimB64, false);
        const isSheet = !!assets.clumped_tall_grass_anim;
        const tuftCoords = [
          [-4.8,  2.2], [-5.6,  0.2], [-5.5, -2.0], [-4.6, -4.2], [-5.2, -5.4],
          [ 4.6,  2.4], [ 5.5,  0.2], [ 5.6, -2.2], [ 4.7, -4.4], [ 5.3, -5.4],
          [-3.6,  4.0], [ 2.6,  4.0], [ 3.8,  3.2], [-4.2,  5.2], [ 3.2,  5.4],
          [-6.8,  1.6], [ 6.8,  1.2], [-6.6, -3.0], [ 6.6, -3.2], [-7.4, -0.8],
          [ 7.4, -0.6], [-7.8,  3.4], [ 7.6,  3.2], [-5.6,  4.6], [ 5.4,  4.6],
          [ 1.8,  5.6], [-1.2,  5.8], [-3.8,  6.8], [ 3.6,  6.8], [-6.4,  6.2],
          [ 6.2,  6.2], [-8.6,  1.2], [ 8.6,  1.0], [-8.4, -2.6], [ 8.4, -2.6],
          [-9.2,  4.8], [ 9.0,  4.6], [-4.4,  8.2], [ 4.2,  8.2], [-7.2,  8.0],
          [ 7.0,  8.0], [ 2.4,  2.2],
          [-2.25, 4.6], [ 2.25, 4.8], [-2.25, 6.8], [ 2.25, 7.0],
          [-2.25, 9.6], [ 2.25, 9.6], [-10.4, 0.6], [10.4, 0.6],
          [-10.2, 4.6], [10.2, 4.4], [-9.8, 7.8], [ 9.8, 7.8],
          [-3.4, 5.8], [-4.1, 6.4], [-3.2, 7.4], [ 3.4, 5.8], [ 4.1, 6.4], [ 3.2, 7.4],
          [-5.2, 7.2], [ 5.2, 7.2], [-4.8, 9.2], [ 4.8, 9.2]
        ];
        tuftCoords.forEach(([gx, gz], idx) => {
          const tTex = baseGTex.clone ? baseGTex.clone() : baseGTex;
          if (tTex && tTex !== baseGTex) {
            tTex.needsUpdate = true;
            if (baseGTex.image) tTex.image = baseGTex.image;
          }
          if (isSheet && tTex && tTex.repeat) {
            tTex.repeat.set(1 / 6, 1);
            tTex.offset.set(0, 0);
          }
          // Hue-shifted warm base tint per tuft variant (light/mid)
          const baseHueHex = idx % 3 === 0 ? 0xf4ffd1 : (idx % 3 === 1 ? 0xffffff : 0xe4f7c8);
          const gMat = new THREE.MeshStandardMaterial({
            map: tTex, color: baseHueHex, transparent: true, alphaTest: 0.32, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
          });
          // Root-anchored group (base at y=0, blades centered at y=0.64) so leaning/squashing never floats!
          const gMesh = new THREE.Group();
          const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.38), gMat);
          p1.position.y = 0.64;
          p1.rotation.y = 0.25;
          p1.rotation.y = 0;
          gMesh.add(p1);
          gMesh.position.set(gx, 0.0, gz);
          g.add(gMesh);
          this.northGrassTufts.push({
            id: `hierba_amontonada_${idx}`,
            x: gx, z: gz, radius: 0.95,
            mesh: gMesh, mat: gMat, baseColorHex: baseHueHex,
            tex: tTex, isSheet, lastFrame: -1, stepped: false, phase: idx * 0.75,
            curLeanZ: 0, curLeanX: 0, curScaleY: 1
          });
        });
      }

      this._northLakeColliders = zoneColliders;
      this._northLakeObstacles = zoneObstacles;
    },

    _getZoneCircleRadius(zoneKey) {
      const k = zoneKey || (this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior"));
      return (this._zoneRadii && this._zoneRadii[k]) || 15.8;
    },

    _clampToZoneCircle(x, z, margin = 0.55, zoneKey = null) {
      const k = zoneKey || (this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior"));
      const R = this._getZoneCircleRadius(k);
      const maxR = Math.max(2.0, R - margin);
      const r = Math.hypot(x, z);
      if (r <= maxR) return { x, z, clamped: false };
      // Allow narrow portal channel at North (Lago Cristal / exit) and South (Bosque Asuris / exit)
      const inNorthPortal = z < 0 && Math.abs(x - (k === "exterior" ? 2.0 : 0.0)) < 2.6;
      const inSouthPortal = z > 0 && Math.abs(x - (k === "exterior" ? 2.0 : 0.0)) < 2.6;
      if ((inNorthPortal || inSouthPortal) && r <= R + 0.35) {
        return { x, z, clamped: false };
      }
      const s = maxR / (r || 1);
      return { x: x * s, z: z * s, clamped: true };
    },

    _resetZonePapercraft(zoneKey) {
      if (!Array.isArray(this.envProps)) return;
      const flatRot = -Math.PI * 0.48;
      for (let i = 0; i < this.envProps.length; i++) {
        const ep = this.envProps[i];
        if (!ep || ep.isHouse || !ep.popPivot || ep.noPop || ep.isOuterBorder) continue;
        const epZone = ep.inNorthLake ? "northLake" : (ep.inSouthForest ? "southForest" : "exterior");
        if (zoneKey && epZone !== zoneKey) continue;
        ep.isPopped = false;
        ep.stayUp = false;
        ep.curPopRot = flatRot;
        ep.popPivot.rotation.x = flatRot;
        if (ep.shMesh && ep.shMesh.material) ep.shMesh.material.opacity = 0.18;
      }
    },

    _makeOuterEarthPixelTex(zoneKey) {
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      const W = 128, H = 128;
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      const hash = (a, b) => {
        const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return n - Math.floor(n);
      };
      const pal = zoneKey === "southForest"
        ? { base: "#1d291e", mid: "#283826", speck: "#3b4f34", dark: "#131b14" }
        : (zoneKey === "northLake"
          ? { base: "#3a5c68", mid: "#476e7a", speck: "#658c96", dark: "#2a4550" }
          : { base: "#8b6d4e", mid: "#9c7c5b", speck: "#b08e68", dark: "#72573c" });
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 4) {
        for (let x = 0; x < W; x += 4) {
          const h = hash(x * 0.7, y * 0.7);
          if (h > 0.76) { ctx.fillStyle = pal.speck; ctx.fillRect(x, y, 4, 4); }
          else if (h > 0.48) { ctx.fillStyle = pal.mid; ctx.fillRect(x, y, 4, 4); }
          else if (h < 0.16) { ctx.fillStyle = pal.dark; ctx.fillRect(x, y, 4, 4); }
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      if (tex.repeat) tex.repeat.set(16, 16);
      tex.needsUpdate = true;
      return tex;
    },

    _makeStickPropTex(kind, zoneKey) {
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      const c = document.createElement("canvas");
      c.width = 48; c.height = 48;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, 48, 48);
      if (kind === "cloud") {
        ctx.fillStyle = zoneKey === "southForest" ? "#64748b" : "#f8fafc";
        ctx.fillRect(10, 18, 28, 12);
        ctx.fillRect(14, 12, 18, 8);
        ctx.fillRect(6, 22, 36, 8);
        ctx.fillStyle = zoneKey === "southForest" ? "#475569" : "#cbd5e1";
        ctx.fillRect(8, 28, 32, 4);
      } else if (kind === "star") {
        ctx.fillStyle = zoneKey === "southForest" ? "#a3e635" : (zoneKey === "northLake" ? "#38bdf8" : "#fde047");
        ctx.fillRect(21, 6, 6, 30);
        ctx.fillRect(9, 17, 30, 6);
        ctx.fillRect(15, 11, 18, 18);
      } else {
        // Papercraft mini tree/mushroom outside circle
        ctx.fillStyle = zoneKey === "southForest" ? "#166534" : (zoneKey === "northLake" ? "#0d9488" : "#4d7c0f");
        ctx.fillRect(10, 8, 28, 22);
        ctx.fillRect(16, 4, 16, 6);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(21, 30, 6, 14);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.needsUpdate = true;
      return tex;
    },

    _makeCliffLayerPixelTex(zoneKey, layerIdx) {
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      const W = 128, H = 32;
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      const pals = {
        exterior: [
          { top: "#74b84a", body: "#a67c52", rock: "#8c6239", dark: "#634124" },
          { top: "#b6895b", body: "#946b43", rock: "#7a5432", dark: "#57391e" },
          { top: "#8c6540", body: "#735032", rock: "#5c3d24", dark: "#422a17" }
        ],
        southForest: [
          { top: "#3a6b35", body: "#524030", rock: "#686e60", dark: "#33261b" },
          { top: "#5c6655", body: "#454b40", rock: "#353b32", dark: "#222720" },
          { top: "#423325", body: "#33261c", rock: "#261c14", dark: "#18110c" }
        ],
        northLake: [
          { top: "#5c6c78", body: "#475560", rock: "#738591", dark: "#303b44" },
          { top: "#9c8262", body: "#7d6449", rock: "#634d36", dark: "#473524" },
          { top: "#4e6e46", body: "#5b4834", rock: "#433425", dark: "#2b2016" }
        ]
      };
      const p = (pals[zoneKey] || pals.exterior)[Math.min(2, Math.max(0, layerIdx || 0))];
      ctx.fillStyle = p.body;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = p.top;
      ctx.fillRect(0, 0, W, 6);
      for (let x = 0; x < W; x += 8) {
        const h = ((x * 17 + layerIdx * 31) % 5);
        ctx.fillStyle = p.rock;
        ctx.fillRect(x + 1, 7 + (h % 3), 6, 12);
        ctx.fillStyle = p.dark;
        ctx.fillRect(x, 20, 8, 12);
        ctx.fillRect(x + 7, 6, 1, 16);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      if (tex.repeat) tex.repeat.set(18, 1);
      tex.needsUpdate = true;
      return tex;
    },

    _buildCircularDioramaStage(parentGroup, zoneKey, radius, opts = {}) {
      if (!parentGroup || typeof THREE === "undefined") return null;
      const R = radius || 15.8;
      const earthTex = this._makeOuterEarthPixelTex(zoneKey);
      const col = zoneKey === "southForest"
        ? { rim: 0x2f5a2e, step1: 0x4b5c3e, step2: 0x555b50, step3: 0x3b2d21, outer: 0x1d291e }
        : (zoneKey === "northLake"
          ? { rim: 0x58707d, step1: 0x62737f, step2: 0x8f7657, step3: 0x4b6944, outer: 0x2f4b56 }
          : { rim: 0x74b84a, step1: 0xb6895b, step2: 0x997049, step3: 0x7a5636, outer: 0x6b5138 });

      const makeRing = (innerR, outerR, segs) => {
        if (typeof THREE.RingGeometry === "function") return new THREE.RingGeometry(innerR, outerR, segs);
        return new THREE.CircleGeometry(outerR, segs);
      };

      // 1. Playable circle crisp lip (flush with ground, never pops up)
      const rimMesh = new THREE.Mesh(
        makeRing(R - 0.18, R + 0.16, 64),
        new THREE.MeshBasicMaterial({ color: col.rim, side: THREE.DoubleSide })
      );
      rimMesh.rotation.x = -Math.PI / 2;
      rimMesh.position.y = 0.044;
      parentGroup.add(rimMesh);

      // 2. Three outward stepped cliff/terrace layers for a raised-ground plateau effect
      const stepDefs = [
        { rIn: R + 0.14, rOut: R + 1.05, topY: -0.32, riserH: 0.36, riserY: -0.14, topCol: col.step1 },
        { rIn: R + 1.02, rOut: R + 2.05, topY: -0.72, riserH: 0.40, riserY: -0.52, topCol: col.step2 },
        { rIn: R + 2.02, rOut: R + 3.25, topY: -1.16, riserH: 0.44, riserY: -0.94, topCol: col.step3 }
      ];
      if (!this._zoneCircleLayers) this._zoneCircleLayers = {};
      this._zoneCircleLayers[zoneKey] = [];
      stepDefs.forEach((st, li) => {
        const cliffTex = this._makeCliffLayerPixelTex(zoneKey, li);
        const riser = new THREE.Mesh(
          new THREE.CylinderGeometry(st.rIn, st.rIn + 0.06, st.riserH, 64, 1, true),
          new THREE.MeshStandardMaterial({
            map: cliffTex || null,
            color: cliffTex ? 0xffffff : st.topCol,
            roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide
          })
        );
        riser.position.y = st.riserY;
        parentGroup.add(riser);

        const terrace = new THREE.Mesh(
          makeRing(st.rIn, st.rOut, 64),
          new THREE.MeshStandardMaterial({
            color: st.topCol,
            roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide
          })
        );
        terrace.rotation.x = -Math.PI / 2;
        terrace.position.y = st.topY;
        parentGroup.add(terrace);
        this._zoneCircleLayers[zoneKey].push({ layer: li + 1, rIn: st.rIn, rOut: st.rOut, topY: st.topY });
      });

      // Base skirt dropping down from layer 3 to the lower outer earth floor
      const baseSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(R + 3.25, R + 3.35, 0.48, 64, 1, true),
        new THREE.MeshStandardMaterial({ color: col.step3, roughness: 0.96, side: THREE.DoubleSide })
      );
      baseSkirt.position.y = -1.40;
      parentGroup.add(baseSkirt);

      // 3. Static lower outer earth background below the 3 stepped layers (never lifts)
      const outerEarthMesh = new THREE.Mesh(
        makeRing(R + 3.18, R + 48.0, 64),
        new THREE.MeshStandardMaterial({
          map: earthTex || null,
          color: earthTex ? 0xffffff : col.outer,
          roughness: 0.98, metalness: 0.0
        })
      );
      outerEarthMesh.rotation.x = -Math.PI / 2;
      outerEarthMesh.position.y = -1.64;
      parentGroup.add(outerEarthMesh);

      // 4. Papercraft stick-props & clouds grounded on the lower outer earth (never lift)
      if (!Array.isArray(this._dioramaStickProps)) this._dioramaStickProps = [];
      const stickMat = new THREE.MeshBasicMaterial({ color: 0x785a3c });
      const stickKinds = ["cloud", "star", "tree"];
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + 0.18;
        const dist = R + 4.4 + (i % 3) * 2.4;
        const sx = Math.sin(ang) * dist;
        const sz = Math.cos(ang) * dist;
        const kind = stickKinds[i % stickKinds.length];
        const sGroup = new THREE.Group();
        const stickH = kind === "cloud" ? 2.8 : (kind === "star" ? 2.0 : 1.3);
        const stick = new THREE.Mesh(new THREE.BoxGeometry(0.08, stickH, 0.08), stickMat);
        stick.position.y = stickH * 0.5;
        sGroup.add(stick);
        const topTex = this._makeStickPropTex(kind, zoneKey);
        const topCard = new THREE.Mesh(
          new THREE.PlaneGeometry(kind === "cloud" ? 2.2 : 1.35, kind === "cloud" ? 1.4 : 1.35),
          new THREE.MeshBasicMaterial({ map: topTex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide })
        );
        topCard.position.y = stickH + 0.45;
        topCard.rotation.x = -0.22;
        sGroup.add(topCard);
        sGroup.position.set(sx, -1.62, sz);
        parentGroup.add(sGroup);
        this._dioramaStickProps.push({ group: sGroup, phase: i * 0.7, zone: zoneKey });
      }

      // 5. Dense perimeter tree ring around the green limit circle (noPop: true so the outer circle border never lifts)
      if (!this._zonePerimeterTrees) this._zonePerimeterTrees = {};
      this._zonePerimeterTrees[zoneKey] = [];
      if (opts.addPerimeterTrees !== false) {
        const treeCount = zoneKey === "northLake" ? 54 : 64;
        const baseTreeRadius = R - 0.32;
        const propOpts = zoneKey === "southForest"
          ? { inSouthForest: true, noPop: true, isOuterBorder: true, tilt: -0.2, zoneColliders: opts.zoneColliders, zoneObstacles: opts.zoneObstacles }
          : (zoneKey === "northLake"
            ? { inNorthLake: true, noPop: true, isOuterBorder: true, tilt: -0.2, zoneColliders: opts.zoneColliders, zoneObstacles: opts.zoneObstacles }
            : { noPop: true, isOuterBorder: true, tilt: -0.2 });
        const fAssets = global.PG1_FOREST_ASURIS_ASSETS || {};
        const tKind = (zoneKey === "southForest" && fAssets.forest_oak_tree) ? "forest_oak_tree" : "tree";
        const portalX = zoneKey === "exterior" ? 2.0 : 0.0;
        for (let ti = 0; ti < treeCount; ti++) {
          const ang = (ti / treeCount) * Math.PI * 2;
          const jitterR = ((ti % 3) - 1) * 0.10;
          const treeRadius = baseTreeRadius + jitterR;
          const tx = Math.sin(ang) * treeRadius;
          const tz = Math.cos(ang) * treeRadius;
          const isNorthPortal = (zoneKey === "exterior" || zoneKey === "southForest") && tz < -R * 0.65 && Math.abs(tx - portalX) < 2.9;
          const isSouthPortal = (zoneKey === "exterior" || zoneKey === "northLake") && tz > R * 0.65 && Math.abs(tx - portalX) < 2.9;
          if (isNorthPortal || isSouthPortal) continue;
          const scaleVar = 0.94 + (ti % 5) * 0.03;
          const tw = 3.55 * scaleVar;
          const th = 4.35 * scaleVar;
          const placed = this._addProp(parentGroup, tKind, tx, tz, tw, th, Object.assign({ radius: 0.95 }, propOpts));
          if (placed) {
            this._zonePerimeterTrees[zoneKey].push({ x: tx, z: tz, kind: tKind, r: treeRadius, w: tw, h: th });
          }
        }
      }
    },

    _startTelekinesisTransition(targetZone, state) {
      if (this._teleTrans && this._teleTrans.active) return;
      if (!this.worldGroupRef || !this.playerPos) return;
      const tGroup = new THREE.Group();
      const auraMat = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
      const ringMesh = new THREE.Mesh(
        typeof THREE.TorusGeometry === "function" ? new THREE.TorusGeometry(0.95, 0.07, 8, 24) : new THREE.CircleGeometry(0.95, 20),
        auraMat
      );
      ringMesh.rotation.x = Math.PI / 2;
      tGroup.add(ringMesh);

      // Psychic Pokémon guide (Mew #151 or Abra #63 from PG1_OVERWORLD_GEN1)
      const guideMat = new THREE.MeshBasicMaterial({ map: this._getPlaceholderTex(), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide });
      const guideMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), guideMat);
      guideMesh.position.set(1.1, 1.7, -0.3);
      guideMesh.rotation.x = -0.22;
      const owDict = global.PG1_OVERWORLD_GEN1 || {};
      const psyB64 = owDict["151"] || owDict["63"] || owDict["150"];
      if (psyB64 && typeof Image !== "undefined") {
        const pImg = new Image();
        pImg.onload = () => {
          const tex = new THREE.Texture(pImg);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.repeat.set(0.5, 0.25);
          tex.offset.set(0, 0.75);
          tex.needsUpdate = true;
          guideMat.map = tex;
          guideMat.needsUpdate = true;
        };
        pImg.src = `data:image/png;base64,${psyB64}`;
      }
      tGroup.add(guideMesh);
      this.worldGroupRef.add(tGroup);

      this._teleTrans = {
        active: true,
        targetZone,
        state,
        p: 0,
        dur: (this.debugConfig && this.debugConfig.telekinesisDur) || 1.40,
        swapped: false,
        group: tGroup,
        ringMesh,
        guideMesh,
        auraMat
      };
    },

    _setNorthLakeActive(active, state) {
      if (active && !this.northLakeGroup && this._pendingNorthLake) {
        const pnl = this._pendingNorthLake;
        this._pendingNorthLake = null;
        this._buildNorthLakeZone(pnl.worldGroup, pnl.pal);
      }
      if (this.northLakeActive === active) return;
      if (active) this.southForestActive = false;
      this.northLakeActive = active;
      this._zoneTransitionCd = 0.75;
      if (this.exteriorGroup) this.exteriorGroup.visible = !active && !this.southForestActive;
      if (this.northLakeGroup) this.northLakeGroup.visible = active;
      if (this.southForestGroup) this.southForestGroup.visible = false;
      this.polyColliders = active ? (this._northLakeColliders || []) : (this._exteriorColliders || []);
      this.obstacles = active ? (this._northLakeObstacles || []) : (this._exteriorObstacles || []);

      const nameEl = typeof document !== "undefined" ? document.getElementById("hudZoneName") : null;
      const descEl = typeof document !== "undefined" ? document.getElementById("hudZoneDesc") : null;
      if (active) {
        this._prevZoneName = nameEl ? nameEl.textContent : "Pueblo Paleta";
        if (nameEl) nameEl.textContent = "Lago Cristal";
        if (descEl) descEl.textContent = "Nueva Zona: Lago Cristal · Vista 3D desbloqueada · Camina al sur para volver";
        this.playerPos.set(0, 0, 9.6);
        this.playerDir = 2;
        this.setCameraFreeLook(this.camFreeLook);
      } else {
        if (nameEl && this._prevZoneName) nameEl.textContent = this._prevZoneName;
        if (descEl) descEl.textContent = "Santuario Pueblo Paleta · Tus Pokémon capturados pasean libres aquí · Camina al sur al Bosque Asuris";
        this.playerPos.set(0, 0, -12.8);
        this.playerDir = 0;
        this.setCameraFreeLook(false);
      this.setPixel3DMode(this.pixel3DMode);
      }
      this._resetZonePapercraft(active ? "northLake" : "exterior");
      if (this.companion && this.companion.pos) {
        this.companion.pos.set(this.playerPos.x - 1.1, 0, this.playerPos.z + (active ? 0.9 : -0.9));
      }
    },

    _makeSouthForestGroundTex() {
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      const W = 256, H = 256;
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      const hash = (a, b) => {
        const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return n - Math.floor(n);
      };

      // Rich nutritious forest humus & mossy base
      ctx.fillStyle = "#264d27";
      ctx.fillRect(0, 0, W, H);

      for (let y = 0; y < H; y += 2) {
        for (let x = 0; x < W; x += 2) {
          const n = hash(x * 0.5, y * 0.5);
          const n2 = hash(Math.floor(x / 8), Math.floor(y / 8));
          if (n2 > 0.72 && n > 0.35) {
            ctx.fillStyle = n > 0.72 ? "#467f3e" : "#356833";
            ctx.fillRect(x, y, 2, 2);
          } else if (n2 < 0.24) {
            ctx.fillStyle = n < 0.45 ? "#1b381d" : "#2e4625";
            ctx.fillRect(x, y, 2, 2);
          } else if (n > 0.86) {
            ctx.fillStyle = "#569148";
            ctx.fillRect(x, y, 2, 2);
          }
        }
      }

      // Organic exposed roots & dark soil mottling
      for (let i = 0; i < 42; i++) {
        const rx = Math.floor(hash(i, 11) * W);
        const ry = Math.floor(hash(i, 23) * H);
        ctx.fillStyle = i % 3 === 0 ? "#4e3924" : "#3d2c1c";
        ctx.fillRect(rx, ry, 6 + (i % 5), 2);
        ctx.fillRect(rx + 2, ry + 2, 4, 2);
      }

      // Lush ferns, clovers, fallen leaves & tiny wildflowers
      for (let i = 0; i < 160; i++) {
        const fx = Math.floor(hash(i, 37) * (W - 6));
        const fy = Math.floor(hash(i, 53) * (H - 6));
        const kind = i % 6;
        if (kind === 0 || kind === 1) {
          // Small fern / clover tuft
          ctx.fillStyle = "#62a84b";
          ctx.fillRect(fx, fy, 2, 2);
          ctx.fillRect(fx - 2, fy + 2, 2, 2);
          ctx.fillRect(fx + 2, fy + 2, 2, 2);
          ctx.fillStyle = "#84cc5c";
          ctx.fillRect(fx, fy - 1, 2, 1);
        } else if (kind === 2) {
          // Fallen golden / amber forest leaves
          ctx.fillStyle = i % 12 === 2 ? "#d99b38" : "#b86b2c";
          ctx.fillRect(fx, fy, 3, 2);
          ctx.fillStyle = "#8c4a1d";
          ctx.fillRect(fx + 2, fy + 1, 2, 1);
        } else if (kind === 3) {
          // Wildflowers (bluebell, buttercup, berry)
          ctx.fillStyle = "#2d5a27";
          ctx.fillRect(fx, fy + 1, 3, 2);
          ctx.fillStyle = i % 9 === 3 ? "#fde047" : (i % 9 === 6 ? "#60a5fa" : "#f87171");
          ctx.fillRect(fx + 1, fy, 2, 2);
        } else {
          // Pebbles & rich compost flecks
          ctx.fillStyle = kind === 4 ? "#6b7265" : "#4b3824";
          ctx.fillRect(fx, fy, 2, 2);
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      if (tex.repeat) tex.repeat.set(9, 9);
      tex.needsUpdate = true;
      return tex;
    },

    _makeSoftShadowTex() {
      if (this._softShadowTex) return this._softShadowTex;
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      const c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      const ctx = c.getContext("2d");
      if (ctx && typeof ctx.createRadialGradient === "function") {
        const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
        grad.addColorStop(0.0, "rgba(4, 10, 6, 0.72)");
        grad.addColorStop(0.45, "rgba(4, 10, 6, 0.34)");
        grad.addColorStop(0.80, "rgba(4, 10, 6, 0.10)");
        grad.addColorStop(1.0, "rgba(4, 10, 6, 0.0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      this._softShadowTex = tex;
      return tex;
    },

    _computeForestLightTint(x, z) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return { r: 0.74, g: 0.79, b: 0.84, shade: 0.84, warm: 0 };
      let shade = 0.84;
      // Deeper canopy shade under Arch Trees
      if (Array.isArray(this._southForestArches)) {
        for (let i = 0; i < this._southForestArches.length; i++) {
          const a = this._southForestArches[i];
          const dx = Math.abs(x - a.x);
          const dz = Math.abs(z - a.z);
          if (dx < 2.8 && dz < 2.1) {
            const f = (1.0 - dx / 2.8) * (1.0 - dz / 2.1);
            shade = Math.min(shade, 0.84 - f * 0.36);
          }
        }
      }
      // Canopy shade near Oak Trees
      if (Array.isArray(this.envProps)) {
        for (let i = 0; i < this.envProps.length; i++) {
          const ep = this.envProps[i];
          if (ep && ep.inSouthForest && ep.w >= 4.5 && ep.w <= 6.0) {
            const d = Math.hypot(x - ep.x, z - ep.z);
            if (d < 3.0) shade = Math.min(shade, 0.56 + (d / 3.0) * 0.28);
          }
        }
      }
      // Warm amber glow near forest lanterns
      let warm = 0.0;
      if (Array.isArray(this._southForestLanterns)) {
        for (let i = 0; i < this._southForestLanterns.length; i++) {
          const l = this._southForestLanterns[i];
          const dL = Math.hypot(x - l.x, z - l.z);
          if (dL < 5.6) warm = Math.max(warm, (1.0 - dL / 5.6) * 0.65);
        }
      }
      return {
        r: Math.min(1.0, shade * 0.88 + warm * 0.44),
        g: Math.min(1.0, shade * 0.94 + warm * 0.30),
        b: Math.min(1.0, shade * 1.00 + warm * 0.06),
        shade,
        warm
      };
    },

    _buildSouthForestZone(worldGroup, pal, ctx) {
      if (!worldGroup) return;
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const fAssets = global.PG1_FOREST_ASURIS_ASSETS || {};
      const grassPatches = (ctx && Array.isArray(ctx.grassPatches)) ? ctx.grassPatches : (this._lastGrassPatches || []);
      if (!this._exteriorColliders) this._exteriorColliders = this.polyColliders.slice();
      if (!this._exteriorObstacles) this._exteriorObstacles = this.obstacles.slice();

      const zoneColliders = [];
      const zoneObstacles = [];
      const boxPoly = (xMin, xMax, zMin, zMax) => [[xMin, zMin], [xMax, zMin], [xMax, zMax], [xMin, zMax]];
      const g = new THREE.Group();
      g.visible = false;
      worldGroup.add(g);
      this.southForestGroup = g;
      this._southForestMotes = [];
      this._southForestArches = [];
      this._southForestLanterns = [];
      this._archCamBlend = 0;

      // 1. Dark canopy-shaded forest floor base
      const forestTex = this._makeSouthForestGroundTex();
      const forestFloorMat = new THREE.MeshStandardMaterial({
        map: forestTex || null,
        color: 0x3b5241,
        roughness: 0.96, metalness: 0.0
      });
      this._applyWetGroundShader(forestFloorMat, { curved: false });
      const forestFloor = new THREE.Mesh(new THREE.PlaneGeometry(66, 66, 24, 24), forestFloorMat);
      forestFloor.rotation.x = -Math.PI / 2;
      forestFloor.position.y = -0.01;
      forestFloor.receiveShadow = true;
      g.add(forestFloor);
      this._buildCircularDioramaStage(g, "southForest", this._getZoneCircleRadius("southForest"), { zoneColliders, zoneObstacles });

      // 2. Uploaded branching forest paths image mapped as main ground map
      if (fAssets.forest_ground_paths) {
        const gPathTex = this._loadB64Tex("forest_asuris_ground_paths", fAssets.forest_ground_paths, false);
        const gPathMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(34.0, 30.0),
          new THREE.MeshStandardMaterial({
            map: gPathTex,
            color: 0x90a894,
            roughness: 0.96,
            metalness: 0.0
          })
        );
        gPathMesh.rotation.x = -Math.PI / 2;
        gPathMesh.position.set(0, 0.005, 0.0);
        gPathMesh.receiveShadow = true;
        g.add(gPathMesh);
      }

      const propOpts = { inSouthForest: true, zoneColliders, zoneObstacles };

      const softShTex = this._makeSoftShadowTex();
      const addSoftShadowPlane = (sx, sz, sw, sh, op) => {
        const sMat = new THREE.MeshBasicMaterial({
          map: softShTex,
          color: 0xffffff,
          transparent: true,
          opacity: op,
          depthWrite: false
        });
        const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), sMat);
        sMesh.rotation.x = -Math.PI / 2;
        sMesh.position.set(sx, 0.016, sz);
        g.add(sMesh);
        return sMesh;
      };

      // Helper to place grounded pixel-art forest sprites with soft radial contact shadows
      const addForestSprite = (cacheKey, b64, x, z, w, h, opts = {}) => {
        if (!b64) return null;
        const tex = this._loadB64Tex(cacheKey, b64, false);
        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.32,
          roughness: 0.92,
          metalness: 0.0,
          side: THREE.DoubleSide
        });
        const piv = new THREE.Group();
        piv.position.set(x, 0, z);
        piv.rotation.x = -Math.PI * 0.48;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
        const yMul = opts.yMul !== undefined ? opts.yMul : 0.41;
        mesh.position.set(0, h * yMul, 0);
        mesh.rotation.x = opts.tilt !== undefined ? opts.tilt : -0.20;
        piv.add(mesh);
        g.add(piv);
        let sh = null;
        if (!opts.customShadow) {
          sh = addSoftShadowPlane(x, z + 0.12, w * 0.68, w * 0.42, opts.shadowOp !== undefined ? opts.shadowOp : 0.62);
        }
        this.envProps.push({
          mesh, popPivot: piv, baseY: 0, curPopRot: -Math.PI * 0.48, isPopped: false,
          mat, x, z, w, h, shMesh: sh, inSouthForest: true, noFade: !!opts.noFade
        });
        return piv;
      };

      // 3. Leaning Arch Trees (grounded roots, soft dual-trunk shadows + dappled path shade, open middle)
      const archPositions = [
        [0.0, -9.2, 7.4, 6.8],
        [-8.0, -1.6, 7.0, 6.4],
        [0.0, 4.8, 7.4, 6.8]
      ];
      this._southForestArches = [];
      archPositions.forEach(([ax, az, aw, ah], idx) => {
        if (fAssets.forest_arch_trees) {
          addForestSprite("forest_arch_trees", fAssets.forest_arch_trees, ax, az, aw, ah, { tilt: -0.18, yMul: 0.38, customShadow: true, noFade: true });
          const span = aw * 0.29;
          addSoftShadowPlane(ax - span, az + 0.10, 2.5, 1.55, 0.72);
          addSoftShadowPlane(ax + span, az + 0.10, 2.5, 1.55, 0.72);
          addSoftShadowPlane(ax, az + 0.12, 3.6, 1.85, 0.28);
        }
        // Colliders strictly on the left & right trunks so the player walks cleanly through the middle!
        const halfSpan = aw * 0.31;
        const trunkW = 0.72;
        zoneColliders.push({
          assetId: `arco_izq_${idx}`,
          template: "PRISM",
          omegaMove: [boxPoly(ax - halfSpan - trunkW, ax - halfSpan + trunkW, az - 0.8, az + 0.8)]
        });
        zoneColliders.push({
          assetId: `arco_der_${idx}`,
          template: "PRISM",
          omegaMove: [boxPoly(ax + halfSpan - trunkW, ax + halfSpan + trunkW, az - 0.8, az + 0.8)]
        });
        zoneObstacles.push({ kind: `arco_izq_${idx}`, x: ax - halfSpan, z: az, r: 0.85 });
        zoneObstacles.push({ kind: `arco_der_${idx}`, x: ax + halfSpan, z: az, r: 0.85 });
        this._southForestArches.push({ x: ax, z: az, passMinX: ax - 1.45, passMaxX: ax + 1.45 });
      });

      // 4. Paired Oak Tree + Mossy Rock landmarks placed together ("el árbol y la piedra juntos")
      const treeRockPairs = [
        [-12.2, -7.2], [12.0, -6.8],
        [-12.6,  5.4], [12.4,  5.8],
        [ -7.4, 11.4], [ 7.6, 11.4]
      ];
      treeRockPairs.forEach(([tx, tz], idx) => {
        if (fAssets.forest_oak_tree) {
          addForestSprite("forest_oak_tree", fAssets.forest_oak_tree, tx, tz, 5.2, 6.4, { tilt: -0.20, yMul: 0.40, shadowOp: 0.68, noFade: true });
          zoneColliders.push({ assetId: `roble_bosque_${idx}`, template: "PRISM", omegaMove: [boxPoly(tx - 1.15, tx + 1.15, tz - 0.85, tz + 0.85)] });
          zoneObstacles.push({ kind: `roble_bosque_${idx}`, x: tx, z: tz, r: 1.25 });
        } else {
          this._addProp(g, "tree", tx, tz, 5.2, 6.4, { ...propOpts, radius: 1.25, tilt: -0.2 });
        }
        const rx = tx + (tx < 0 ? 1.55 : -1.55);
        const rz = tz + 0.65;
        if (fAssets.forest_rock_moss) {
          addForestSprite("forest_rock_moss", fAssets.forest_rock_moss, rx, rz, 2.35, 2.15, { tilt: -0.18, yMul: 0.35, shadowOp: 0.60 });
          zoneColliders.push({ assetId: `piedra_bosque_${idx}`, template: "PRISM", omegaMove: [boxPoly(rx - 0.82, rx + 0.82, rz - 0.65, rz + 0.65)] });
          zoneObstacles.push({ kind: `piedra_bosque_${idx}`, x: rx, z: rz, r: 0.88 });
        } else {
          this._addProp(g, "rock1", rx, rz, 2.2, 1.9, { ...propOpts, radius: 0.85 });
        }
      });

      // 5. Dense perimeter trees for Bosque Asuris are now placed along the circular green rim in _buildCircularDioramaStage.

      // Signpost & warm amber lanterns piercing the dim canopy
      this._addProp(g, "sign", -2.85, -12.4, 1.45, 1.75, { ...propOpts, radius: 0.55 });
      const sfLanternCoords = [[-2.6, -10.8], [2.8, -4.4], [-2.8, 3.6], [2.6, 9.8]];
      this._southForestLanterns = sfLanternCoords.map(([lx, lz]) => ({ x: lx, z: lz }));
      sfLanternCoords.forEach(([lx, lz]) => {
        this._addProp(g, "lantern", lx, lz, 1.45, 3.2, { ...propOpts, radius: 0.42, tilt: -0.2 });
        this._addLanternGlow(g, this._sceneRef, lx, lz, 0xfbbf24, 1.95, 9.5);
      });

      // 6. Organic flowering bush clusters along outer glade edges
      const bushKeys = ["bush_red", "bush_pink", "bush_yel", "bush_group"];
      const clusterBushes = [
        [-11.8, -3.8], [-9.6, -4.6], [-12.5, 0.8], [-11.6, 2.8],
        [9.6, -4.4], [11.8, -3.4], [12.5, 1.0], [11.6, 3.2],
        [-10.2, 8.2], [-8.0, 11.0], [10.2, 8.2], [8.0, 11.0]
      ];
      const leafTexGreen = this._createLeafTexture("#4ade80");
      const leafTexGold = this._createLeafTexture("#fde047");
      clusterBushes.forEach(([bx, bz], idx) => {
        const bk = bushKeys[idx % bushKeys.length];
        const bMat = new THREE.MeshStandardMaterial({
          transparent: true, alphaTest: 0.35, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
        });
        this._applyPropSnowShader(bMat, { texelY: 1.0 / 64.0, minV: 0.28 });
        const gGroup = new THREE.Group();
        const bMesh1 = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.88), bMat);
        bMesh1.position.y = 0.88;
        bMesh1.rotation.x = -0.22;
        gGroup.add(bMesh1);
        gGroup.position.set(bx, 0.0, bz);
        g.add(gGroup);
        this._addSilhouetteShadow(g, bk, bx, bz, 2.2, 1.8, { opacity: 0.72 });

        const patch = {
          x: bx, z: bz, zone: "southForest", mesh: gGroup, mat: bMat, w: 2.25, h: 1.88, baseY: 0.88, hasPokemon: false,
          bushTex: null, lastFrame: -1, leaves: []
        };
        for (let l = 0; l < 4; l++) {
          const lMat = new THREE.MeshBasicMaterial({
            map: l % 2 === 0 ? leafTexGreen : leafTexGold,
            transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false
          });
          const lMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), lMat);
          lMesh.visible = false;
          g.add(lMesh);
          const side = l % 2 === 0 ? -1 : 1;
          patch.leaves.push({
            mesh: lMesh, mat: lMat, side,
            age: l * 0.35, life: 1.6 + (l % 3) * 0.25,
            startX: bx + side * (0.85 + (l % 2) * 0.22),
            startY: 1.15 + (l % 2) * 0.3,
            startZ: bz + ((l % 3) - 1) * 0.25
          });
        }
        if (assets[bk]) {
          this._prepareBush16Strip(bk, assets[bk], (stripTex) => {
            const instTex = stripTex.clone();
            instTex.repeat.set(1 / 16, 1);
            instTex.offset.set(0, 0);
            instTex.needsUpdate = true;
            bMat.map = instTex;
            bMat.needsUpdate = true;
            patch.bushTex = instTex;
          });
        }
        grassPatches.push(patch);
      });

      // 7. Dense gap-free tall grass filling every painted green zone from reference image
      const grassAnimB64 = assets.clumped_tall_grass_anim || assets.clumped_tall_grass;
      if (grassAnimB64) {
        const baseGTex = this._loadB64Tex("north_clumped_tall_grass_anim", grassAnimB64, false);
        const isSheet = !!assets.clumped_tall_grass_anim;
        const paintedPts = Array.isArray(fAssets.forest_painted_grass_pts) && fAssets.forest_painted_grass_pts.length
          ? fAssets.forest_painted_grass_pts
          : [[-8.3, 0.2], [8.3, 0.2], [-6.9, 8.6], [6.9, 8.8]];

        const sharedGeo = new THREE.PlaneGeometry(1.62, 1.44);
        const hues = [0xa3c993, 0xb8d4a8, 0x8fb87f, 0x97bf87];
        const sharedTexs = [];
        const sharedMats = [];
        for (let b = 0; b < 4; b++) {
          const tTex = baseGTex.clone ? baseGTex.clone() : baseGTex;
          if (tTex && tTex !== baseGTex) {
            tTex.needsUpdate = true;
            if (baseGTex.image) tTex.image = baseGTex.image;
          }
          if (isSheet && tTex && tTex.repeat) {
            tTex.repeat.set(1 / 6, 1);
            tTex.offset.set(0, 0);
          }
          sharedTexs.push(tTex);
          sharedMats.push(new THREE.MeshStandardMaterial({
            map: tTex, color: hues[b], transparent: true, alphaTest: 0.32, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
          }));
        }

        paintedPts.forEach(([gx, gz], idx) => {
          const b = idx % 4;
          const gMesh = new THREE.Group();
          const p1 = new THREE.Mesh(sharedGeo, sharedMats[b]);
          p1.position.y = 0.64;
          gMesh.add(p1);
          gMesh.position.set(gx, 0.0, gz);
          g.add(gMesh);
          this.southGrassTufts.push({
            id: `bosque_cesped_${idx}`,
            x: gx, z: gz, radius: 0.95,
            mesh: gMesh, mat: sharedMats[b], baseColorHex: hues[b],
            tex: sharedTexs[b], isSheet, sharedTex: true, sharedMat: true,
            sharedPhase: b * 1.18, lastFrame: -1, stepped: false, phase: b * 1.18,
            curLeanZ: 0, curLeanX: 0, curScaleY: 1
          });
        });
      }

      // 8. Glowing fireflies in the dim forest canopy
      if (typeof THREE !== "undefined") {
        const moteGeo = new THREE.PlaneGeometry(0.18, 0.18);
        for (let m = 0; m < 24; m++) {
          const isWarm = m % 3 !== 0;
          const mMat = new THREE.MeshBasicMaterial({
            color: isWarm ? 0xfde047 : 0x6ee7b7,
            transparent: true,
            opacity: 0.65,
            side: THREE.DoubleSide,
            depthWrite: false
          });
          const mMesh = new THREE.Mesh(moteGeo, mMat);
          const bx = ((m % 6) - 2.5) * 4.4 + (m % 2 === 0 ? -0.9 : 0.9);
          const bz = -10.5 + Math.floor(m / 6) * 6.4;
          const by = 0.85 + (m % 4) * 0.42;
          mMesh.position.set(bx, by, bz);
          g.add(mMesh);
          this._southForestMotes.push({
            mesh: mMesh, mat: mMat, baseX: bx, baseY: by, baseZ: bz, phase: m * 0.85
          });
        }
      }

      this._southForestColliders = zoneColliders;
      this._southForestObstacles = zoneObstacles;
    },

    _updateSouthForestMotes(now, dt) {
      if (!this.southForestActive || !Array.isArray(this._southForestMotes) || !this._southForestMotes.length) return;
      const t = now * 0.0012;
      for (let i = 0; i < this._southForestMotes.length; i++) {
        const m = this._southForestMotes[i];
        const ph = m.phase;
        m.mesh.position.set(
          m.baseX + Math.sin(t + ph) * 0.85,
          m.baseY + Math.sin(t * 1.4 + ph * 1.7) * 0.35,
          m.baseZ + Math.cos(t * 0.9 + ph) * 0.75
        );
        m.mat.opacity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.2 + ph * 2.1));
      }
    },

    _setSouthForestActive(active, state) {
      if (active && !this.southForestGroup && this._pendingSouthForest) {
        const psf = this._pendingSouthForest;
        this._pendingSouthForest = null;
        this._buildSouthForestZone(psf.worldGroup, psf.pal, psf.ctx);
      }
      if (this.southForestActive === active) return;
      if (active) this.northLakeActive = false;
      this.southForestActive = active;
      this._zoneTransitionCd = 0.75;
      if (this.exteriorGroup) this.exteriorGroup.visible = !active && !this.northLakeActive;
      if (this.northLakeGroup) this.northLakeGroup.visible = false;
      if (this.southForestGroup) this.southForestGroup.visible = active;
      if (typeof this._applySunLighting === 'function') this._applySunLighting();
      this.polyColliders = active ? (this._southForestColliders || []) : (this._exteriorColliders || []);
      this.obstacles = active ? (this._southForestObstacles || []) : (this._exteriorObstacles || []);

      const nameEl = typeof document !== "undefined" ? document.getElementById("hudZoneName") : null;
      const descEl = typeof document !== "undefined" ? document.getElementById("hudZoneDesc") : null;
      if (active) {
        this._prevZoneName = nameEl ? nameEl.textContent : "Pueblo Paleta";
        if (nameEl) nameEl.textContent = "Bosque Asuris";
        if (descEl) descEl.textContent = "Nueva Zona: Bosque Asuris · Pokémon salvajes recorren el bosque · Camina al norte para volver";
        this.playerPos.set(0, 0, -12.4);
        this.playerDir = 0;
        this.setCameraFreeLook(false);
      } else {
        if (nameEl && this._prevZoneName) nameEl.textContent = this._prevZoneName;
        if (descEl) descEl.textContent = "Santuario Pueblo Paleta · Tus Pokémon capturados pasean libres aquí · Camina al sur al Bosque Asuris";
        this.playerPos.set(2.0, 0, 12.6);
        this.playerDir = 2;
        this.setCameraFreeLook(false);
      }
      this._resetZonePapercraft(active ? "southForest" : "exterior");
      if (this.companion && this.companion.pos) {
        this.companion.pos.set(this.playerPos.x - 1.1, 0, this.playerPos.z + (active ? -0.9 : 0.9));
      }
    },

    _updateGrassTuftList(tufts, now, dt, actors) {
      if (!Array.isArray(tufts) || !tufts.length) return;
      const idleSeq = [0, 1, 2, 1];
      const stepSeq = [3, 4, 5, 4];
      const grassLerp = 1 - Math.exp(-14 * dt);
      const px = this.playerPos ? this.playerPos.x : 999;
      const pz = this.playerPos ? this.playerPos.z : 999;
      for (let i = 0; i < tufts.length; i++) {
        const gt = tufts[i];
        let d = 999, actorDx = 0, actorDz = 0;
        for (let a = 0; a < actors.length; a++) {
          const ac = actors[a];
          if (!ac) continue;
          const dxA = gt.x - ac.x, dzA = gt.z - ac.z;
          const dA = Math.hypot(dxA, dzA);
          if (dA < d) { d = dA; actorDx = dxA; actorDz = dzA; }
        }
        const dP = Math.hypot(gt.x - px, gt.z - pz);
        const directlyStepped = d < 0.72;
        const nearBrush = d < 1.65;
        gt.stepped = d < gt.radius;

        let wantLeanZ = 0, wantLeanX = 0, wantScaleY = 1.0;
        if (nearBrush && d > 0.02) {
          const push = Math.min(1.0, (1.65 - d) / 1.15) * 0.34;
          wantLeanZ = -(actorDx / d) * push;
          wantLeanX = (actorDz / d) * push * 0.65;
        }
        if (directlyStepped) wantScaleY = 0.58;
        gt.curLeanZ = (gt.curLeanZ || 0) + (wantLeanZ - (gt.curLeanZ || 0)) * grassLerp;
        gt.curLeanX = (gt.curLeanX || 0) + (wantLeanX - (gt.curLeanX || 0)) * grassLerp;
        gt.curScaleY = (gt.curScaleY || 1) + (wantScaleY - (gt.curScaleY || 1)) * grassLerp;
        if (gt.curPopRot === undefined) gt.curPopRot = -Math.PI * 0.48;
        if ((this.battleState && this.battleState.active) || dP <= 8.6) {
          gt.isPopped = true;
          gt.popHoldUntil = now + 10000;
        } else if (gt.isPopped && dP > 9.8 && now >= (gt.popHoldUntil || 0)) {
          gt.isPopped = false;
        }
        const gtWantPop = gt.isPopped ? 0 : -Math.PI * 0.48;
        gt.curPopRot += (gtWantPop - gt.curPopRot) * (1 - Math.exp(-9.0 * dt));
        if (gt.mesh) {
          gt.mesh.rotation.z = gt.curLeanZ;
          gt.mesh.rotation.x = gt.curPopRot + gt.curLeanX;
          gt.mesh.scale.set(directlyStepped ? 1.08 : 1.0, gt.curScaleY, 1.0);
        }
        if (gt.mat && gt.mat.color && !gt.sharedMat) {
          gt.mat.color.setHex(directlyStepped ? 0x4c7a78 : (gt.baseColorHex || 0xffffff));
        }
        if (gt.isSheet && gt.tex) {
          if (gt.tex.image === undefined && this._texCache["north_clumped_tall_grass_anim"] && this._texCache["north_clumped_tall_grass_anim"].image) {
            gt.tex.image = this._texCache["north_clumped_tall_grass_anim"].image;
            gt.tex.needsUpdate = true;
          }
          const animPhase = gt.sharedTex ? (gt.sharedPhase || 0) : (gt.phase || 0);
          const fIdx = (!gt.sharedTex && gt.stepped)
            ? stepSeq[Math.floor(now * 0.011 + animPhase) % stepSeq.length]
            : idleSeq[Math.floor(now * 0.0032 + animPhase) % idleSeq.length];
          if (fIdx !== gt.lastFrame) {
            gt.lastFrame = fIdx;
            gt.tex.offset.x = fIdx / 6;
          }
        }
      }
    },

    syncPalletSanctuary(st) {
      // Remove existing exterior (Pueblo Paleta) sanctuary Pokemon and rebuild from state.palletOverworld (max 12)
      const list = (st && Array.isArray(st.palletOverworld)) ? st.palletOverworld.slice(0, 12) : [];
      this.overworldPokemon = this.overworldPokemon.filter(pk => {
        if (pk.zone === "exterior") {
          if (pk.group && pk.group.parent) pk.group.parent.remove(pk.group);
          return false;
        }
        return true;
      });
      this._syncedPalletSig = list.map(p => (typeof p === "object" ? p.id : p)).join(",");
      list.forEach((entry) => {
        const pid = typeof entry === "object" ? entry.id : entry;
        if (pid) this._spawnOverworldPokemon("exterior", pid);
      });
    },

    _spawnOverworldPokemon(zoneName, forcedPokeId = null) {
      if (!this.worldGroupRef) return null;
      const flyingIds = [12, 15, 16, 17, 21, 41, 49, 83, 142, 144, 145, 146];
      const forestPool = [1, 10, 12, 13, 15, 16, 17, 21, 25, 29, 32, 41, 43, 46, 49, 69, 133];
      if (zoneName === "exterior" && !forcedPokeId) return null; // Pueblo Paleta never spawns wild Pokemon
      const pokeId = forcedPokeId || forestPool[Math.floor(Math.random() * forestPool.length)];
      const canFly = flyingIds.indexOf(pokeId) !== -1;

      let sx = 0, sz = 0, tx = 0, tz = 0, spawnEdge = "grass", forestSide = null;
      if (zoneName === "southForest") {
        // STRICT RULE: Bosque Asuris Pokémon ONLY enter from South, East, or West — NEVER from North (Pueblo Paleta)
        // AND stay strictly in the Left or Right grass thickets (never walking on the middle road!)
        const allowedEdges = ["south", "east", "west"];
        spawnEdge = allowedEdges[Math.floor(Math.random() * allowedEdges.length)];
        const sfR = this._getZoneCircleRadius("southForest");
        if (spawnEdge === "west") {
          forestSide = "left";
          sx = -(sfR + 2.2);
          sz = 2.0 + Math.random() * 7.0;
        } else if (spawnEdge === "east") {
          forestSide = "right";
          sx = sfR + 2.2;
          sz = 2.0 + Math.random() * 7.0;
        } else {
          forestSide = Math.random() < 0.5 ? "left" : "right";
          const ang = forestSide === "left" ? (-0.25 - Math.random() * 0.65) : (0.25 + Math.random() * 0.65);
          sx = Math.sin(ang) * (sfR + 2.4);
          sz = Math.cos(ang) * (sfR + 2.4);
        }
        const sideTufts = (this.southGrassTufts || []).filter(t => forestSide === "left" ? t.x < -4.2 : t.x > 4.2);
        if (sideTufts.length) {
          const pick = sideTufts[Math.floor(Math.random() * sideTufts.length)];
          tx = pick.x; tz = pick.z;
        } else {
          tx = forestSide === "left" ? -8.5 : 8.5;
          tz = 0.0;
        }
      } else {
        const tufts = this.palletGrassTufts;
        if (Array.isArray(tufts) && tufts.length) {
          const pick = tufts[Math.floor(Math.random() * tufts.length)];
          sx = pick.x + (Math.random() - 0.5) * 1.6;
          sz = pick.z + (Math.random() - 0.5) * 1.6;
          const nextPick = tufts[Math.floor(Math.random() * tufts.length)];
          tx = nextPick.x; tz = nextPick.z;
        } else {
          sx = (Math.random() > 0.5 ? 8.5 : -8.5);
          sz = 9.0;
          tx = sx + (Math.random() - 0.5) * 3.0;
          tz = sz + (Math.random() - 0.5) * 2.0;
        }
      }

      const parentGroup = zoneName === "southForest" ? this.southForestGroup : this.exteriorGroup;
      if (!parentGroup) return null;

      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: this._getPlaceholderTex(), transparent: true, alphaTest: 0.25, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), mat);
      mesh.position.y = 0.72;
      mesh.rotation.x = -0.22;
      const oSilMat = new THREE.MeshBasicMaterial({
        map: mat.map,
        color: 0x5eead4,
        transparent: true,
        opacity: 0.68,
        alphaTest: 0.25,
        depthTest: true,
        depthFunc: THREE.GreaterDepth,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const silMesh = new THREE.Mesh(mesh.geometry, oSilMat);
      silMesh.renderOrder = 25;
      silMesh.visible = false;
      mesh.add(silMesh);
      group.add(mesh);

      const sh = new THREE.Mesh(
        new THREE.CircleGeometry(0.42, 16),
        new THREE.MeshBasicMaterial({ color: 0x091020, transparent: true, opacity: 0.40, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.026;
      group.add(sh);

      group.position.set(sx, 0, sz);
      parentGroup.add(group);

      const owB64 = global.PG1_OVERWORLD_GEN1 && global.PG1_OVERWORLD_GEN1[String(pokeId)];
      const entity = {
        pokeId, zone: zoneName, spawnEdge, forestSide, canFly, isFlying: false,
        flyClock: Math.random() * 6.0, flyAlt: 0,
        x: sx, z: sz, targetX: tx, targetZ: tz,
        speed: canFly ? 2.1 : 1.55,
        pauseTimer: 0, dir: 0, lastFrame: -1, tex: null, enteringCircle: zoneName === "southForest",
        group, mesh, silMesh, mat, shadow: sh
      };
      const applySingleFallback = () => {
        let srcImg = null;
        try {
          if (typeof getFrontImage === "function") srcImg = getFrontImage(pokeId);
          else if (typeof getStandImage === "function") srcImg = getStandImage(pokeId);
        } catch (_) {}
        const finishImg = (img) => {
          if (!img) return;
          const fh = img.height || 96;
          const fw = (img.width > fh * 1.5) ? fh : (img.width || 96);
          const frames = Math.max(1, Math.round((img.width || fw) / fw));
          const tex = new THREE.Texture(img);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.repeat.set(1 / frames, 1);
          tex.offset.set(0, 0);
          tex.needsUpdate = true;
          entity.tex = tex;
          entity.isSingleSprite = true;
          entity.singleFrames = frames;
          mat.map = tex;
          mat.needsUpdate = true;
        };
        if (srcImg) {
          if (srcImg.complete && srcImg.naturalWidth > 0) finishImg(srcImg);
          else srcImg.addEventListener("load", () => finishImg(srcImg), { once: true });
        } else if (typeof getCompleteDataUri === "function" && typeof Image !== "undefined") {
          const uri = getCompleteDataUri(pokeId, "front");
          if (uri) {
            const fbImg = new Image();
            fbImg.onload = () => finishImg(fbImg);
            fbImg.src = uri;
          }
        }
      };
      if (owB64 && typeof Image !== "undefined") {
        const owImg = new Image();
        owImg.onload = () => {
          const tex = new THREE.Texture(owImg);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.repeat.set(0.5, 0.25);
          tex.offset.set(0, 0.75);
          tex.needsUpdate = true;
          entity.tex = tex;
          entity.isSingleSprite = false;
          mat.map = tex;
          mat.needsUpdate = true;
        };
        owImg.onerror = applySingleFallback;
        owImg.src = `data:image/png;base64,${owB64}`;
      } else {
        applySingleFallback();
      }
      this.overworldPokemon.push(entity);
      return entity;
    },

    _updateOverworldPokemon(now, dt, ctx) {
      if (this._overworldEncounterCd > 0) this._overworldEncounterCd = Math.max(0, this._overworldEncounterCd - dt);
      const inBat = !!(ctx && ctx.activeBattle) || !!(this.battleState && this.battleState.active);
      if (!inBat && this._activeOverworldEncounter) {
        const enc = this._activeOverworldEncounter;
        this._activeOverworldEncounter = null;
        this._overworldEncounterCd = 2.0;
        if (enc.group && enc.group.parent) enc.group.parent.remove(enc.group);
        this.overworldPokemon = this.overworldPokemon.filter(p => p !== enc);
      }

      const curZone = this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior");
      if (curZone === "southForest") {
        const curList = this.overworldPokemon.filter(p => p.zone === "southForest");
        if (curList.length < 7 && (!this.houseState || this.houseState.floor === 0)) {
          this._spawnOverworldPokemon("southForest");
        }
      } else if (curZone === "exterior" && ctx && ctx.state) {
        const pList = Array.isArray(ctx.state.palletOverworld) ? ctx.state.palletOverworld.slice(0, 12) : [];
        const sig = pList.map(p => (typeof p === "object" ? p.id : p)).join(",");
        if (sig !== this._syncedPalletSig) this.syncPalletSanctuary(ctx.state);
      }

      const tufts = curZone === "southForest" ? this.southGrassTufts : this.palletGrassTufts;
      const inHouse = this.houseState && this.houseState.floor > 0;

      for (let i = 0; i < this.overworldPokemon.length; i++) {
        const pk = this.overworldPokemon[i];
        const vis = (pk.zone === curZone) && !inBat && !inHouse;
        if (pk.group) pk.group.visible = vis;
        if (pk.silMesh) {
          pk.silMesh.visible = vis;
          if (vis && pk.silMesh.material && pk.mat && pk.silMesh.material.map !== pk.mat.map) {
            pk.silMesh.material.map = pk.mat.map;
            pk.silMesh.material.needsUpdate = true;
          }
        }
        if (!vis) continue;

        // Emotion bubble countdown + happy jump
        if (pk.bubbleMesh && pk.bubbleTimer > 0) {
          pk.bubbleTimer -= dt;
          pk.bubbleMesh.position.y = 1.65 + Math.sin(now * 0.009 + i) * 0.06;
          if (pk.bubbleTimer <= 0) pk.bubbleMesh.visible = false;
        }
        if (pk.happyJump > 0) {
          pk.happyJump = Math.max(0, pk.happyJump - dt);
        }
        const jumpOff = pk.happyJump > 0 ? Math.abs(Math.sin(pk.happyJump * Math.PI * 4)) * 0.45 : 0;

        // 10-second periodic flight cycle for flying Pokémon
        if (pk.canFly) {
          pk.flyClock = (pk.flyClock + dt) % 10.0;
          pk.isFlying = pk.flyClock >= 6.5; // flies for 3.5s every 10s
          const targetAlt = pk.isFlying ? (1.45 + Math.sin(now * 0.008 + i) * 0.22) : 0.0;
          pk.flyAlt += (targetAlt - pk.flyAlt) * Math.min(1, dt * 6.0);
          if (pk.mesh) pk.mesh.position.y = 0.72 + pk.flyAlt + jumpOff;
          if (pk.shadow) {
            const sc = Math.max(0.45, 1.0 - pk.flyAlt * 0.25);
            pk.shadow.scale.set(sc, sc, 1);
            pk.shadow.material.opacity = 0.40 * sc;
          }
        } else if (pk.mesh) {
          pk.mesh.position.y = 0.72 + jumpOff;
        }

        // Dynamic target tracking for bouncing ball in Pueblo Paleta
        if (pk.zone === "exterior" && pk.activity === "ball" && this.sanctuaryBall) {
          pk.targetX = this.sanctuaryBall.x;
          pk.targetZ = this.sanctuaryBall.z;
        }

        // Wander through clumped grass tufts OR Pueblo Paleta sanctuary hub stations
        const dx = pk.targetX - pk.x, dz = pk.targetZ - pk.z;
        const dist = Math.hypot(dx, dz);
        let walking = false;
        if (pk.pauseTimer > 0) {
          pk.pauseTimer -= dt;
        } else if (dist > 0.35) {
          walking = true;
          const step = Math.min(dist, pk.speed * (pk.isFlying ? 1.35 : 1.0) * dt);
          pk.x += (dx / dist) * step;
          pk.z += (dz / dist) * step;
          const pkR = this._getZoneCircleRadius(pk.zone);
          const curR = Math.hypot(pk.x, pk.z);
          if (pk.enteringCircle) {
            if (curR <= pkR - 1.35) pk.enteringCircle = false;
          } else if (curR > pkR - 1.25) {
            const sc = (pkR - 1.25) / (curR || 1);
            pk.x *= sc; pk.z *= sc;
            pk.targetX *= 0.6; pk.targetZ *= 0.6;
          }
          if (Math.abs(dx) >= Math.abs(dz)) pk.dir = dx < 0 ? 1 : 3;
          else pk.dir = dz > 0 ? 0 : 2;
        } else {
          // Trigger station emotion/animation on arrival in Pueblo Paleta
          if (pk.zone === "exterior" && pk.activity) {
            if (pk.activity === "picnic") this._showPokemonEmotion(pk, "berry", 1.8);
            else if (pk.activity === "campfire") this._showPokemonEmotion(pk, "sleep", 2.0);
            else if (pk.activity === "tree2") this._showPokemonEmotion(pk, "sleep", 2.4);
            else if (pk.activity === "training") {
              this._showPokemonEmotion(pk, "spark", 1.4);
              if (this.palletSanctuaryHub && this.palletSanctuaryHub.training) {
                this.palletSanctuaryHub.training.shakeTimer = 0.65;
              }
            } else if (pk.activity === "ball") {
              this._showPokemonEmotion(pk, "music", 1.4);
            }
          }
          pk.pauseTimer = (pk.activity === "tree2") ? 12.0 : (pk.activity === "campfire" ? (2.2 + Math.random() * 1.8) : (0.8 + Math.random() * 1.4));

          const hub = this.palletSanctuaryHub;
          if (pk.zone === "exterior" && hub) {
            const acts = ["grass", "picnic", "campfire", "training", "ball"];
            const chosen = acts[Math.floor(Math.random() * acts.length)];
            pk.activity = chosen;
            if (chosen === "picnic") {
              pk.targetX = hub.picnic.x + (Math.random() - 0.5) * 1.4;
              pk.targetZ = hub.picnic.z + (Math.random() - 0.5) * 1.1;
              pk.targetY = 0;
            } else if (chosen === "campfire") {
              const sIdx = Math.floor(Math.random() * hub.campfire.seats.length);
              pk.targetX = hub.campfire.seats[sIdx].x + (Math.random() - 0.5) * 0.4;
              pk.targetZ = hub.campfire.seats[sIdx].z + (Math.random() - 0.5) * 0.5;
              pk.targetY = 0;
            } else if (chosen === "training") {
              pk.targetX = hub.training.x - 0.85 + (Math.random() - 0.5) * 0.5;
              pk.targetZ = hub.training.z + (Math.random() - 0.5) * 0.6;
              pk.targetY = 0;
            } else if (chosen === "ball" && this.sanctuaryBall) {
              pk.targetX = this.sanctuaryBall.x;
              pk.targetZ = this.sanctuaryBall.z;
              pk.targetY = 0;
            } else if (chosen === "tree1") {
              pk.targetX = hub.tree1.x + (Math.random() - 0.5) * 1.1;
              pk.targetZ = hub.tree1.z + (Math.random() - 0.5) * 1.1;
              pk.targetY = 0;
            } else if (chosen === "tree2") {
              const gt = this.giantTreeState;
              const bc = gt && gt.bigCushion;
              const activeOnBig = this.overworldPokemon.filter(o => o !== pk && o.zone === "exterior" && o.activity === "tree2");
              if (bc && activeOnBig.length < 4) {
                const slot = bc.slots[activeOnBig.length % bc.slots.length];
                pk.targetX = bc.x + slot.dx;
                pk.targetZ = bc.z + slot.dz;
                pk.targetY = bc.y;
              } else {
                pk.activity = "tree1";
                pk.targetX = hub.tree1.x + (Math.random() - 0.5) * 1.1;
                pk.targetZ = hub.tree1.z + (Math.random() - 0.5) * 1.1;
                pk.targetY = 0;
              }
            } else {
              pk.targetY = 0;
              let poolTufts = Array.isArray(tufts) ? tufts : [];
              if (poolTufts.length) {
                const pick = poolTufts[Math.floor(Math.random() * poolTufts.length)];
                pk.targetX = pick.x + (Math.random() - 0.5) * 0.9;
                pk.targetZ = pick.z + (Math.random() - 0.5) * 0.9;
              } else {
                pk.targetX = -8.5; pk.targetZ = 9.0;
              }
            }
          } else {
            pk.targetY = 0;
            let poolTufts = Array.isArray(tufts) ? tufts : [];
            if (pk.zone === "southForest" && pk.forestSide) {
              const filtered = poolTufts.filter(t => pk.forestSide === "left" ? t.x < -4.2 : t.x > 4.2);
              if (filtered.length) poolTufts = filtered;
            }
            if (poolTufts.length) {
              const pick = poolTufts[Math.floor(Math.random() * poolTufts.length)];
              pk.targetX = pick.x + (Math.random() - 0.5) * 0.9;
              pk.targetZ = pick.z + (Math.random() - 0.5) * 0.9;
            } else {
              pk.targetX = pk.forestSide === "right" ? 8.5 : -8.5;
              pk.targetZ = 0.0;
            }
          }
        }
        if (pk.zone === "southForest") {
          if (pk.forestSide === "left" && pk.x > -4.6) pk.x = -4.6;
          if (pk.forestSide === "right" && pk.x < 4.6) pk.x = 4.6;
        }
        pk.y = (pk.y || 0) + ((pk.targetY || 0) - (pk.y || 0)) * Math.min(1, dt * 4.5);
        if (pk.group) {
          pk.group.position.set(pk.x, pk.y, pk.z);
          pk.group.scale.set(1.0, 1.0, 1.0);
          if (pk.zone === "exterior" && this.giantTreeState && this.giantTreeState.floor > 0) {
            if (this.giantTreeState.floor === 1 && pk.activity === "tree2") pk.group.visible = false;
            if (this.giantTreeState.floor === 2 && pk.activity !== "tree2") pk.group.visible = false;
          }
        }

        if (pk.zone === "southForest" && pk.mat && pk.mat.color) {
          const ft = this._computeForestLightTint(pk.x, pk.z);
          pk.mat.color.setRGB(ft.r, ft.g, ft.b);
          if (pk.shadow && pk.shadow.material) {
            pk.shadow.material.opacity = 0.26 + ft.shade * 0.28;
          }
        }
        if (pk.tex) {
          if (pk.isSingleSprite) {
            const frames = pk.singleFrames || 1;
            const animRate = pk.isFlying ? 0.014 : (walking ? 0.011 : 0.006);
            const fIdx = Math.floor(now * animRate + i * 3) % frames;
            if (fIdx !== pk.lastFrame) {
              pk.lastFrame = fIdx;
              pk.tex.offset.x = fIdx / frames;
            }
            if (pk.mesh) pk.mesh.scale.x = pk.dir === 3 ? -1 : 1;
          } else {
            pk.tex.offset.y = (3 - pk.dir) * 0.25;
            const animRate = pk.isFlying ? 0.012 : (walking ? 0.0075 : 0.0025);
            const fIdx = Math.floor(now * animRate + i) % 2;
            if (fIdx !== pk.lastFrame) {
              pk.lastFrame = fIdx;
              pk.tex.offset.x = fIdx * 0.5;
            }
          }
        }

        // Trigger catch/defeat battle ONLY in Bosque Asuris (Pueblo Paleta is a peaceful sanctuary)
        if (pk.zone === "southForest" && this.playerPos && this._overworldEncounterCd <= 0 && !this._activeOverworldEncounter && ctx && typeof ctx.startTurnBasedBattle === "function" && Array.isArray(ctx.GEN1_DEX)) {
          const dPlayer = Math.hypot(this.playerPos.x - pk.x, this.playerPos.z - pk.z);
          if (dPlayer < 1.45) {
            const targetPoke = ctx.GEN1_DEX.find(p => p.id === pk.pokeId) || ctx.GEN1_DEX[0];
            if (targetPoke) {
              this._activeOverworldEncounter = pk;
              this._overworldEncounterCd = 1.5;
              try { ctx.startTurnBasedBattle(targetPoke, false); }
              catch (err) { console.error("Overworld encounter error:", err); }
              break;
            }
          }
        }
      }
    },


    _makePixelBubbleTex(kind) {
      this._bubbleTexCache = this._bubbleTexCache || {};
      if (this._bubbleTexCache[kind]) return this._bubbleTexCache[kind];
      if (typeof document === "undefined") return null;
      const c = document.createElement("canvas");
      c.width = 32; c.height = 32;
      const ctx = c.getContext("2d");
      if (!ctx) return null;
      // Speech bubble backing
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(4, 3, 24, 20);
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(5, 4, 22, 18);
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(13, 22, 6, 4);
      ctx.fillRect(14, 26, 3, 2);
      if (kind === "heart") {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(9, 8, 5, 4); ctx.fillRect(18, 8, 5, 4);
        ctx.fillRect(8, 10, 16, 4); ctx.fillRect(10, 14, 12, 3);
        ctx.fillRect(13, 17, 6, 2);
      } else if (kind === "berry") {
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(14, 6, 5, 3);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(11, 9, 10, 9);
        ctx.fillStyle = "#fda4af";
        ctx.fillRect(13, 11, 3, 3);
      } else if (kind === "music") {
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(12, 8, 9, 3);
        ctx.fillRect(12, 10, 2, 8); ctx.fillRect(19, 10, 2, 7);
        ctx.fillRect(9, 16, 5, 4); ctx.fillRect(16, 15, 5, 4);
      } else if (kind === "sleep") {
        ctx.fillStyle = "#6366f1";
        ctx.fillRect(9, 8, 7, 2); ctx.fillRect(12, 10, 2, 2); ctx.fillRect(9, 12, 7, 2);
        ctx.fillRect(17, 13, 6, 2); ctx.fillRect(19, 15, 2, 2); ctx.fillRect(17, 17, 6, 2);
      } else {
        // spark / train
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(15, 6, 3, 6); ctx.fillRect(11, 11, 10, 3);
        ctx.fillRect(14, 14, 3, 6);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      this._bubbleTexCache[kind] = tex;
      return tex;
    },

    _showPokemonEmotion(pk, kind = "heart", dur = 1.6) {
      if (!pk || !pk.group || typeof THREE === "undefined") return;
      if (!pk.bubbleMesh) {
        const mat = new THREE.MeshBasicMaterial({
          map: this._makePixelBubbleTex(kind),
          transparent: true,
          alphaTest: 0.15,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), mat);
        m.position.set(0, 1.65, 0.08);
        pk.group.add(m);
        pk.bubbleMesh = m;
      } else if (pk.bubbleMesh.material) {
        const tex = this._makePixelBubbleTex(kind);
        if (tex) {
          pk.bubbleMesh.material.map = tex;
          pk.bubbleMesh.material.needsUpdate = true;
        }
      }
      pk.bubbleTimer = dur;
      pk.bubbleMesh.visible = true;
    },

    _makePolishedWoodTex(variant = "floor") {
      this._woodTexCache = this._woodTexCache || {};
      if (this._woodTexCache[variant]) return this._woodTexCache[variant];
      if (typeof document === "undefined") return null;
      const c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      const ctx = c.getContext("2d");
      if (!ctx) return null;
      if (variant === "wall") {
        ctx.fillStyle = "#8b5a2b";
        ctx.fillRect(0, 0, 64, 64);
        for (let x = 0; x < 64; x += 8) {
          ctx.fillStyle = (x / 8) % 2 === 0 ? "#9c6631" : "#7c4d21";
          ctx.fillRect(x, 0, 7, 64);
          ctx.fillStyle = "#5c3412";
          ctx.fillRect(x + 7, 0, 1, 64);
          // Polished highlight
          ctx.fillStyle = "rgba(255, 224, 178, 0.22)";
          ctx.fillRect(x + 2, 4, 2, 56);
        }
      } else {
        // Polished honey-oak floorboards
        ctx.fillStyle = "#b47335";
        ctx.fillRect(0, 0, 64, 64);
        for (let y = 0; y < 64; y += 8) {
          ctx.fillStyle = (y / 8) % 2 === 0 ? "#c68342" : "#a8692c";
          ctx.fillRect(0, y, 64, 7);
          ctx.fillStyle = "#6e3f16";
          ctx.fillRect(0, y + 7, 64, 1);
          const jointX = ((y / 8) * 23 + 12) % 56;
          ctx.fillRect(jointX, y, 1, 7);
          ctx.fillStyle = "rgba(255, 236, 198, 0.28)";
          ctx.fillRect(4, y + 2, 18, 2);
          ctx.fillRect(34, y + 2, 16, 2);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(variant === "wall" ? 4 : 2, variant === "wall" ? 2 : 2);
      tex.colorSpace = THREE.SRGBColorSpace;
      this._woodTexCache[variant] = tex;
      return tex;
    },

    _makePixelPropTex(kind) {
      this._pixelPropTexCache = this._pixelPropTexCache || {};
      if (this._pixelPropTexCache[kind]) return this._pixelPropTexCache[kind];
      if (typeof document === "undefined") return null;
      const c = document.createElement("canvas");
      const ctx = c.getContext("2d");
      if (!ctx) return null;

      if (kind === "pokeball") {
        c.width = 24; c.height = 24;
        const fillCircle = (cx, cy, r, col) => {
          ctx.fillStyle = col;
          for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
            if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) ctx.fillRect(x, y, 1, 1);
          }
        };
        fillCircle(12, 12, 10, "#1e293b");
        fillCircle(12, 12, 8.6, "#f8fafc");
        ctx.fillStyle = "#ef4444";
        for (let y = 3; y < 12; y++) for (let x = 3; x < 21; x++) {
          if ((x - 12) ** 2 + (y - 12) ** 2 <= 8.6 * 8.6) ctx.fillRect(x, y, 1, 1);
        }
        ctx.fillStyle = "#fca5a5";
        ctx.fillRect(7, 5, 3, 2);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(3, 11, 18, 2);
        fillCircle(12, 12, 3.2, "#1e293b");
        fillCircle(12, 12, 2.0, "#fef08a");
      } else if (kind === "berry_bowl") {
        c.width = 32; c.height = 24;
        ctx.fillStyle = "#451a03"; ctx.fillRect(5, 13, 22, 8); ctx.fillRect(7, 20, 18, 2);
        ctx.fillStyle = "#92400e"; ctx.fillRect(6, 14, 20, 6);
        ctx.fillStyle = "#b45309"; ctx.fillRect(7, 14, 18, 2);
        // Pixel berries
        const berries = [[9, 10, "#ef4444"], [14, 9, "#3b82f6"], [19, 10, "#facc15"], [12, 12, "#22c55e"], [17, 12, "#ec4899"]];
        berries.forEach(([bx, by, col]) => {
          ctx.fillStyle = "#1e293b"; ctx.fillRect(bx - 1, by - 1, 5, 5);
          ctx.fillStyle = col; ctx.fillRect(bx, by, 3, 3);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(bx, by, 1, 1);
        });
      } else if (kind === "training_post") {
        c.width = 48; c.height = 48;
        // Post + Straw dummy
        ctx.fillStyle = "#451a03"; ctx.fillRect(21, 16, 6, 30);
        ctx.fillStyle = "#92400e"; ctx.fillRect(22, 17, 4, 28);
        // Crossbar & Golden Hoop
        ctx.fillStyle = "#78350f"; ctx.fillRect(8, 12, 16, 3);
        ctx.fillStyle = "#b45309"; ctx.fillRect(4, 4, 12, 12);
        ctx.clearRect(6, 6, 8, 8);
        ctx.fillStyle = "#facc15"; ctx.fillRect(4, 4, 12, 2); ctx.fillRect(4, 14, 12, 2); ctx.fillRect(4, 4, 2, 12); ctx.fillRect(14, 4, 2, 12);
        // Dummy body + red target band
        ctx.fillStyle = "#78350f"; ctx.fillRect(16, 18, 16, 18);
        ctx.fillStyle = "#d97706"; ctx.fillRect(17, 19, 14, 16);
        ctx.fillStyle = "#ef4444"; ctx.fillRect(17, 25, 14, 4);
        ctx.fillStyle = "#fef3c7"; ctx.fillRect(22, 26, 4, 2);
      } else if (kind === "giant_tree_canopy") {
        // Reference-matched pixel-art Oak leaf clump (golden-olive top-left highlight -> mid sage -> deep shadow)
        c.width = 48; c.height = 40;
        const blob = (cx, cy, rx, ry, col) => {
          ctx.fillStyle = col;
          for (let y = 0; y < 40; y++) for (let x = 0; x < 48; x++) {
            const dx = (x - cx) / rx, dy = (y - cy) / ry;
            if (dx * dx + dy * dy <= 1.0) ctx.fillRect(x, y, 1, 1);
          }
        };
        // Deep dark outline/shadow base
        blob(24, 21, 21, 16, "#0f1a13");
        blob(13, 23, 11, 10, "#0f1a13");
        blob(35, 23, 11, 10, "#0f1a13");
        // Deep forest shadow
        blob(24, 21, 19, 14, "#1d2e1e");
        blob(13, 23, 9.5, 8.5, "#1d2e1e");
        blob(35, 23, 9.5, 8.5, "#253823");
        // Mid sage-olive foliage
        blob(22, 18, 15, 11, "#3d592b");
        blob(14, 19, 8.5, 7, "#4d6b32");
        blob(31, 19, 8, 6.5, "#344e26");
        // Warm golden-amber sunlit top-left leaf clusters (reference oak style)
        blob(17, 13, 9, 6, "#7b8738");
        blob(14, 11, 6, 4, "#b28d3b");
        blob(24, 12, 6, 4, "#6c7b35");
        // Crisp individual leaf pixel dithering
        const leafDots = [
          [11, 9, "#d4a84f"], [15, 8, "#d4a84f"], [19, 10, "#9ca346"],
          [9, 14, "#b28d3b"], [22, 14, "#7b8738"], [29, 15, "#5b7739"],
          [13, 21, "#2f4723"], [27, 23, "#1d2e1e"], [35, 21, "#2f4723"]
        ];
        leafDots.forEach(([lx, ly, col]) => { ctx.fillStyle = col; ctx.fillRect(lx, ly, 2, 1); });
      } else if (kind === "giant_tree_trunk") {
        // Reference-matched gnarled oak trunk with flared roots, moss, warm left bark highlights, and open doorway
        c.width = 96; c.height = 72;
        const rect = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
        // Flared roots & mossy grass at base
        rect(14, 58, 68, 12, "#1c2b18");
        rect(10, 62, 18, 8, "#3f5c28"); rect(68, 62, 18, 8, "#3f5c28");
        rect(14, 65, 10, 4, "#6e8b38"); rect(72, 65, 10, 4, "#5b7732");
        // Main gnarled bark silhouette
        rect(22, 12, 52, 54, "#29170b");
        rect(24, 14, 48, 50, "#4a2b15");
        // Upper branching limbs reaching into canopy
        rect(12, 4, 18, 14, "#3b2110"); rect(66, 4, 18, 14, "#29170b");
        rect(16, 8, 14, 10, "#633b1d"); rect(62, 8, 14, 10, "#4a2b15");
        // Warm sunlit left bark ridges + deep shadow right bark
        rect(26, 16, 12, 44, "#704321");
        rect(28, 18, 6, 38, "#945b2f");
        rect(30, 22, 2, 26, "#b5743e");
        rect(58, 16, 12, 44, "#331c0d");
        // Bark grain vertical fissures
        rect(36, 18, 2, 40, "#29170b"); rect(62, 20, 2, 36, "#1f1006");
        // Hollow open doorway arch in center (transparent cutout)
        ctx.clearRect(35, 30, 26, 42);
        // Wooden doorway frame & overhanging moss/leaves that partially frame entrance
        rect(33, 28, 30, 5, "#29170b");
        rect(34, 29, 28, 3, "#5c3416");
        rect(32, 24, 32, 6, "#253823");
        rect(34, 25, 16, 3, "#4d6b32");
        rect(33, 32, 3, 38, "#3b2110"); rect(60, 32, 3, 38, "#29170b");
      } else if (kind === "tree_sign") {
        c.width = 24; c.height = 24;
        ctx.fillStyle = "#29170b"; ctx.fillRect(10, 14, 4, 9);
        ctx.fillStyle = "#5c3416"; ctx.fillRect(3, 3, 18, 12);
        ctx.fillStyle = "#b5743e"; ctx.fillRect(4, 4, 16, 10);
        ctx.fillStyle = "#29170b";
        ctx.fillRect(7, 8, 7, 2); ctx.fillRect(12, 6, 2, 6); ctx.fillRect(14, 8, 2, 2);
        ctx.fillStyle = "#4d6b32"; ctx.fillRect(15, 6, 4, 4);
      } else if (kind === "cushion_small" || kind === "cushion_big") {
        // Detailed quilted pixel-art plush cushion with stitched border, center tufting, & corner tassels
        const isBig = kind === "cushion_big";
        c.width = 48; c.height = 48;
        const r = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
        // Soft drop shadow
        r(5, 8, 38, 36, "rgba(15, 23, 42, 0.35)");
        // Corner tassels (borlas en las 4 esquinas)
        [[3, 5], [41, 5], [3, 39], [41, 39]].forEach(([tx, ty]) => {
          r(tx, ty, 4, 4, "#b45309");
          r(tx + 1, ty + 1, 2, 2, "#fde047");
        });
        // Outer dark pixel outline
        r(5, 6, 38, 36, "#451a03");
        // Rich base fabric
        r(7, 8, 34, 32, isBig ? "#be123c" : "#15803d");
        // Top-left plush highlight & bottom-right bevel shadow
        r(8, 9, 31, 28, isBig ? "#e11d48" : "#16a34a");
        r(9, 10, 27, 24, isBig ? "#fb7185" : "#4ade80");
        r(11, 12, 23, 20, isBig ? "#fda4af" : "#86efac");
        // Quilted inner stitched frame
        ctx.strokeStyle = isBig ? "#9f1239" : "#14532d";
        ctx.lineWidth = 1;
        ctx.strokeRect(10.5, 11.5, 26, 24);
        // Tufted diagonal creases & center button
        r(14, 15, 3, 2, isBig ? "#f43f5e" : "#22c55e");
        r(30, 15, 3, 2, isBig ? "#f43f5e" : "#22c55e");
        r(14, 30, 3, 2, isBig ? "#f43f5e" : "#22c55e");
        r(30, 30, 3, 2, isBig ? "#f43f5e" : "#22c55e");
        // Center tufted gold button
        r(21, 21, 6, 6, "#78350f");
        r(22, 22, 4, 4, "#facc15");
        r(22, 22, 2, 2, "#fef9c3");
      } else if (kind.startsWith("photo_")) {
        c.width = 24; c.height = 24;
        ctx.fillStyle = "#78350f"; ctx.fillRect(2, 2, 20, 20);
        ctx.fillStyle = "#fef3c7"; ctx.fillRect(4, 4, 16, 16);
        if (kind === "photo_1") {
          ctx.fillStyle = "#3b82f6"; ctx.fillRect(5, 5, 14, 9);
          ctx.fillStyle = "#22c55e"; ctx.fillRect(5, 14, 14, 5);
          ctx.fillStyle = "#facc15"; ctx.fillRect(14, 7, 3, 3);
        } else if (kind === "photo_2") {
          ctx.fillStyle = "#facc15"; ctx.fillRect(8, 8, 8, 9);
          ctx.fillStyle = "#1e293b"; ctx.fillRect(8, 6, 2, 3); ctx.fillRect(14, 6, 2, 3);
          ctx.fillStyle = "#ef4444"; ctx.fillRect(9, 13, 2, 2); ctx.fillRect(13, 13, 2, 2);
        } else {
          ctx.fillStyle = "#ef4444"; ctx.fillRect(8, 7, 8, 5);
          ctx.fillStyle = "#1e293b"; ctx.fillRect(8, 12, 8, 2);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(8, 14, 8, 4);
        }
      } else if (kind === "ceiling_lamp") {
        c.width = 24; c.height = 24;
        ctx.fillStyle = "#451a03"; ctx.fillRect(11, 0, 2, 8);
        ctx.fillStyle = "#b45309"; ctx.fillRect(6, 8, 12, 4);
        ctx.fillStyle = "#fef08a"; ctx.fillRect(7, 12, 10, 7);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(9, 14, 6, 3);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      this._pixelPropTexCache[kind] = tex;
      return tex;
    },

    _buildPalletSanctuaryHub(targetGroup, scene) {
      if (!targetGroup || typeof THREE === "undefined") return;
      const mkBox = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

      // 1. Manta de Picnic + Comedero de Bayas en Pixel 2.5D (7.4, 6.4)
      const picnicGroup = new THREE.Group();
      picnicGroup.position.set(7.4, 0, 6.4);
      let blanketTex = null;
      if (typeof document !== "undefined") {
        const bc = document.createElement("canvas");
        bc.width = 32; bc.height = 24;
        const bctx = bc.getContext("2d");
        if (bctx) {
          for (let y = 0; y < 24; y += 4) {
            for (let x = 0; x < 32; x += 4) {
              bctx.fillStyle = ((x / 4 + y / 4) % 2 === 0) ? "#ef4444" : "#fef3c7";
              bctx.fillRect(x, y, 4, 4);
            }
          }
          bctx.strokeStyle = "#7f1d1d";
          bctx.lineWidth = 2;
          bctx.strokeRect(1, 1, 30, 22);
          blanketTex = new THREE.CanvasTexture(bc);
          blanketTex.magFilter = THREE.NearestFilter;
          blanketTex.minFilter = THREE.NearestFilter;
          blanketTex.colorSpace = THREE.SRGBColorSpace;
        }
      }
      const blanket = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 1.85),
        new THREE.MeshStandardMaterial({ map: blanketTex, color: 0xffffff, roughness: 0.92 })
      );
      blanket.rotation.x = -Math.PI / 2;
      blanket.position.y = 0.025;
      blanket.receiveShadow = true;
      picnicGroup.add(blanket);

      const bowlSprite = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.72),
        new THREE.MeshStandardMaterial({
          map: this._makePixelPropTex("berry_bowl"),
          transparent: true, alphaTest: 0.2, roughness: 0.85, side: THREE.DoubleSide
        })
      );
      bowlSprite.position.set(0.35, 0.36, -0.05);
      bowlSprite.rotation.x = -0.22;
      picnicGroup.add(bowlSprite);
      targetGroup.add(picnicGroup);

      // 2. Mini Fogata + Troncos de Descanso en Pixel 2.5D (7.4, 11.4)
      const campGroup = new THREE.Group();
      campGroup.position.set(7.4, 0, 11.4);
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
      for (let si = 0; si < 8; si++) {
        const ang = (si / 8) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), stoneMat);
        st.position.set(Math.cos(ang) * 0.44, 0.07, Math.sin(ang) * 0.44);
        campGroup.add(st);
      }
      const woodTex = this._makePolishedWoodTex("floor");
      const logMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xa16207, roughness: 0.85 });
      let flameTex = null;
      if (typeof document !== "undefined") {
        const fc = document.createElement("canvas");
        fc.width = 16; fc.height = 16;
        const fctx = fc.getContext("2d");
        if (fctx) {
          fctx.fillStyle = "#ea580c"; fctx.fillRect(4, 6, 8, 9); fctx.fillRect(6, 2, 4, 4);
          fctx.fillStyle = "#facc15"; fctx.fillRect(6, 8, 4, 6); fctx.fillRect(7, 5, 2, 3);
          flameTex = new THREE.CanvasTexture(fc);
          flameTex.magFilter = THREE.NearestFilter;
          flameTex.minFilter = THREE.NearestFilter;
        }
      }
      const flameMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.75, 0.85),
        new THREE.MeshBasicMaterial({ map: flameTex, color: 0xffedd5, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide })
      );
      flameMesh.position.set(0, 0.48, 0);
      campGroup.add(flameMesh);
      const campLight = new THREE.PointLight(0xff8c33, 1.05, 7.5);
      campLight.position.set(0, 0.9, 0);
      campGroup.add(campLight);

      [-1.15, 1.15].forEach((sx) => {
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.9, 10), logMat);
        seat.rotation.x = Math.PI / 2;
        seat.position.set(sx, 0.18, 0.05);
        campGroup.add(seat);
      });
      targetGroup.add(campGroup);
      this.obstacles.push({ x: 7.4, z: 11.4, r: 0.55 });
      this.polyColliders.push({ assetId: "sanctuary_campfire", template: "PRISM", omegaMove: [mkBox(6.9, 7.9, 10.9, 11.9)] });

      // 3. Poste de Entrenamiento + Aro para Voladores en Pixel 2.5D (12.6, 10.2)
      const trainGroup = new THREE.Group();
      trainGroup.position.set(12.6, 0, 10.2);
      const dummyPivot = new THREE.Group();
      const trainSprite = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 2.1),
        new THREE.MeshStandardMaterial({
          map: this._makePixelPropTex("training_post"),
          transparent: true, alphaTest: 0.25, roughness: 0.85, side: THREE.DoubleSide
        })
      );
      trainSprite.position.y = 1.05;
      trainSprite.rotation.x = -0.20;
      dummyPivot.add(trainSprite);
      trainGroup.add(dummyPivot);
      targetGroup.add(trainGroup);
      this.obstacles.push({ x: 12.6, z: 10.2, r: 0.55 });
      this.polyColliders.push({ assetId: "sanctuary_training", template: "PRISM", omegaMove: [mkBox(12.15, 13.05, 9.75, 10.65)] });

      // 4. Pelota de Juego en Pixel 2.5D (9.4, 9.2)
      const ballMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, 0.72),
        new THREE.MeshStandardMaterial({
          map: this._makePixelPropTex("pokeball"),
          transparent: true, alphaTest: 0.2, roughness: 0.55, side: THREE.DoubleSide
        })
      );
      ballMesh.position.set(9.4, 0.36, 9.2);
      ballMesh.rotation.x = -0.22;
      targetGroup.add(ballMesh);
      const ballShadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.32, 12),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.32, depthWrite: false })
      );
      ballShadow.rotation.x = -Math.PI / 2;
      ballShadow.position.set(9.4, 0.02, 9.2);
      targetGroup.add(ballShadow);
      this.sanctuaryBall = { x: 9.4, z: 9.2, y: 0.36, vx: 0, vz: 0, vy: 0, mesh: ballMesh, shadow: ballShadow };

      this.giantTreeState = null;

      this.palletSanctuaryHub = {
        picnic: { x: 7.4, z: 6.4 },
        campfire: { x: 7.4, z: 11.4, flameMesh, light: campLight, seats: [{ x: 6.25, z: 11.4 }, { x: 8.55, z: 11.4 }] },
        training: { x: 12.6, z: 10.2, dummyPivot, shakeTimer: 0 }
      };

      if (typeof document !== "undefined") {
        const vp = document.getElementById("viewport3d");
        const host = vp && vp.parentElement;
        if (host && !document.getElementById("pg1PetPrompt")) {
          const btn = document.createElement("button");
          btn.id = "pg1PetPrompt";
          btn.type = "button";
          btn.className = "hidden absolute bottom-20 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg border border-emerald-200 active:scale-95 transition";
          btn.textContent = "💚 Acariciar / Baya [E]";
          btn.addEventListener("click", () => {
            if (this._latestCtx) this.interactNearestSanctuaryPokemon(this._latestCtx.state);
          });
          host.appendChild(btn);
        }
      }
    },

    interactNearestSanctuaryPokemon(st) {
      if (!this.playerPos || this.northLakeActive || this.southForestActive || (this.houseState && this.houseState.floor > 0) || (this.battleState && this.battleState.active)) return false;

      // Check interactive Floor 1 cushions or Floor 2 big cushion inside Giant Tree first
      const gt = this.giantTreeState;
      if (gt && gt.inside) {
        if (gt.floor === 1 && Array.isArray(gt.cushions)) {
          const nearCush = gt.cushions.find(c => Math.hypot(c.x - this.playerPos.x, c.z - this.playerPos.z) < 1.35);
          if (nearCush) {
            if (typeof playTone === "function") playTone(523, 0.12, "sine");
            if (st && Array.isArray(st.party)) {
              st.party.forEach(p => { if (p && p.maxHp) p.hp = p.maxHp; });
            }
            if (typeof showToast === "function") showToast(`💤 Descansaste en el ${nearCush.label}. ¡Equipo recuperado!`);
            if (typeof renderAllUI === "function") renderAllUI();
            return true;
          }
        } else if (gt.floor === 2 && gt.bigCushion && Math.hypot(gt.bigCushion.x - this.playerPos.x, gt.bigCushion.z - this.playerPos.z) < 1.8) {
          if (typeof playTone === "function") playTone(587, 0.14, "sine");
          if (st && Array.isArray(st.party)) {
            st.party.forEach(p => { if (p && p.maxHp) p.hp = p.maxHp; });
          }
          if (typeof showToast === "function") showToast("💤 Descansas en el cojín grande del 2.º piso con tus Pokémon.");
          if (typeof renderAllUI === "function") renderAllUI();
          return true;
        }
      }

      const near = this.overworldPokemon.find(pk => pk.zone === "exterior" && Math.hypot(pk.x - this.playerPos.x, pk.z - this.playerPos.z) < 2.05);
      if (!near) return false;
      near.happyJump = 0.48;
      near.pauseTimer = 1.4;
      this._showPokemonEmotion(near, "heart", 2.0);
      if (typeof playTone === "function") {
        playTone(659, 0.08, "triangle");
        setTimeout(() => playTone(880, 0.12, "triangle"), 85);
      }
      const nowMs = Date.now();
      if (!near._lastGiftMs || nowMs - near._lastGiftMs > 25000) {
        near._lastGiftMs = nowMs;
        if (st && st.bag) {
          if (Math.random() < 0.65) {
            st.bag.razz = (st.bag.razz || 0) + 1;
            if (typeof showToast === "function") showToast("💚 ¡Tu Pokémon está feliz y encontró +1 Baya!");
          } else {
            st.bag.poke = (st.bag.poke || 0) + 1;
            if (typeof showToast === "function") showToast("💚 ¡Tu Pokémon está feliz y encontró +1 Poké Ball!");
          }
          if (typeof renderAllUI === "function") renderAllUI();
        }
      } else if (typeof showToast === "function") {
        showToast("💚 ¡A tu Pokémon le encantó la caricia!");
      }
      const pBtn = typeof document !== "undefined" ? document.getElementById("pg1PetPrompt") : null;
      if (pBtn) pBtn.classList.add("hidden");
      return true;
    },

    _updatePalletSanctuaryHub(now, dt, ctx) {
      if (this.northLakeActive || this.southForestActive || (this.houseState && this.houseState.floor > 0)) return;
      const hub = this.palletSanctuaryHub;
      if (hub) {
        if (hub.campfire) {
          if (hub.campfire.flameMesh) {
            const s = 0.92 + Math.sin(now * 0.018) * 0.14;
            hub.campfire.flameMesh.scale.set(s, 0.95 + Math.cos(now * 0.022) * 0.16, 1);
            hub.campfire.flameMesh.rotation.y = this.camFreeLook ? this.camYaw : 0;
          }
          if (hub.campfire.light) {
            const nightMul = (this._webgpu && this._webgpu.zoneMode === 1) ? 1.55 : 0.95;
            hub.campfire.light.intensity = nightMul + Math.sin(now * 0.015) * 0.22;
          }
        }
        if (hub.training && hub.training.dummyPivot) {
          if (hub.training.shakeTimer > 0) {
            hub.training.shakeTimer = Math.max(0, hub.training.shakeTimer - dt);
            hub.training.dummyPivot.rotation.z = Math.sin(now * 0.045) * 0.26 * (hub.training.shakeTimer / 0.65);
          } else {
            hub.training.dummyPivot.rotation.z *= Math.max(0, 1 - dt * 10);
          }
        }
      }

      // Bouncing pixel Pokéball physics
      const ball = this.sanctuaryBall;
      if (ball) {
        const pushActor = (ax, az, force) => {
          const dx = ball.x - ax, dz = ball.z - az;
          const d = Math.hypot(dx, dz);
          if (d < 0.88 && d > 0.01) {
            ball.vx += (dx / d) * force;
            ball.vz += (dz / d) * force;
            if (ball.y <= 0.40) ball.vy = 2.4;
          }
        };
        if (this.playerPos) pushActor(this.playerPos.x, this.playerPos.z, 4.2 * dt * 8);
        for (let i = 0; i < this.overworldPokemon.length; i++) {
          const pk = this.overworldPokemon[i];
          if (pk.zone === "exterior" && (pk.y || 0) < 0.5) pushActor(pk.x, pk.z, 2.8 * dt * 8);
        }
        ball.x += ball.vx * dt;
        ball.z += ball.vz * dt;
        ball.vx *= Math.exp(-2.6 * dt);
        ball.vz *= Math.exp(-2.6 * dt);
        ball.vy -= 9.5 * dt;
        ball.y += ball.vy * dt;
        if (ball.y < 0.36) {
          ball.y = 0.36;
          ball.vy = Math.abs(ball.vy) > 0.7 ? -ball.vy * 0.52 : 0;
        }
        if (ball.x < 5.6 || ball.x > 14.0) { ball.vx = -ball.vx * 0.7; ball.x = Math.max(5.6, Math.min(14.0, ball.x)); }
        if (ball.z < 4.9 || ball.z > 12.6) { ball.vz = -ball.vz * 0.7; ball.z = Math.max(4.9, Math.min(12.6, ball.z)); }
        if (ball.mesh) {
          ball.mesh.position.set(ball.x, ball.y, ball.z);
          ball.mesh.rotation.z -= ball.vx * dt * 1.8;
        }
        if (ball.shadow) {
          const sc = Math.max(0.55, 1.0 - (ball.y - 0.36) * 0.35);
          ball.shadow.position.set(ball.x, 0.02, ball.z);
          ball.shadow.scale.set(sc, sc, 1);
        }
      }

    },

    _addInteractiveChests(targetGroup) {
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      this.interactiveChests = [];
      const specs = [
        { x: 14.95, z: -8.35, reward: { poke: 3 }, label: "+3 Poké Balls" },
        { x: -12.2, z: -8.6, reward: { razz: 2 }, label: "+2 Bayas" },
        { x: 11.2, z: 8.2, reward: { lure: 1 }, label: "+1 Señuelo" }
      ];
      specs.forEach((sp, idx) => {
        const mesh = this._addProp(targetGroup, "chest", sp.x, sp.z, 1.45, 1.45, { radius: 0.65, tilt: -0.22 });
        this.interactiveChests.push({
          id: idx, x: sp.x, z: sp.z, mesh, opened: false, reward: sp.reward, label: sp.label
        });
      });

      if (typeof document !== "undefined") {
        const vp = document.getElementById("viewport3d");
        const host = vp && vp.parentElement;
        if (host && !document.getElementById("pg1ChestPrompt")) {
          const btn = document.createElement("button");
          btn.id = "pg1ChestPrompt";
          btn.type = "button";
          btn.className = "hidden absolute bottom-20 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs shadow-lg border border-amber-200 active:scale-95 transition";
          btn.textContent = "📦 Abrir Cofre [E]";
          btn.addEventListener("click", () => {
            if (this._latestCtx) this.openNearestChest(this._latestCtx.state);
          });
          host.appendChild(btn);
        }
        if (!this._chestKeyBound && typeof window !== "undefined") {
          this._chestKeyBound = true;
          window.addEventListener("keydown", (e) => {
            if (e.code === "KeyE" && this._latestCtx) { if (!this.openNearestChest(this._latestCtx.state)) this.interactNearestSanctuaryPokemon(this._latestCtx.state); }
          });
        }
      }
    },

    openNearestChest(st) {
      if (!this.playerPos || (this.houseState && this.houseState.floor > 0) || (this.battleState && this.battleState.active)) return false;
      const ch = this.interactiveChests.find(c => !c.opened && Math.hypot(c.x - this.playerPos.x, c.z - this.playerPos.z) < 2.15);
      if (!ch) return false;
      ch.opened = true;
      if (ch.mesh) {
        ch.mesh.scale.set(1.12, 0.85, 1.0);
        if (ch.mesh.material && ch.mesh.material.emissive) {
          ch.mesh.material.emissive.setHex(0xfbbf24);
          ch.mesh.material.emissiveIntensity = 0.55;
        }
      }
      if (st && st.bag) {
        if (ch.reward.poke) st.bag.poke = (st.bag.poke || 0) + ch.reward.poke;
        if (ch.reward.razz) st.bag.razz = (st.bag.razz || 0) + ch.reward.razz;
        if (ch.reward.lure) st.bag.lure = (st.bag.lure || 0) + ch.reward.lure;
      }
      if (typeof playTone === "function") {
        playTone(587, 0.08, "triangle");
        setTimeout(() => playTone(880, 0.14, "triangle"), 90);
      }
      this.emitWebGpuPulse(0.5, 0.5, 1.0, 0.82, 0.25);
      if (typeof showToast === "function") showToast(`¡Cofre abierto! ${ch.label}`);
      if (typeof renderAllUI === "function") renderAllUI();
      const btn = typeof document !== "undefined" ? document.getElementById("pg1ChestPrompt") : null;
      if (btn) btn.classList.add("hidden");
      return true;
    },

    _syncCompanionFollower(now, dt, moved, st) {
      if (!this.worldGroupRef || !this.playerPos) return;
      const member = st && Array.isArray(st.party) ? (st.party[st.activePartyIdx || 0] || st.party[0]) : null;
      const pokeId = member ? member.id : null;
      if (!pokeId) return;

      if (!this.companion) {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          map: this._getPlaceholderTex(), transparent: true, alphaTest: 0.25, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), mat);
        mesh.position.y = 0.72;
        mesh.rotation.x = -0.22;
        const cSilMat = new THREE.MeshBasicMaterial({
          map: mat.map,
          color: 0x6ee7b7,
          transparent: true,
          opacity: 0.68,
          alphaTest: 0.30,
          depthTest: true,
          depthFunc: THREE.GreaterDepth,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        const silMesh = new THREE.Mesh(mesh.geometry, cSilMat);
        silMesh.renderOrder = 25;
        silMesh.visible = false;
        mesh.add(silMesh);
        group.add(mesh);

        const sh = new THREE.Mesh(
          new THREE.CircleGeometry(0.46, 16),
          new THREE.MeshBasicMaterial({ color: 0x091020, transparent: true, opacity: 0.40, depthWrite: false })
        );
        sh.rotation.x = -Math.PI / 2;
        sh.position.y = 0.028;
        group.add(sh);

        group.position.set(this.playerPos.x - 1.5, 0, this.playerPos.z + 0.6);
        this.worldGroupRef.add(group);
        this.companion = { group, mesh, silMesh, mat, pos: group.position, pokeId: -1, anim: { tex: null, frames: 1, lastFrame: -1 } };
      }

      const comp = this.companion;
      const hideComp = !!(this.battleState && this.battleState.active);
      comp.group.visible = !hideComp;
      if (comp.silMesh) {
        const inHouseC = !!(this.houseState && this.houseState.floor > 0);
        comp.silMesh.visible = !!( !hideComp && !inHouseC );
        if (comp.silMesh.visible && comp.silMesh.material && comp.silMesh.material.map !== comp.mat.map) {
          comp.silMesh.material.map = comp.mat.map;
          comp.silMesh.material.needsUpdate = true;
        }
      }
      if (hideComp) return;

      if (comp.pokeId !== pokeId) {
        comp.pokeId = pokeId;
        const owB64 = global.PG1_OVERWORLD_GEN1 && global.PG1_OVERWORLD_GEN1[String(pokeId)];
        if (owB64) {
          const owImg = new Image();
          owImg.onload = () => {
            const tex = new THREE.Texture(owImg);
            tex.magFilter = THREE.NearestFilter;
            tex.minFilter = THREE.NearestFilter;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.repeat.set(0.5, 0.25);
            tex.offset.set(0, 0.75);
            tex.needsUpdate = true;
            comp.anim.tex = tex;
            comp.anim.frames = 2;
            comp.anim.isOwGrid = true;
            comp.anim.dir = this.playerDir || 0;
            comp.anim.lastFrame = -1;
            comp.mesh.scale.x = 1;
            comp.mat.map = tex;
            comp.mat.needsUpdate = true;
          };
          owImg.src = `data:image/png;base64,${owB64}`;
        } else {
          let srcImg = null;
          try {
            if (typeof getFrontImage === "function") srcImg = getFrontImage(pokeId);
            else if (typeof getStandImage === "function") srcImg = getStandImage(pokeId);
          } catch (_) {}
          if (srcImg) {
            const applyImg = () => {
              const fh = srcImg.height || 96;
              const fw = (srcImg.width > fh * 1.5) ? fh : (srcImg.width || 96);
              const frames = Math.max(1, Math.round((srcImg.width || fw) / fw));
              const tex = new THREE.Texture(srcImg);
              tex.magFilter = THREE.NearestFilter;
              tex.minFilter = THREE.NearestFilter;
              tex.repeat.set(1 / frames, 1);
              tex.offset.set(0, 0);
              tex.needsUpdate = true;
              comp.anim.tex = tex;
              comp.anim.frames = frames;
              comp.anim.isOwGrid = false;
              comp.mat.map = tex;
              comp.mat.needsUpdate = true;
            };
            if (srcImg.complete && srcImg.naturalWidth > 0) applyImg();
            else srcImg.addEventListener("load", applyImg, { once: true });
          }
        }
      }

      // Smooth follow trailing 1.5 units behind Dawn
      const dirOff = [[0, -1.5], [1.5, 0], [0, 1.5], [-1.5, 0]][this.playerDir || 0] || [0, -1.5];
      const tx = this.playerPos.x + dirOff[0];
      const tz = this.playerPos.z + dirOff[1];
      const ty = this.playerPos.y || 0;
      const dx = tx - comp.pos.x, dz = tz - comp.pos.z;
      const dist = Math.hypot(dx, dz);
      const isWalking = dist > 0.12;
      let compDir = this.playerDir || 0;
      if (isWalking) {
        const k = Math.min(1, dt * 5.2);
        comp.pos.x += dx * k;
        comp.pos.z += dz * k;
        if (Math.abs(dx) >= Math.abs(dz)) compDir = dx < 0 ? 1 : 3;
        else compDir = dz > 0 ? 0 : 2;
        if (!comp.anim.isOwGrid) comp.mesh.scale.x = dx > 0.05 ? -1 : 1;
      }
      comp.pos.y += (ty - comp.pos.y) * Math.min(1, dt * 10);

      if (comp.anim.tex && comp.anim.frames > 1) {
        if (comp.anim.isOwGrid) {
          comp.mesh.scale.x = 1;
          comp.anim.tex.offset.y = (3 - compDir) * 0.25;
          const fIdx = isWalking ? (Math.floor(now * 0.008) % 2) : (Math.floor(now * 0.0028) % 2);
          if (fIdx !== comp.anim.lastFrame) {
            comp.anim.lastFrame = fIdx;
            comp.anim.tex.offset.x = fIdx * 0.5;
          }
        } else {
          const fIdx = Math.floor(now * (moved ? 0.014 : 0.008)) % comp.anim.frames;
          if (fIdx !== comp.anim.lastFrame) {
            comp.anim.lastFrame = fIdx;
            comp.anim.tex.offset.x = fIdx / comp.anim.frames;
          }
        }
      }
    },

    buildWorld(ctx) {
      const { scene, camera, renderer, worldGroup, zone, pal, rand } = ctx;

      if (renderer) {
        renderer.shadowMap.enabled = false;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      if (camera) {
        camera.fov = 44;
        camera.updateProjectionMatrix();
      }

      scene.children.forEach(ch => {
        if (ch && ch.isAmbientLight) ch.intensity = 0.16;
      });

      this.mountAnalogJoystick();
      this._mountTiltShiftOverlay();
      this._initWebGPU();
      this.obstacles = [];
      this.polyColliders = [];
      this.envProps = [];
      this._turntableProps = [];
      this._zonePerimeterTrees = {};
      this.northGrassTufts = [];
      this.southGrassTufts = [];
      this._southForestMotes = [];
      this.palletGrassTufts = [];
      this.overworldPokemon = [];
      this._activeOverworldEncounter = null;
      this._overworldEncounterCd = 0;
      this.northInteractables = [];
      this._northCurvedItems = [];
      if (!this._acUniforms) this._acUniforms = { uPlayerZ: { value: 0 }, uAcCurve: { value: 0.011 } };
      this._acUniforms.uPlayerZ.value = 0;
      this._northWaterfallAnim = null;
      this._northLakeWaterBg = null;
      this._northLakeWaterBgTex = null;
      this.northLakeActive = false;
      this.southForestActive = false;
      this.setCameraFreeLook(false);
      this._zoneTransitionCd = 0;
      this._exteriorColliders = null;
      this._exteriorObstacles = null;
      this._northLakeColliders = null;
      this._northLakeObstacles = null;
      this._southForestColliders = null;
      this._southForestObstacles = null;
      if (this.northLakeGroup && this.northLakeGroup.parent) this.northLakeGroup.parent.remove(this.northLakeGroup);
      this.northLakeGroup = null;
      if (this.southForestGroup && this.southForestGroup.parent) this.southForestGroup.parent.remove(this.southForestGroup);
      this.southForestGroup = null;
      this.sunShadows = [];
      this.parallaxHorizon = null;
      this.houseState = null;
      this.giantTreeState = null;
      this.palletSanctuaryHub = null;
      this.sanctuaryBall = null;

      this.worldGroupRef = worldGroup;
      this.companion = null;
      this.exteriorGroup = new THREE.Group();
      worldGroup.add(this.exteriorGroup);

      if (Array.isArray(this.lanternLights)) {
        this.lanternLights.forEach(l => { if (l.light && l.light.parent) l.light.parent.remove(l.light); });
      }
      this.lanternLights = [];
      this.battleState = null;
      this._syncBattleAAVisuals();
      if (!this.playerPos) this.playerPos = new THREE.Vector3(0, 0, 2.5);
      else this.playerPos.set(0, 0, 2.5);
      this.playerDir = 0;

      if (this.dirLight && this.dirLight.parent) this.dirLight.parent.remove(this.dirLight);
      if (this.dirLight && this.dirLight.target && this.dirLight.target.parent) this.dirLight.target.parent.remove(this.dirLight.target);
      if (this.hemiLight && this.hemiLight.parent) this.hemiLight.parent.remove(this.hemiLight);

      const lp = this.getLightingPalette(zone, (typeof state !== "undefined" ? state.season : "spring"));
      this._baseSunPal = lp;
      this._webgpu.isDistortion = !!zone.isDistortion;
      const hrNow = new Date().getHours();
      this._webgpu.zoneMode = zone.isDistortion ? 3 : ((hrNow >= 20 || hrNow < 6) ? 1 : ((hrNow >= 17 && hrNow < 20) ? 2 : 0));
      this.hemiLight = new THREE.HemisphereLight(lp.skyHemi, lp.groundHemi, lp.hemiInt);
      scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(lp.sunColor, lp.sunInt);
      this.dirLight.position.set(12, 16.5, 10);
      this.dirLight.castShadow = false;
      scene.add(this.dirLight);
      scene.add(this.dirLight.target);

      const skyCol = zone.isDistortion ? 0x0f0728 : pal.sky;
      this._sceneRef = scene;
      this._outsideSkyColor = skyCol;
      scene.background = new THREE.Color(skyCol);
      scene.fog = new THREE.FogExp2(skyCol, 0.007);

      const assets = global.PG1_FARM_DAWN_ASSETS || {};

      // 360° Seamless Parallax Atmospheric Horizon
      if (assets.parallax_horizon) {
        const horTex = this._loadB64Tex("parallax_horizon_360", assets.parallax_horizon, true);
        horTex.wrapS = THREE.RepeatWrapping;
        horTex.wrapT = THREE.ClampToEdgeWrapping;
        horTex.repeat.set(3, 1);
        const skyCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(48, 48, 26, 36, 1, true),
          new THREE.MeshBasicMaterial({ map: horTex, side: THREE.BackSide, fog: false })
        );
        skyCyl.position.set(0, 8.0, 0);
        this.exteriorGroup.add(skyCyl);
        this.parallaxHorizon = { mesh: skyCyl, tex: horTex };
      }

      // Extended outer meadow (110x110) so zero void is ever visible at map edges!
      let outerTex = null;
      if (!zone.isDistortion && zone.id !== "mtmoon" && (assets.lake_meadow_ground || assets.tile_grass)) {
        outerTex = this._loadB64Tex("outer_meadow_tile", assets.lake_meadow_ground || assets.tile_grass, false);
        outerTex.wrapS = THREE.RepeatWrapping;
        outerTex.wrapT = THREE.RepeatWrapping;
        if (outerTex.repeat) outerTex.repeat.set(16, 16);
      }
      const outerFloorMat = new THREE.MeshStandardMaterial({
        map: outerTex || null,
        color: outerTex ? 0x98c47a : (zone.isDistortion ? 0x2e1065 : (zone.id === "mtmoon" ? 0x4b5563 : 0x6ab547)),
        roughness: 0.98, metalness: 0.0
      });
      if (!zone.isDistortion) this._applyWetGroundShader(outerFloorMat, { curved: false });
      const outerFloor = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), outerFloorMat);
      outerFloor.rotation.x = -Math.PI / 2;
      outerFloor.position.y = -0.02;
      this.exteriorGroup.add(outerFloor);

      const groundTex = this.createFarmGroundTexture(zone, pal, rand);
      const floorMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96, metalness: 0.0 });
      if (!zone.isDistortion) this._applyWetGroundShader(floorMat, { curved: false });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.exteriorGroup.add(floor);
      this._buildCircularDioramaStage(this.exteriorGroup, "exterior", this._getZoneCircleRadius("exterior"), { addPerimeterTrees: true });

      // Nano Banana Pueblo Paleta Ground Map (caminos, césped en arbustos, ladrillos grises en casa, piedras/ramas/enredaderas en lago y puente)
      if (!zone.isDistortion && zone.id !== "mtmoon" && assets.pallet_ground_map) {
        const palletMapTex = this._loadB64Tex("pallet_ground_map", assets.pallet_ground_map, true);
        palletMapTex.generateMipmaps = false;
        palletMapTex.minFilter = THREE.LinearFilter;
        palletMapTex.magFilter = THREE.NearestFilter;
        const palletMat = new THREE.MeshStandardMaterial({
          map: palletMapTex,
          transparent: true,
          roughness: 0.96,
          metalness: 0.0
        });
        this._applyWetGroundShader(palletMat, { curved: false });
        const palletFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 44),
          palletMat
        );
        palletFloor.rotation.x = -Math.PI / 2;
        palletFloor.position.set(2.0, 0.005, 1.5);
        palletFloor.receiveShadow = true;
        this.exteriorGroup.add(palletFloor);
      }

      // Interactive 2-Story House centered cleanly on the gray brick courtyard
      this._buildInteractiveHouse(worldGroup, scene, -4.4, -7.2, 7.6, 8.6);
      this._addProp(this.exteriorGroup, "well", 4.4, -4.6, 2.4, 2.4, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "barrel", -8.8, -5.2, 1.35, 1.65, { radius: 0.65 });
      this._addProp(this.exteriorGroup, "barrel", -7.7, -5.6, 1.25, 1.55, { radius: 0.6 });
      this._addProp(this.exteriorGroup, "bench", -1.4, -3.2, 2.4, 1.4, { radius: 0.8 });
      this._addProp(this.exteriorGroup, "sign", -6.8, -2.5, 1.5, 1.8, { radius: 0.55 });
      // Nano Banana pixel-art street lanterns + warm point lights
      [
        [-6.8, -4.5, 1.35, 9.5],
        [-1.0, -4.5, 1.25, 9.0],
        [ 5.6, -3.5, 1.35, 9.5],
        [15.6, -4.8, 1.20, 8.5],
        [-0.2,  6.8, 1.15, 8.5]
      ].forEach(([lx, lz, lint, ldist]) => {
        this._addProp(this.exteriorGroup, "lantern", lx, lz, 1.55, 3.45, { radius: 0.45, tilt: -0.2 });
        this._addLanternGlow(this.exteriorGroup, scene, lx, lz, 0xffaa44, lint, ldist);
      });
      this._addLanternGlow(this.exteriorGroup, scene, -4.4, -4.4, 0xffaa44, 1.15, 8.5);

      [-12, -8, -4, 6, 10, 14].forEach(fx => {
        this._addProp(this.exteriorGroup, "fence_h", fx, -14.5, 3.8, 1.35, { radius: 1.1 });
        if (Math.abs(fx - 2.0) >= 3.2) this._addProp(this.exteriorGroup, "fence_h", fx, 14.5, 3.8, 1.35, { radius: 1.1 });
      });
      this._addProp(this.exteriorGroup, "fence_h", 8.2, -1.6, 3.6, 1.3, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "fence_h", 11.8, -1.6, 3.6, 1.3, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "fence_turn", 14.2, -1.2, 2.8, 2.8, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "fence_h", -8.2, 5.8, 3.6, 1.3, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "fence_h", -11.8, 5.8, 3.6, 1.3, { radius: 1.0 });

      // Perimeter trees for Pueblo Paleta are placed densely along the circular green rim in _buildCircularDioramaStage.
      this._addProp(this.exteriorGroup, "tree", 9.6, -11.2, 4.6, 5.6, { radius: 1.2, tilt: -0.2 });
      // Small Lake on the right side framed by stones, branches, and vines
      this._buildLakeAndReflections(this.exteriorGroup, 10.7, -6.8, 6.8, 5.4);
      this._addInteractiveChests(this.exteriorGroup);
      this._buildPalletSanctuaryHub(this.exteriorGroup, scene);
      // Pure 2.5D mode (3D hay cart/crates disabled)
      this._pendingNorthLake = { worldGroup, pal };
      this._pendingSouthForest = { worldGroup, pal, ctx };

      const rockKeys = ["rock1", "rock2", "rock3"];
      const fixedRocks = [
        [6.8, -10.8], [15.4, -9.8], [15.6, -3.2], [7.2, -2.6],
        [-14.2, 7.2], [14.2, 6.8], [-12.6, 12.6], [12.8, 12.6]
      ];
      fixedRocks.forEach(([rx, rz], i) => {
        if (this.obstacles.some(o => Math.hypot(o.x - rx, o.z - rz) < 2.1)) return;
        this._addProp(this.exteriorGroup, rockKeys[i % rockKeys.length], rx, rz, 2.3, 2.0, { radius: 0.9 });
      });

      // Pueblo Paleta: bloque denso y unido de césped en el medio + anillo cerrado de 14 arbustos alrededor (<=15, sin combate)
      const grassAnimB64 = assets.clumped_tall_grass_anim || assets.clumped_tall_grass;
      if (grassAnimB64) {
        const baseGTex = this._loadB64Tex("north_clumped_tall_grass_anim", grassAnimB64, false);
        const isSheet = !!assets.clumped_tall_grass_anim;
        const palletTuftCoords = [];
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 11; col++) {
            palletTuftCoords.push([
              Number((-11.8 + col * 0.60).toFixed(2)),
              Number((7.9 + row * 0.70).toFixed(2))
            ]);
          }
        }
        palletTuftCoords.forEach(([gx, gz], idx) => {
          const tTex = baseGTex.clone ? baseGTex.clone() : baseGTex;
          if (tTex && tTex !== baseGTex) {
            tTex.needsUpdate = true;
            if (baseGTex.image) tTex.image = baseGTex.image;
          }
          if (isSheet && tTex && tTex.repeat) {
            tTex.repeat.set(1 / 6, 1);
            tTex.offset.set(0, 0);
          }
          const baseHueHex = idx % 3 === 0 ? 0xf4ffd1 : (idx % 3 === 1 ? 0xffffff : 0xd3edb0);
          const gMat = new THREE.MeshStandardMaterial({
            map: tTex, color: baseHueHex, transparent: true, alphaTest: 0.32, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
          });
          const gMesh = new THREE.Group();
          const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.42), gMat);
          p1.position.y = 0.64;
          gMesh.add(p1);
          gMesh.position.set(gx, 0.0, gz);
          this.exteriorGroup.add(gMesh);
          this.palletGrassTufts.push({
            id: `pallet_cesped_${idx}`,
            x: gx, z: gz, radius: 0.95,
            mesh: gMesh, mat: gMat, baseColorHex: baseHueHex,
            tex: tTex, isSheet, lastFrame: -1, stepped: false, phase: idx * 0.55,
            curLeanZ: 0, curLeanX: 0, curScaleY: 1
          });
        });
      }

      // 14 arbustos (máx. 15) rodeando apretadamente el césped sin dejar huecos (decorativos, sin Pokémon salvajes)
      const bushKeys = ["bush_red", "bush_pink", "bush_yel", "bush_group"];
      const palletBorderBushes = [
        // Orilla superior (4)
        [-11.2, 7.1], [-9.2, 7.1], [-7.2, 7.1], [-5.4, 7.1],
        // Orilla derecha (3)
        [-4.8, 8.1], [-4.8, 9.3], [-4.8, 10.5],
        // Orilla inferior (4)
        [-6.0, 11.1], [-8.0, 11.1], [-10.0, 11.1], [-11.8, 11.0],
        // Orilla izquierda (3)
        [-12.6, 9.9], [-12.6, 8.7], [-12.4, 7.6]
      ];
      palletBorderBushes.forEach(([jx, jz], idx) => {
        const bk = bushKeys[idx % bushKeys.length];
        const bMat = new THREE.MeshStandardMaterial({
          transparent: true, alphaTest: 0.35, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
        });
        this._applyPropSnowShader(bMat, { texelY: 1.0 / 64.0, minV: 0.28 });
        const gGroup = new THREE.Group();
        const bMesh1 = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.95), bMat);
        bMesh1.position.y = 0.92;
        bMesh1.rotation.x = -0.22;
        gGroup.add(bMesh1);
        gGroup.position.set(jx, 0.0, jz);
        this.exteriorGroup.add(gGroup);
        this._addSilhouetteShadow(this.exteriorGroup, bk, jx, jz, 2.3, 1.85, { opacity: 0.72 });

        const patch = {
          x: jx, z: jz, zone: "exterior", noBattle: true, mesh: gGroup, mat: bMat, w: 2.35, h: 1.95, baseY: 0.92, hasPokemon: false,
          bushTex: null, lastFrame: -1, leaves: []
        };
        if (assets[bk]) {
          this._prepareBush16Strip(bk, assets[bk], (stripTex) => {
            const instTex = stripTex.clone();
            instTex.repeat.set(1 / 16, 1);
            instTex.offset.set(0, 0);
            instTex.needsUpdate = true;
            bMat.map = instTex;
            bMat.needsUpdate = true;
            patch.bushTex = instTex;
          });
        }
        ctx.grassPatches.push(patch);
      });

      const walkTex = this._ensureDawnTextures();
      const pMat = new THREE.MeshStandardMaterial({
        map: walkTex,
        color: 0xffffff,
        transparent: true,
        alphaTest: 0.42,
        roughness: 0.78,
        metalness: 0.0,
        side: THREE.DoubleSide
      });
      this.playerMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 2.38), pMat);
      this.playerMesh.position.set(this.playerPos.x, 1.15, this.playerPos.z);
      this.playerMesh.rotation.x = -0.18;
      this.playerMesh.castShadow = false;
      const pSilMat = new THREE.MeshBasicMaterial({
        map: walkTex,
        color: 0x5eead4,
        transparent: true,
        opacity: 0.72,
        alphaTest: 0.35,
        depthTest: true,
        depthFunc: THREE.GreaterDepth,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      this.playerSilhouetteMesh = new THREE.Mesh(this.playerMesh.geometry, pSilMat);
      this.playerSilhouetteMesh.renderOrder = 25;
      this.playerSilhouetteMesh.visible = false;
      this.playerMesh.add(this.playerSilhouetteMesh);
      worldGroup.add(this.playerMesh);

      // Directional soft feathered cast shadow for the player character
      const pShB64 = (global.PG1_FARM_SHADOWS || {}).dawn || (global.PG1_FARM_SHADOWS || {}).lantern;
      const pShTex = pShB64 ? this._loadSoftShadowTex("dawn_player", pShB64) : null;
      const pShadowGeo = pShTex ? new THREE.PlaneGeometry(1.35, 1.55) : new THREE.CircleGeometry(0.62, 20);
      if (typeof pShadowGeo.translate === "function") pShadowGeo.translate(0, pShTex ? 0.75 : 0.22, 0);
      const pShMat = pShTex
        ? this._makeShearedShadowMat(pShTex, 0.46)
        : new THREE.MeshBasicMaterial({ color: 0x091020, transparent: true, opacity: 0.38, depthWrite: false });
      this.playerShadow = new THREE.Mesh(pShadowGeo, pShMat);
      this.playerShadow.rotation.x = -Math.PI / 2;
      this.playerShadow.position.set(this.playerPos.x, 0.03, this.playerPos.z);
      worldGroup.add(this.playerShadow);

      this._buildWeatherBatches(worldGroup);
      this._syncWeatherUI();
      this._applySunLighting();

      this._camCurPos = new THREE.Vector3(this.playerPos.x, 12.2, this.playerPos.z + 11.2);
      this._camCurLook = new THREE.Vector3(this.playerPos.x, 0.6, this.playerPos.z - 0.5);
      if (camera) {
        camera.position.copy(this._camCurPos);
        camera.lookAt(this._camCurLook);
      }

      const descEl = document.getElementById("hudZoneDesc");
      if (descEl) descEl.textContent = "Santuario Pueblo Paleta · Tus Pokémon capturados pasean libres aquí · Camina al sur al Bosque Asuris";
    },

    _getPlaceholderTex() {
      if (this._phTex) return this._phTex;
      const c = document.createElement("canvas");
      c.width = 2; c.height = 2;
      const t = new THREE.CanvasTexture(c);
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.NearestFilter;
      this._phTex = t;
      return t;
    },

    _createBiomeCircleFallbackTex(zoneId) {
      if (typeof document === "undefined") return this._getPlaceholderTex();
      const c = document.createElement("canvas");
      c.width = 128; c.height = 64;
      const g = c.getContext("2d");
      g.save();
      g.translate(64, 32);
      g.scale(1, 0.5);
      const grad = g.createRadialGradient(0, 0, 6, 0, 0, 60);
      if (zoneId === "mtmoon") {
        grad.addColorStop(0, "rgba(100,116,139,0.72)");
        grad.addColorStop(0.68, "rgba(51,65,85,0.52)");
        grad.addColorStop(1, "rgba(30,41,59,0)");
      } else if (zoneId === "distortion") {
        grad.addColorStop(0, "rgba(168,85,247,0.72)");
        grad.addColorStop(0.68, "rgba(88,28,135,0.52)");
        grad.addColorStop(1, "rgba(59,7,100,0)");
      } else if (zoneId === "seafoam") {
        grad.addColorStop(0, "rgba(125,211,252,0.72)");
        grad.addColorStop(0.68, "rgba(14,165,233,0.48)");
        grad.addColorStop(1, "rgba(2,132,199,0)");
      } else {
        grad.addColorStop(0, "rgba(134,239,172,0.68)");
        grad.addColorStop(0.68, "rgba(34,197,94,0.45)");
        grad.addColorStop(1, "rgba(21,128,61,0)");
      }
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, 60, 0, Math.PI * 2);
      g.fill();
      g.restore();
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearFilter;
      return tex;
    },

    _makePokemonPlane(pokeId, isAlly, biomeInfo) {
      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: this._getPlaceholderTex(),
        transparent: true, alphaTest: 0.42, roughness: 0.65, metalness: 0.0,
        emissive: 0x000000, emissiveIntensity: 0, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), mat);
      mesh.position.y = 0.875;
      mesh.rotation.x = -0.28; // Tilted slightly upward to catch directional sun light!
      mesh.castShadow = false;
      group.add(mesh);

      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.66, 24),
        new THREE.MeshBasicMaterial({ color: 0x050a18, transparent: true, opacity: 0.44, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.032; // Always above biome circle (0.018) so foot shadow never disappears!
      shadow.renderOrder = 2;
      group.add(shadow);

      const anim = { tex: null, frames: 1, lastFrame: -1 };

      let animImg = null;
      let srcUri = null;
      try {
        if (isAlly && typeof getStandImage === "function") animImg = getStandImage(pokeId);
        else if (!isAlly && typeof getFrontImage === "function") animImg = getFrontImage(pokeId);
        if (!animImg && typeof getCompleteDataUri === "function") {
          srcUri = getCompleteDataUri(pokeId, isAlly ? "back" : "front");
        }
      } catch (e) { console.warn("Pokemon sprite lookup error:", e); }

      const applyPokeImg = (img) => {
        const fh = img.height || 96;
        const fw = (img.width > fh * 1.5) ? fh : (img.width || 96);
        const frames = Math.max(1, Math.round((img.width || fw) / fw));
        try {
          const c = document.createElement("canvas");
          c.width = fw; c.height = fh;
          const ctx = c.getContext("2d");
          ctx.imageSmoothingEnabled = false;
          let globalMaxY = 0;
          let foundAny = false;
          const stepF = frames > 16 ? 2 : 1;
          for (let fi = 0; fi < frames; fi += stepF) {
            ctx.clearRect(0, 0, fw, fh);
            ctx.drawImage(img, fi * fw, 0, fw, fh, 0, 0, fw, fh);
            const idata = ctx.getImageData(0, 0, fw, fh).data;
            for (let y = fh - 1; y >= 0; y--) {
              let rowHit = false;
              for (let x = 0; x < fw; x++) {
                if (idata[(y * fw + x) * 4 + 3] > 20) { rowHit = true; break; }
              }
              if (rowHit) {
                if (!foundAny || y > globalMaxY) globalMaxY = y;
                foundAny = true;
                break;
              }
            }
          }
          if (foundAny) {
            const emptyBottom = (fh - 1 - globalMaxY) / fh;
            const tiltCos = Math.cos(0.28);
            mesh.position.y = Math.max(0.32, (0.875 - emptyBottom * 1.75) * tiltCos + 0.08);
          }
        } catch (_) {}

        const tex = new THREE.Texture(img);
        tex.generateMipmaps = false;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.repeat.set(1 / frames, 1);
        tex.offset.set(0, 0);
        tex.needsUpdate = true;
        anim.tex = tex;
        anim.frames = frames;
        mat.map = tex;
        mat.needsUpdate = true;
        if (this.battleState && this.battleState.active) this._syncBattleAAVisuals();
      };

      if (animImg) {
        if (animImg.complete && animImg.naturalWidth > 0) applyPokeImg(animImg);
        else animImg.addEventListener("load", () => applyPokeImg(animImg), { once: true });
      } else if (typeof srcUri === "string" && srcUri.length > 0) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => applyPokeImg(img);
        img.src = srcUri.startsWith("data:") || srcUri.startsWith("http") ? srcUri : `data:image/png;base64,${srcUri}`;
      }

      return { group, mesh, mat, shadow, anim };
    },

    getBattleScreenAnchors(w, h) {
      if (!this.battleState || !this.battleState.active || !this._lastCamera) return null;
      const bs = this.battleState;
      const cam = this._lastCamera;
      const proj = (pos, yOff) => {
        const v = new THREE.Vector3(pos.x, pos.y + yOff, pos.z);
        v.project(cam);
        return {
          x: (v.x * 0.5 + 0.5) * w,
          y: (-v.y * 0.5 + 0.5) * h
        };
      };
      if (typeof cam.updateMatrixWorld === "function") cam.updateMatrixWorld();
      const aWorld = new THREE.Vector3(bs.cx + bs.allyObj.group.position.x, bs.allyObj.group.position.y, bs.cz + bs.allyObj.group.position.z);
      const eWorld = new THREE.Vector3(bs.cx + bs.enemyObj.group.position.x, bs.enemyObj.group.position.y, bs.cz + bs.enemyObj.group.position.z);
      return {
        ally: proj(aWorld, 0.85),
        enemy: proj(eWorld, 0.85)
      };
    },

    _makeBiomeCircle(biomeInfo) {
      const zoneId = biomeInfo && biomeInfo.zoneId ? biomeInfo.zoneId : "pallet";
      const circleMat = new THREE.MeshStandardMaterial({
        map: this._createBiomeCircleFallbackTex(zoneId),
        transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.94, side: THREE.DoubleSide
      });
      const circleMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), circleMat);
      circleMesh.rotation.x = -Math.PI / 2;
      circleMesh.position.y = 0.018;

      if (biomeInfo && biomeInfo.theme && Array.isArray(biomeInfo.baseUrls)) {
        // Always use full complete circle (base1) for BOTH ally and enemy — never cut-off base0 semicircle!
        const baseFile = biomeInfo.theme.base1 || biomeInfo.theme.base0;
        if (baseFile) {
          let urlIdx = 0;
          const tryLoadBase = () => {
            if (urlIdx >= biomeInfo.baseUrls.length) return;
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
              const cTex = new THREE.Texture(img);
              cTex.magFilter = THREE.NearestFilter;
              cTex.minFilter = THREE.NearestFilter;
              cTex.needsUpdate = true;
              circleMat.map = cTex;
              circleMat.needsUpdate = true;
            };
            img.onerror = tryLoadBase;
            img.src = biomeInfo.baseUrls[urlIdx++] + encodeURIComponent(baseFile);
          };
          tryLoadBase();
        }
      }
      return circleMesh;
    },

    enterBattle(enemyPoke, allyMember, worldGroup, biomeInfo = null) {
      if (!worldGroup || !this.playerPos) return;
      this.exitBattle(worldGroup);

      const stageGroup = new THREE.Group();
      const cx = Math.max(-10, Math.min(10, this.playerPos.x));
      const cz = Math.max(-10, Math.min(10, this.playerPos.z));
      stageGroup.position.set(cx, 0, cz);

      // Biome ground circles added SEPARATELY on stageGroup so they stay fixed on the ground during attacks!
      const allyCircle = this._makeBiomeCircle(biomeInfo);
      allyCircle.position.set(-2.50, 0.018, 0.15);
      allyCircle.scale.set(1.42, 1.42, 1);
      stageGroup.add(allyCircle);

      const enemyCircle = this._makeBiomeCircle(biomeInfo);
      enemyCircle.position.set(4.75, 0.018, -1.45);
      enemyCircle.scale.set(1.22, 1.22, 1);
      stageGroup.add(enemyCircle);

      const allyId = allyMember ? allyMember.id : 1;
      const allyObj = this._makePokemonPlane(allyId, true, biomeInfo);
      allyObj.baseScale = 1.65;
      allyObj.group.position.set(-2.50, 0, 0.15);
      allyObj.group.scale.set(1.65, 1.65, 1.65);
      stageGroup.add(allyObj.group);

      const enemyObj = this._makePokemonPlane(enemyPoke ? enemyPoke.id : 16, false, biomeInfo);
      enemyObj.baseScale = 1.32;
      enemyObj.group.position.set(4.75, 0, -1.45);
      enemyObj.group.scale.set(1.32, 1.32, 1.32);
      stageGroup.add(enemyObj.group);

      worldGroup.add(stageGroup);

      this._ensureDawnTextures();
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const cheerFrames = assets.dawn_battle_cheer_frames || 21;
      const fistFrames = assets.dawn_battle_fist_frames || 20;
      const cheerCols = assets.dawn_battle_cheer_cols || 7;
      const cheerRows = assets.dawn_battle_cheer_rows || 3;
      const fistCols = assets.dawn_battle_fist_cols || 5;
      const fistRows = assets.dawn_battle_fist_rows || 4;
      if (this.playerSilhouetteMesh) this.playerSilhouetteMesh.visible = false;
      if (this.companion && this.companion.silMesh) this.companion.silMesh.visible = false;
      const battleStageLight = new THREE.PointLight(0xfff4d6, 1.25, 22);
      battleStageLight.position.set(0.2, 5.2, 2.5);
      stageGroup.add(battleStageLight);
      if (this.playerMesh) {
        this.playerMesh.scale.set(1, 1, 1);
        this.playerMesh.rotation.set(-0.18, 0, 0);
        this.playerMesh.position.set(cx - 4.75, 1.18, cz + 0.55);
        this.playerMesh.scale.set(1.16, 1.16, 1.16);
        this.playerMesh.rotation.z = 0;
        if (this.playerShadow) this.playerShadow.position.set(cx - 4.75, 0.03, cz + 0.55);
        const isLucasChar = this._latestCtx && this._latestCtx.state && this._latestCtx.state.characterId === "lucas";
        if (isLucasChar && this._lucasBattleTex) {
          this.playerMesh.material.map = this._lucasBattleTex;
          this._lucasBattleTex.offset.set(0, 3 / 4);
          this.playerMesh.material.needsUpdate = true;
        } else if (this._dawnCheerTex) {
          this.playerMesh.material.map = this._dawnCheerTex;
          this._dawnCheerTex.offset.set(0, 1 - 1 / cheerRows);
          this.playerMesh.material.needsUpdate = true;
        } else if (this._dawnWalkTex) {
          this.playerMesh.material.map = this._dawnWalkTex;
          this._dawnWalkTex.offset.set(0, 1 - (3 + 1) / 4);
          this.playerMesh.material.needsUpdate = true;
        }
      }

      // Hide any bushes/trees/grass tufts blocking Dawn, ally/enemy Pokémon, or the full camera corridor during battle
      const hiddenItems = [];
      const pxW = cx - 4.75, pzW = cz + 0.55;
      const axW = cx - 2.50, azW = cz + 0.15;
      const exW = cx + 4.75, ezW = cz - 1.45;
      const isBlocking = (px, pz, r = 0) => {
        if (Math.hypot(px - pxW, pz - pzW) < 3.2 + r) return true;
        if (Math.hypot(px - axW, pz - azW) < 3.2 + r) return true;
        if (Math.hypot(px - exW, pz - ezW) < 3.6 + r) return true;
        // Full corridor from battle stage up to camera (cx - 3.6, cz + 14.2)
        if (px > cx - 8.2 - r && px < exW + 3.0 + r && pz > ezW - 2.0 - r && pz < cz + 14.8 + r) return true;
        return false;
      };
      if (Array.isArray(this.envProps)) {
        for (let i = 0; i < this.envProps.length; i++) {
          const ep = this.envProps[i];
          if (!ep || ep.isHouse || !ep.mesh) continue;
          if (isBlocking(ep.x, ep.z, (ep.w || 1) * 0.25)) {
            if (ep.mesh.visible) { ep.mesh.visible = false; hiddenItems.push(ep.mesh); }
            if (ep.shMesh && ep.shMesh.visible) { ep.shMesh.visible = false; hiddenItems.push(ep.shMesh); }
          }
        }
      }
      if (Array.isArray(this._lastGrassPatches)) {
        for (let i = 0; i < this._lastGrassPatches.length; i++) {
          const gp = this._lastGrassPatches[i];
          if (gp && gp.mesh && isBlocking(gp.x, gp.z, 0.8) && gp.mesh.visible) {
            gp.mesh.visible = false;
            hiddenItems.push(gp.mesh);
          }
        }
      }
      [this.southGrassTufts, this.northGrassTufts, this.palletGrassTufts].forEach(tuftList => {
        if (!Array.isArray(tuftList)) return;
        for (let i = 0; i < tuftList.length; i++) {
          const gt = tuftList[i];
          if (gt && gt.mesh && gt.mesh.visible && isBlocking(gt.x, gt.z, 0.6)) {
            gt.mesh.visible = false;
            hiddenItems.push(gt.mesh);
          }
        }
      });

      this.battleState = {
        active: true, stageGroup, cx, cz, allyObj, enemyObj, allyAnim: null, enemyAnim: null, hiddenItems,
        lucasBattleAnim: {
          phase: "idle",
          idleFrames: [0, 1, 2, 3, 4, 3, 2, 1],
          idleIdx: 0,
          idleTimer: 0,
          frame: 0,
          timer: 0
        },
        dawnAnim: {
          phase: "idle",
          idleFrames: [0, 1, 17, 18, 19, 20],
          cheerJumpFrames: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
          idleIdx: 0,
          idleTimer: 0,
          frame: 0,
          timer: 0,
          cheerFrames,
          fistFrames,
          cheerCols,
          cheerRows,
          fistCols,
          fistRows
        }
      };
      this._applySunLighting();

      const ov = document.getElementById("battleOverlay");
      if (ov) {
        ov.classList.remove("bg-slate-950/95", "backdrop-blur-sm");
        ov.classList.add("bg-transparent");
      }
      ["battleBgImg", "battleBasePlayerImg", "battleBaseEnemyImg"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add("hidden");
      });
      ["batPlayerRig", "batEnemyRig"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.style.display = "none";
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
        }
      });
      const hz = document.getElementById("hudZoneName");
      if (hz && hz.parentElement && hz.parentElement.parentElement) hz.parentElement.parentElement.style.opacity = "0";
      const htr = document.getElementById("hudTopRightPanel");
      if (htr) { htr.style.opacity = "0"; htr.style.pointerEvents = "none"; }
      ["nippleJoyZone", "streetMovePad", "mobileControls"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.style.transition = "opacity 0.25s ease";
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
        }
      });
    },

    setBattleMoveOffset(side, ux, uy) {
      if (!this.battleState || !this.battleState.active) return;
      if (side === "enemy") { this.battleState.eUx = ux || 0; this.battleState.eUy = uy || 0; }
      else { this.battleState.aUx = ux || 0; this.battleState.aUy = uy || 0; }
    },

    playBattleAction(side, kind) {
      if (!this.battleState || !this.battleState.active) return;
      if (side === "player" && kind === "fist") {
        const isLucasChar = this._latestCtx && this._latestCtx.state && this._latestCtx.state.characterId === "lucas";
        if (isLucasChar && this.battleState.lucasBattleAnim) {
          const la = this.battleState.lucasBattleAnim;
          la.phase = "cap";
          la.frame = 0;
          la.timer = 0;
          la.idleTimer = 0;
          return;
        }
        const da = this.battleState.dawnAnim;
        if (da) {
          da.phase = "fist";
          da.frame = 0;
          da.timer = 0;
        }
        return;
      }
      const key = side === "enemy" ? "enemyAnim" : "allyAnim";
      this.battleState[key] = { kind, start: performance.now(), dur: kind === "faint" ? 680 : (kind === "hit" ? 480 : 380) };
    },

    exitBattle(worldGroup) {
      if (this.battleState && Array.isArray(this.battleState.hiddenItems)) {
        for (let i = 0; i < this.battleState.hiddenItems.length; i++) {
          if (this.battleState.hiddenItems[i]) this.battleState.hiddenItems[i].visible = true;
        }
      }
      if (this.battleState && this.battleState.stageGroup) {
        const sg = this.battleState.stageGroup;
        if (sg.parent) sg.parent.remove(sg);
      }
      this.battleState = null;

      if (this.playerMesh) {
        const idleOrWalk = this._dawnIdleTex || this._dawnWalkTex;
        if (idleOrWalk) {
          this.playerMesh.material.map = idleOrWalk;
          this.playerMesh.material.needsUpdate = true;
          this._lastKey = "";
        }
        this.playerMesh.scale.set(0.95, 1, 1);
        this.playerMesh.rotation.z = 0;
        if (this.playerPos) {
          this.playerMesh.position.set(this.playerPos.x, (this.playerPos.y || 0) + 1.12, this.playerPos.z);
          if (this.playerShadow) this.playerShadow.position.set(this.playerPos.x, (this.playerPos.y || 0) + 0.03, this.playerPos.z);
        }
      }

      const ov = document.getElementById("battleOverlay");
      if (ov) {
        ov.classList.remove("bg-transparent");
        ov.classList.add("bg-slate-950/95", "backdrop-blur-sm");
      }
      ["batPlayerRig", "batEnemyRig"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.style.display = "";
          el.style.opacity = "";
          el.style.visibility = "";
          el.style.pointerEvents = "";
        }
      });
      const hz = document.getElementById("hudZoneName");
      if (hz && hz.parentElement && hz.parentElement.parentElement) hz.parentElement.parentElement.style.opacity = "";
      const htr = document.getElementById("hudTopRightPanel");
      if (htr) { htr.style.opacity = "1"; htr.style.pointerEvents = ""; }
      ["nippleJoyZone", "streetMovePad", "mobileControls"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.style.transition = "opacity 0.28s ease";
          el.style.opacity = "1";
          el.style.pointerEvents = "";
        }
      });
    },

    _updateOcclusionFade(dt, camera, grassPatches) {
      if (!camera) return;
      const inBattle = !!(this.battleState && this.battleState.active);
      if (typeof document !== "undefined") {
        const vis = (!inBattle && this.dioramaMode) ? "1" : "0";
        const tsEl = document.getElementById("pg1Hd2dTiltShift");
        if (tsEl) tsEl.style.opacity = vis;
        const wEl = document.getElementById("pg1DioramaWarmth");
        if (wEl) wEl.style.opacity = vis;
      }
      const tx = inBattle ? (this.battleState.cx + 0.4) : (this.playerPos ? this.playerPos.x : 0);
      const tz = inBattle ? (this.battleState.cz - 0.3) : (this.playerPos ? this.playerPos.z : 0);
      const cx = camera.position.x;
      const cz = camera.position.z;
      const dzTotal = (cz - tz) || 0.001;
      const lerpK = 1 - Math.exp(-10 * dt);

      const applyFade = (obj, objX, objZ, objW, objH, isBush) => {
        if (!obj || !obj.mat || obj.is3DModel) return;
        if (obj.isHouse && this.houseState && this.houseState.floor > 0) return;
        if (!inBattle && (isBush || objH < 3.2)) {
          obj.mat.opacity = 1.0;
          return;
        }
        let occluded = false;
        if (objZ > tz + 0.45 && objZ < cz + 1.2) {
          const t = Math.max(0, Math.min(1, (objZ - tz) / dzTotal));
          const rayX = tx + (cx - tx) * t;
          const halfCorridor = (objW * 0.52) + (inBattle ? 2.6 : 0.85);
          if (Math.abs(objX - rayX) < halfCorridor) occluded = true;
        }
        if (inBattle && !occluded) {
          const dCam = Math.hypot(objX - cx, objZ - cz);
          if (dCam < 5.6 || (objH >= 4.0 && objZ > tz - 1.5 && objZ < cz + 1.0 && Math.abs(objX - tx) < objW * 0.65 + 3.2)) {
            occluded = true;
          }
        }
        const targetOp = occluded ? (inBattle ? 0.14 : 0.28) : 1.0;
        const cur = typeof obj.mat.opacity === "number" ? obj.mat.opacity : 1.0;
        obj.mat.opacity = cur + (targetOp - cur) * lerpK;
      };

      for (let i = 0; i < this.envProps.length; i++) {
        const p = this.envProps[i];
        if (!p.noFade) applyFade(p, p.x, p.z, p.w, p.h, false);
      }
      if (Array.isArray(grassPatches)) {
        for (let i = 0; i < grassPatches.length; i++) {
          const gp = grassPatches[i];
          if (gp && gp.mat) applyFade(gp, gp.x, gp.z, gp.w || 2.65, gp.h || 2.2, true);
        }
      }
    },


    _startHousePaperTransition(toFloor, targetX, targetY, targetZ, descText) {
      const hs = this.houseState;
      if (!hs || hs.paperTrans) return;
      hs.paperTrans = {
        from: hs.floor,
        to: toFloor,
        p: 0,
        dur: 0.46,
        swapped: false,
        tx: targetX,
        ty: targetY,
        tz: targetZ,
        desc: descText
      };
      hs.stairCooldown = 0.75;
    },

    _syncHouseInteriorState(dt) {
      const hs = this.houseState;
      if (!hs) return;
      if (this.southForestActive || this.northLakeActive) {
        hs.floor = 0;
        hs.paperTrans = null;
        if (hs.intGroup) hs.intGroup.visible = false;
        return;
      }
      if (hs.stairCooldown > 0) hs.stairCooldown = Math.max(0, hs.stairCooldown - dt);

      const fallFwd = Math.PI * 0.48;
      const riseBack = -Math.PI * 0.48;
      let houseRotX = 0;
      let houseOp = 1.0;
      let f1RotX = 0;
      let f2RotX = 0;

      if (hs.paperTrans) {
        const pt = hs.paperTrans;
        pt.p = Math.min(1.0, pt.p + dt / pt.dur);
        const split = 0.52;
        if (pt.p < split) {
          // Phase 1: Outgoing building/floor falls forward like paper!
          const u = pt.p / split;
          const ease = u * u * (3 - 2 * u);
          if (pt.from === 0) {
            houseRotX = fallFwd * ease;
            houseOp = 1.0 - 0.75 * ease;
          } else if (pt.from === 1) {
            f1RotX = fallFwd * ease;
          } else if (pt.from === 2) {
            f2RotX = fallFwd * ease;
          }
        } else {
          // Midpoint swap into separate-coordinate interior (or back outside)
          if (!pt.swapped) {
            pt.swapped = true;
            hs.floor = pt.to;
            if (this.playerPos) {
              this.playerPos.set(pt.tx, pt.ty, pt.tz);
              if (this._camCurPos && this._camCurLook) {
                const yOff = pt.to === 2 ? 2.8 : 0;
                const distMul = 0.74;
                this._camCurPos.set(pt.tx, 12.0 * distMul + yOff, pt.tz + 11.2 * distMul);
                this._camCurLook.set(pt.tx, 0.6 + yOff, pt.tz - 0.5);
              }
            }
            const descEl = typeof document !== "undefined" ? document.getElementById("hudZoneDesc") : null;
            if (descEl && pt.desc) descEl.textContent = pt.desc;
          }
          // Phase 2: Incoming floor/house rises upright like pop-up paper!
          const u = (pt.p - split) / (1.0 - split);
          const ease = 1 - Math.pow(1 - u, 2);
          if (pt.to === 0) {
            houseRotX = fallFwd * (1 - ease);
            houseOp = 0.25 + 0.75 * ease;
          } else if (pt.to === 1) {
            f1RotX = riseBack * (1 - ease);
          } else if (pt.to === 2) {
            f2RotX = riseBack * (1 - ease);
          }
        }
        if (pt.p >= 1.0) hs.paperTrans = null;
      }

      const inHouse = hs.floor > 0;
      if (hs.intGroup) hs.intGroup.visible = inHouse;
      if (hs.f1Group) {
        hs.f1Group.visible = hs.floor === 1;
        hs.f1Group.rotation.x = f1RotX;
      }
      if (hs.f2Group) {
        hs.f2Group.visible = hs.floor === 2;
        hs.f2Group.rotation.x = f2RotX;
      }
      if (this.exteriorGroup) this.exteriorGroup.visible = !inHouse && !this.northLakeActive && !this.southForestActive;
      if (hs.housePivot) {
        hs.housePivot.visible = hs.floor === 0;
        hs.housePivot.rotation.x = houseRotX;
      } else if (hs.houseMesh) {
        hs.houseMesh.visible = hs.floor === 0;
      }
      if (hs.houseMat) hs.houseMat.opacity = houseOp;
      if (hs.shadowMesh) hs.shadowMesh.visible = hs.floor === 0 && houseOp > 0.5;
      if (hs.interiorLight) hs.interiorLight.intensity = inHouse ? 0.88 : 0;

      if (this._sceneRef) {
        if (this._sceneRef.background && typeof this._sceneRef.background.setHex === "function") {
          if (inHouse) this._sceneRef.background.setHex(0x000000);
          else if (this._outsideSkyColor !== undefined) this._sceneRef.background.set(this._outsideSkyColor);
        }
        if (this._sceneRef.fog && this._sceneRef.fog.color) {
          if (inHouse) {
            this._sceneRef.fog.color.setHex(0x000000);
            this._sceneRef.fog.density = 0;
          } else if (this._outsideSkyColor !== undefined) {
            this._sceneRef.fog.color.set(this._outsideSkyColor);
            this._sceneRef.fog.density = 0.007;
          }
        }
      }

      const wantY = hs.floor === 2 ? 2.8 : 0;
      if (this.playerPos) {
        this.playerPos.y += (wantY - this.playerPos.y) * Math.min(1, dt * 12);
      }
    },

    update(now, dt, ctx) {
      this.mountAnalogJoystick();
      if (!this.playerPos || !this.playerMesh) return;
      const { keys, activeBattle, state, grassPatches, camera } = ctx;
      if (Array.isArray(grassPatches)) this._lastGrassPatches = grassPatches;
      this._latestCtx = ctx;

      if (this.sunAutoOrbit && !activeBattle) {
        this.setSunAzimuth(this.sunAzimuthDeg + dt * 26);
      }

      let moved = false;
      if (this._teleTrans && this._teleTrans.active) {
        const tt = this._teleTrans;
        tt.p = Math.min(1.0, tt.p + dt / tt.dur);
        if (tt.p < 0.44) {
          const kLift = tt.p / 0.44;
          const easeLift = 1 - Math.pow(1 - kLift, 2);
          this.playerPos.y = easeLift * 5.2;
        } else {
          if (!tt.swapped) {
            tt.swapped = true;
            if (tt.targetZone === "northLake") this._setNorthLakeActive(true, tt.state);
            else if (tt.targetZone === "southForest") this._setSouthForestActive(true, tt.state);
            else if (tt.targetZone === "exteriorFromNorth") this._setNorthLakeActive(false, tt.state);
            else if (tt.targetZone === "exteriorFromSouth") this._setSouthForestActive(false, tt.state);
            this.playerPos.y = 5.4;
          }
          const kDrop = (tt.p - 0.44) / 0.56;
          const easeDrop = 1 - Math.pow(1 - kDrop, 3);
          this.playerPos.y = (1 - easeDrop) * 5.4;
        }
        if (tt.group) {
          tt.group.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
          if (tt.ringMesh) tt.ringMesh.rotation.z = now * 0.008;
          if (tt.guideMesh) tt.guideMesh.position.y = 1.65 + Math.sin(now * 0.01) * 0.16;
        }
        if (this.playerMesh) {
          this.playerMesh.position.set(this.playerPos.x, this.playerPos.y + 1.12, this.playerPos.z);
        }
        if (tt.p >= 1.0) {
          this.playerPos.y = 0;
          if (tt.group && tt.group.parent) tt.group.parent.remove(tt.group);
          tt.active = false;
          this._teleTrans = null;
        }
      }

      if (Array.isArray(this._dioramaStickProps)) {
        for (let si = 0; si < this._dioramaStickProps.length; si++) {
          const sp = this._dioramaStickProps[si];
          if (sp && sp.group && sp.group.visible) {
            sp.group.rotation.z = Math.sin(now * 0.0018 + sp.phase) * 0.06;
          }
        }
      }

      if (!activeBattle && state.started && state.starterChosen && !(this.houseState && this.houseState.paperTrans) && !(this._teleTrans && this._teleTrans.active)) {
        let dx = 0, dz = 0;
        if (keys["KeyW"] || keys["ArrowUp"]) dz -= 1;
        if (keys["KeyS"] || keys["ArrowDown"]) dz += 1;
        if (keys["KeyA"] || keys["ArrowLeft"]) dx -= 1;
        if (keys["KeyD"] || keys["ArrowRight"]) dx += 1;

        if (this.joyVec && this.joyVec.active && this.joyVec.mag > 0.12) {
          dx += this.joyVec.x;
          dz -= this.joyVec.y;
        }

        const len = Math.hypot(dx, dz);
        const joySprint = this.joyVec && this.joyVec.active && this.joyVec.mag > 0.8;
        const running = !!(keys["ShiftLeft"] || keys["ShiftRight"] || joySprint);
        this.isRunning = len > 0.05 && running;
        const dbgSpd = this.debugConfig || {}; const speed = (this.isRunning ? (dbgSpd.runSpeed || 10.0) : (dbgSpd.walkSpeed || 6.2)) * dt;

        if (len > 0.05) {
          dx /= len; dz /= len;
          if (this.camFreeLook && Math.abs(this.camYaw) > 0.001) {
            const cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw);
            const rx = dx * cy + dz * sy;
            const rz = -dx * sy + dz * cy;
            dx = rx; dz = rz;
          }
          const minXLim = this.northLakeActive ? -12.6 : (this.southForestActive ? -15.0 : -15.5);
          const maxXLim = this.northLakeActive ?  12.6 : (this.southForestActive ?  15.0 :  15.5);
          const minZLim = this.northLakeActive ? -1.60 : (this.southForestActive ? -14.2 : -14.6);
          const maxZLim = this.northLakeActive ?  11.4 : (this.southForestActive ?  14.2 :  14.5);
          const nx = Math.max(minXLim, Math.min(maxXLim, this.playerPos.x + dx * speed));
          const nz = Math.max(minZLim, Math.min(maxZLim, this.playerPos.z + dz * speed));

          if (this.houseState && this.houseState.floor > 0) {
            const clamped = this._clampHouseInterior(this.houseState.floor, nx, nz);
            this.playerPos.x = clamped.x;
            this.playerPos.z = clamped.z;
          } else if (this.giantTreeState && this.giantTreeState.floor > 0) {
            const ib = this.giantTreeState.intBounds;
            this.playerPos.x = Math.max(ib.minX, Math.min(ib.maxX, nx));
            this.playerPos.z = Math.max(ib.minZ, Math.min(ib.maxZ, nz));
          } else if (typeof global.PG1_COLLISION_25D !== "undefined" && Array.isArray(this.polyColliders) && this.polyColliders.length) {
            const hbR = (this.playerHitbox && this.playerHitbox.radius) || 0.45;
            const resolved = global.PG1_COLLISION_25D.resolveCircleConvexPolys(nx, nz, hbR, this.polyColliders);
            const dbgMargin = (this.debugConfig && typeof this.debugConfig.circleMargin === 'number') ? this.debugConfig.circleMargin : 0.55;
            const cPos = this._clampToZoneCircle(resolved.x, resolved.z, dbgMargin);
            this.playerPos.x = cPos.x;
            this.playerPos.z = cPos.z;
          } else {
            const hitObs = (cx, cz) => this.obstacles.some(o => Math.hypot(cx - o.x, cz - o.z) < (o.r + 0.55));
            if (!hitObs(nx, this.playerPos.z)) this.playerPos.x = nx;
            if (!hitObs(this.playerPos.x, nz)) this.playerPos.z = nz;
          }

          moved = true;
          this.walkTime += dt * (this.isRunning ? 11.5 : 6.5);
          if (Math.abs(dx) > Math.abs(dz)) this.playerDir = dx < 0 ? 1 : 3;
          else this.playerDir = dz < 0 ? 2 : 0;
        } else {
          this.walkTime = 0;
          this.isRunning = false;
        }

        // House doorway -> Floor 1 (spacious 14x10) <-> Floor 2 (with windows looking outside) -> Exit
        if (this._zoneTransitionCd > 0) this._zoneTransitionCd = Math.max(0, this._zoneTransitionCd - dt);
        const hs = this.houseState;
        if (this._zoneTransitionCd <= 0 && (!hs || hs.floor === 0) && !(this._teleTrans && this._teleTrans.active)) {
          if (!this.northLakeActive && !this.southForestActive && Math.abs(this.playerPos.x - 2.0) <= 2.8 && this.playerPos.z <= -13.9 && dz < -0.1) {
            this._startTelekinesisTransition("northLake", state);
          } else if (this.northLakeActive && Math.abs(this.playerPos.x) <= 2.8 && this.playerPos.z >= 10.6 && dz > 0.1) {
            this._startTelekinesisTransition("exteriorFromNorth", state);
          } else if (!this.northLakeActive && !this.southForestActive && Math.abs(this.playerPos.x - 2.0) <= 2.8 && this.playerPos.z >= 13.9 && dz > 0.1) {
            this._startTelekinesisTransition("southForest", state);
          } else if (this.southForestActive && Math.abs(this.playerPos.x) <= 2.8 && this.playerPos.z <= -13.6 && dz < -0.1) {
            this._startTelekinesisTransition("exteriorFromSouth", state);
          }
        }
        if (hs && hs.stairCooldown <= 0 && !hs.paperTrans && !this.northLakeActive && !this.southForestActive) {
          if (hs.floor === 0) {
            const dDoor = Math.hypot(this.playerPos.x - hs.doorX, this.playerPos.z - hs.doorZ);
            if (dDoor < 1.05 && (dz < -0.2 || this.playerPos.z < hs.doorZ - 0.15)) {
              this._startHousePaperTransition(1, 0, 0, -1.3, "Casa (1° Piso): Sala y 2 Cuartos · Sube por las escaleras al fondo a la derecha");
            }
          } else if (hs.floor === 1) {
            if (this.playerPos.x >= 0.4 && this.playerPos.x <= 2.8 && this.playerPos.z <= -9.4) {
              this._startHousePaperTransition(2, 2.4, 2.8, -12.4, "Casa (2° Piso): Cuarto Amplio · Vuelve por las escaleras");
            } else if (Math.abs(this.playerPos.x) < 1.4 && this.playerPos.z > -0.85 && dz > 0.15) {
              this._startHousePaperTransition(0, hs.doorX, 0, hs.doorZ + 0.55, "Santuario Pueblo Paleta · Tus Pokémon capturados pasean libres aquí · Camina al sur al Bosque Asuris");
            }
          } else if (hs.floor === 2) {
            if (this.playerPos.x >= 3.0 && this.playerPos.z <= -11.5 && this.playerPos.z >= -14.2 && dx > 0.15) {
              this._startHousePaperTransition(1, 1.6, 0, -8.8, "Casa (1° Piso): Sala y 2 Cuartos · Sube por las escaleras al fondo a la derecha");
            }
          }
        }

        const isLucas = state && state.characterId === "lucas" && (this._lucasWalkTex || this._lucasIdleTex);
        const activeTex = isLucas
          ? (moved ? (this._lucasWalkTex || this._lucasIdleTex) : (this._lucasIdleTex || this._lucasWalkTex))
          : (moved
            ? ((this.isRunning && this._dawnRunTex) ? this._dawnRunTex : this._dawnWalkTex)
            : (this._dawnIdleTex || this._dawnWalkTex));
        if (activeTex && this.playerMesh.material.map !== activeTex) {
          this.playerMesh.material.map = activeTex;
          this.playerMesh.material.needsUpdate = true;
          this._lastKey = "";
        }


        const isIdleTex = !moved && ((isLucas && activeTex === this._lucasIdleTex) || (!isLucas && activeTex === this._dawnIdleTex));
        const walkSeq = [0, 1, 2, 3];
        const runSeq = [0, 1, 2, 3];
        const isRunFrame = moved && this.isRunning && (isLucas || this._dawnRunTex);
        const totalCols = isIdleTex ? 1 : 4;
        const col = moved ? (isRunFrame ? runSeq[Math.floor(this.walkTime) % 4] : walkSeq[Math.floor(this.walkTime) % 4]) : 0;
        const row = this.playerDir;
        const fKey = isIdleTex ? `${isLucas ? "LI" : "I"}:${row}` : `${isLucas ? "L" : (this.isRunning ? "R" : "W")}:${row}:${col}`;
        if (activeTex && fKey !== this._lastKey) {
          this._lastKey = fKey;
          activeTex.offset.set(col / totalCols, 1 - (row + 1) / 4);
        }

        const bob = moved ? Math.abs(Math.sin(this.walkTime * Math.PI * 0.5)) * 0.07 : Math.sin(now * 0.0028) * 0.015;
        const sway = moved ? Math.sin(this.walkTime * Math.PI * 0.5) * (isRunFrame ? 0.055 : 0.035) : 0;
        const sqY = moved ? (1.0 - Math.abs(Math.sin(this.walkTime * Math.PI * 0.5)) * 0.04) : (1.0 + Math.sin(now * 0.0028) * 0.012);
        const treePScale = (this.giantTreeState && this.giantTreeState.floor > 0) ? (this.giantTreeState.floor === 2 ? 0.50 : 0.62) : 1.0;
        this.playerMesh.scale.set((isRunFrame ? 1.05 : 0.95) * treePScale, sqY * treePScale, 1.0);
        this.playerMesh.rotation.z = sway;
        this.playerMesh.position.set(this.playerPos.x, (this.playerPos.y || 0) + (1.15 * treePScale) + bob, this.playerPos.z);
        if (this.playerShadow) {
          this.playerShadow.position.set(this.playerPos.x, (this.playerPos.y || 0) + 0.04, this.playerPos.z);
          this.playerShadow.scale.set(treePScale, treePScale, 1);
        }

        // Environmental shadow & lantern light reflection on the character + companion
        if (this.southForestActive && this.playerMesh.material && this.playerMesh.material.color) {
          const pt = this._computeForestLightTint(this.playerPos.x, this.playerPos.z);
          this.playerMesh.material.color.setRGB(pt.r, pt.g, pt.b);
          if (this.companion && this.companion.mat && this.companion.mat.color && this.companion.pos) {
            const ct = this._computeForestLightTint(this.companion.pos.x, this.companion.pos.z);
            this.companion.mat.color.setRGB(ct.r, ct.g, ct.b);
          }
        } else if (this.playerMesh.material && this.playerMesh.material.color) {
          let shade = 1.0;
          if (!this.houseState || this.houseState.floor === 0) {
            for (let i = 0; i < this.envProps.length; i++) {
              const ep = this.envProps[i];
              if (ep && ep.w >= 4.0 && Math.hypot(this.playerPos.x - ep.x, this.playerPos.z - ep.z) < 2.6) {
                shade = 0.78; break;
              }
            }
          }
          const nightF = (this._webgpu && this._webgpu.zoneMode === 1) ? 1.0 : 0.0;
          let warmBoost = 0.0;
          if (Array.isArray(this.lanternLights)) {
            for (let li = 0; li < this.lanternLights.length; li++) {
              const ll = this.lanternLights[li];
              if (ll && ll.light && !ll.isInterior) {
                const dL = Math.hypot(this.playerPos.x - ll.light.position.x, this.playerPos.z - ll.light.position.z);
                if (dL < 5.5) warmBoost = Math.max(warmBoost, (1.0 - dL / 5.5) * (0.28 + nightF * 0.45));
              }
            }
          }
          const baseR = shade * (1.0 - nightF * 0.22) + warmBoost * 0.35;
          const baseG = shade * (1.0 - nightF * 0.16) + warmBoost * 0.22;
          const baseB = shade * (1.0 + nightF * 0.08);
          this.playerMesh.material.color.setRGB(Math.min(1.0, baseR), Math.min(1.0, baseG), Math.min(1.0, baseB));
        }

        if (!this.southForestActive && this.companion && this.companion.mat && this.companion.mat.color) {
          this.companion.mat.color.setRGB(1.0, 1.0, 1.0);
        }
        if (typeof PG1_PMD_COLLAB !== "undefined") {
          PG1_PMD_COLLAB.updateFollower3D(now, dt, this.playerPos, 0, moved);
        }

        const curZoneEnc = this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior");
        if (moved && (this.northLakeActive || this.southForestActive) && (!this.houseState || this.houseState.floor === 0)) {
          for (const gp of grassPatches) {
            if (gp.noBattle || (gp.zone && gp.zone !== curZoneEnc)) continue;
            if (gp.hasPokemon && Math.hypot(this.playerPos.x - gp.x, this.playerPos.z - gp.z) < 1.65) {
              ctx.swapMovingBush(gp);
              const zone = ctx.ZONES.find(z => z.id === state.zoneId) || ctx.ZONES[0];
              let pool = [...zone.pokemonIds];
              if (state.worldWave > 1 && zone.wave2Ids) pool = pool.concat(zone.wave2Ids);
              pool = ctx.filterPoolBySeason(pool, state.season);
              if (state.lureSteps > 0) { state.lureSteps -= 1; pool = pool.slice(Math.floor(pool.length / 2)); }
              const pid = pool[Math.floor(Math.random() * pool.length)];
              const targetPoke = ctx.GEN1_DEX.find(p => p.id === pid) || ctx.GEN1_DEX[0];
              if (targetPoke) {
                try { ctx.startTurnBasedBattle(targetPoke, false); }
                catch (err) { console.error("Battle start error:", err); }
              }
              break;
            }
          }
        }
      }

      this._updateWeatherSystem(dt, now, ctx);
      this._applySunLighting();
      this._syncHouseInteriorState(dt);
      if (!this.northLakeActive && !this.southForestActive && (!this.houseState || this.houseState.floor === 0) && !(this.giantTreeState && this.giantTreeState.inside) && this._lakeBridgeBounds && this.playerPos) {
        const b = this._lakeBridgeBounds;
        const onBr = this.playerPos.x >= b.minX && this.playerPos.x <= b.maxX && this.playerPos.z >= b.minZ && this.playerPos.z <= b.maxZ;
        const targetBy = onBr ? 0.22 : 0;
        this.playerPos.y += (targetBy - (this.playerPos.y || 0)) * Math.min(1, dt * 12);
      }
      this._syncCompanionFollower(now, dt, moved, state);
      this._updatePalletSanctuaryHub(now, dt, ctx);
      this._updateOverworldPokemon(now, dt, ctx);
      if (typeof document !== "undefined") {
        const cBtn = document.getElementById("pg1ChestPrompt");
        if (cBtn) {
          const nearC = (!this.houseState || this.houseState.floor === 0) && (!this.battleState || !this.battleState.active)
            && Array.isArray(this.interactiveChests)
            && this.interactiveChests.some(c => !c.opened && Math.hypot(c.x - this.playerPos.x, c.z - this.playerPos.z) < 2.15);
          cBtn.classList.toggle("hidden", !nearC);
          const pBtn = document.getElementById("pg1PetPrompt");
          if (pBtn) {
            const nearP = !nearC && !this.northLakeActive && !this.southForestActive
              && (!this.houseState || this.houseState.floor === 0) && (!this.battleState || !this.battleState.active)
              && Array.isArray(this.overworldPokemon)
              && this.overworldPokemon.some(pk => pk.zone === "exterior" && Math.hypot(pk.x - this.playerPos.x, pk.z - this.playerPos.z) < 2.05);
            const inTreeCush = this.giantTreeState && this.giantTreeState.inside && (
              (this.giantTreeState.floor === 1 && Array.isArray(this.giantTreeState.cushions) && this.giantTreeState.cushions.some(c => Math.hypot(c.x - this.playerPos.x, c.z - this.playerPos.z) < 1.35)) ||
              (this.giantTreeState.floor === 2 && this.giantTreeState.bigCushion && Math.hypot(this.giantTreeState.bigCushion.x - this.playerPos.x, this.giantTreeState.bigCushion.z - this.playerPos.z) < 1.8)
            );
            pBtn.textContent = inTreeCush ? "💤 Descansar en Cojín [E]" : "💚 Acariciar / Baya [E]";
            pBtn.classList.toggle("hidden", !(nearP || inTreeCush));
          }
        }
      }
      if (this._reflectionState && this._reflectionState.waterUniforms) {
        this._reflectionState.waterUniforms.uTime.value = now * 0.001;
        if (this._reflectionState.lakeGroup) {
          this._reflectionState.lakeGroup.visible = !(this.houseState && this.houseState.floor > 0);
        }
      }
      this._renderWebGPU(now, dt);

      if (Array.isArray(this.lanternLights) && this.lanternLights.length) {
        for (let li = 0; li < this.lanternLights.length; li++) {
          const ll = this.lanternLights[li];
          if (ll && ll.light && !ll.isInterior) {
            const nightBoost = (this._webgpu && this._webgpu.zoneMode === 1) ? 1.15 : 0.85;
            ll.light.intensity = ll.baseInt * nightBoost + Math.sin(now * 0.0045 + ll.phase) * 0.12;
          }
        }
      }

      // 10 FPS quantized foliage time (DrunkyFrogGames technique)
      const now10 = Math.floor(now / 100) * 100;
      if (this.northLakeActive && this._northLakeWaterUniforms && this._northLakeWaterUniforms.uWaterTime) {
        this._northLakeWaterUniforms.uWaterTime.value = now * 0.001;
      }
      if (this.northLakeActive && this._northLakeWaterBgTex && this._northLakeWaterBgTex.offset) {
        this._northLakeWaterBgTex.offset.set((now * 0.000018) % 1, (now * 0.000012) % 1);
      }
      if (this.northLakeActive && this._northWaterfallAnim && this._northWaterfallAnim.tex) {
        const wf = this._northWaterfallAnim;
        const wfIdx = Math.floor(now * 0.014) % wf.frames;
        if (wfIdx !== wf.lastFrame) {
          wf.lastFrame = wfIdx;
          wf.tex.offset.set(wfIdx / wf.frames, 0);
          if (wf.mistTex) {
            const mIdx = (wfIdx + 4) % wf.frames;
            wf.mistTex.offset.set(mIdx / wf.frames, 0);
          }
        }
        if (this._northSplashMesh) {
          const pulse = 1.0 + Math.sin(now10 * 0.012) * 0.08;
          this._northSplashMesh.scale.set(pulse, pulse, 1);
        }
      }
      if (this.northLakeActive && Array.isArray(this.northGrassTufts) && this.playerPos) {
        const px = this.playerPos.x, pz = this.playerPos.z;
        const idleSeq = [0, 1, 2, 1];
        const stepSeq = [3, 4, 5, 4];
        const compX = (this.companion && this.companion.pos) ? this.companion.pos.x : 999;
        const compZ = (this.companion && this.companion.pos) ? this.companion.pos.z : 999;
        const grassLerp = 1 - Math.exp(-14 * dt);
        for (let i = 0; i < this.northGrassTufts.length; i++) {
          const gt = this.northGrassTufts[i];
          const dxP = gt.x - px, dzP = gt.z - pz;
          const dP = Math.hypot(dxP, dzP);
          const dxC = gt.x - compX, dzC = gt.z - compZ;
          const dC = Math.hypot(dxC, dzC);
          const d = Math.min(dP, dC);
          const actorDx = dP <= dC ? dxP : dxC;
          const actorDz = dP <= dC ? dzP : dzC;
          const directlyStepped = d < 0.72;
          const nearBrush = d < 1.65;
          gt.stepped = d < gt.radius;

          // SpriteCook technique: lean outward from fixed root + squash & Hue-shift dark when stepped directly
          let wantLeanZ = 0, wantLeanX = 0, wantScaleY = 1.0;
          if (nearBrush && d > 0.02) {
            const push = Math.min(1.0, (1.65 - d) / 1.15) * 0.34;
            wantLeanZ = -(actorDx / d) * push;
            wantLeanX = (actorDz / d) * push * 0.65;
          }
          if (directlyStepped) {
            wantScaleY = 0.58;
          }
          gt.curLeanZ = (gt.curLeanZ || 0) + (wantLeanZ - (gt.curLeanZ || 0)) * grassLerp;
          gt.curLeanX = (gt.curLeanX || 0) + (wantLeanX - (gt.curLeanX || 0)) * grassLerp;
          gt.curScaleY = (gt.curScaleY || 1) + (wantScaleY - (gt.curScaleY || 1)) * grassLerp;
          if (gt.curPopRot === undefined) gt.curPopRot = -Math.PI * 0.48;
          if ((this.battleState && this.battleState.active) || dP <= 8.6) {
            gt.isPopped = true;
            gt.popHoldUntil = now + 10000;
          } else if (gt.isPopped && dP > 9.8 && now >= (gt.popHoldUntil || 0)) {
            gt.isPopped = false;
          }
          const gtWantPop = gt.isPopped ? 0 : -Math.PI * 0.48;
          gt.curPopRot += (gtWantPop - gt.curPopRot) * (1 - Math.exp(-9.0 * dt));
          if (gt.mesh) {
            gt.mesh.rotation.z = gt.curLeanZ;
            gt.mesh.rotation.x = gt.curPopRot + gt.curLeanX;
            gt.mesh.scale.set(directlyStepped ? 1.08 : 1.0, gt.curScaleY, 1.0);
          }
          if (gt.mat && gt.mat.color) {
            // Hue-shifted dark cool blue-green when stepped directly, warm base when released
            gt.mat.color.setHex(directlyStepped ? 0x4c7a78 : (gt.baseColorHex || 0xffffff));
          }

          if (gt.isSheet && gt.tex) {
            if (gt.tex.image === undefined && this._texCache["north_clumped_tall_grass_anim"] && this._texCache["north_clumped_tall_grass_anim"].image) {
              gt.tex.image = this._texCache["north_clumped_tall_grass_anim"].image;
              gt.tex.needsUpdate = true;
            }
            const fIdx = gt.stepped
              ? stepSeq[Math.floor((now * 0.009) + gt.phase) % stepSeq.length]
              : idleSeq[Math.floor((now10 * 0.005) + gt.phase) % idleSeq.length];
            if (fIdx !== gt.lastFrame) {
              gt.lastFrame = fIdx;
              gt.tex.offset.set(fIdx / 6, 0);
            }
          }
        }
      }
      if (this.northLakeActive && Array.isArray(this.northInteractables) && this.playerPos && (!this.houseState || this.houseState.floor === 0) && !(this.battleState && this.battleState.active)) {
        const px = this.playerPos.x, pz = this.playerPos.z;
        let hitInfo = null;
        for (let i = 0; i < this.northInteractables.length; i++) {
          const item = this.northInteractables[i];
          if (Math.hypot(px - item.x, pz - item.z) < item.r) { hitInfo = item; break; }
        }
        if (hitInfo && (this._lastNorthSignText !== hitInfo.id || (now - this._lastNorthSignAt) > 6500)) {
          this._lastNorthSignText = hitInfo.id;
          this._lastNorthSignAt = now;
          const descEl = typeof document !== "undefined" ? document.getElementById("hudZoneDesc") : null;
          if (descEl) descEl.textContent = hitInfo.desc;
        }
      }
      const pxG = this.playerPos ? this.playerPos.x : 999;
      const pzG = this.playerPos ? this.playerPos.z : 999;
      const gpLerp = 1 - Math.exp(-13 * dt);
      const curZoneTufts = this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior");
      const activeActors = [];
      if (this.playerPos) activeActors.push({ x: this.playerPos.x, z: this.playerPos.z });
      if (this.companion && this.companion.pos) activeActors.push({ x: this.companion.pos.x, z: this.companion.pos.z });
      for (let oi = 0; oi < this.overworldPokemon.length; oi++) {
        const opk = this.overworldPokemon[oi];
        if (opk && opk.zone === curZoneTufts && !opk.isFlying) activeActors.push({ x: opk.x, z: opk.z });
      }
      if (this.southForestActive) { this._updateGrassTuftList(this.southGrassTufts, now, dt, activeActors); this._updateSouthForestMotes(now, dt); }
      if (!this.northLakeActive && !this.southForestActive) this._updateGrassTuftList(this.palletGrassTufts, now, dt, activeActors);

      grassPatches.forEach((gp, i) => {
        if (gp.zone && gp.zone !== curZoneTufts) return;
        if (gp.mesh && !gp.is3DModel) {
          const dxG = gp.x - pxG, dzG = gp.z - pzG;
          const dG = Math.hypot(dxG, dzG);
          const steppedG = dG < 1.1;
          const nearG = dG < 2.1;
          let wantLZ = 0, wantLX = 0, wantSY = 1.0;
          if (nearG && dG > 0.02) {
            const pushG = Math.min(1.0, (2.1 - dG) / 1.2) * 0.24;
            wantLZ = -(dxG / dG) * pushG;
            wantLX = (dzG / dG) * pushG * 0.55;
          }
          if (steppedG) wantSY = 0.72;
          gp.curLZ = (gp.curLZ || 0) + (wantLZ - (gp.curLZ || 0)) * gpLerp;
          gp.curLX = (gp.curLX || 0) + (wantLX - (gp.curLX || 0)) * gpLerp;
          gp.curSY = (gp.curSY || 1) + (wantSY - (gp.curSY || 1)) * gpLerp;
          if (gp.curPopRot === undefined) gp.curPopRot = -Math.PI * 0.48;
          if ((this.battleState && this.battleState.active) || dG <= 8.6) {
            gp.isPopped = true;
            gp.popHoldUntil = now + 10000;
          } else if (gp.isPopped && dG > 9.8 && now >= (gp.popHoldUntil || 0)) {
            gp.isPopped = false;
          }
          const gpWantPop = gp.isPopped ? 0 : -Math.PI * 0.48;
          gp.curPopRot += (gpWantPop - gp.curPopRot) * (1 - Math.exp(-9.0 * dt));
          gp.mesh.rotation.z = gp.curLZ;
          gp.mesh.rotation.x = gp.curPopRot + gp.curLX;
          gp.mesh.scale.set(steppedG ? 1.07 : 1.0, gp.curSY, 1.0);
          if (gp.mat && gp.mat.color) gp.mat.color.setHex(steppedG ? 0x628c88 : 0xffffff);
        }
        if (gp.bushTex) {
          const fps = gp.hasPokemon ? 14 : 3.5;
          const fIdx = Math.floor((now * 0.001 * fps + i * 3)) % 16;
          if (fIdx !== gp.lastFrame) {
            gp.lastFrame = fIdx;
            gp.bushTex.offset.x = fIdx / 16;
          }
        }

        if (Array.isArray(gp.leaves)) {
          gp.leaves.forEach((lf) => {
            if (!gp.hasPokemon) {
              lf.mesh.visible = false;
              lf.mat.opacity = 0;
              return;
            }
            lf.mesh.visible = true;
            lf.age += dt;
            if (lf.age >= lf.life) lf.age = 0;
            const prog = lf.age / lf.life;
            const x = lf.startX + lf.side * prog * 0.45 + Math.sin(prog * Math.PI * 3.5) * 0.16;
            const y = Math.max(0.04, lf.startY * (1 - prog * 0.96));
            const z = lf.startZ + Math.cos(prog * Math.PI * 2) * 0.12;
            lf.mesh.position.set(x, y, z);
            lf.mesh.rotation.z = prog * Math.PI * 2.5 * lf.side;
            let op = 0.92;
            if (prog < 0.15) op = (prog / 0.15) * 0.92;
            else if (prog > 0.72) op = Math.max(0, (1 - prog) / 0.28) * 0.92;
            lf.mat.opacity = op;
          });
        }
      });

      const inBatNow = !!(this.battleState && this.battleState.active);

      this._wasInBattlePop = inBatNow;

      // Papercraft pop-up world objects (stand up during battle & near player; 10s cooldown before folding back down)
      if ((!this.houseState || this.houseState.floor === 0) && Array.isArray(this.envProps)) {
        const popLerp = 1 - Math.exp(-9.0 * dt);
        const flatRot = -Math.PI * 0.48;
        for (let i = 0; i < this.envProps.length; i++) {
          const ep = this.envProps[i];
          if (!ep || ep.isHouse || !ep.popPivot || ep.noPop || ep.isOuterBorder) continue;
          const epZone = ep.inNorthLake ? "northLake" : (ep.inSouthForest ? "southForest" : "exterior");
          if (epZone !== curZoneTufts) continue;
          const dPop = Math.hypot(pxG - ep.x, pzG - ep.z);
          const dbgPopR = (this.debugConfig && typeof this.debugConfig.popRadius === 'number') ? this.debugConfig.popRadius : 8.6;
          if (inBatNow || dPop <= dbgPopR) {
            ep.isPopped = true;
            ep.stayUp = true;
          }
          const wantPop = ep.isPopped ? 0 : flatRot;
          ep.curPopRot = (ep.curPopRot !== undefined ? ep.curPopRot : flatRot) + (wantPop - (ep.curPopRot !== undefined ? ep.curPopRot : flatRot)) * popLerp;
          ep.popPivot.rotation.x = ep.curPopRot;
          if (ep.shMesh && ep.shMesh.material) {
            const popFrac = Math.max(0, Math.min(1, 1 - Math.abs(ep.curPopRot / flatRot)));
            ep.shMesh.material.opacity = 0.18 + 0.68 * popFrac;
          }
        }
      }

      // Animal Crossing-style curved horizon in Lago Cristal (y -= 0.011 * dz^2)
      if (this.northLakeActive && this.playerPos) {
        const acPz = this.playerPos.z;
        const acK = (this.debugConfig && typeof this.debugConfig.horizonCurveK === 'number') ? this.debugConfig.horizonCurveK : 0.011;
        if (this._acUniforms && this._acUniforms.uPlayerZ) {
          this._acUniforms.uPlayerZ.value = acPz;
        }
        if (Array.isArray(this._northCurvedItems)) {
          for (let i = 0; i < this._northCurvedItems.length; i++) {
            const ci = this._northCurvedItems[i];
            if (ci && ci.obj) {
              const dz = ci.z - acPz;
              ci.obj.position.y = ci.baseY - acK * dz * dz;
            }
          }
        }
        if (Array.isArray(this.northGrassTufts)) {
          for (let i = 0; i < this.northGrassTufts.length; i++) {
            const gt = this.northGrassTufts[i];
            if (gt && gt.mesh) {
              const dz = gt.z - acPz;
              gt.mesh.position.y = -acK * dz * dz;
            }
          }
        }
        if (Array.isArray(this.envProps)) {
          for (let i = 0; i < this.envProps.length; i++) {
            const ep = this.envProps[i];
            if (!ep || !ep.inNorthLake || ep.isOuterBorder) continue;
            const dz = ep.z - acPz;
            const drop = acK * dz * dz;
            if (ep.popPivot) ep.popPivot.position.y = (ep.baseY || 0) - drop;
            if (ep.shMesh) ep.shMesh.position.y = 0.012 - drop;
          }
        }
        if (this.companion && this.companion.mesh && this.companion.pos) {
          const dzC = this.companion.pos.z - acPz;
          this.companion.mesh.position.y = 0.72 - acK * dzC * dzC;
        }
      } else if (this.companion && this.companion.mesh) {
        this.companion.mesh.position.y = 0.72;
      }

      if (this.playerSilhouetteMesh) {
        const inBatSil = !!(activeBattle || (this.battleState && this.battleState.active));
        const inHouseSil = !!(this.houseState && this.houseState.floor > 0);
        const showPlayerSil = !inBatSil && !inHouseSil;
        this.playerSilhouetteMesh.visible = showPlayerSil;
        if (showPlayerSil && this.playerMesh && this.playerSilhouetteMesh.material && this.playerSilhouetteMesh.material.map !== this.playerMesh.material.map) {
          this.playerSilhouetteMesh.material.map = this.playerMesh.material.map;
          this.playerSilhouetteMesh.material.needsUpdate = true;
        }
      }

      if (this.battleState && this.battleState.active) {
        const bs = this.battleState;
        // Battle-only Lucas idle loop + periodic cap-adjust animation (5x4 = 20 frames) or Dawn animation
        const isLucasBattle = this._latestCtx && this._latestCtx.state && this._latestCtx.state.characterId === "lucas";
        if (this.playerMesh && isLucasBattle && this._lucasBattleTex) {
          if (!bs.lucasBattleAnim) {
            bs.lucasBattleAnim = { phase: "idle", idleFrames: [0, 1, 2, 3, 4, 3, 2, 1], idleIdx: 0, idleTimer: 0, frame: 0, timer: 0 };
          }
          const la = bs.lucasBattleAnim;
          if (!Array.isArray(la.idleFrames) || !la.idleFrames.length) la.idleFrames = [0, 1, 2, 1];
          const stepDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
          let sheetFrame = 0;
          if (la.phase === "cap") {
            la.timer += stepDt;
            const capDur = 1 / 12;
            while (la.timer >= capDur) {
              la.timer -= capDur;
              la.frame += 1;
              if (la.frame >= 20) {
                la.phase = "idle";
                la.idleTimer = 0;
                la.idleIdx = 0;
                la.timer = 0;
                la.frame = 0;
                break;
              }
            }
            sheetFrame = la.phase === "cap" ? la.frame : la.idleFrames[0];
          } else {
            la.idleTimer += stepDt;
            la.timer += stepDt;
            const idleDur = 1 / 6;
            while (la.timer >= idleDur) {
              la.timer -= idleDur;
              la.idleIdx = (la.idleIdx + 1) % la.idleFrames.length;
            }
            if (la.idleTimer >= 7.0) {
              la.phase = "cap";
              la.frame = 0;
              la.timer = 0;
              la.idleTimer = 0;
              sheetFrame = 0;
            } else {
              sheetFrame = la.idleFrames[la.idleIdx];
            }
          }
          const colIdx = sheetFrame % 5;
          const rowIdx = Math.floor(sheetFrame / 5);
          if (this.playerMesh.material.map !== this._lucasBattleTex) {
            this.playerMesh.material.map = this._lucasBattleTex;
            this.playerMesh.material.needsUpdate = true;
            this._syncBattleAAVisuals();
          }
          this._lucasBattleTex.offset.set(colIdx / 5, 1 - (rowIdx + 1) / 4);
        } else if (this.playerMesh && bs.dawnAnim && (this._dawnCheerTex || this._dawnFistTex)) {
          const da = bs.dawnAnim;
          const stepDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
          let sheetFrame = 0;
          if (da.phase === "fist") {
            da.timer += stepDt;
            const fistDur = 1 / 15;
            while (da.timer >= fistDur) {
              da.timer -= fistDur;
              if (da.frame < da.fistFrames - 1) da.frame += 1;
            }
            sheetFrame = da.frame;
          } else if (da.phase === "cheer") {
            da.timer += stepDt;
            const cheerDur = 1 / 15;
            while (da.timer >= cheerDur) {
              da.timer -= cheerDur;
              da.frame += 1;
              if (da.frame >= da.cheerJumpFrames.length) {
                da.phase = "idle";
                da.idleTimer = 0;
                da.idleIdx = 0;
                da.timer = 0;
                da.frame = 0;
                break;
              }
            }
            sheetFrame = da.phase === "cheer" ? da.cheerJumpFrames[da.frame] : da.idleFrames[0];
          } else {
            da.idleTimer += stepDt;
            da.timer += stepDt;
            const idleDur = 1 / 6;
            while (da.timer >= idleDur) {
              da.timer -= idleDur;
              da.idleIdx = (da.idleIdx + 1) % da.idleFrames.length;
            }
            if (da.idleTimer >= 8.0) {
              da.phase = "cheer";
              da.frame = 0;
              da.timer = 0;
              da.idleTimer = 0;
              sheetFrame = da.cheerJumpFrames[0];
            } else {
              sheetFrame = da.idleFrames[da.idleIdx];
            }
          }
          const isFist = da.phase === "fist";
          const targetTex = isFist ? (this._dawnFistTex || this._dawnCheerTex) : (this._dawnCheerTex || this._dawnFistTex);
          const cols = isFist ? (da.fistCols || 5) : (da.cheerCols || 7);
          const rows = isFist ? (da.fistRows || 4) : (da.cheerRows || 3);
          const colIdx = sheetFrame % cols;
          const rowIdx = Math.floor(sheetFrame / cols);
          if (targetTex) {
            if (this.playerMesh.material.map !== targetTex) {
              this.playerMesh.material.map = targetTex;
              this.playerMesh.material.needsUpdate = true;
              this._syncBattleAAVisuals();
            }
            targetTex.offset.set(colIdx / cols, 1 - (rowIdx + 1) / rows);
          }
        }
        // Advance Inspector-2 multi-frame sprite sheet sequences (zero fake vertical bobbing!)
        [bs.allyObj, bs.enemyObj].forEach((obj, oi) => {
          if (obj && obj.anim && obj.anim.tex && obj.anim.frames > 1) {
            const fIdx = Math.floor((now * 0.010) + oi * 3) % obj.anim.frames;
            if (fIdx !== obj.anim.lastFrame) {
              obj.anim.lastFrame = fIdx;
              obj.anim.tex.offset.x = fIdx / obj.anim.frames;
            }
          }
          if (obj && obj.shadow) obj.shadow.position.y = 0.032 - obj.group.position.y;
        });

        let ax = -2.50 + (bs.aUx || 0) * 0.025, az = 0.15, ay = -(bs.aUy || 0) * 0.015;
        if (bs.allyAnim) {
          const p = (now - bs.allyAnim.start) / bs.allyAnim.dur;
          if (p >= 1) {
            if (bs.allyAnim.kind === "faint") {
              bs.allyObj.mat.opacity = 0;
              bs.allyObj.group.visible = false;
            } else {
              bs.allyObj.mat.color.setHex(0xffffff);
              bs.allyObj.mat.opacity = 1;
              if (bs.allyObj.mat.emissive) bs.allyObj.mat.emissive.setHex(0x000000);
              bs.allyObj.mat.emissiveIntensity = 0;
              const aS = bs.allyObj.baseScale || 1.65; bs.allyObj.group.scale.set(aS, aS, aS);
            }
            bs.allyAnim = null;
          } else if (bs.allyAnim.kind === "attack") {
            const k = Math.sin(p * Math.PI);
            ax += k * 1.15; az -= k * 0.65; ay += k * 0.35;
          } else if (bs.allyAnim.kind === "faint") {
            ay -= p * 1.35;
            const aS = bs.allyObj.baseScale || 1.65; bs.allyObj.group.scale.set(aS * (1 + p * 0.12), aS * Math.max(0.15, 1 - p * 0.85), aS);
            bs.allyObj.mat.opacity = Math.max(0, 1 - p);
          } else {
            ax -= Math.sin(p * Math.PI * 4) * 0.26;
            const blinkOn = Math.floor(p * 8) % 2 === 0;
            bs.allyObj.mat.opacity = blinkOn ? 0.22 : 1.0;
            if (bs.allyObj.mat.emissive) bs.allyObj.mat.emissive.setHex(blinkOn ? 0xef4444 : 0x000000);
            bs.allyObj.mat.emissiveIntensity = blinkOn ? 0.75 : 0;
          }
        }
        bs.allyObj.group.position.set(ax, ay, az);

        let ex = 4.75 + (bs.eUx || 0) * 0.025, ez = -1.45, ey = -(bs.eUy || 0) * 0.015;
        if (bs.enemyAnim) {
          const p = (now - bs.enemyAnim.start) / bs.enemyAnim.dur;
          if (p >= 1) {
            if (bs.enemyAnim.kind === "faint") {
              bs.enemyObj.mat.opacity = 0;
              bs.enemyObj.group.visible = false;
            } else {
              bs.enemyObj.mat.color.setHex(0xffffff);
              bs.enemyObj.mat.opacity = 1;
              if (bs.enemyObj.mat.emissive) bs.enemyObj.mat.emissive.setHex(0x000000);
              bs.enemyObj.mat.emissiveIntensity = 0;
              const eS = bs.enemyObj.baseScale || 1.32; bs.enemyObj.group.scale.set(eS, eS, eS);
            }
            bs.enemyAnim = null;
          } else if (bs.enemyAnim.kind === "attack") {
            const k = Math.sin(p * Math.PI);
            ex -= k * 1.15; ez += k * 0.65; ey += k * 0.35;
          } else if (bs.enemyAnim.kind === "faint") {
            ey -= p * 1.35;
            const eS = bs.enemyObj.baseScale || 1.32; bs.enemyObj.group.scale.set(eS * (1 + p * 0.12), eS * Math.max(0.15, 1 - p * 0.85), eS);
            bs.enemyObj.mat.opacity = Math.max(0, 1 - p);
          } else {
            ex += Math.sin(p * Math.PI * 4) * 0.26;
            const blinkOn = Math.floor(p * 8) % 2 === 0;
            bs.enemyObj.mat.opacity = blinkOn ? 0.22 : 1.0;
            if (bs.enemyObj.mat.emissive) bs.enemyObj.mat.emissive.setHex(blinkOn ? 0xef4444 : 0x000000);
            bs.enemyObj.mat.emissiveIntensity = blinkOn ? 0.75 : 0;
          }
        }
        bs.enemyObj.group.position.set(ex, ey, ez);
      }

      if (camera) {
        this._lastCamera = camera;
        if (Array.isArray(this._turntableProps) && this._turntableProps.length > 0 && camera.position) {
          const stepAng = (Math.PI * 2) / 8;
          for (let ti = 0; ti < this._turntableProps.length; ti++) {
            const tp = this._turntableProps[ti];
            if (!tp || !tp.tex || !tp.tex.offset) continue;
            if (this.camFreeLook) {
              const yaw = Math.atan2(camera.position.x - tp.x, camera.position.z - tp.z);
              let idx = Math.round(yaw / stepAng) % (tp.frames || 8);
              if (idx < 0) idx += (tp.frames || 8);
              tp.tex.offset.x = idx / (tp.frames || 8);
              if (tp.pivot && tp.pivot.rotation) tp.pivot.rotation.y = yaw;
            } else {
              tp.tex.offset.x = 0;
              if (tp.pivot && tp.pivot.rotation) tp.pivot.rotation.y = 0;
            }
          }
        }
        let wantPos, wantLook;
        if (this._teleTrans && this._teleTrans.active) {
          const tp = this._teleTrans.p;
          const arc = Math.sin(tp * Math.PI);
          wantPos = new THREE.Vector3(this.playerPos.x * 0.45, 13.5 + arc * 10.5, this.playerPos.z * 0.45 + 16.5 + arc * 12.0);
          wantLook = new THREE.Vector3(this.playerPos.x * 0.5, 0.8 + this.playerPos.y * 0.4, this.playerPos.z * 0.5);
        } else if (this._buildingCamOverride) {
          const bco = this._buildingCamOverride;
          wantPos = new THREE.Vector3(bco.position.x, bco.position.y, bco.position.z);
          wantLook = new THREE.Vector3(bco.lookAt.x, bco.lookAt.y, bco.lookAt.z);
          if (typeof camera.fov === "number" && bco.fovDeg && camera.fov !== bco.fovDeg) {
            camera.fov = bco.fovDeg;
            if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
          }
        } else if (this.battleState && this.battleState.active) {
          const bs = this.battleState;
          wantPos = new THREE.Vector3(bs.cx - 3.6, 7.6, bs.cz + 14.2);
          wantLook = new THREE.Vector3(bs.cx + 0.45, 0.55, bs.cz - 0.7);
        } else if (this.houseState && (this.houseState.floor > 0 || this.houseState.paperTrans)) {
          const hs = this.houseState;
          let zMul = 1.0;
          if (hs.paperTrans) {
            const p = hs.paperTrans.p || 0;
            const pulse = p < 0.52 ? (p / 0.52) : (1.0 - (p - 0.52) / 0.48);
            zMul = 1.0 - 0.26 * Math.max(0, Math.min(1, pulse));
          }
          const yOff = (this.playerPos.y || (hs.floor === 2 ? 2.8 : 0));
          wantPos = new THREE.Vector3(this.playerPos.x, 12.0 * zMul + yOff, this.playerPos.z + 11.2 * zMul);
          wantLook = new THREE.Vector3(this.playerPos.x, 0.6 + yOff, this.playerPos.z - 0.5);
        } else {
          // Feichtmeir 45-deg (1:1 exact) top-down volume projection baseline + seamless Giant Tree zoom-in & lower front angle
          const tzBlend = (this.giantTreeState && !this.northLakeActive && !this.southForestActive) ? (this.giantTreeState.zoomBlend || 0) : 0;
          const appBlend = (this.giantTreeState && !this.northLakeActive && !this.southForestActive) ? (this.giantTreeState.approachBlend || 0) : 0;
          const freeZ = (this.camFreeLook ? this.camZoom : 1.0) * ((this.debugConfig && this.debugConfig.camZoomScale) || 1.0);
          let underArch = 0;
          if (this.southForestActive && this.playerPos && Array.isArray(this._southForestArches)) {
            for (let ai = 0; ai < this._southForestArches.length; ai++) {
              const a = this._southForestArches[ai];
              if (Math.abs(this.playerPos.x - a.x) < 1.85 && Math.abs(this.playerPos.z - a.z) < 1.55) {
                underArch = 1; break;
              }
            }
          }
          this._archCamBlend = (this._archCamBlend || 0) + (underArch - (this._archCamBlend || 0)) * Math.min(1, dt * 5.0);
          const archDip = this._archCamBlend || 0;
          const baseDist = 11.8 * (1.0 - tzBlend * 0.25 - appBlend * 0.10 - archDip * 0.10) * freeZ;
          const baseH = (11.8 * (1.0 - tzBlend * 0.55 - appBlend * 0.18 - archDip * 0.14) + (this.camFreeLook ? this.camPitch * 9.5 : 0)) * freeZ;
          const yaw = this.camFreeLook ? this.camYaw : 0;
          const ox = Math.sin(yaw) * baseDist;
          const oz = Math.cos(yaw) * baseDist;
          let camTargetX = this.playerPos.x;
          let camTargetZ = this.playerPos.z;
          if (!this.camFreeLook && !(this.giantTreeState && this.giantTreeState.floor > 0)) {
            const camDist = Math.hypot(oz, Math.max(4.5, baseH));
            const halfVisH = Math.tan(((camera.fov || 44) * 0.5) * Math.PI / 180) * camDist;
            const halfVisW = halfVisH * (camera.aspect || 1.65);
            const edgeX = this.northLakeActive ? 15.4 : 18.2;
            const edgeZ = this.northLakeActive ? 13.4 : 17.6;
            const clampX = Math.max(0, edgeX - halfVisW);
            camTargetX = Math.max(-clampX, Math.min(clampX, camTargetX));
            const maxZ = Math.max(-6, edgeZ - halfVisH);
            camTargetZ = Math.min(maxZ, camTargetZ);
          }
          const pyOff = (this.playerPos.y || 0);
          const minCamH = tzBlend > 0.1 ? 2.4 : 4.5;
          wantPos = new THREE.Vector3(camTargetX + ox, Math.max(minCamH, baseH) + pyOff, camTargetZ + oz);
          wantLook = new THREE.Vector3(camTargetX, 0.6 + pyOff, camTargetZ - 0.5 * Math.cos(yaw));
          if (this.pixel3DMode) {
            const snap = 0.045;
            wantPos.x = Math.round(wantPos.x / snap) * snap;
            wantPos.z = Math.round(wantPos.z / snap) * snap;
            wantLook.x = Math.round(wantLook.x / snap) * snap;
            wantLook.z = Math.round(wantLook.z / snap) * snap;
          }
          // Align ALL 2D billboards (Dawn, companions, trees, signs, rocks, waterfall, grass) to camera yaw
          if (this.playerMesh) this.playerMesh.rotation.y = yaw;
          if (this.companion && this.companion.mesh) this.companion.mesh.rotation.y = yaw;
          // World props stay fixed at their placed angles (only Dawn & companion face camera)

        }
        if (!this._camCurPos) this._camCurPos = wantPos.clone();
        if (!this._camCurLook) this._camCurLook = wantLook.clone();
        const camRate = (this.houseState && this.houseState.paperTrans) ? 16.0 : 7.5;
        const k = 1 - Math.exp(-camRate * dt);
        this._camCurPos.lerp(wantPos, k);
        this._camCurLook.lerp(wantLook, k);
        camera.position.copy(this._camCurPos);
        camera.lookAt(this._camCurLook);
        if (this.battleState && this.battleState.active) {
          if (this.playerMesh) this.playerMesh.quaternion.copy(camera.quaternion);
          if (this.battleState.allyObj && this.battleState.allyObj.mesh) {
            this.battleState.allyObj.mesh.quaternion.copy(camera.quaternion);
          }
          if (this.battleState.enemyObj && this.battleState.enemyObj.mesh) {
            this.battleState.enemyObj.mesh.quaternion.copy(camera.quaternion);
          }
        }

        if (this.parallaxHorizon && this.parallaxHorizon.tex) {
          this.parallaxHorizon.tex.offset.x = (-camera.position.x * 0.0045) + (camera.position.z * 0.0012);
        }

        this._updateOcclusionFade(dt, camera, grassPatches);
      }

      const compEl = document.getElementById("hudCompass");
      if (compEl) {
        const dirLabels = ["SUR", "OESTE", "NORTE", "ESTE"];
        if (this.battleState && this.battleState.active) {
          compEl.textContent = "MUNDO 2.5D · BATALLA";
        } else if (this.houseState && this.houseState.floor > 0) {
          compEl.textContent = `CASA P${this.houseState.floor} · ${dirLabels[this.playerDir] || "SUR"}`;
        } else {
          compEl.textContent = `MUNDO 2.5D v112q · ${dirLabels[this.playerDir] || "SUR"}`;
        }
      }
    }
  };

  PG1_WORLD_25D.getBuildingPerspectives = function () {
    return global.PG1_BUILDING_PERSPECTIVES ? global.PG1_BUILDING_PERSPECTIVES.listPerspectives() : [];
  };
  PG1_WORLD_25D.setBuildingPerspective = function (presetId, target, radius) {
    if (!global.PG1_BUILDING_PERSPECTIVES) return null;
    const tgt = target || (this.houseState ? { x: this.houseState.x, y: 1.5, z: this.houseState.z } : { x: 0, y: 1.5, z: 0 });
    const pose = global.PG1_BUILDING_PERSPECTIVES.computeCameraPose(presetId, tgt, radius || 13.5);
    this._buildingCamOverride = pose;
    return pose;
  };
  PG1_WORLD_25D.clearBuildingPerspective = function () {
    this._buildingCamOverride = null;
  };
  PG1_WORLD_25D.createWhiteboxBuilding = function (opts) {
    if (!global.PG1_BUILDING_PERSPECTIVES) return null;
    const wb = global.PG1_BUILDING_PERSPECTIVES.makeWhiteboxBuildingGroup(THREE, opts);
    if (wb && wb.group && (!opts || opts.addToWorld !== false) && this.worldGroupRef) {
      this.worldGroupRef.add(wb.group);
    }
    return wb;
  };

  global.PG1_WORLD_25D = PG1_WORLD_25D;
})(window);
