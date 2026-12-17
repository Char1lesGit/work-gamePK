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
    _zoneRadii: { exterior: 22.5, southForest: 22.0, northLake: 18.5 },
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
      tex._keepAlive = true;
      if (tex !== baseTex) {
        if (baseTex.image) {
          tex.image = baseTex.image;
        } else {
          baseTex._clones = baseTex._clones || [];
          baseTex._clones.push(tex);
        }
      }
      if (tex.repeat && typeof tex.repeat.set === "function") tex.repeat.set(1 / (def.frames || 8), 1);
      if (tex.offset && typeof tex.offset.set === "function") tex.offset.set(0, 0);
      tex.needsUpdate = true;
      return { tex, def };
    },
    debugConfig: {
      walkSpeed: 6.2,
      runSpeed: 10.0,
      popRadius: 8.6,
      camZoomScale: 1.30,
      circleMargin: 0.55,
      telekinesisDur: 1.20,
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
        camZoomScale: 1.30, circleMargin: 0.55, telekinesisDur: 1.20, horizonCurveK: 0.011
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

    _loadB64Tex(key, b64, smooth = false, warmCharacter = false) {
      if (this._texCache[key]) return this._texCache[key];
      const tex = new THREE.Texture();
      tex._keepAlive = true;
      tex._clones = [];
      tex.generateMipmaps = false;
      tex.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
      tex.minFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
      if (b64) {
        const img = new Image();
        img.onload = () => {
          let finalImg = img;
          if (warmCharacter) {
            try {
              const cw = img.width || 1, ch = img.height || 1;
              const wc = document.createElement("canvas");
              wc.width = cw; wc.height = ch;
              const wctx = wc.getContext("2d");
              if (wctx) {
                wctx.drawImage(img, 0, 0, cw, ch);
                const idata = wctx.getImageData(0, 0, cw, ch);
                const d = idata.data;
                for (let pi = 0; pi < d.length; pi += 4) {
                  const a = d[pi + 3];
                  if (a < 10) continue;
                  const r = d[pi], g = d[pi + 1], b = d[pi + 2];
                  if (r < 42 && g < 42 && b < 42) {
                    // Hue-shift harsh #000000 outline to warm espresso-brown
                    d[pi] = Math.min(255, Math.round(r * 0.72 + 44));
                    d[pi + 1] = Math.min(255, Math.round(g * 0.68 + 30));
                    d[pi + 2] = Math.min(255, Math.round(b * 0.62 + 22));
                  } else {
                    // Soften DS saturation (20%) and warm up toward world sunlight
                    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                    const rs = r + (lum - r) * 0.20;
                    const gs = g + (lum - g) * 0.20;
                    const bs = b + (lum - b) * 0.20;
                    d[pi] = Math.min(255, Math.max(0, Math.round(rs * 1.03 + 5)));
                    d[pi + 1] = Math.min(255, Math.max(0, Math.round(gs * 1.00 + 2)));
                    d[pi + 2] = Math.min(255, Math.max(0, Math.round(bs * 0.90)));
                  }
                }
                wctx.putImageData(idata, 0, 0);
                finalImg = wc;
              }
            } catch (_) {}
          }
          tex.image = finalImg;
          tex.needsUpdate = true;
          if (Array.isArray(tex._clones)) {
            for (let ci = 0; ci < tex._clones.length; ci++) {
              const cl = tex._clones[ci];
              if (cl) { cl.image = finalImg; cl.needsUpdate = true; }
            }
          }
        };
        img.src = b64.startsWith("data:") ? b64 : `data:image/png;base64,${b64}`;
      }
      this._texCache[key] = tex;
      return tex;
    },

    _loadCompressedSpriteTex(key, b64, maxDim = 64) {
      const cacheKey = `${key}_cmp_${maxDim}`;
      if (this._texCache[cacheKey]) return this._texCache[cacheKey];
      const tex = new THREE.Texture();
      tex._keepAlive = true;
      tex._compressed = true;
      tex._maxDim = maxDim;
      tex.generateMipmaps = false;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.LinearFilter;
      if (b64) {
        const img = new Image();
        img.onload = () => {
          try {
            if (typeof document !== "undefined" && img.width && img.height) {
              const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
              const cw = Math.max(16, Math.round(img.width * scale));
              const ch = Math.max(16, Math.round(img.height * scale));
              const c = document.createElement("canvas");
              c.width = cw; c.height = ch;
              const cctx = c.getContext("2d");
              if (cctx) {
                cctx.imageSmoothingEnabled = true;
                if ("imageSmoothingQuality" in cctx) cctx.imageSmoothingQuality = "medium";
                cctx.drawImage(img, 0, 0, cw, ch);
                tex.image = c;
                tex.needsUpdate = true;
                return;
              }
            }
          } catch (_) {}
          tex.image = img;
          tex.needsUpdate = true;
        };
        img.src = b64.startsWith("data:") ? b64 : `data:image/png;base64,${b64}`;
      }
      this._texCache[cacheKey] = tex;
      return tex;
    },

    _ensureDawnTextures() {
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const idlePatch = global.__PG1_IDLE_PATCH__ || {};
      const lucasIdleB64 = idlePatch.lucas_idle || assets.lucas_idle;
      const dawnIdleB64 = idlePatch.dawn_idle || assets.dawn_idle;
      if (!this._lucasBattleTex && assets.lucas_battle_intro) {
        this._lucasBattleTex = this._loadB64Tex("lucas_battle_hd", assets.lucas_battle_intro, false, true);
        this._lucasBattleTex.repeat.set(1 / 5, 1 / 4);
        this._lucasBattleTex.offset.set(0, 3 / 4);
      }
      if (!this._lucasIdleTex && lucasIdleB64) {
        this._lucasIdleTex = this._loadB64Tex("lucas_idle_hd", lucasIdleB64, false, true);
        this._lucasIdleTex.repeat.set(1, 1 / 4);
        this._lucasIdleTex.offset.set(0, 3 / 4);
      }
      if (!this._lucasWalkTex && assets.lucas_walk) {
        this._lucasWalkTex = this._loadB64Tex("lucas_walk_hd", assets.lucas_walk, false, true);
        this._lucasWalkTex.repeat.set(1 / 4, 1 / 4);
        this._lucasWalkTex.offset.set(0, 3 / 4);
      }
      if (!this._dawnIdleTex && dawnIdleB64) {
        this._dawnIdleTex = this._loadB64Tex("dawn_idle_hd", dawnIdleB64, false);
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
        if (!this._lanternGlowTex) {
          const c = document.createElement("canvas");
          c.width = 128; c.height = 128;
          const g = c.getContext("2d");
          const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
          grad.addColorStop(0, "rgba(255, 200, 110, 0.42)");
          grad.addColorStop(0.45, "rgba(255, 165, 70, 0.16)");
          grad.addColorStop(1, "rgba(255, 150, 60, 0)");
          g.fillStyle = grad;
          g.fillRect(0, 0, 128, 128);
          this._lanternGlowTex = new THREE.CanvasTexture(c);
        }
        if (!this._lanternGlowGeo) this._lanternGlowGeo = new THREE.PlaneGeometry(4.2, 3.2);
        if (!this._lanternGlowMat) {
          this._lanternGlowMat = new THREE.MeshBasicMaterial({ map: this._lanternGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        }
        const pool = new THREE.Mesh(this._lanternGlowGeo, this._lanternGlowMat);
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
      const tex = this._loadB64Tex("prop_house", assets.house);
      if (tex) tex._keepAlive = true;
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
      const isBorderTree = !!(opts && opts.isOuterBorder && (key === "tree" || key === "forest_oak_tree"));
      const tex = ttLoaded
        ? ttLoaded.tex
        : (isBorderTree ? this._loadCompressedSpriteTex(`prop_${key}`, b64, 64) : this._loadB64Tex(`prop_${key}`, b64));

      const tilt = opts.tilt !== undefined ? opts.tilt : -0.22;
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.35,
        roughness: 0.86,
        metalness: 0.04,
        side: THREE.DoubleSide
      });
      const defWindAmp = (opts && typeof opts.windAmp === "number") ? opts.windAmp
        : (key.startsWith("clumped_tall_grass") ? 0.22
          : ((key === "tree" || key === "forest_oak_tree" || key === "forest_arch_trees") ? 0.055
            : (key.startsWith("bush") ? 0.075 : 0.0)));
      const defPlayerBend = (opts && typeof opts.playerBend === "number") ? opts.playerBend
        : (key.startsWith("clumped_tall_grass") ? 0.42 : (key.startsWith("bush") ? 0.14 : 0.0));
      this._applyPropSnowShader(mat, {
        texelY: key.startsWith("rock") ? (1.0 / 32.0) : (1.0 / 64.0),
        minV: (key === "tree" || key === "forest_oak_tree" || key === "forest_arch_trees") ? 0.32 : (key.startsWith("rock") ? 0.08 : 0.24),
        isGroundProp: key.startsWith("rock"),
        windAmp: defWindAmp,
        playerBend: defPlayerBend
      });
      if (!isBorderTree) {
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
      }
      const crossKeys = {};
      let mesh = null;
      const baseY = (opts && typeof opts.baseY === "number") ? opts.baseY : 0;
      const popPivot = new THREE.Group();
      popPivot.position.set(x, baseY, z);
      const isOuterBorder = !!(opts && (opts.noPop || opts.isOuterBorder));
      const flatRot = -Math.PI * 0.48;
      const initRot = isOuterBorder ? 0 : flatRot;
      popPivot.rotation.x = initRot;

      const useStripCutout = (key === "tree" || key === "forest_oak_tree" || key === "forest_arch_trees" || key.startsWith("bush") || !!(opts && opts.inNorthLake));
      const propGeom = (useStripCutout && tex) ? this._buildStripCutoutGeometry(`prop_${key}`, tex, w, h, h >= 3.0 ? 8 : 6) : new THREE.PlaneGeometry(w, h);
      mesh = new THREE.Mesh(propGeom, mat);
      if (useStripCutout && tex) this._applyStripCutoutAsync(mesh, `prop_${key}`, tex, w, h, h >= 3.0 ? 8 : 6);
      mesh.position.set(0, h * 0.48, 0);
      mesh.rotation.x = tilt;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      popPivot.add(mesh);
      targetGroup.add(popPivot);

      const shMesh = (opts && opts.noShadow) ? null : this._addSilhouetteShadow(targetGroup, key, x, z, w, h, { y: baseY + 0.025 });
      const inNorthLake = !!(opts && opts.inNorthLake);
      const inSouthForest = !!(opts && opts.inSouthForest);
      this.envProps.push({
        mesh, popPivot, baseY, curPopRot: initRot, isPopped: isOuterBorder,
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

    // === GTA6-style Stacked Horizontal Strip Cutout Geometry (reduces transparent overdraw) ===
    _buildStripCutoutGeometry(cacheKey, tex, w, h, numStrips) {
      if (typeof THREE === "undefined" || !THREE.BufferGeometry || !THREE.Float32BufferAttribute) {
        return new THREE.PlaneGeometry(w, h);
      }
      if (!this._stripGeomCache) this._stripGeomCache = Object.create(null);
      const strips = numStrips || 8;
      const fullKey = `${cacheKey}|${w.toFixed(3)}|${h.toFixed(3)}|${strips}`;
      if (this._stripGeomCache[fullKey]) return this._stripGeomCache[fullKey];

      if (tex && tex.repeat && (Math.abs(tex.repeat.x - 1) > 0.01 || Math.abs(tex.repeat.y - 1) > 0.01)) {
        return new THREE.PlaneGeometry(w, h);
      }
      const img = tex && tex.image;
      const iw = img && (img.naturalWidth || img.width) || 0;
      const ih = img && (img.naturalHeight || img.height) || 0;
      if (!img || iw < 4 || ih < 4 || typeof document === "undefined") {
        return new THREE.PlaneGeometry(w, h);
      }
      let data = null;
      try {
        const cv = document.createElement("canvas");
        cv.width = iw; cv.height = ih;
        const ctx = cv.getContext("2d", { willReadFrequently: true });
        if (!ctx) return new THREE.PlaneGeometry(w, h);
        ctx.drawImage(img, 0, 0, iw, ih);
        data = ctx.getImageData(0, 0, iw, ih).data;
      } catch (e) {
        return new THREE.PlaneGeometry(w, h);
      }

      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      let vCount = 0;

      for (let s = 0; s < strips; s++) {
        const y0 = Math.floor((s * ih) / strips);
        const y1 = Math.floor(((s + 1) * ih) / strips);
        if (y1 <= y0) continue;
        let xMin = iw, xMax = -1;
        for (let py = y0; py < y1; py++) {
          const rowOff = py * iw * 4;
          for (let px = 0; px < iw; px++) {
            if (data[rowOff + px * 4 + 3] > 24) {
              if (px < xMin) xMin = px;
              if (px > xMax) xMax = px;
            }
          }
        }
        if (xMax < xMin) continue;
        // 1px safety pad to keep crisp pixel-art edges
        xMin = Math.max(0, xMin - 1);
        xMax = Math.min(iw - 1, xMax + 1);

        const u0 = xMin / iw;
        const u1 = (xMax + 1) / iw;
        // Canvas Y=0 is top (UV v=1), Y=ih is bottom (UV v=0)
        const vTop = 1.0 - (y0 / ih);
        const vBot = 1.0 - (y1 / ih);

        const lx0 = (u0 - 0.5) * w;
        const lx1 = (u1 - 0.5) * w;
        const lyTop = (vTop - 0.5) * h;
        const lyBot = (vBot - 0.5) * h;

        positions.push(
          lx0, lyBot, 0,
          lx1, lyBot, 0,
          lx1, lyTop, 0,
          lx0, lyTop, 0
        );
        normals.push(
          0, 0, 1,
          0, 0, 1,
          0, 0, 1,
          0, 0, 1
        );
        uvs.push(
          u0, vBot,
          u1, vBot,
          u1, vTop,
          u0, vTop
        );
        indices.push(
          vCount, vCount + 1, vCount + 2,
          vCount, vCount + 2, vCount + 3
        );
        vCount += 4;
      }

      if (vCount === 0) return new THREE.PlaneGeometry(w, h);
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
      geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geom.setIndex(indices);
      geom.computeBoundingSphere();
      this._stripGeomCache[fullKey] = geom;
      return geom;
    },

    _applyStripCutoutAsync(mesh, cacheKey, tex, w, h, numStrips) {
      if (!mesh || !tex) return;
      const tryBuild = () => {
        if (!mesh.geometry) return;
        const img = tex.image;
        const iw = img && (img.naturalWidth || img.width) || 0;
        if (iw >= 4) {
          const g = this._buildStripCutoutGeometry(cacheKey, tex, w, h, numStrips || 8);
          if (g && g !== mesh.geometry) mesh.geometry = g;
        }
      };
      const img = tex.image;
      if (img && (img.complete || (img.naturalWidth || img.width) >= 4)) {
        tryBuild();
      } else if (img && typeof img.addEventListener === "function") {
        img.addEventListener("load", tryBuild, { once: true });
      }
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
        uPlayerPos: { value: v2(0, 999) },
        uBattleAllyPos: { value: v2(0, 9999) },
        uBattleEnemyPos: { value: v2(0, 9999) },
        uBattleActive: { value: 0.0 },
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

      // White Smoke / Mist Fog Batch (1 DrawCall: 28 drifting procedural-noise white fog wisps)
      if (this._mistBatch && this._mistBatch.parent) this._mistBatch.parent.remove(this._mistBatch);
      const MIST_COUNT = 28;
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
            float radial = smoothstep(1.0, 0.08, length(centered));
            vec2 flow = vUv * 3.0 + vec2(uWeatherTime * (0.14 + vSeed * 0.08), -uWeatherTime * 0.04 + vSeed * 11.0);
            float n1 = mNoise(flow);
            float n2 = mNoise(flow * 2.15 + vec2(4.2, 1.7));
            float wisp = smoothstep(0.20, 0.76, 0.65 * n1 + 0.35 * n2);
            float alpha = radial * wisp * uMistIntensity * 0.56;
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

    // 5-stage (every 20%) pixel-art top-edge snow cap + GPU wind & player-bend shader
    _applyPropSnowShader(mat, opts) {
      if (!mat || mat._propSnowShaded) return mat;
      mat._propSnowShaded = true;
      const wU = this._ensureWeatherUniforms();
      const texelY = (opts && opts.texelY) ? opts.texelY : (1.0 / 64.0);
      const minV = (opts && opts.minV !== undefined) ? opts.minV : 0.22;
      const isBridge = !!(opts && opts.isBridge);
      const isGroundProp = !!(opts && opts.isGroundProp);
      const windAmp = (opts && typeof opts.windAmp === "number") ? opts.windAmp : 0.0;
      const windFreq = (opts && typeof opts.windFreq === "number") ? opts.windFreq : 1.65;
      const playerBend = (opts && typeof opts.playerBend === "number") ? opts.playerBend : 0.0;
      const hasWind = (windAmp > 0.001 || playerBend > 0.001) ? 1 : 0;

      mat.customProgramCacheKey = () => `pg1_prop_v2_${mat.map ? 1 : 0}_${isBridge ? 1 : 0}_${isGroundProp ? 1 : 0}_${hasWind}`;

      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uSnowAmount = wU.uSnowAmount;
        shader.uniforms.uWeatherTime = wU.uWeatherTime;
        shader.uniforms.uPlayerPos = wU.uPlayerPos;
        shader.uniforms.uBattleAllyPos = wU.uBattleAllyPos;
        shader.uniforms.uBattleEnemyPos = wU.uBattleEnemyPos;
        shader.uniforms.uBattleActive = wU.uBattleActive;
        shader.uniforms.uSnowTexelY = { value: texelY };
        shader.uniforms.uSnowMinV = { value: minV };
        shader.uniforms.uSnowBridge = { value: isBridge ? 1.0 : 0.0 };
        shader.uniforms.uSnowGround = { value: isGroundProp ? 1.0 : 0.0 };
        shader.uniforms.uWindAmp = { value: windAmp };
        shader.uniforms.uWindFreq = { value: windFreq };
        shader.uniforms.uPlayerBend = { value: playerBend };

        shader.vertexShader = `
          uniform float uWeatherTime;
          uniform vec2 uPlayerPos;
          uniform vec2 uBattleAllyPos;
          uniform vec2 uBattleEnemyPos;
          uniform float uBattleActive;
          uniform float uWindAmp;
          uniform float uWindFreq;
          uniform float uPlayerBend;
          varying vec2 vSnowLocalUv;
          varying float vStepShade;
        ` + shader.vertexShader
          .replace(
            "#include <uv_vertex>",
            "#include <uv_vertex>\n#ifdef USE_UV\n  vSnowLocalUv = uv;\n#else\n  vSnowLocalUv = vec2(0.5, 0.5);\n#endif"
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            vStepShade = 0.0;
            if (uWindAmp > 0.001 || uPlayerBend > 0.001) {
              vec4 wpBase = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
              #ifdef USE_INSTANCING
                wpBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
              #endif
              #ifdef USE_UV
                float hFactor = clamp((uv.y - 0.08) / 0.92, 0.0, 1.0);
              #else
                float hFactor = 0.5;
              #endif
              if (uWindAmp > 0.001) {
                float phase = wpBase.x * 0.73 + wpBase.z * 0.59;
                float gust = sin(uWeatherTime * uWindFreq + phase) * 0.72 + sin(uWeatherTime * (uWindFreq * 2.15) + phase * 1.7) * 0.28;
                transformed.x += gust * uWindAmp * hFactor * hFactor;
                transformed.z += gust * (uWindAmp * 0.35) * hFactor * hFactor;
              }
              if (uPlayerBend > 0.001) {
                vec2 dPl = wpBase.xz - uPlayerPos;
                float distPl = length(dPl);
                float push = 1.0 - smoothstep(0.25, 1.25, distPl);
                if (push > 0.001) {
                  vec2 dirPl = (distPl > 0.001) ? (dPl / distPl) : vec2(1.0, 0.0);
                  transformed.x += dirPl.x * push * uPlayerBend * hFactor;
                  transformed.z += dirPl.y * push * uPlayerBend * hFactor;
                  transformed.y -= push * (uPlayerBend * 0.42) * hFactor;
                  vStepShade = push;
                }
              }
              if (uBattleActive > 0.5 && uPlayerBend > 0.001) {
                vec2 dBA = wpBase.xz - uBattleAllyPos;
                float distBA = length(dBA);
                float pushBA = 1.0 - smoothstep(0.9, 3.0, distBA);
                vec2 dBE = wpBase.xz - uBattleEnemyPos;
                float distBE = length(dBE);
                float pushBE = 1.0 - smoothstep(0.9, 3.0, distBE);
                float bPush = max(pushBA, pushBE);
                if (bPush > 0.001) {
                  vec2 bDir = pushBA >= pushBE
                    ? ((distBA > 0.001) ? (dBA / distBA) : vec2(1.0, 0.0))
                    : ((distBE > 0.001) ? (dBE / distBE) : vec2(1.0, 0.0));
                  transformed.x += bDir.x * bPush * 0.78 * hFactor;
                  transformed.z += bDir.y * bPush * 0.78 * hFactor;
                  transformed.y -= bPush * 0.92 * hFactor;
                  vStepShade = max(vStepShade, bPush * 0.85);
                }
              }
            }`
          );

        shader.fragmentShader = `
          uniform float uSnowAmount;
          uniform float uSnowTexelY;
          uniform float uSnowMinV;
          uniform float uSnowBridge;
          uniform float uSnowGround;
          varying vec2 vSnowLocalUv;
          varying float vStepShade;
        ` + shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          #ifdef USE_MAP
          if (vStepShade > 0.08) {
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.48, 0.47), clamp(vStepShade * 0.42, 0.0, 0.42));
          }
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
      if (wU.uPlayerPos && this.playerPos) {
        wU.uPlayerPos.value.set(this.playerPos.x, this.playerPos.z);
      }
      if (wU.uBattleActive && wU.uBattleAllyPos && wU.uBattleEnemyPos) {
        if (this.battleState && this.battleState.active && this.battleState.allyObj && this.battleState.enemyObj) {
          const bs = this.battleState;
          wU.uBattleActive.value = 1.0;
          wU.uBattleAllyPos.value.set(bs.cx + bs.allyObj.group.position.x, bs.cz + bs.allyObj.group.position.z);
          wU.uBattleEnemyPos.value.set(bs.cx + bs.enemyObj.group.position.x, bs.cz + bs.enemyObj.group.position.z);
        } else {
          wU.uBattleActive.value = 0.0;
        }
      }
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
          this._sceneRef.fog.density = mode === "mist" ? 0.036 : (mode === "storm" ? 0.015 : (mode === "snow" ? 0.013 : (mode === "rain" ? 0.012 : 0.007)));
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
            const wy = 0.24 + h3 * 1.35;
            const hw = 5.0 + h1 * 2.8;
            const hd = 3.8 + h2 * 2.2;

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
      const clipCircleR = (opts && typeof opts.clipCircleRadius === "number") ? opts.clipCircleRadius : 0.0;
      const discardOutOfRangeUv = !!(opts && opts.discardOutOfRangeUv);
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
        shader.uniforms.uClipCircleR = { value: clipCircleR };

        let vs = "varying vec3 vWetWorld;\n";
        if (discardOutOfRangeUv) vs += "varying vec2 vWetUv;\n";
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
            "#include <worldpos_vertex>\nvWetWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;" +
              (discardOutOfRangeUv ? "\nvWetUv = uv;" : "")
          );
        }
        shader.vertexShader = vs;

        const wetHelpers = `
          varying vec3 vWetWorld;
          ${discardOutOfRangeUv ? "varying vec2 vWetUv;" : ""}
          uniform float uClipCircleR;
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

        const preClip =
          (clipCircleR > 0.0 ? "if (length(vWetWorld.xz) > uClipCircleR) discard;\n" : "") +
          (discardOutOfRangeUv ? "if (vWetUv.x < 0.0 || vWetUv.x > 1.0 || vWetUv.y < 0.0 || vWetUv.y > 1.0) discard;\n" : "");
        shader.fragmentShader = wetHelpers + shader.fragmentShader.replace(
          "#include <map_fragment>",
          `${preClip}#include <map_fragment>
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
      mat.customProgramCacheKey = () => `${curved ? "ac_wet_ground_v1" : "wet_ground_v1"}_${clipCircleR > 0 ? "clip" : "noclip"}_${discardOutOfRangeUv ? "uvc" : "uvn"}`;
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

    _buildScale2xTexture(img, frames) {
      if (!img || typeof document === "undefined" || typeof THREE === "undefined") return null;
      const w = img.naturalWidth || img.width || 0;
      const h = img.naturalHeight || img.height || 0;
      if (w <= 0 || h <= 0 || w * 2 > 4096 || h * 2 > 4096) return null;
      const fCount = Math.max(1, frames || 1);
      const fw = Math.max(1, Math.floor(w / fCount));
      const fh = h;
      try {
        const srcC = document.createElement("canvas");
        srcC.width = w; srcC.height = h;
        const sctx = srcC.getContext("2d");
        sctx.imageSmoothingEnabled = false;
        sctx.drawImage(img, 0, 0);
        const sData = new Uint32Array(sctx.getImageData(0, 0, w, h).data.buffer);

        const dstC = document.createElement("canvas");
        dstC.width = w * 2; dstC.height = h * 2;
        const dctx = dstC.getContext("2d");
        const dstImg = dctx.createImageData(w * 2, h * 2);
        const dData = new Uint32Array(dstImg.data.buffer);
        const dw = w * 2;

        // Scale2x (EPX) por frame para no mezclar bordes entre frames adyacentes
        for (let fi = 0; fi < fCount; fi++) {
          const x0 = fi * fw;
          for (let y = 0; y < fh; y++) {
            const ym1 = y > 0 ? y - 1 : y;
            const yp1 = y + 1 < fh ? y + 1 : y;
            const dy0 = (y * 2) * dw;
            const dy1 = (y * 2 + 1) * dw;
            for (let lx = 0; lx < fw; lx++) {
              const x = x0 + lx;
              const xm1 = lx > 0 ? x - 1 : x;
              const xp1 = lx + 1 < fw ? x + 1 : x;
              const P = sData[y * w + x];
              const A = sData[ym1 * w + x];
              const B = sData[y * w + xp1];
              const C = sData[y * w + xm1];
              const D = sData[yp1 * w + x];
              let E0 = P, E1 = P, E2 = P, E3 = P;
              if (C !== B && A !== D) {
                E0 = C === A ? A : P;
                E1 = A === B ? B : P;
                E2 = D === C ? C : P;
                E3 = B === D ? D : P;
              }
              const dx = x * 2;
              dData[dy0 + dx] = E0;
              dData[dy0 + dx + 1] = E1;
              dData[dy1 + dx] = E2;
              dData[dy1 + dx + 1] = E3;
            }
          }
        }
        dctx.putImageData(dstImg, 0, 0);
        const tex = new THREE.CanvasTexture(dstC);
        tex.generateMipmaps = false;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.repeat.set(1 / fCount, 1);
        if ("encoding" in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
        tex.needsUpdate = true;
        return tex;
      } catch (_) {
        return null;
      }
    },

    _setPokemonObjBattle2x(obj, enable2x) {
      if (!obj || !obj.mat || !obj.anim) return;
      const anim = obj.anim;
      const curTex = obj.mat.map;
      if (!curTex) return;
      if (enable2x) {
        if (!anim.tex1x && curTex.image && curTex !== this._placeholderTex) {
          anim.tex1x = curTex;
        }
        if (anim.tex1x && !anim.tex2x && anim.tex1x.image) {
          const t2 = this._buildScale2xTexture(anim.tex1x.image, anim.frames || 1);
          if (t2) anim.tex2x = t2;
        }
        if (anim.tex2x && obj.mat.map !== anim.tex2x) {
          anim.tex2x.offset.x = curTex.offset ? curTex.offset.x : 0;
          obj.mat.map = anim.tex2x;
          obj.mat.needsUpdate = true;
          anim.tex = anim.tex2x;
        }
      } else if (anim.tex1x && obj.mat.map !== anim.tex1x) {
        anim.tex1x.offset.x = curTex.offset ? curTex.offset.x : 0;
        obj.mat.map = anim.tex1x;
        obj.mat.needsUpdate = true;
        anim.tex = anim.tex1x;
      }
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
      if (this.battleState) {
        const bs = this.battleState;
        if (bs.allyObj) {
          if (bs.allyObj.mesh && bs.allyObj.mat) applyTo(bs.allyObj.mesh, bs.allyObj.mat, 0.42, -0.28);
        }
        if (bs.enemyObj) {
          if (bs.enemyObj.mesh && bs.enemyObj.mat) applyTo(bs.enemyObj.mesh, bs.enemyObj.mat, 0.42, -0.28);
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


    fxLab: {
      gobos: true,
      colorBleed: true,
      contactAO: true,
      lakeReflect: true,
      pbrRelief: true,
      weatherLayers: true,
      atmosphere: true
    },

    toggleFxLab(key) {
      if (!this.fxLab || !(key in this.fxLab)) return false;
      this.fxLab[key] = !this.fxLab[key];
      this._syncFxLabUI();
      if (key === "pbrRelief") this._applyPbrReliefToWorld();
      if (key === "contactAO") this._syncContactAO();
      if (key === "weatherLayers") this._syncWeatherLayers(0);
      return this.fxLab[key];
    },

    _syncFxLabUI() {
      if (typeof document === "undefined") return;
      const map = {
        gobos: "btnFxGobos",
        colorBleed: "btnFxBleed",
        contactAO: "btnFxAO",
        lakeReflect: "btnFxReflect",
        pbrRelief: "btnFxPBR",
        weatherLayers: "btnFxMossSnow",
        atmosphere: "btnFxAtmos"
      };
      Object.keys(map).forEach((k) => {
        const el = document.getElementById(map[k]);
        if (!el) return;
        const on = !!this.fxLab[k];
        el.classList.toggle("bg-emerald-600", on);
        el.classList.toggle("text-white", on);
        el.classList.toggle("border-emerald-300/60", on);
        el.classList.toggle("bg-slate-800", !on);
        el.classList.toggle("text-slate-300", !on);
        el.classList.toggle("border-slate-600", !on);
      });
    },

    _ensureFxLabNodes() {
      if (typeof THREE === "undefined" || !this.worldGroupRef) return false;
      if (this._fxLabGroup && this._fxLabGroup.parent === this.worldGroupRef) return true;
      const fg = new THREE.Group();
      fg.name = "PG1_FX_LAB";
      this.worldGroupRef.add(fg);
      this._fxLabGroup = fg;

      // 1. Gobos (Bosque Asuris) & Cloud Shadows (Exterior/Lago)
      const goboGeo = new THREE.CircleGeometry(17.5, 48);
      goboGeo.rotateX(-Math.PI / 2);
      const goboMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uMode: { value: 0 }, // 0 = clouds, 1 = forest leaves
          uStrength: { value: 0.32 }
        },
        vertexShader: [
          "varying vec2 vWorldXZ;",
          "void main() {",
          "  vec4 wp = modelMatrix * vec4(position, 1.0);",
          "  vWorldXZ = wp.xz;",
          "  gl_Position = projectionMatrix * viewMatrix * wp;",
          "}"
        ].join("\n"),
        fragmentShader: [
          "uniform float uTime;",
          "uniform float uMode;",
          "uniform float uStrength;",
          "varying vec2 vWorldXZ;",
          "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
          "float noise(vec2 p){",
          "  vec2 i = floor(p); vec2 f = fract(p);",
          "  f = f*f*(3.0-2.0*f);",
          "  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);",
          "}",
          "float fbm(vec2 p){",
          "  float v = 0.0; float a = 0.5;",
          "  for(int i=0;i<3;i++){ v += a * noise(p); p *= 2.02; a *= 0.5; }",
          "  return v;",
          "}",
          "void main(){",
          "  float edge = 1.0 - smoothstep(13.5, 17.2, length(vWorldXZ));",
          "  float shade = 0.0;",
          "  if (uMode > 0.5) {",
          "    vec2 uv = vWorldXZ * 0.42 + vec2(sin(uTime * 0.45) * 0.28, uTime * 0.08);",
          "    float n = fbm(uv);",
          "    shade = smoothstep(0.42, 0.72, n);",
          "  } else {",
          "    vec2 uv = vWorldXZ * 0.13 + vec2(uTime * 0.045, uTime * 0.02);",
          "    float n = fbm(uv);",
          "    shade = smoothstep(0.50, 0.78, n);",
          "  }",
          "  float a = shade * uStrength * edge;",
          "  if (a < 0.01) discard;",
          "  gl_FragColor = vec4(0.02, 0.05, 0.10, a);",
          "}"
        ].join("\n"),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3
      });
      const goboMesh = new THREE.Mesh(goboGeo, goboMat);
      goboMesh.position.y = 0.042;
      goboMesh.renderOrder = 3;
      fg.add(goboMesh);
      this._fxGoboMesh = goboMesh;
      this._fxGoboMat = goboMat;

      // 2. Height Fog (Niebla baja pegada al suelo)
      const fogGeo = new THREE.CircleGeometry(16.8, 48);
      fogGeo.rotateX(-Math.PI / 2);
      const fogMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(0xbbe6d8) },
          uOpacity: { value: 0.24 }
        },
        vertexShader: [
          "varying vec2 vXZ;",
          "void main(){",
          "  vXZ = position.xz;",
          "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
          "}"
        ].join("\n"),
        fragmentShader: [
          "uniform float uTime;",
          "uniform vec3 uColor;",
          "uniform float uOpacity;",
          "varying vec2 vXZ;",
          "float hash(vec2 p){ return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453); }",
          "float noise(vec2 p){",
          "  vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);",
          "  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);",
          "}",
          "void main(){",
          "  float r = length(vXZ);",
          "  float edge = 1.0 - smoothstep(11.5, 16.5, r);",
          "  float n1 = noise(vXZ * 0.24 + vec2(uTime * 0.09, -uTime * 0.05));",
          "  float n2 = noise(vXZ * 0.48 + vec2(-uTime * 0.06, uTime * 0.07));",
          "  float mist = smoothstep(0.32, 0.85, n1 * 0.65 + n2 * 0.35);",
          "  float a = mist * uOpacity * edge;",
          "  if (a < 0.01) discard;",
          "  gl_FragColor = vec4(uColor, a);",
          "}"
        ].join("\n"),
        transparent: true,
        depthWrite: false
      });
      const fogMesh = new THREE.Mesh(fogGeo, fogMat);
      fogMesh.position.y = 0.22;
      fogMesh.renderOrder = 6;
      fg.add(fogMesh);
      this._fxHeightFogMesh = fogMesh;
      this._fxHeightFogMat = fogMat;

      // 3. God Rays / Light Shafts (4 haces diagonales suaves)
      const raysGrp = new THREE.Group();
      const rayGeo = new THREE.PlaneGeometry(3.2, 11.5);
      const rayMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(0xffe6a3) },
          uOpacity: { value: 0.16 }
        },
        vertexShader: [
          "varying vec2 vUv;",
          "varying vec2 vWorldXZ;",
          "void main(){",
          "  vUv = uv;",
          "  vec4 wp = modelMatrix * vec4(position, 1.0);",
          "  vWorldXZ = wp.xz;",
          "  gl_Position = projectionMatrix * viewMatrix * wp;",
          "}"
        ].join("\n"),
        fragmentShader: [
          "uniform float uTime;",
          "uniform vec3 uColor;",
          "uniform float uOpacity;",
          "varying vec2 vUv;",
          "varying vec2 vWorldXZ;",
          "void main(){",
          "  float horiz = sin(vUv.x * 3.14159265);",
          "  float vert = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.52, 1.0, vUv.y));",
          "  float cloudWave = 0.5 + 0.5 * sin(vWorldXZ.x * 0.38 - uTime * 0.75 + vWorldXZ.y * 0.22);",
          "  float cloudGap = smoothstep(0.18, 0.88, cloudWave);",
          "  float shimmer = 0.80 + 0.20 * sin(uTime * 1.15 + vUv.x * 5.0);",
          "  float a = pow(horiz, 1.5) * vert * (0.25 + 0.75 * cloudGap) * shimmer * uOpacity;",
          "  if (a < 0.005) discard;",
          "  gl_FragColor = vec4(uColor, a);",
          "}"
        ].join("\n"),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const rayCoords = [[-5.2, 4.6, -2.5], [1.8, 4.8, 0.8], [6.4, 4.6, -3.2], [-1.5, 4.7, 5.2]];
      rayCoords.forEach(([rx, ry, rz], idx) => {
        const rm = new THREE.Mesh(rayGeo, rayMat);
        rm.position.set(rx, ry, rz);
        rm.rotation.set(-0.18, 0.15 * (idx - 1.5), -0.36);
        rm.renderOrder = 14;
        raysGrp.add(rm);
      });
      fg.add(raysGrp);
      this._fxGodRaysGroup = raysGrp;
      this._fxGodRaysMat = rayMat;

      // 4. Dust Motes (Motas de polvo flotando en la luz)
      const dustCount = 90;
      const dPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dPos[i * 3] = (Math.random() - 0.5) * 24;
        dPos[i * 3 + 1] = 0.4 + Math.random() * 4.8;
        dPos[i * 3 + 2] = (Math.random() - 0.5) * 24;
      }
      const dGeo = new THREE.BufferGeometry();
      dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
      const dMat = new THREE.PointsMaterial({
        color: 0xfff3c4,
        size: 0.14,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const dustPts = new THREE.Points(dGeo, dMat);
      dustPts.renderOrder = 15;
      fg.add(dustPts);
      this._fxDustPts = dustPts;
      this._fxDustPos = dPos;

      // 5. Snow Accumulation Overlay (Capa suave de nieve acumulada sobre suelo en clima snow)
      const snowGeo = new THREE.CircleGeometry(16.6, 48);
      snowGeo.rotateX(-Math.PI / 2);
      const snowMat = new THREE.ShaderMaterial({
        uniforms: {
          uSnow: { value: 0.0 }
        },
        vertexShader: [
          "varying vec2 vXZ;",
          "void main(){ vXZ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
        ].join("\n"),
        fragmentShader: [
          "uniform float uSnow;",
          "varying vec2 vXZ;",
          "float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }",
          "float noise(vec2 p){",
          "  vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);",
          "  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);",
          "}",
          "void main(){",
          "  if (uSnow <= 0.01) discard;",
          "  float edge = 1.0 - smoothstep(13.2, 16.5, length(vXZ));",
          "  float n = noise(vXZ * 0.65) * 0.65 + noise(vXZ * 1.9) * 0.35;",
          "  float patchMask = smoothstep(1.0 - uSnow * 1.15, 1.25 - uSnow * 0.85, n);",
          "  float a = patchMask * uSnow * 0.68 * edge;",
          "  if (a < 0.01) discard;",
          "  gl_FragColor = vec4(0.92, 0.96, 1.0, a);",
          "}"
        ].join("\n"),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4
      });
      const snowMesh = new THREE.Mesh(snowGeo, snowMat);
      snowMesh.position.y = 0.048;
      snowMesh.renderOrder = 3;
      fg.add(snowMesh);
      this._fxSnowLayerMesh = snowMesh;
      this._fxSnowLayerMat = snowMat;
      this._fxSnowLevel = 0;

      // 6. Planar Reflection Overlay para Lago Norte
      const refGeo = new THREE.PlaneGeometry(15.6, 15.0);
      refGeo.rotateX(-Math.PI / 2);
      const refMat = new THREE.ShaderMaterial({
        uniforms: {
          uRefTex: { value: null },
          uMaskTex: { value: null },
          uHasMask: { value: 0.0 },
          uTime: { value: 0.0 },
          uOpacity: { value: 0.42 }
        },
        vertexShader: [
          "varying vec2 vUv;",
          "void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
        ].join("\n"),
        fragmentShader: [
          "uniform sampler2D uRefTex;",
          "uniform sampler2D uMaskTex;",
          "uniform float uHasMask;",
          "uniform float uTime;",
          "uniform float uOpacity;",
          "varying vec2 vUv;",
          "void main(){",
          "  float mask = uHasMask > 0.5 ? texture2D(uMaskTex, vUv).r : (1.0 - smoothstep(0.32, 0.49, length(vUv - 0.5)));",
          "  if (mask < 0.05) discard;",
          "  vec2 rUv = vec2(vUv.x, 1.0 - vUv.y);",
          "  rUv.x += sin(vUv.y * 42.0 + uTime * 2.4) * 0.008;",
          "  rUv.y += cos(vUv.x * 36.0 - uTime * 1.9) * 0.005;",
          "  vec4 col = texture2D(uRefTex, clamp(rUv, 0.01, 0.99));",
          "  float fresnel = 0.35 + 0.65 * pow(1.0 - abs(vUv.y - 0.5) * 1.4, 1.2);",
          "  gl_FragColor = vec4(col.rgb, mask * uOpacity * fresnel);",
          "}"
        ].join("\n"),
        transparent: true,
        depthWrite: false
      });
      const refMesh = new THREE.Mesh(refGeo, refMat);
      refMesh.position.set(0.2, 0.025, -1.2);
      refMesh.renderOrder = 2;
      refMesh.visible = false;
      fg.add(refMesh);
      this._fxLakeReflectMesh = refMesh;
      this._fxLakeReflectMat = refMat;

      this._syncFxLabUI();
      this._applyPbrReliefToWorld();
      this._syncContactAO();
      return true;
    },

    _buildProceduralNormalTex() {
      if (this._fxProcNormalTex) return this._fxProcNormalTex;
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      const sz = 64;
      const h = new Float32Array(sz * sz);
      for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
          const v = Math.sin(x * 0.49) * Math.cos(y * 0.49) * 0.35 +
                    (((x * 37 + y * 91) % 17) / 17) * 0.45;
          h[y * sz + x] = v;
        }
      }
      const c = document.createElement("canvas");
      c.width = sz; c.height = sz;
      const ctx = c.getContext("2d");
      const img = ctx.createImageData(sz, sz);
      for (let y = 0; y < sz; y++) {
        const ym = (y - 1 + sz) % sz, yp = (y + 1) % sz;
        for (let x = 0; x < sz; x++) {
          const xm = (x - 1 + sz) % sz, xp = (x + 1) % sz;
          const dx = (h[y * sz + xp] - h[y * sz + xm]) * 1.8;
          const dy = (h[yp * sz + x] - h[ym * sz + x]) * 1.8;
          const len = Math.hypot(dx, dy, 1.0) || 1.0;
          const idx = (y * sz + x) * 4;
          img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
          img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
          img.data[idx + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(14, 14);
      tex.needsUpdate = true;
      this._fxProcNormalTex = tex;
      return tex;
    },

    _applyPbrReliefToWorld() {
      if (!this.worldGroupRef) return;
      const on = !!(this.fxLab && this.fxLab.pbrRelief);
      const nTex = on ? this._buildProceduralNormalTex() : null;
      this.worldGroupRef.traverse((o) => {
        if (!o || !o.isMesh || !o.material) return;
        const m = o.material;
        if (m.isMeshStandardMaterial && !m.transparent && m.roughness !== undefined) {
          if (on) {
            if (m.userData._origNormal === undefined) m.userData._origNormal = m.normalMap || null;
            if (!m.userData._origNormal && nTex) {
              m.normalMap = nTex;
              m.normalScale = m.normalScale || new THREE.Vector2(0.32, 0.32);
              m.normalScale.set(0.32, 0.32);
              m.needsUpdate = true;
            }
          } else if (m.userData._origNormal === null && m.normalMap === this._fxProcNormalTex) {
            m.normalMap = null;
            m.needsUpdate = true;
          }
        }
      });
    },

    _syncContactAO() {
      if (!Array.isArray(this.envProps)) return;
      const on = !!(this.fxLab && this.fxLab.contactAO);
      for (let i = 0; i < this.envProps.length; i++) {
        const ep = this.envProps[i];
        if (!ep || !ep.group) continue;
        if (ep.kind === "grass" || ep.kind === "flower") continue;
        if (on && !ep._aoMesh && typeof THREE !== "undefined") {
          const r = Math.max(0.45, Math.min(2.2, (ep.colRadius || 0.75) * 1.15));
          const aoMat = new THREE.MeshBasicMaterial({
            color: 0x04070d,
            transparent: true,
            opacity: 0.32,
            depthWrite: false
          });
          const aoMesh = new THREE.Mesh(new THREE.CircleGeometry(r, 16), aoMat);
          aoMesh.rotation.x = -Math.PI / 2;
          aoMesh.position.y = 0.015;
          aoMesh.renderOrder = 1;
          ep.group.add(aoMesh);
          ep._aoMesh = aoMesh;
        }
        if (ep._aoMesh) ep._aoMesh.visible = on;
      }
    },

    _syncWeatherLayers(dt) {
      if (!this._fxSnowLayerMat || !this._fxSnowLayerMesh) return;
      const on = !!(this.fxLab && this.fxLab.weatherLayers);
      this._fxSnowLayerMesh.visible = on;
      const isSnow = this.weatherMode === "snow";
      if (isSnow && on) {
        this._fxSnowLevel = Math.min(1.0, (this._fxSnowLevel || 0) + (dt || 0.016) * 0.14);
      } else {
        this._fxSnowLevel = Math.max(0.0, (this._fxSnowLevel || 0) - (dt || 0.016) * 0.22);
      }
      this._fxSnowLayerMat.uniforms.uSnow.value = on ? this._fxSnowLevel : 0.0;
    },

    _updateFxLab(dt, now) {
      if (!this._ensureFxLabNodes()) return;
      const t = (now || performance.now()) * 0.001;
      const inBattle = !!(this.battleState && this.battleState.active);
      const isForest = !!this.southForestActive;
      const isLake = !!this.northLakeActive;

      // 1. Gobos / Cloud Shadows
      if (this._fxGoboMesh && this._fxGoboMat) {
        this._fxGoboMesh.visible = !!(this.fxLab.gobos && !inBattle);
        this._fxGoboMat.uniforms.uTime.value = t;
        this._fxGoboMat.uniforms.uMode.value = isForest ? 1.0 : 0.0;
        const nightFade = 1.0 - (this.sunPhase && this.sunPhase.nightFactor ? this.sunPhase.nightFactor * 0.65 : 0);
        this._fxGoboMat.uniforms.uStrength.value = (isForest ? 0.36 : 0.34) * nightFade;
      }

      // 2. Color Bleeding / Fake GI
      if (this.fxLab.colorBleed && this.hemiLight && !inBattle) {
        if (isForest) {
          this.hemiLight.groundColor.lerp(new THREE.Color(0x132e1c), 0.12);
        } else if (isLake) {
          this.hemiLight.groundColor.lerp(new THREE.Color(0x153547), 0.12);
        } else {
          this.hemiLight.groundColor.lerp(new THREE.Color(0x283622), 0.08);
        }
      }

      // 3. Atmosphere: Height Fog + God Rays + Dust Motes + Heat Shimmer
      const atmOn = !!(this.fxLab.atmosphere && !inBattle);
      if (this._fxHeightFogMesh && this._fxHeightFogMat) {
        this._fxHeightFogMesh.visible = atmOn && (isForest || isLake || this.weatherMode === "mist");
        this._fxHeightFogMat.uniforms.uTime.value = t;
        this._fxHeightFogMat.uniforms.uColor.value.setHex(isLake ? 0xc2e9fb : (isForest ? (this.weatherMode === "mist" ? 0xcde8e0 : 0x99d9b4) : 0xdbeafe));
        this._fxHeightFogMat.uniforms.uOpacity.value = this.weatherMode === "mist" ? 0.54 : (isForest ? 0.22 : 0.18);
      }
      if (this._fxGodRaysGroup && this._fxGodRaysMat) {
        const sunVis = !(this.weatherMode === "rain" || this.weatherMode === "storm");
        const nightDim = 1.0 - (this.sunPhase && this.sunPhase.nightFactor ? this.sunPhase.nightFactor * 0.85 : 0);
        this._fxGodRaysGroup.visible = atmOn && sunVis && nightDim > 0.20;
        this._fxGodRaysMat.uniforms.uTime.value = t;
        this._fxGodRaysMat.uniforms.uOpacity.value = (isForest ? 0.17 : 0.18) * nightDim;
      }
      if (this._fxDustPts && this._fxDustPos) {
        this._fxDustPts.visible = atmOn;
        if (atmOn) {
          for (let i = 0; i < this._fxDustPos.length; i += 3) {
            this._fxDustPos[i] += Math.sin(t * 0.7 + i) * dt * 0.22;
            this._fxDustPos[i + 1] += dt * 0.18;
            if (this._fxDustPos[i + 1] > 5.2) this._fxDustPos[i + 1] = 0.4;
          }
          this._fxDustPts.geometry.attributes.position.needsUpdate = true;
        }
      }

      // 4. Snow / Moss layer
      this._syncWeatherLayers(dt);

      // 5. Lake Planar Reflection visibility
      if (this._fxLakeReflectMesh && this._fxLakeReflectMat) {
        this._fxLakeReflectMesh.visible = !!(this.fxLab.lakeReflect && isLake && !inBattle && this._fxLakeReflectRT);
        this._fxLakeReflectMat.uniforms.uTime.value = t;
        if (this._northLakeWaterBg && this._northLakeWaterBg.material && this._northLakeWaterBg.material.alphaMap) {
          this._fxLakeReflectMat.uniforms.uMaskTex.value = this._northLakeWaterBg.material.alphaMap;
          this._fxLakeReflectMat.uniforms.uHasMask.value = 1.0;
        }
      }
    },

    _renderLakeReflection(renderer, scene, camera) {
      if (!this.northLakeActive || !this.fxLab || !this.fxLab.lakeReflect || (this.battleState && this.battleState.active)) return;
      if (!this._fxLakeReflectMesh || typeof THREE === "undefined" || !THREE.WebGLRenderTarget) return;
      try {
        if (!this._fxLakeReflectRT) {
          this._fxLakeReflectRT = new THREE.WebGLRenderTarget(256, 256, {
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
            format: THREE.RGBAFormat,
            depthBuffer: true
          });
          this._fxLakeReflectMat.uniforms.uRefTex.value = this._fxLakeReflectRT.texture;
        }
        if (!this._fxRefCam) this._fxRefCam = new THREE.PerspectiveCamera();
        this._fxRefCam.copy(camera);
        this._fxRefCam.position.y = -camera.position.y + 0.05;
        this._fxRefCam.up.set(0, 1, 0);
        const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
        look.y = -look.y + 0.05;
        this._fxRefCam.lookAt(look);
        this._fxRefCam.updateMatrixWorld();

        const prevVis = this._fxLakeReflectMesh.visible;
        const prevWaterVis = this._northLakeWaterBg ? this._northLakeWaterBg.visible : false;
        this._fxLakeReflectMesh.visible = false;
        if (this._northLakeWaterBg) this._northLakeWaterBg.visible = false;
        const prevRT = renderer.getRenderTarget ? renderer.getRenderTarget() : null;
        renderer.setRenderTarget(this._fxLakeReflectRT);
        renderer.clear();
        renderer.render(scene, this._fxRefCam);
        renderer.setRenderTarget(prevRT);
        if (this._northLakeWaterBg) this._northLakeWaterBg.visible = prevWaterVis;
        this._fxLakeReflectMesh.visible = prevVis;
      } catch (_) {}
    },

    renderScene(renderer, scene, camera) {
      if (!renderer || !scene || !camera) return;
      this._rendererRef = renderer;
      this._cameraRef = camera;
      this._bindCameraDrag(renderer.domElement);
      if (this._renderLakeReflection) this._renderLakeReflection(renderer, scene, camera);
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
      if (!this._exteriorColliders) this._exteriorColliders = this.polyColliders;
      if (!this._exteriorObstacles) this._exteriorObstacles = this.obstacles;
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
      const nlR = this._getZoneCircleRadius("northLake");
      if (meadowTex) {
        meadowTex.wrapS = THREE.RepeatWrapping;
        meadowTex.wrapT = THREE.RepeatWrapping;
        if (meadowTex.repeat) meadowTex.repeat.set(1, 1);
      }
      const meadowMat = this._applyWetGroundShader(new THREE.MeshStandardMaterial({
          map: meadowTex || null,
          color: meadowTex ? 0xffffff : ((pal && pal.grass) ? pal.grass : 0x5aa844),
          roughness: 0.96, metalness: 0.0
        }), { curved: false });
      const meadowGeo = new THREE.CircleGeometry(nlR + 0.16, 64);
      const mPos = meadowGeo.attributes && meadowGeo.attributes.position;
      const mUv = meadowGeo.attributes && meadowGeo.attributes.uv;
      if (mPos && mUv) {
        for (let vi = 0; vi < mPos.count; vi++) {
          mUv.setXY(vi, (mPos.getX(vi) / 4.2) + 0.5, (mPos.getY(vi) / 4.2) + 0.5);
        }
        mUv.needsUpdate = true;
      }
      const meadow = new THREE.Mesh(
        meadowGeo,
        meadowMat
      );
      meadow.rotation.x = -Math.PI / 2;
      meadow.position.y = 0.002;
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
      const pathMat = this._applyWetGroundShader(new THREE.MeshStandardMaterial({
        map: pathTex || null,
        color: pathTex ? 0xffffff : 0xb2a072,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        roughness: 0.96,
        metalness: 0.0
      }), { curved: false });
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
          waterBgMat = this._applyWetGroundShader(new THREE.MeshStandardMaterial({
            map: waterBgTex || null,
            alphaMap: lakeMaskTex || null,
            transparent: true,
            alphaTest: 0.02,
            depthWrite: false,
            color: 0xffffff,
            roughness: 0.28,
            metalness: 0.06,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
            side: THREE.DoubleSide
          }), { curved: false });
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
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
            side: THREE.DoubleSide
          }), lakeMaskTex);
        }
        const waterBgMesh = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 15.0, 24, 24), waterBgMat);
        waterBgMesh.rotation.x = -Math.PI / 2;
        waterBgMesh.position.set(0.2, 0.020, -1.2);
        waterBgMesh.receiveShadow = true;
        waterBgMesh.renderOrder = 1;
        waterBgMesh.frustumCulled = false;
        g.add(waterBgMesh);
        this._northLakeWaterBg = waterBgMesh;
      }

      // 2b. Nano Banana Circular Mini Lake + River stream cutout overlay (transparent hole over the lake, feathered outer grass)
      if (assets.lake_waterfall_river) {
        const lwTex = this._loadB64Tex("north_lake_waterfall_river", assets.lake_waterfall_river, true);
        const lwMat = this._applyWetGroundShader(new THREE.MeshStandardMaterial({
          map: lwTex, transparent: true, alphaTest: 0.01, depthWrite: false, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide
        }), { curved: false });
        const lwMesh = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 15.0, 24, 24), lwMat);
        lwMesh.rotation.x = -Math.PI / 2;
        lwMesh.position.set(0.2, 0.028, -1.2);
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
          [-6.2, 10.2, 1.30, 1.00, 0.38], [6.2, 10.2, 1.30, 1.00, 0.38],
          [-13.2, 1.8, 1.45, 1.12, 0.44], [13.4, 2.2, 1.45, 1.12, 0.44],
          [-11.8, 9.6, 1.40, 1.08, 0.42], [11.6, 9.4, 1.40, 1.08, 0.42],
          [-6.8, 13.8, 1.35, 1.04, 0.40], [6.8, 13.6, 1.35, 1.04, 0.40]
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
      if (typeof this._buildBakedMapProps === "function") this._buildBakedMapProps("northLake");
      if (typeof this._restoreMapEditorZone === "function") this._restoreMapEditorZone("northLake");
      if (typeof this._restorePokeEditorZone === "function") this._restorePokeEditorZone("northLake");
    },

    _getZoneCircleRadius(zoneKey) {
      const k = zoneKey || (this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior"));
      return (this._zoneRadii && this._zoneRadii[k]) || 15.8;
    },

    _getZoneDarkBgColor(zoneKey) {
      const k = zoneKey || (this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior"));
      if (k === "southForest") return 0x0b160d;
      if (k === "northLake") return 0x102026;
      return 0x182b18;
    },

    _applyZoneBgColor(zoneKey) {
      const col = this._getZoneDarkBgColor(zoneKey);
      this._outsideSkyColor = col;
      if (this._sceneRef) {
        if (this._sceneRef.background && this._sceneRef.background.setHex) this._sceneRef.background.setHex(col);
        else if (typeof THREE !== "undefined") this._sceneRef.background = new THREE.Color(col);
        if (this._sceneRef.fog && this._sceneRef.fog.color && this._sceneRef.fog.color.setHex) this._sceneRef.fog.color.setHex(col);
      }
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

      // Dense perimeter tree ring inside the zone circle R (covers the edge cleanly, no outer props or rim line)
      if (!this._zonePerimeterTrees) this._zonePerimeterTrees = {};
      this._zonePerimeterTrees[zoneKey] = [];
      if (opts.addPerimeterTrees !== false) {
        const treeCount = zoneKey === "northLake" ? 72 : 88;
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
          const tw = 3.25 + (ti % 3) * 0.30;
          const th = 4.05 + (ti % 3) * 0.35;
          const pivot = this._addProp(parentGroup, tKind, tx, tz, tw, th, { ...propOpts, radius: 0.72 });
          if (pivot) this._zonePerimeterTrees[zoneKey].push({ x: tx, z: tz, r: treeRadius });
        }
      }
      return { radius: R, zoneKey };
    },

    _ensureZoneTransBlurEl() {
      if (typeof document === "undefined") return null;
      if (this._zoneTransBlurEl && this._zoneTransBlurEl.parentNode) return this._zoneTransBlurEl;
      const parent = (this._rendererRef && this._rendererRef.domElement && this._rendererRef.domElement.parentElement) || document.body;
      if (!parent) return null;
      const el = document.createElement("div");
      el.id = "pg1ZoneTransBlur";
      el.style.cssText = [
        "position:absolute",
        "inset:0",
        "pointer-events:none",
        "z-index:18",
        "display:none",
        "opacity:0",
        "will-change:backdrop-filter,opacity,transform",
        "background:radial-gradient(circle at 50% 50%, rgba(10,16,22,0.18) 0%, rgba(6,10,14,0.78) 100%)",
        "transition:none"
      ].join(";");
      parent.appendChild(el);
      this._zoneTransBlurEl = el;
      return el;
    },

    _setZoneTransBlurOverlay(visible, blurPx = 0, vignetteAlpha = 0, zoomScale = 1.0, clickFlash = 0) {
      const el = this._ensureZoneTransBlurEl();
      if (!el) return;
      if (!visible) {
        el.style.display = "none";
        el.style.opacity = "0";
        el.style.backdropFilter = "none";
        el.style.webkitBackdropFilter = "none";
        el.style.transform = "scale(1)";
        el.style.boxShadow = "none";
        return;
      }
      el.style.display = "block";
      const bStr = blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px) brightness(${(1 - vignetteAlpha * 0.24).toFixed(3)}) saturate(${(1 + vignetteAlpha * 0.16).toFixed(3)})` : "none";
      el.style.backdropFilter = bStr;
      el.style.webkitBackdropFilter = bStr;
      el.style.opacity = String(Math.max(0, Math.min(1, vignetteAlpha)).toFixed(3));
      el.style.transform = `scale(${zoomScale.toFixed(4)})`;
      el.style.boxShadow = clickFlash > 0.01
        ? `inset 0 0 ${Math.round(45 + clickFlash * 45)}px rgba(255,255,255,${(clickFlash * 0.26).toFixed(3)})`
        : "none";
    },

    _setTransitionSpriteSilhouette(active) {
      if (this._transSilhouetteActive === active) return;
      this._transSilhouetteActive = active;
      const applyMat = (mat) => {
        if (!mat || !mat.color) return;
        if (active) {
          if (!mat._origTransColor) mat._origTransColor = mat.color.clone();
          mat.color.setHex(0x0b0d12);
        } else if (mat._origTransColor) {
          mat.color.copy(mat._origTransColor);
        }
      };
      if (Array.isArray(this.envProps)) {
        for (let i = 0; i < this.envProps.length; i++) {
          const ep = this.envProps[i];
          if (ep && ep.mat) applyMat(ep.mat);
        }
      }
      if (this.playerMesh) {
        if (this.playerMesh.material) applyMat(this.playerMesh.material);
        if (typeof this.playerMesh.traverse === "function") {
          this.playerMesh.traverse((ch) => { if (ch && ch.material) applyMat(ch.material); });
        }
      }
      if (this.companion && this.companion.mesh && this.companion.mesh.material) {
        applyMat(this.companion.mesh.material);
      }
    },

    _spawnZonePerimeterDust() {
      const parent = (this.worldGroupRef && this.worldGroupRef.parent) || this._lastScene || this.worldGroupRef;
      if (!parent || typeof THREE === "undefined") return;
      if (!this._zoneDustGroup) {
        this._zoneDustGroup = new THREE.Group();
        parent.add(this._zoneDustGroup);
      } else if (this._zoneDustGroup.parent !== parent) {
        parent.add(this._zoneDustGroup);
      }
      if (!this._zoneDustParticles) this._zoneDustParticles = [];
      while (this._zoneDustParticles.length) {
        const oldP = this._zoneDustParticles.pop();
        if (oldP.mesh && oldP.mesh.parent) oldP.mesh.parent.remove(oldP.mesh);
        if (oldP.mat) oldP.mat.dispose();
      }
      if (!this._zoneDustGeo) this._zoneDustGeo = new THREE.SphereGeometry(0.42, 7, 7);
      const R = this._getZoneCircleRadius ? this._getZoneCircleRadius() : 15.8;
      const count = 36;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const rStart = R - 0.25 + Math.random() * 0.45;
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xd6cbb8 : 0xb8aa95,
          transparent: true,
          opacity: 0.85,
          depthWrite: false
        });
        const mesh = new THREE.Mesh(this._zoneDustGeo, mat);
        mesh.position.set(Math.cos(angle) * rStart, 0.12 + Math.random() * 0.18, Math.sin(angle) * rStart);
        const s0 = 0.65 + Math.random() * 0.7;
        mesh.scale.set(s0, s0 * 0.65, s0);
        this._zoneDustGroup.add(mesh);
        const speed = 3.8 + Math.random() * 3.2;
        this._zoneDustParticles.push({
          mesh, mat,
          vx: Math.cos(angle) * speed,
          vz: Math.sin(angle) * speed,
          vy: 0.7 + Math.random() * 1.1,
          life: 0,
          maxLife: 0.50 + Math.random() * 0.25,
          s0
        });
      }
    },

    _updateZonePerimeterDust(dt) {
      if (!this._zoneDustParticles || !this._zoneDustParticles.length) return;
      for (let i = this._zoneDustParticles.length - 1; i >= 0; i--) {
        const p = this._zoneDustParticles[i];
        p.life += dt;
        const t = p.life / p.maxLife;
        if (t >= 1) {
          if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
          if (p.mat) p.mat.dispose();
          this._zoneDustParticles.splice(i, 1);
          continue;
        }
        p.mesh.position.x += p.vx * dt * (1 - t * 0.55);
        p.mesh.position.z += p.vz * dt * (1 - t * 0.55);
        p.mesh.position.y += p.vy * dt * (1 - t * 0.8);
        const grow = p.s0 * (1 + t * 1.75);
        p.mesh.scale.set(grow, grow * 0.72, grow);
        p.mat.opacity = 0.85 * Math.pow(1 - t, 1.35);
      }
    },

    _startTelekinesisTransition(targetZone, state) {
      if (this._teleTrans && this._teleTrans.active) return;
      const startPos = this._camCurPos ? this._camCurPos.clone() : null;
      const startLook = this._camCurLook ? this._camCurLook.clone() : null;
      const baseFov = (this._lastCamera && typeof this._lastCamera.fov === "number") ? this._lastCamera.fov : 44;
      this._teleTransBaseFov = baseFov;
      this._teleTrans = {
        active: true,
        targetZone,
        state,
        mode: "coinProto1",
        elapsed: 0,
        spinDur: 0.58,
        holdDur: 0.10,
        dropDur: 0.36,
        landDur: 1.15,
        swapped: false,
        lockedIn: false,
        startPos,
        startLook,
        baseFov
      };
      this.walkTime = 0;
      this.isRunning = false;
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
        this.playerPos.set(0, 0, this._getZoneCircleRadius("northLake") - 2.8);
        this.playerDir = 2;
        this.setCameraFreeLook(this.camFreeLook);
      } else {
        if (nameEl && this._prevZoneName) nameEl.textContent = this._prevZoneName;
        if (descEl) descEl.textContent = "Santuario Pueblo Paleta · Tus Pokémon capturados pasean libres aquí · Camina al sur al Bosque Asuris";
        this.playerPos.set(0, 0, -(this._getZoneCircleRadius("exterior") - 2.6));
        this.playerDir = 0;
        this.setCameraFreeLook(false);
      this.setPixel3DMode(this.pixel3DMode);
      }
      this._applyZoneBgColor(active ? "northLake" : "exterior");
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
      if (!this._exteriorColliders) this._exteriorColliders = this.polyColliders;
      if (!this._exteriorObstacles) this._exteriorObstacles = this.obstacles;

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

      // 1. Dark canopy-shaded circular forest floor base matching sfR
      const sfR = this._getZoneCircleRadius("southForest");
      const forestTex = this._makeSouthForestGroundTex();
      if (forestTex) {
        forestTex.wrapS = THREE.RepeatWrapping;
        forestTex.wrapT = THREE.RepeatWrapping;
      }
      const forestFloorMat = new THREE.MeshStandardMaterial({
        map: forestTex || null,
        color: 0x425b47,
        roughness: 0.96, metalness: 0.0
      });
      this._applyWetGroundShader(forestFloorMat, { curved: false });
      const forestFloorGeo = new THREE.CircleGeometry(sfR + 0.16, 64);
      const ffPos = forestFloorGeo.attributes && forestFloorGeo.attributes.position;
      const ffUv = forestFloorGeo.attributes && forestFloorGeo.attributes.uv;
      if (ffPos && ffUv) {
        for (let vi = 0; vi < ffPos.count; vi++) {
          ffUv.setXY(vi, (ffPos.getX(vi) / 8.0) + 0.5, (ffPos.getY(vi) / 8.0) + 0.5);
        }
        ffUv.needsUpdate = true;
      }
      const forestFloor = new THREE.Mesh(forestFloorGeo, forestFloorMat);
      forestFloor.rotation.x = -Math.PI / 2;
      forestFloor.position.y = -0.004;
      forestFloor.receiveShadow = true;
      g.add(forestFloor);
      this._buildCircularDioramaStage(g, "southForest", sfR, { zoneColliders, zoneObstacles });

      // 2. Uploaded branching forest paths image mapped onto circular ground (no protruding corners)
      if (fAssets.forest_ground_paths) {
        const gPathTex = this._loadB64Tex("forest_asuris_ground_paths", fAssets.forest_ground_paths, false);
        const sfFullR = sfR + 0.16;
        const sfFullD = sfFullR * 2.0;
        const gPathGeo = new THREE.CircleGeometry(sfFullR, 64);
        const posAttr = gPathGeo.attributes && gPathGeo.attributes.position;
        const uvAttr = gPathGeo.attributes && gPathGeo.attributes.uv;
        if (posAttr && uvAttr) {
          for (let vi = 0; vi < posAttr.count; vi++) {
            const vx = posAttr.getX(vi);
            const vy = posAttr.getY(vi);
            uvAttr.setXY(vi, (vx / sfFullD) + 0.5, (vy / sfFullD) + 0.5);
          }
          uvAttr.needsUpdate = true;
        }
        const gPathMat = this._applyWetGroundShader(new THREE.MeshStandardMaterial({
          map: gPathTex,
          color: 0x90a894,
          roughness: 0.96,
          metalness: 0.0
        }), { curved: false });
        const gPathMesh = new THREE.Mesh(gPathGeo, gPathMat);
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
        [0.75, -15.6, 7.2, 6.6],
        [0.75, -9.2, 7.4, 6.8],
        [-11.2, -3.8, 6.8, 6.2],
        [0.75, 4.8, 7.4, 6.8]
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
        [ -7.4, 11.4], [ 7.6, 11.4],
        [-16.8, -2.5], [-16.4, 3.2],
        [-11.8, 14.2], [-5.8, 16.5],
        [  6.0, 16.4], [12.2, 13.8],
        [ 16.6, -2.2], [16.2,  3.6],
        [-10.8, -14.2], [10.8, -14.0]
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
      const sfLanternCoords = [[-1.2, -14.8], [2.5, -10.0], [-1.5, -3.5], [2.6, 4.4], [-1.4, 15.2]];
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
        [-10.2, 8.2], [-8.0, 11.0], [10.2, 8.2], [8.0, 11.0],
        [-15.6, -5.2], [-15.8, 0.4], [-14.8, 7.6], [-9.4, 14.8],
        [  9.4, 14.6], [ 14.8, 7.8], [ 15.8, 0.6], [15.4, -5.0],
        [ -8.2, -14.8], [ 8.4, -14.6]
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
        const paintedPts = [[-2.48, -20.4], [-1.36, -20.4], [-0.24, -20.4], [0.88, -20.4], [2.0, -20.4], [-6.4, -19.48], [-5.28, -19.48], [-4.16, -19.48], [-3.04, -19.48], [-1.92, -19.48], [-0.8, -19.48], [0.32, -19.48], [1.44, -19.48], [5.92, -19.48], [-8.08, -18.56], [-6.96, -18.56], [-5.84, -18.56], [-4.72, -18.56], [-3.6, -18.56], [-2.48, -18.56], [-1.36, -18.56], [-0.24, -18.56], [5.36, -18.56], [6.48, -18.56], [7.6, -18.56], [8.72, -18.56], [-9.76, -17.64], [-8.64, -17.64], [-7.52, -17.64], [-6.4, -17.64], [-5.28, -17.64], [-4.16, -17.64], [-3.04, -17.64], [-1.92, -17.64], [-0.8, -17.64], [4.8, -17.64], [5.92, -17.64], [7.04, -17.64], [8.16, -17.64], [9.28, -17.64], [10.4, -17.64], [-11.44, -16.72], [-10.32, -16.72], [-9.2, -16.72], [-8.08, -16.72], [-6.96, -16.72], [-5.84, -16.72], [-4.72, -16.72], [-3.6, -16.72], [-2.48, -16.72], [-1.36, -16.72], [3.12, -16.72], [4.24, -16.72], [5.36, -16.72], [6.48, -16.72], [7.6, -16.72], [8.72, -16.72], [9.84, -16.72], [10.96, -16.72], [12.08, -16.72], [-13.12, -15.8], [-12.0, -15.8], [-10.88, -15.8], [-9.76, -15.8], [-8.64, -15.8], [-7.52, -15.8], [-6.4, -15.8], [-5.28, -15.8], [-4.16, -15.8], [-3.04, -15.8], [4.8, -15.8], [5.92, -15.8], [7.04, -15.8], [8.16, -15.8], [9.28, -15.8], [10.4, -15.8], [11.52, -15.8], [12.64, -15.8], [-13.68, -14.88], [-12.56, -14.88], [-9.2, -14.88], [-8.08, -14.88], [-6.96, -14.88], [-5.84, -14.88], [-4.72, -14.88], [-3.6, -14.88], [-2.48, -14.88], [4.24, -14.88], [5.36, -14.88], [6.48, -14.88], [7.6, -14.88], [8.72, -14.88], [12.08, -14.88], [13.2, -14.88], [14.32, -14.88], [-14.24, -13.96], [-7.52, -13.96], [-6.4, -13.96], [-5.28, -13.96], [-4.16, -13.96], [-3.04, -13.96], [-1.92, -13.96], [3.68, -13.96], [4.8, -13.96], [5.92, -13.96], [7.04, -13.96], [8.16, -13.96], [12.64, -13.96], [13.76, -13.96], [14.88, -13.96], [-15.92, -13.04], [-14.8, -13.04], [-8.08, -13.04], [-6.96, -13.04], [-5.84, -13.04], [-4.72, -13.04], [-3.6, -13.04], [-1.36, -13.04], [3.12, -13.04], [4.24, -13.04], [5.36, -13.04], [6.48, -13.04], [7.6, -13.04], [12.08, -13.04], [13.2, -13.04], [14.32, -13.04], [15.44, -13.04], [-16.48, -12.12], [-15.36, -12.12], [-14.24, -12.12], [-13.12, -12.12], [-12.0, -12.12], [-10.88, -12.12], [-9.76, -12.12], [-8.64, -12.12], [-7.52, -12.12], [-6.4, -12.12], [-5.28, -12.12], [-4.16, -12.12], [-1.92, -12.12], [-0.8, -12.12], [2.56, -12.12], [3.68, -12.12], [4.8, -12.12], [5.92, -12.12], [7.04, -12.12], [8.16, -12.12], [9.28, -12.12], [10.4, -12.12], [11.52, -12.12], [12.64, -12.12], [13.76, -12.12], [14.88, -12.12], [16.0, -12.12], [-17.04, -11.2], [-15.92, -11.2], [-14.8, -11.2], [-13.68, -11.2], [-12.56, -11.2], [-11.44, -11.2], [-10.32, -11.2], [-9.2, -11.2], [-8.08, -11.2], [-6.96, -11.2], [-5.84, -11.2], [-4.72, -11.2], [-3.6, -11.2], [-2.48, -11.2], [-1.36, -11.2], [3.12, -11.2], [4.24, -11.2], [5.36, -11.2], [6.48, -11.2], [7.6, -11.2], [8.72, -11.2], [9.84, -11.2], [10.96, -11.2], [12.08, -11.2], [13.2, -11.2], [14.32, -11.2], [15.44, -11.2], [-16.48, -10.28], [-15.36, -10.28], [-14.24, -10.28], [-13.12, -10.28], [-12.0, -10.28], [-10.88, -10.28], [-9.76, -10.28], [-8.64, -10.28], [-7.52, -10.28], [-6.4, -10.28], [-5.28, -10.28], [-4.16, -10.28], [-3.04, -10.28], [-1.92, -10.28], [-0.8, -10.28], [3.68, -10.28], [4.8, -10.28], [5.92, -10.28], [7.04, -10.28], [8.16, -10.28], [9.28, -10.28], [10.4, -10.28], [11.52, -10.28], [12.64, -10.28], [13.76, -10.28], [14.88, -10.28], [-17.04, -9.36], [-15.92, -9.36], [-13.68, -9.36], [-12.56, -9.36], [-11.44, -9.36], [-10.32, -9.36], [-9.2, -9.36], [-8.08, -9.36], [-6.96, -9.36], [-5.84, -9.36], [-4.72, -9.36], [-3.6, -9.36], [4.24, -9.36], [5.36, -9.36], [6.48, -9.36], [7.6, -9.36], [10.96, -9.36], [14.32, -9.36], [-10.88, -8.44], [-9.76, -8.44], [-8.64, -8.44], [-7.52, -8.44], [-6.4, -8.44], [-5.28, -8.44], [-4.16, -8.44], [-3.04, -8.44], [4.8, -8.44], [5.92, -8.44], [7.04, -8.44], [8.16, -8.44], [10.4, -8.44], [-10.32, -7.52], [-9.2, -7.52], [-8.08, -7.52], [-6.96, -7.52], [-5.84, -7.52], [-4.72, -7.52], [-3.6, -7.52], [-2.48, -7.52], [-1.36, -7.52], [3.12, -7.52], [4.24, -7.52], [5.36, -7.52], [6.48, -7.52], [7.6, -7.52], [8.72, -7.52], [9.84, -7.52], [-8.64, -6.6], [-7.52, -6.6], [-6.4, -6.6], [-5.28, -6.6], [-4.16, -6.6], [-3.04, -6.6], [-1.92, -6.6], [-0.8, -6.6], [3.68, -6.6], [4.8, -6.6], [5.92, -6.6], [7.04, -6.6], [8.16, -6.6], [9.28, -6.6], [19.36, -6.6], [-19.28, -5.68], [-18.16, -5.68], [-15.92, -5.68], [-14.8, -5.68], [-9.2, -5.68], [-8.08, -5.68], [-6.96, -5.68], [-5.84, -5.68], [-4.72, -5.68], [-3.6, -5.68], [-2.48, -5.68], [-1.36, -5.68], [-0.24, -5.68], [4.24, -5.68], [5.36, -5.68], [6.48, -5.68], [7.6, -5.68], [15.44, -5.68], [16.56, -5.68], [17.68, -5.68], [18.8, -5.68], [-19.84, -4.76], [-18.72, -4.76], [-17.6, -4.76], [-16.48, -4.76], [-15.36, -4.76], [-14.24, -4.76], [-9.76, -4.76], [-8.64, -4.76], [-5.28, -4.76], [-4.16, -4.76], [-3.04, -4.76], [-1.92, -4.76], [-0.8, -4.76], [3.68, -4.76], [4.8, -4.76], [5.92, -4.76], [7.04, -4.76], [8.16, -4.76], [12.64, -4.76], [13.76, -4.76], [14.88, -4.76], [16.0, -4.76], [17.12, -4.76], [18.24, -4.76], [19.36, -4.76], [-19.28, -3.84], [-18.16, -3.84], [-17.04, -3.84], [-15.92, -3.84], [-14.8, -3.84], [-4.72, -3.84], [-3.6, -3.84], [-2.48, -3.84], [3.12, -3.84], [4.24, -3.84], [5.36, -3.84], [6.48, -3.84], [7.6, -3.84], [12.08, -3.84], [13.2, -3.84], [14.32, -3.84], [15.44, -3.84], [16.56, -3.84], [17.68, -3.84], [18.8, -3.84], [19.92, -3.84], [-19.84, -2.92], [-18.72, -2.92], [-15.36, -2.92], [-14.24, -2.92], [-12.0, -2.92], [-9.76, -2.92], [-4.16, -2.92], [2.56, -2.92], [3.68, -2.92], [4.8, -2.92], [5.92, -2.92], [7.04, -2.92], [8.16, -2.92], [12.64, -2.92], [13.76, -2.92], [14.88, -2.92], [18.24, -2.92], [19.36, -2.92], [-20.4, -2.0], [-19.28, -2.0], [-18.16, -2.0], [-13.68, -2.0], [-12.56, -2.0], [-11.44, -2.0], [-10.32, -2.0], [2.0, -2.0], [3.12, -2.0], [4.24, -2.0], [5.36, -2.0], [6.48, -2.0], [7.6, -2.0], [8.72, -2.0], [13.2, -2.0], [18.8, -2.0], [19.92, -2.0], [-19.84, -1.08], [-18.72, -1.08], [-17.6, -1.08], [-16.48, -1.08], [-14.24, -1.08], [-13.12, -1.08], [-12.0, -1.08], [-10.88, -1.08], [-9.76, -1.08], [-8.64, -1.08], [1.44, -1.08], [2.56, -1.08], [3.68, -1.08], [4.8, -1.08], [5.92, -1.08], [7.04, -1.08], [12.64, -1.08], [13.76, -1.08], [18.24, -1.08], [19.36, -1.08], [-20.4, -0.16], [-19.28, -0.16], [-18.16, -0.16], [-17.04, -0.16], [-15.92, -0.16], [-14.8, -0.16], [-13.68, -0.16], [-12.56, -0.16], [-11.44, -0.16], [-10.32, -0.16], [-6.96, -0.16], [0.88, -0.16], [2.0, -0.16], [3.12, -0.16], [4.24, -0.16], [5.36, -0.16], [6.48, -0.16], [13.2, -0.16], [14.32, -0.16], [15.44, -0.16], [16.56, -0.16], [17.68, -0.16], [18.8, -0.16], [19.92, -0.16], [-19.84, 0.76], [-18.72, 0.76], [-17.6, 0.76], [-16.48, 0.76], [-15.36, 0.76], [-14.24, 0.76], [-13.12, 0.76], [-12.0, 0.76], [-10.88, 0.76], [-9.76, 0.76], [-8.64, 0.76], [-7.52, 0.76], [-6.4, 0.76], [1.44, 0.76], [3.68, 0.76], [4.8, 0.76], [5.92, 0.76], [11.52, 0.76], [12.64, 0.76], [13.76, 0.76], [14.88, 0.76], [16.0, 0.76], [17.12, 0.76], [18.24, 0.76], [19.36, 0.76], [-20.4, 1.68], [-19.28, 1.68], [-18.16, 1.68], [-17.04, 1.68], [-15.92, 1.68], [-14.8, 1.68], [-13.68, 1.68], [-12.56, 1.68], [-11.44, 1.68], [-10.32, 1.68], [-9.2, 1.68], [-8.08, 1.68], [-6.96, 1.68], [-5.84, 1.68], [12.08, 1.68], [13.2, 1.68], [14.32, 1.68], [15.44, 1.68], [16.56, 1.68], [17.68, 1.68], [18.8, 1.68], [19.92, 1.68], [-19.84, 2.6], [-18.72, 2.6], [-14.24, 2.6], [-13.12, 2.6], [-12.0, 2.6], [-10.88, 2.6], [-9.76, 2.6], [-8.64, 2.6], [-7.52, 2.6], [-6.4, 2.6], [-5.28, 2.6], [11.52, 2.6], [12.64, 2.6], [13.76, 2.6], [14.88, 2.6], [17.12, 2.6], [18.24, 2.6], [19.36, 2.6], [-19.28, 3.52], [-18.16, 3.52], [-13.68, 3.52], [-12.56, 3.52], [-11.44, 3.52], [-10.32, 3.52], [-9.2, 3.52], [-8.08, 3.52], [-6.96, 3.52], [-5.84, 3.52], [-4.72, 3.52], [9.84, 3.52], [10.96, 3.52], [12.08, 3.52], [13.2, 3.52], [17.68, 3.52], [18.8, 3.52], [19.92, 3.52], [-19.84, 4.44], [-18.72, 4.44], [-17.6, 4.44], [-10.88, 4.44], [-9.76, 4.44], [-8.64, 4.44], [-7.52, 4.44], [-6.4, 4.44], [-5.28, 4.44], [-4.16, 4.44], [9.28, 4.44], [10.4, 4.44], [11.52, 4.44], [12.64, 4.44], [18.24, 4.44], [19.36, 4.44], [-19.28, 5.36], [-18.16, 5.36], [-17.04, 5.36], [-15.92, 5.36], [-14.8, 5.36], [-10.32, 5.36], [-9.2, 5.36], [-8.08, 5.36], [-6.96, 5.36], [-5.84, 5.36], [-4.72, 5.36], [-3.6, 5.36], [0.88, 5.36], [8.72, 5.36], [9.84, 5.36], [10.96, 5.36], [14.32, 5.36], [15.44, 5.36], [16.56, 5.36], [17.68, 5.36], [18.8, 5.36], [19.92, 5.36], [-18.72, 6.28], [-17.6, 6.28], [-16.48, 6.28], [-15.36, 6.28], [-14.24, 6.28], [-9.76, 6.28], [-8.64, 6.28], [-7.52, 6.28], [-6.4, 6.28], [-5.28, 6.28], [-4.16, 6.28], [0.32, 6.28], [1.44, 6.28], [2.56, 6.28], [3.68, 6.28], [8.16, 6.28], [9.28, 6.28], [13.76, 6.28], [14.88, 6.28], [16.0, 6.28], [17.12, 6.28], [18.24, 6.28], [19.36, 6.28], [-19.28, 7.2], [-18.16, 7.2], [-17.04, 7.2], [-15.92, 7.2], [-14.8, 7.2], [-13.68, 7.2], [-12.56, 7.2], [-11.44, 7.2], [-10.32, 7.2], [-9.2, 7.2], [-8.08, 7.2], [-6.96, 7.2], [-5.84, 7.2], [-4.72, 7.2], [-3.6, 7.2], [0.88, 7.2], [2.0, 7.2], [3.12, 7.2], [4.24, 7.2], [8.72, 7.2], [9.84, 7.2], [12.08, 7.2], [13.2, 7.2], [14.32, 7.2], [15.44, 7.2], [16.56, 7.2], [17.68, 7.2], [18.8, 7.2], [-18.72, 8.12], [-17.6, 8.12], [-16.48, 8.12], [-15.36, 8.12], [-14.24, 8.12], [-13.12, 8.12], [-12.0, 8.12], [-10.88, 8.12], [-9.76, 8.12], [-8.64, 8.12], [-7.52, 8.12], [-6.4, 8.12], [-5.28, 8.12], [0.32, 8.12], [1.44, 8.12], [2.56, 8.12], [3.68, 8.12], [4.8, 8.12], [5.92, 8.12], [9.28, 8.12], [10.4, 8.12], [11.52, 8.12], [12.64, 8.12], [13.76, 8.12], [14.88, 8.12], [16.0, 8.12], [17.12, 8.12], [18.24, 8.12], [-18.16, 9.04], [-17.04, 9.04], [-15.92, 9.04], [-14.8, 9.04], [-13.68, 9.04], [-12.56, 9.04], [-11.44, 9.04], [-10.32, 9.04], [-9.2, 9.04], [-8.08, 9.04], [-6.96, 9.04], [-5.84, 9.04], [0.88, 9.04], [2.0, 9.04], [3.12, 9.04], [4.24, 9.04], [5.36, 9.04], [9.84, 9.04], [10.96, 9.04], [12.08, 9.04], [13.2, 9.04], [14.32, 9.04], [15.44, 9.04], [16.56, 9.04], [17.68, 9.04], [-17.6, 9.96], [-16.48, 9.96], [-15.36, 9.96], [-14.24, 9.96], [-13.12, 9.96], [-12.0, 9.96], [-10.88, 9.96], [-9.76, 9.96], [-8.64, 9.96], [-7.52, 9.96], [-6.4, 9.96], [1.44, 9.96], [2.56, 9.96], [3.68, 9.96], [4.8, 9.96], [5.92, 9.96], [11.52, 9.96], [12.64, 9.96], [13.76, 9.96], [14.88, 9.96], [16.0, 9.96], [17.12, 9.96], [-17.04, 10.88], [-15.92, 10.88], [-14.8, 10.88], [-13.68, 10.88], [-12.56, 10.88], [-11.44, 10.88], [-10.32, 10.88], [-9.2, 10.88], [2.0, 10.88], [3.12, 10.88], [4.24, 10.88], [5.36, 10.88], [12.08, 10.88], [13.2, 10.88], [14.32, 10.88], [15.44, 10.88], [16.56, 10.88], [-16.48, 11.8], [-15.36, 11.8], [-14.24, 11.8], [-13.12, 11.8], [1.44, 11.8], [2.56, 11.8], [3.68, 11.8], [4.8, 11.8], [9.28, 11.8], [12.64, 11.8], [13.76, 11.8], [14.88, 11.8], [16.0, 11.8], [-15.92, 12.72], [3.12, 12.72], [4.24, 12.72], [5.36, 12.72], [8.72, 12.72], [9.84, 12.72], [13.2, 12.72], [14.32, 12.72], [15.44, 12.72], [-3.04, 13.64], [-1.92, 13.64], [3.68, 13.64], [4.8, 13.64], [5.92, 13.64], [7.04, 13.64], [8.16, 13.64], [9.28, 13.64], [13.76, 13.64], [14.88, 13.64], [-3.6, 14.56], [-2.48, 14.56], [3.12, 14.56], [4.24, 14.56], [5.36, 14.56], [6.48, 14.56], [7.6, 14.56], [8.72, 14.56], [14.32, 14.56], [-4.16, 15.48], [-3.04, 15.48], [3.68, 15.48], [4.8, 15.48], [7.04, 15.48], [8.16, 15.48], [9.28, 15.48], [10.4, 15.48], [11.52, 15.48], [12.64, 15.48], [-11.44, 16.4], [-10.32, 16.4], [-9.2, 16.4], [-8.08, 16.4], [-3.6, 16.4], [-2.48, 16.4], [3.12, 16.4], [7.6, 16.4], [8.72, 16.4], [9.84, 16.4], [10.96, 16.4], [12.08, 16.4], [-10.88, 17.32], [-9.76, 17.32], [-8.64, 17.32], [-7.52, 17.32], [-3.04, 17.32], [2.56, 17.32], [7.04, 17.32], [8.16, 17.32], [9.28, 17.32], [10.4, 17.32], [-9.2, 18.24], [-8.08, 18.24], [-6.96, 18.24], [-5.84, 18.24], [-4.72, 18.24], [-3.6, 18.24], [2.0, 18.24], [3.12, 18.24], [4.24, 18.24], [5.36, 18.24], [6.48, 18.24], [7.6, 18.24], [8.72, 18.24], [-7.52, 19.16], [-6.4, 19.16], [-5.28, 19.16], [-4.16, 19.16], [1.44, 19.16], [2.56, 19.16], [3.68, 19.16], [4.8, 19.16], [5.92, 19.16], [7.04, 19.16], [-4.72, 20.08], [-3.6, 20.08], [2.0, 20.08], [3.12, 20.08], [4.24, 20.08]];

        const sharedGeo = new THREE.PlaneGeometry(2.05, 1.68);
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
      if (typeof this._buildBakedMapProps === "function") this._buildBakedMapProps("southForest");
      if (typeof this._restoreMapEditorZone === "function") this._restoreMapEditorZone("southForest");
      if (typeof this._restorePokeEditorZone === "function") this._restorePokeEditorZone("southForest");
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
        this.playerPos.set(0, 0, -(this._getZoneCircleRadius("southForest") - 2.8));
        this.playerDir = 0;
        this.setCameraFreeLook(false);
      } else {
        if (nameEl && this._prevZoneName) nameEl.textContent = this._prevZoneName;
        if (descEl) descEl.textContent = "Santuario Pueblo Paleta · Tus Pokémon capturados pasean libres aquí · Camina al sur al Bosque Asuris";
        this.playerPos.set(2.0, 0, this._getZoneCircleRadius("exterior") - 2.6);
        this.playerDir = 2;
        this.setCameraFreeLook(false);
      }
      this._applyZoneBgColor(active ? "southForest" : "exterior");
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
        if (pk.zone === "exterior" && !pk._isEditorPoke) {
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

    _pmdBaseUrl: "https://char1lesgit.github.io/work-gamePK/pmd_spriteAnim/",
    _pmdDirMap: {"63":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"64":{"c":"movement_2","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"65":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"142":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"144":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"69":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,4,0],"E":[6,4,1],"SW":[10,3,0],"SE":[10,3,1],"NW":[13,4,0],"NE":[13,4,1]}},"70":{"c":"movement","d":{"S":[0,5,0],"N":[5,4,0],"W":[9,5,0],"E":[14,4,0],"SW":[18,4,0],"SE":[22,4,0],"NW":[26,4,0],"NE":[30,4,0]}},"71":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"1":{"c":"movement","d":{"S":[0,3,0],"SW":[3,3,0],"W":[6,3,0],"NW":[9,3,0],"N":[12,3,0],"NE":[15,3,0],"E":[18,3,0],"SE":[21,3,0]}},"2":{"c":"idle","d":{"S":[1,2,0],"N":[10,2,0],"W":[5,2,0],"E":[5,2,1],"SW":[3,2,0],"SE":[3,2,1],"NW":[7,3,0],"NE":[7,3,1]}},"3_female":{"c":"movement","d":{"S":[0,3,0],"SW":[3,3,0],"W":[6,3,0],"NW":[9,3,0],"N":[12,3,0],"NE":[15,3,0],"E":[18,3,0],"SE":[21,3,0]}},"3":{"c":"movement","d":{"S":[0,3,0],"SW":[3,3,0],"W":[6,3,0],"NW":[9,3,0],"N":[12,3,0],"NE":[15,3,0],"E":[18,3,0],"SE":[21,3,0]}},"3_male":{"c":"movement","d":{"S":[0,3,0],"SW":[3,3,0],"W":[6,3,0],"NW":[9,3,0],"N":[12,3,0],"NE":[15,3,0],"E":[18,3,0],"SE":[21,3,0]}},"10":{"c":"movement","d":{"S":[0,3,0],"SW":[24,3,0],"W":[6,3,0],"NW":[27,3,0],"N":[3,3,0],"NE":[27,3,1],"E":[6,3,1],"SE":[24,3,1]}},"11":{"c":"movement","d":{"S":[0,3,0],"SW":[9,3,0],"W":[6,3,0],"NW":[12,3,0],"N":[3,3,0],"NE":[12,3,1],"E":[6,3,1],"SE":[9,3,1]}},"12":{"c":"movement","d":{"S":[0,3,0],"SW":[10,3,0],"W":[7,3,0],"NW":[14,3,0],"N":[3,3,0],"NE":[14,3,1],"E":[7,3,1],"SE":[10,3,1]}},"4":{"c":"movement","d":{"S":[0,3,0],"N":[4,3,0],"W":[8,3,0],"E":[8,3,1],"SW":[12,3,0],"SE":[12,3,1],"NW":[16,3,0],"NE":[16,3,1]}},"5":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[10,3,0],"SE":[10,3,1],"NE":[13,3,0],"NW":[13,3,1]}},"6":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"173":{"c":"movement","d":{"S":[0,3,0],"N":[3,2,0],"W":[5,2,0],"E":[7,2,0],"SW":[9,2,0],"SE":[11,2,0],"NW":[13,2,0],"NE":[15,2,0]}},"35":{"c":"movement","d":{"S":[0,3,0],"SW":[12,3,0],"W":[6,3,0],"NW":[18,3,0],"N":[3,3,0],"NE":[18,3,1],"E":[6,3,1],"SE":[12,3,1]}},"36":{"c":"movement","d":{"S":[0,3,0],"SW":[12,3,0],"W":[6,3,0],"NW":[18,3,0],"N":[3,3,0],"NE":[18,3,1],"E":[9,3,0],"SE":[15,3,0]}},"104":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"105":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"50":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,2,0],"E":[6,2,1],"SW":[8,2,0],"SE":[8,2,1],"NW":[10,2,0],"NE":[10,2,1]}},"51":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,2,0],"SW":[11,3,0],"SE":[14,3,0],"NW":[17,3,0],"NE":[20,2,0]}},"132":{"c":"idle","d":{"S":[0,2,0],"SW":[[8,23],0],"W":[4,2,0],"NW":[10,2,0],"N":[2,2,0],"NE":[12,2,0],"E":[4,2,1],"SE":[[9,27],0]}},"84_male":{"c":"movement","d":{"S":[0,3,0],"N":[3,4,0],"W":[7,4,0],"E":[7,4,1],"SW":[11,4,0],"SE":[11,4,1],"NW":[15,4,0],"NE":[15,4,1]}},"84":{"c":"movement","d":{"S":[0,3,0],"N":[3,4,0],"W":[7,4,0],"E":[7,4,1],"SW":[11,4,0],"SE":[11,4,1],"NW":[15,4,0],"NE":[15,4,1]}},"84_female":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,4,0],"E":[6,4,1],"SW":[10,3,0],"SE":[10,3,1],"NW":[13,4,0],"NE":[13,4,1]}},"85_male":{"c":"movement","d":{"S":[0,3,0],"N":[3,4,0],"W":[7,4,0],"E":[7,4,1],"SW":[11,4,0],"SE":[11,4,1],"NW":[15,3,0],"NE":[15,3,1]}},"85":{"c":"movement","d":{"S":[0,3,0],"N":[3,4,0],"W":[7,4,0],"E":[7,4,1],"SW":[11,4,0],"SE":[11,4,1],"NW":[15,3,0],"NE":[15,3,1]}},"85_female":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,4,0],"E":[6,4,1],"SW":[10,3,0],"SE":[10,3,1],"NW":[13,3,0],"NE":[13,3,1]}},"147":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"148":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"149":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"96":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"97":{"c":"movement","d":{"S":[0,3,0],"SW":[14,3,0],"W":[6,3,0],"NW":[[20,21,22,21],0],"N":[[3,4,5,4],0],"NE":[20,3,1],"E":[6,3,1],"SE":[14,3,1]}},"133":{"c":"idle","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"134":{"c":"movement_2","d":{"S":[0,3,0],"SW":[3,3,0],"W":[6,3,0],"NW":[9,3,0],"N":[12,3,0],"NE":[15,3,0],"E":[18,3,0],"SE":[21,3,0]}},"135":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"136":{"c":"idle","d":{"S":[0,3,0],"SW":[13,3,0],"W":[7,3,0],"NW":[19,3,0],"N":[4,3,0],"NE":[22,3,0],"E":[7,3,1],"SE":[16,3,0]}},"196":{"c":"idle","d":{"S":[0,5,0],"N":[5,5,0],"W":[10,5,0],"E":[10,5,1],"SW":[15,5,0],"SE":[15,5,1],"NW":[20,5,0],"NE":[20,5,1]}},"197":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"470":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"471":{"c":"movement","d":{"S":[0,3,0],"N":[3,4,0],"W":[7,3,0],"E":[10,4,0],"SW":[14,4,0],"SE":[18,4,0],"NW":[22,3,0],"NE":[25,3,0]}},"23":{"c":"movement","d":{"S":[0,3,0],"SW":[12,3,0],"W":[6,3,0],"NW":[18,3,0],"N":[3,3,0],"NE":[21,3,0],"E":[6,3,1],"SE":[12,3,1]}},"24":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"239":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"125":{"c":"movement","d":{"S":[0,3,0],"N":[15,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[12,3,0],"SE":[12,3,1],"NW":[18,3,0],"NE":[18,3,1]}},"466":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"102":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[10,3,0],"SW":[14,3,0],"SE":[17,3,0],"NW":[20,3,0],"NE":[24,3,0]}},"103":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"83":{"c":"movement","d":{"S":[0,3,0],"N":[3,2,0],"W":[5,4,0],"E":[5,4,1],"SW":[9,4,0],"SE":[9,4,1],"NW":[13,4,0],"NE":[13,4,1]}},"92":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"93":{"c":"movement","d":{"S":[0,3,0],"SW":[13,3,0],"W":[9,3,0],"NW":[17,3,0],"N":[3,3,0],"NE":[17,3,1],"E":[9,3,1],"SE":[13,3,1]}},"94":{"c":"movement_2","d":{"S":[0,3,0],"SW":[9,3,0],"W":[6,3,0],"NW":[12,3,0],"N":[[5,4,3,4],0],"NE":[12,3,1],"E":[6,3,1],"SE":[[9,10,11,10],1]}},"74":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,4,0],"SE":[9,4,1],"NW":[13,4,0],"NE":[13,4,1]}},"75":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"76":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"118":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"119":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,4,0],"SE":[9,4,1],"NW":[14,3,0],"NE":[14,3,1]}},"88":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[10,3,0],"SE":[10,3,1],"NW":[13,3,0],"NE":[13,3,1]}},"89":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"58":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"59":{"c":"movement_2","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"440":{"c":"movement","d":{"S":[0,3,0],"N":[3,2,0],"W":[5,4,0],"E":[5,4,1],"SW":[9,4,0],"SE":[9,4,1],"NW":[13,4,0],"NE":[13,4,1]}},"113":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"242":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"116":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"117":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,2,0],"E":[6,2,1],"SW":[8,3,0],"SE":[8,3,1],"NW":[11,2,0],"NE":[11,2,1]}},"230":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,2,0],"E":[6,2,1],"SW":[8,2,0],"SE":[8,2,1],"NW":[10,2,0],"NE":[10,2,1]}},"174":{"c":"movement","d":{"S":[0,4,0],"N":[4,4,0],"W":[8,4,0],"E":[12,4,0],"SW":[16,4,0],"SE":[20,4,0],"NW":[24,4,0],"NE":[28,4,0]}},"39":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[12,3,0],"SE":[12,3,1],"NW":[18,3,0],"NE":[18,3,1]}},"40":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"140":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"141":{"c":"movement","d":{"S":[0,3,0],"SW":[[13,7,12],0],"W":[[9,10,16],0],"NW":[16,2,0],"N":[3,3,0],"NE":[15,3,1],"E":[[9,14,16],1],"SE":[11,3,1]}},"115":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"109":{"c":"movement","d":{"S":[0,3,0],"SW":[9,2,0],"W":[6,3,0],"NW":[[14,13],0],"N":[3,3,0],"NE":[13,3,1],"E":[6,3,1],"SE":[[9,10,12],1]}},"110":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"98":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"99":{"c":"movement","d":{"S":[[2,1,0],0],"SW":[12,3,0],"W":[6,3,0],"NW":[[18,20,19],0],"N":[9,3,0],"NE":[15,3,1],"E":[6,3,0],"SE":[[18,20,19],0]}},"131":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,2,0],"NE":[20,2,0]}},"108":{"c":"movement","d":{"S":[0,2,0],"SW":[8,2,0],"W":[4,2,0],"NW":[12,3,0],"N":[2,2,0],"NE":[[15,17,13],1],"E":[6,2,0],"SE":[10,2,0]}},"463":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,3,0],"E":[7,3,0],"SW":[10,2,0],"SE":[12,2,0],"NW":[14,2,0],"NE":[16,2,0]}},"66":{"c":"movement","d":{"S":[0,3,0],"SW":[13,3,0],"W":[9,3,0],"NW":[18,3,0],"N":[5,3,0],"NE":[18,3,1],"E":[9,3,1],"SE":[14,3,1]}},"67":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"68":{"c":"movement_2","d":{"SW":[9,3,0],"S":[0,3,0],"W":[6,3,0],"NW":[12,3,0],"N":[3,3,0],"NE":[12,3,1],"E":[6,3,1],"SE":[9,3,1]}},"240":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"126":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"467":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"129_male":{"c":"idle","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"129":{"c":"idle","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"129_female":{"c":"idle","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[4,2,1],"SW":[6,2,0],"SE":[6,2,1],"NW":[8,2,0],"NE":[8,2,1]}},"130_male":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"130":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"130_female":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"81":{"c":"movement","d":{"S":[0,3,0],"SW":[3,3,1],"W":[6,3,1],"NW":[9,3,1],"N":[12,3,0],"NE":[15,3,1],"E":[18,3,1],"SE":[21,3,1]}},"82":{"c":"movement","d":{"S":[0,3,0],"SW":[3,3,1],"W":[6,3,1],"NW":[9,3,1],"N":[12,3,0],"NE":[15,3,1],"E":[18,3,1],"SE":[21,3,1]}},"462":{"c":"movement","d":{"S":[0,3,0],"SW":[3,3,0],"W":[6,3,0],"NW":[9,3,0],"N":[12,3,0],"NE":[15,3,0],"E":[18,3,0],"SE":[21,3,0]}},"56":{"c":"movement","d":{"S":[1,3,0],"N":[5,4,0],"W":[9,3,0],"E":[9,3,1],"SW":[13,3,0],"SE":[13,3,1],"NW":[17,3,0],"NE":[17,3,1]}},"57":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"52":{"c":"movement","d":{"S":[0,3,0],"SW":[12,3,0],"W":[8,3,0],"NW":[16,3,0],"N":[4,3,0],"NE":[16,3,1],"E":[8,3,1],"SE":[12,3,1]}},"53":{"c":"movement_2","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,2,0],"E":[6,2,1],"SW":[8,3,0],"SE":[8,3,1],"NW":[11,3,0],"NE":[11,3,1]}},"151":{"c":"movement","d":{"S":[[0,8,9],0],"SW":[11,3,0],"W":[14,2,0],"NW":[17,2,0],"N":[[21,20],0],"NE":[24,2,0],"E":[14,2,1],"SE":[11,2,1]}},"150":{"c":"movement","d":{"S":[10,2,0],"SW":[16,2,0],"W":[14,2,0],"NW":[18,2,0],"N":[12,2,0],"NE":[18,2,1],"E":[14,2,1],"SE":[16,2,1]}},"439":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"122":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"146":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"446":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"143":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[4,2,1],"SW":[6,2,0],"SE":[6,2,1],"NW":[8,2,0],"NE":[8,2,1]}},"29":{"c":"movement","d":{"S":[0,3,0],"N":[3,2,0],"W":[5,3,0],"E":[5,3,1],"SW":[8,3,0],"SE":[8,3,1],"NW":[11,3,0],"NE":[11,3,1]}},"30":{"c":"movement","d":{"S":[[0,2,3],0],"SW":[15,3,0],"W":[10,3,0],"NW":[18,3,0],"N":[[7,8,6],0],"NE":[18,3,1],"E":[10,3,1],"SE":[15,3,1]}},"31":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,4,0],"E":[6,4,1],"SW":[10,3,0],"SE":[10,3,1],"NW":[13,4,0],"NE":[13,4,1]}},"32":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"33":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"34":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[4,2,1],"SW":[6,2,0],"SE":[6,2,1],"NW":[8,2,0],"NE":[8,2,1]}},"43":{"c":"movement","d":{"S":[1,3,0],"N":[4,3,0],"W":[7,3,0],"E":[7,3,1],"SW":[10,3,0],"SE":[10,3,1],"NW":[13,3,0],"NE":[13,3,1]}},"44":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"45":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"182":{"c":"idle","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,2,0],"E":[6,2,1],"SW":[8,2,0],"SE":[8,2,1],"NW":[10,2,0],"NE":[10,2,1]}},"138":{"c":"idle","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"139":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"95":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,4,0],"E":[10,4,0],"SW":[15,4,0],"SE":[19,3,0],"NW":[22,3,0],"NE":[25,3,0]}},"208_male":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,1,0],"E":[6,1,1],"SW":[7,1,0],"SE":[7,1,1],"NW":[8,3,0],"NE":[8,3,1]}},"208":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,1,0],"E":[6,1,1],"SW":[7,1,0],"SE":[7,1,1],"NW":[8,3,0],"NE":[8,3,1]}},"208_female":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,1,0],"E":[6,1,1],"SW":[7,1,0],"SE":[7,1,1],"NW":[8,3,0],"NE":[8,3,1]}},"46":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"47":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"172":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[4,2,1],"SW":[6,2,0],"SE":[6,2,1],"NW":[8,2,0],"NE":[8,2,1]}},"25_male":{"c":"movement","d":{"S":[[8,8,8,8],1],"SW":[[11,5,11,5],1],"W":[[5,4],0],"NW":[[13,12],0],"N":[2,2,0],"NE":[[15,14],0],"E":[[7,6],0],"SE":[8,2,1]}},"25":{"c":"movement","d":{"S":[[8,8,8,8],1],"SW":[[11,5,11,5],1],"W":[[5,4],0],"NW":[[13,12],0],"N":[2,2,0],"NE":[[15,14],0],"E":[[7,6],0],"SE":[8,2,1]}},"25_female":{"c":"movement","d":{"S":[[8,8,8,8],1],"SW":[[11,5,11,5],1],"W":[[5,4],0],"NW":[[13,12],0],"N":[2,2,0],"NE":[[15,14],0],"E":[[7,6],0],"SE":[8,2,1]}},"26_male":{"c":"movement","d":{"S":[0,3,0],"SW":[12,3,0],"W":[6,3,0],"NW":[18,3,0],"N":[3,3,0],"NE":[21,3,0],"E":[9,3,0],"SE":[15,3,0]}},"26":{"c":"movement","d":{"S":[0,3,0],"SW":[12,3,0],"W":[6,3,0],"NW":[18,3,0],"N":[3,3,0],"NE":[21,3,0],"E":[9,3,0],"SE":[15,3,0]}},"26_female":{"c":"movement","d":{"S":[0,3,0],"SW":[12,3,0],"W":[6,3,0],"NW":[18,3,0],"N":[3,3,0],"NE":[21,3,0],"E":[9,3,0],"SE":[15,3,0]}},"16":{"c":"movement","d":{"S":[0,3,0],"SW":[9,3,0],"W":[6,3,0],"NW":[12,3,0],"N":[3,3,0],"NE":[12,3,1],"E":[6,3,1],"SE":[9,3,1]}},"17":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"18":{"c":"movement","d":{"S":[0,5,0],"N":[6,3,0],"W":[9,4,0],"E":[9,4,1],"SW":[13,3,0],"SE":[13,3,1],"NW":[16,3,0],"NE":[16,3,1]}},"127":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"60":{"c":"idle","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"61":{"c":"movement","d":{"S":[0,4,0],"N":[4,4,0],"W":[8,4,0],"E":[8,4,1],"SW":[15,4,0],"SE":[15,4,1],"NW":[23,4,0],"NE":[23,4,1]}},"62":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"186":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"77":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"78":{"c":"movement_2","d":{"S":[0,3,0],"SW":[9,3,0],"W":[6,3,0],"NW":[12,3,0],"N":[[4,5,3],0],"NE":[12,3,1],"E":[6,3,1],"SE":[9,3,1]}},"137":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"233":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"474":{"c":"idle","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"54":{"c":"movement","d":{"S":[0,3,0],"N":[5,3,0],"W":[8,3,0],"E":[8,3,1],"SW":[11,4,0],"SE":[11,4,1],"NW":[5,3,0],"NE":[5,3,1]}},"55":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,2,0],"SE":[9,2,1],"NW":[11,3,0],"NE":[11,3,1]}},"19":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"20":{"c":"movement","d":{"S":[0,3,0],"N":[3,2,0],"W":[5,2,0],"E":[5,2,1],"SW":[7,2,0],"SE":[7,2,1],"NW":[9,2,0],"NE":[9,2,1]}},"111":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"112":{"c":"movement_2","d":{"S":[0,2,0],"SW":[8,3,1],"W":[4,2,0],"NW":[12,3,0],"N":[[2,2,3],1],"NE":[15,2,0],"E":[6,2,0],"SE":[10,2,0]}},"464":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"27":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"28":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,2,0],"SE":[9,2,1],"NW":[11,3,0],"NE":[11,3,1]}},"123":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"212":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"86":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"87":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"90":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,4,0],"E":[6,4,1],"SW":[10,3,0],"SE":[10,3,1],"NW":[13,3,0],"NE":[13,3,1]}},"91":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"79":{"c":"idle","d":{"S":[0,2,0],"N":[2,1,0],"W":[3,2,0],"E":[3,2,1],"SW":[5,2,0],"SE":[5,2,1],"NW":[7,2,0],"NE":[7,2,1]}},"80":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"199":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,2,0],"SE":[9,2,1],"NW":[11,2,0],"NE":[11,2,1]}},"238":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"124":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,5,0],"E":[6,5,1],"SW":[11,5,0],"SE":[11,5,1],"NW":[16,5,0],"NE":[16,5,1]}},"21":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"22":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"7":{"c":"movement","d":{"S":[0,4,0],"N":[4,3,0],"W":[7,4,0],"E":[7,4,1],"SW":[11,3,0],"SE":[11,3,1],"NW":[14,3,0],"NE":[14,3,1]}},"8":{"c":"movement","d":{"S":[1,3,0],"N":[6,3,0],"W":[15,3,1],"E":[15,3,0],"SW":[23,3,1],"SE":[22,3,0],"NW":[26,2,0],"NE":[26,2,1]}},"9":{"c":"movement","d":{"S":[0,5,0],"N":[5,5,0],"W":[10,4,0],"E":[10,4,1],"SW":[14,4,0],"SE":[14,4,1],"NW":[18,3,0],"NE":[18,3,1]}},"120":{"c":"movement","d":{"S":[0,3,0],"N":[3,2,0],"W":[5,3,0],"E":[5,3,1],"SW":[8,3,0],"SE":[8,3,1],"NW":[11,4,0],"NE":[11,4,1]}},"121":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"114":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"465":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"128":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"72":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"73":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"236":{"c":"movement","d":{"S":[0,3,0],"N":[3,4,0],"W":[7,4,0],"E":[11,3,0],"SW":[14,3,0],"SE":[17,3,0],"NW":[20,4,0],"NE":[24,4,0]}},"106":{"c":"movement_2","d":{"S":[[0,2,1,2],1],"SW":[[3,12,13],0],"W":[[7,16,8],0],"NW":[17,2,0],"N":[[4,5,4],1],"NE":[19,3,0],"E":[[7,8,16],1],"SE":[14,2,0]}},"107":{"c":"movement","d":{"S":[0,2,0],"N":[2,2,0],"W":[4,2,0],"E":[6,2,0],"SW":[8,2,0],"SE":[10,2,0],"NW":[12,2,0],"NE":[14,2,0]}},"237":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,5,0],"E":[6,5,1],"SW":[11,4,0],"SE":[11,4,1],"NW":[15,4,0],"NE":[15,4,1]}},"48":{"c":"attack","d":{"S":[1,3,0],"N":[5,3,0],"W":[9,3,0],"E":[9,3,1],"SW":[13,3,0],"SE":[13,3,1],"NW":[16,3,0],"NE":[16,3,1]}},"49":{"c":"movement","d":{"S":[0,4,0],"N":[4,3,0],"W":[7,3,0],"E":[7,3,1],"SW":[10,4,0],"SE":[10,4,1],"NW":[14,3,0],"NE":[14,3,1]}},"100":{"c":"movement_2","d":{"S":[0,3,0],"SW":[[9,10,14],0],"W":[5,2,0],"NW":[13,2,0],"N":[3,2,0],"NE":[14,3,0],"E":[7,2,0],"SE":[11,2,0]}},"101":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[9,3,0],"SW":[12,3,0],"SE":[15,3,0],"NW":[18,3,0],"NE":[21,3,0]}},"37":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"38":{"c":"movement_2","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"NW":[12,3,0],"NE":[12,3,1],"E":[[6,8,7],1],"SE":[9,3,1],"SW":[9,3,0]}},"13":{"c":"movement","d":{"S":[0,3,0],"SW":[8,3,0],"W":[6,2,0],"NW":[11,3,0],"N":[3,3,0],"NE":[11,3,1],"E":[6,2,1],"SE":[8,3,1]}},"14":{"c":"movement","d":{"S":[1,2,0],"SW":[9,3,0],"W":[7,2,0],"NW":[[12,13,15],0],"N":[[0,4,5],0],"NE":[[12,13,15],1],"E":[7,2,1],"SE":[9,3,1]}},"15":{"c":"movement","d":{"S":[0,3,0],"SW":[15,3,0],"W":[10,3,0],"NW":[[39,42],0],"N":[5,3,0],"NE":[[39,42],1],"E":[10,3,1],"SE":[15,3,1]}},"145":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[7,3,0],"E":[7,3,1],"SW":[10,3,0],"SE":[10,3,1],"NW":[13,3,0],"NE":[13,3,1]}},"41":{"c":"idle","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"42":{"c":"movement","d":{"S":[0,3,0],"N":[3,3,0],"W":[6,3,0],"E":[6,3,1],"SW":[9,3,0],"SE":[9,3,1],"NW":[12,3,0],"NE":[12,3,1]}},"169":{"c":"movement","d":{"S":[0,3,0],"N":[3,2,0],"W":[5,3,0],"E":[5,3,1],"SW":[8,2,0],"SE":[8,2,1],"NW":[10,2,0],"NE":[10,2,1]}}},
    _pmdManifestPromise: null,
    _pmdFamilyMetaCache: {},
    _pmdSpeciesCache: {},

    _quantizeDir8(dx, dz) {
      if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4) return "S";
      const dirs = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];
      const ang = Math.atan2(dz, dx);
      const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
      return dirs[idx];
    },

    _getPmdDirEntry(pmdData) {
      if (!pmdData) return null;
      if (this._pmdDirMap) {
        const g = pmdData.gender || "neutral";
        const mapped =
          (g !== "neutral" && this._pmdDirMap[`${pmdData.id}_${g}`]) ||
          this._pmdDirMap[String(pmdData.id)] ||
          this._pmdDirMap[`${pmdData.id}_male`] ||
          this._pmdDirMap[`${pmdData.id}_female`] ||
          null;
        if (mapped) return mapped;
      }
      if (pmdData.dirs && pmdData.dirs.d) return pmdData.dirs;
      return null;
    },

    _ensurePmdManifest() {
      if (this._pmdManifestPromise) return this._pmdManifestPromise;
      if (typeof fetch !== "function") return Promise.resolve(null);
      const _pmdVer = encodeURIComponent((typeof global !== "undefined" && global.__PG1_ASSET_VER__) || "v125");
      const url = `${this._pmdBaseUrl}catalog_manifest.json?v=${_pmdVer}`;
      this._pmdManifestPromise = fetch(url, { mode: "cors" })
        .then((r) => (r && r.ok ? r.json() : null))
        .then((mf) => {
          if (!mf || !Array.isArray(mf.families)) return null;
          const byDex = {};
          for (let fi = 0; fi < mf.families.length; fi++) {
            const fam = mf.families[fi];
            if (!fam || !fam.folder || !Array.isArray(fam.pokemon_files)) continue;
            for (let pi = 0; pi < fam.pokemon_files.length; pi++) {
              const fn = fam.pokemon_files[pi];
              const m = /^(\d{3})_/.exec(fn);
              if (!m) continue;
              const dex = parseInt(m[1], 10);
              if (!byDex[dex]) byDex[dex] = [];
              byDex[dex].push({ folder: fam.folder, file: fn });
            }
          }
          mf._byDex = byDex;
          return mf;
        })
        .catch(() => null);
      return this._pmdManifestPromise;
    },

    _loadPmdSpeciesAsset(pokeId, gender = null) {
      const id = Number(pokeId) || 0;
      if (id <= 0 || typeof Image === "undefined" || typeof fetch !== "function") return Promise.resolve(null);
      const key = `${id}_${gender || "any"}`;
      if (this._pmdSpeciesCache[key]) return this._pmdSpeciesCache[key];

      this._pmdSpeciesCache[key] = this._ensurePmdManifest().then((mf) => {
        if (!mf || !mf._byDex || !mf._byDex[id] || !mf._byDex[id].length) return null;
        const candidates = mf._byDex[id];
        let picked = candidates[0];
        if (gender && candidates.length > 1) {
          const gLow = String(gender).toLowerCase();
          const matchG = candidates.find((c) => c.file.toLowerCase().includes(`_${gLow}.png`));
          if (matchG) picked = matchG;
        }
        const famFolder = picked.folder;
        const fnLow = picked.file.toLowerCase();
        const pGender = fnLow.includes("_female.") ? "female" : (fnLow.includes("_male.") ? "male" : "neutral");
        if (!this._pmdFamilyMetaCache[famFolder]) {
          const _pmdVer = encodeURIComponent((typeof global !== "undefined" && global.__PG1_ASSET_VER__) || "v125");
          this._pmdFamilyMetaCache[famFolder] = fetch(`${this._pmdBaseUrl}${encodeURIComponent(famFolder)}/metadata.json?v=${_pmdVer}`, { mode: "cors" })
            .then((r) => (r && r.ok ? r.json() : null))
            .catch(() => null);
        }
        return this._pmdFamilyMetaCache[famFolder].then((famMeta) => {
          if (!famMeta || !Array.isArray(famMeta.pokemon)) return null;
          const pMeta = famMeta.pokemon.find((p) => p.file === picked.file) || famMeta.pokemon.find((p) => p.dex === id);
          if (!pMeta || !pMeta.categories) return null;
          return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
              const sheetW = (pMeta.sheet_size && pMeta.sheet_size[0]) || img.naturalWidth || img.width || 1;
              const sheetH = (pMeta.sheet_size && pMeta.sheet_size[1]) || img.naturalHeight || img.height || 1;
              resolve({
                id,
                gender: pGender,
                file: picked.file,
                folder: famFolder,
                img,
                sheetW,
                sheetH,
                categories: pMeta.categories,
                dirs: pMeta.dirs || null
              });
            };
            img.onerror = () => resolve(null);
            const _imgVer = encodeURIComponent((typeof global !== "undefined" && global.__PG1_ASSET_VER__) || "v125");
            img.src = `${this._pmdBaseUrl}${encodeURIComponent(famFolder)}/${encodeURIComponent(picked.file)}?v=${_imgVer}`;
          });
        });
      }).catch(() => null);

      return this._pmdSpeciesCache[key];
    },

    _makePmdTexture(pmdData) {
      if (!pmdData || !pmdData.img || !global.THREE) return null;
      const tex = new THREE.Texture(pmdData.img);
      tex.generateMipmaps = false;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    },

    _applyPmdFrame(tex, pmdData, catOrder, rawFrameIdx, dir8 = null) {
      if (!tex || !pmdData || !pmdData.categories) return null;
      let chosenName = null;
      let cat = null;
      let fIdx = 0;
      let flipX = false;

      const primaryReq = Array.isArray(catOrder) && catOrder.length ? catOrder[0] : "movement";
      const hasPrimaryCat = !!(pmdData.categories[primaryReq] && pmdData.categories[primaryReq].count > 0 && pmdData.categories[primaryReq].cols > 0);
      const isActionState = hasPrimaryCat && (primaryReq === "sleep" || primaryReq === "attack" || primaryReq === "special_attack" || primaryReq === "hurt");
      const dirEntry = (!isActionState && dir8) ? this._getPmdDirEntry(pmdData) : null;

      if (dirEntry && dirEntry.d && pmdData.categories[dirEntry.c] && pmdData.categories[dirEntry.c].count > 0 && pmdData.categories[dirEntry.c].cols > 0) {
        chosenName = dirEntry.c;
        cat = pmdData.categories[chosenName];
        const rowSpec = dirEntry.d[dir8] || dirEntry.d["S"] || [0, 1, 0];
        if (Array.isArray(rowSpec[0])) {
          const arr = rowSpec[0];
          const rowLen = Math.max(1, arr.length);
          const localIdx = ((rawFrameIdx % rowLen) + rowLen) % rowLen;
          fIdx = Math.min(cat.count - 1, Math.max(0, arr[localIdx] || 0));
          flipX = !!rowSpec[1];
        } else {
          let rowStart = Math.max(0, rowSpec[0] || 0);
          let rowLen = Math.max(1, rowSpec[1] || 1);
          let dirFlip = !!rowSpec[2];
          if (!(pmdData.dirs && pmdData.dirs.d) && cat.cols > 1) {
            if (cat.count === cat.cols * 5) {
              const row5Map = { S: [0, 0], N: [1, 0], W: [2, 0], E: [2, 1], SW: [3, 0], SE: [3, 1], NW: [4, 0], NE: [4, 1] };
              const r5 = row5Map[dir8] || [0, 0];
              rowStart = r5[0] * cat.cols;
              rowLen = cat.cols;
              dirFlip = !!r5[1];
            } else if (cat.count >= cat.cols * 5 && (rowStart % cat.cols) === 0) {
              rowLen = Math.min(rowLen, cat.cols);
            }
          }
          rowLen = Math.max(1, Math.min(rowLen, Math.max(1, cat.count - rowStart)));
          const localIdx = ((rawFrameIdx % rowLen) + rowLen) % rowLen;
          fIdx = Math.min(cat.count - 1, rowStart + localIdx);
          flipX = dirFlip;
        }
      } else {
        const order = Array.isArray(catOrder) ? catOrder : ["movement", "idle", "attack", "special_attack", "other"];
        for (let i = 0; i < order.length; i++) {
          const cName = order[i];
          const candidate = pmdData.categories[cName];
          if (candidate && candidate.count > 0 && candidate.cols > 0) {
            chosenName = cName;
            cat = candidate;
            break;
          }
        }
        if (!cat) {
          const keys = Object.keys(pmdData.categories);
          for (let i = 0; i < keys.length; i++) {
            const candidate = pmdData.categories[keys[i]];
            if (candidate && candidate.count > 0 && candidate.cols > 0) {
              chosenName = keys[i];
              cat = candidate;
              break;
            }
          }
        }
        if (!cat) return null;
        if (dir8 && (chosenName === "attack" || chosenName === "special_attack" || chosenName === "hurt") && cat.count >= 10) {
          // Estimate 5-row directional slice for action sheets (S, N, W/E, SW/SE, NW/NE)
          const dirRow5 = { S: 0, N: 1, W: 2, E: 2, SW: 3, SE: 3, NW: 4, NE: 4 };
          const rIdx = dirRow5[dir8] !== undefined ? dirRow5[dir8] : 0;
          const perDir = Math.max(1, Math.floor(cat.count / 5));
          const start = Math.min(cat.count - 1, rIdx * perDir);
          const len = Math.max(1, Math.min(perDir, cat.count - start));
          fIdx = start + (((rawFrameIdx % len) + len) % len);
          flipX = (dir8 === "E" || dir8 === "SE" || dir8 === "NE");
        } else {
          fIdx = ((rawFrameIdx % cat.count) + cat.count) % cat.count;
        }
      }

      const r = Math.floor(fIdx / cat.cols);
      const c = fIdx % cat.cols;
      const W = pmdData.sheetW || 1;
      const H = pmdData.sheetH || 1;
      const fx = cat.x + c * (cat.cell_w + (cat.gap || 0));
      const fy = cat.y + r * (cat.cell_h + (cat.gap || 0));
      tex.repeat.set(cat.cell_w / W, cat.cell_h / H);
      tex.offset.set(fx / W, 1.0 - (fy + cat.cell_h) / H);

      const aspect = (cat.cell_w || 1) / Math.max(1, cat.cell_h || 1);
      const norm = 1.0 / Math.max(1.0, Math.sqrt(aspect));
      const sx = aspect * norm;
      const sy = norm;
      return { cat: chosenName, fIdx, count: cat.count, flipX, sx, sy };
    },

    triggerPokemonAnim(entity, state = "attack", duration = 0.65, dir8 = null) {
      if (!entity) return false;
      const allowed = { movement: 1, idle: 1, sleep: 1, attack: 1, special_attack: 1, hurt: 1 };
      const st = allowed[state] ? state : "attack";
      entity.animState = st;
      entity.animStateTimer = Math.max(0.1, Number(duration) || 0.65);
      if (dir8) entity.dir8 = dir8;
      return true;
    },

    _attachPmdToEntity(entity, pokeId, onFail = null) {
      if (!entity) return;
      this._loadPmdSpeciesAsset(pokeId).then((pmdData) => {
        if (!pmdData || !entity.mat) {
          if (typeof onFail === "function") onFail();
          return;
        }
        const tex = this._makePmdTexture(pmdData);
        if (!tex) {
          if (typeof onFail === "function") onFail();
          return;
        }
        const info = this._applyPmdFrame(tex, pmdData, ["movement", "idle", "other"], 0, entity.dir8 || "S");
        entity.pmdData = pmdData;
        entity.tex = tex;
        entity.lastPmdKey = "";
        entity.mat.map = tex;
        entity.mat.needsUpdate = true;
        if (info && entity.mesh) {
          const pkSc = entity.baseScale || 1.0;
          entity.pmdAspectSx = info.sx;
          entity.pmdAspectSy = info.sy;
          entity.mesh.scale.set((info.flipX ? -1 : 1) * pkSc * info.sx, pkSc * info.sy, 1);
          entity.mesh.position.y = (0.72 * pkSc * info.sy) + (entity.flyAlt || 0);
        }
      });
    },

    _attachPmdToCompanion(comp, pokeId, onFail = null) {
      if (!comp) return;
      this._loadPmdSpeciesAsset(pokeId).then((pmdData) => {
        if (!comp.mat || comp.pokeId !== pokeId) return;
        if (!pmdData) {
          if (typeof onFail === "function") onFail();
          return;
        }
        const tex = this._makePmdTexture(pmdData);
        if (!tex) {
          if (typeof onFail === "function") onFail();
          return;
        }
        const info = this._applyPmdFrame(tex, pmdData, ["movement", "idle", "other"], 0, comp.dir8 || "S");
        comp.pmdData = pmdData;
        comp.anim.tex = tex;
        comp.anim.isPmd = true;
        comp.anim.isOwGrid = false;
        comp.anim.lastPmdKey = "";
        comp.mat.map = tex;
        comp.mat.needsUpdate = true;
        if (info && comp.mesh) {
          const cSc = comp.baseScale || 1.0;
          comp.pmdAspectSx = info.sx;
          comp.pmdAspectSy = info.sy;
          comp.mesh.scale.set((info.flipX ? -1 : 1) * cSc * info.sx, cSc * info.sy, 1);
          comp.mesh.position.y = 0.75 * cSc * info.sy;
        }
      });
    },

    _spawnOverworldPokemon(zoneName, forcedPokeId = null, opts = null) {
      if (!this.worldGroupRef) return null;
      const flyingIds = [12, 15, 16, 17, 21, 41, 49, 83, 142, 144, 145, 146];
      const forestPool = [1, 10, 12, 13, 15, 16, 17, 21, 25, 29, 32, 41, 43, 46, 49, 69, 133];
      if (zoneName === "exterior" && !forcedPokeId) return null; // Pueblo Paleta never spawns wild Pokemon
      const pokeId = Number(forcedPokeId) || forestPool[Math.floor(Math.random() * forestPool.length)];
      const canFly = flyingIds.indexOf(pokeId) !== -1;
      const defaultWorldSc = (PG1_WORLD_25D._pokemonWorldScales && PG1_WORLD_25D._pokemonWorldScales[pokeId]) || 1.0;
      const pkScale = (opts && typeof opts.scale === "number" && Number.isFinite(opts.scale)) ? Math.max(0.3, Math.min(4.0, opts.scale)) : defaultWorldSc;

      let sx = 0, sz = 0, tx = 0, tz = 0, spawnEdge = "grass", forestSide = null;
      if (opts && typeof opts.x === "number" && typeof opts.z === "number") {
        sx = opts.x;
        sz = opts.z;
        tx = sx + (Math.random() - 0.5) * 2.6;
        tz = sz + (Math.random() - 0.5) * 2.6;
      } else if (zoneName === "southForest") {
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

      const parentGroup = zoneName === "southForest" ? this.southForestGroup : (zoneName === "northLake" ? this.northLakeGroup : this.exteriorGroup);
      if (!parentGroup) return null;

      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: this._getPlaceholderTex(), transparent: true, alphaTest: 0.25, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), mat);
      mesh.scale.set(pkScale, pkScale, 1);
      mesh.position.y = 0.72 * pkScale;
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
      sh.scale.set(pkScale, pkScale, 1);
      group.add(sh);

      group.position.set(sx, 0, sz);
      parentGroup.add(group);

      const owB64 = global.PG1_OVERWORLD_GEN1 && global.PG1_OVERWORLD_GEN1[String(pokeId)];
      const entity = {
        pokeId, zone: zoneName, spawnEdge, forestSide, canFly, isFlying: false,
        flyClock: Math.random() * 6.0, flyAlt: 0,
        x: sx, z: sz, targetX: tx, targetZ: tz,
        speed: canFly ? 2.1 : 1.55,
        baseScale: pkScale,
        colRadius: Math.round(0.39 * pkScale * 100) / 100,
        _isEditorPoke: !!(opts && opts.editorId),
        _editorId: (opts && opts.editorId) || null,
        pauseTimer: 0, dir: 0, dir8: this._quantizeDir8(tx - sx, tz - sz), pmdAspectSx: 1.0, pmdAspectSy: 1.0, lastFrame: -1, tex: null, enteringCircle: zoneName === "southForest" && !(opts && opts.editorId),
        group, mesh, silMesh, mat, shadow: sh
      };
      const applySingleFallback = () => {
        let srcImg = null;
        try {
          const gFront = typeof getFrontImage === "function" ? getFrontImage : global.getFrontImage;
          const gStand = typeof getStandImage === "function" ? getStandImage : global.getStandImage;
          if (typeof gFront === "function") srcImg = gFront(pokeId);
          else if (typeof gStand === "function") srcImg = gStand(pokeId);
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
        } else if (typeof Image !== "undefined" && (typeof getCompleteDataUri === "function" || typeof global.getCompleteDataUri === "function")) {
          const gUri = typeof getCompleteDataUri === "function" ? getCompleteDataUri : global.getCompleteDataUri;
          const uri = gUri(pokeId, "front");
          if (uri) {
            const fbImg = new Image();
            fbImg.onload = () => finishImg(fbImg);
            fbImg.src = uri;
          }
        }
      };
      const applyLegacyFallback = () => {
        if (entity.pmdData) return;
        if (owB64 && typeof Image !== "undefined") {
          const owImg = new Image();
          owImg.onload = () => {
            if (entity.pmdData) return;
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
      };
      this._attachPmdToEntity(entity, pokeId, applyLegacyFallback);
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
          const pkSc = pk.baseScale || 1.0;
          const ay = pk.pmdAspectSy || 1.0;
          if (pk.mesh) pk.mesh.position.y = (0.72 * pkSc * ay) + pk.flyAlt + jumpOff;
          if (pk.shadow) {
            const sc = Math.max(0.45, 1.0 - pk.flyAlt * 0.25);
            pk.shadow.scale.set(sc * pkSc, sc * pkSc, 1);
            pk.shadow.material.opacity = 0.40 * sc;
          }
        } else if (pk.mesh) {
          const pkSc = pk.baseScale || 1.0;
          const ay = pk.pmdAspectSy || 1.0;
          pk.mesh.position.y = (0.72 * pkSc * ay) + jumpOff;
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
        if (pk.animStateTimer > 0) {
          pk.animStateTimer = Math.max(0, pk.animStateTimer - dt);
          if (pk.animStateTimer <= 0) pk.animState = null;
        }
        if (pk.pauseTimer > 0) {
          pk.pauseTimer -= dt;
        } else if (dist > 0.35) {
          walking = true;
          const prevX = pk.x, prevZ = pk.z;
          const step = Math.min(dist, pk.speed * (pk.isFlying ? 1.35 : 1.0) * dt);
          pk.x += (dx / dist) * step;
          pk.z += (dz / dist) * step;
          if (pk.zone === "exterior" && !pk.isFlying && this.playerPos && !this.northLakeActive && !this.southForestActive) {
            const pdx = pk.x - this.playerPos.x, pdz = pk.z - this.playerPos.z;
            const pd = Math.hypot(pdx, pdz);
            const minSep = 0.84;
            if (pd < minSep) {
              if (pd > 0.001) {
                pk.x = this.playerPos.x + (pdx / pd) * minSep;
                pk.z = this.playerPos.z + (pdz / pd) * minSep;
              } else {
                pk.z = this.playerPos.z + minSep;
              }
              pk.pauseTimer = Math.max(pk.pauseTimer || 0, 0.35);
            }
          }
          const pkR = this._getZoneCircleRadius(pk.zone);
          const curR = Math.hypot(pk.x, pk.z);
          if (pk.enteringCircle) {
            if (curR <= pkR - 1.35) pk.enteringCircle = false;
          } else if (curR > pkR - 1.25) {
            const sc = (pkR - 1.25) / (curR || 1);
            pk.x *= sc; pk.z *= sc;
            pk.targetX *= 0.6; pk.targetZ *= 0.6;
          }
          const moveDx = pk.x - prevX, moveDz = pk.z - prevZ;
          const useDx = Math.hypot(moveDx, moveDz) > 1e-4 ? moveDx : dx;
          const useDz = Math.hypot(moveDx, moveDz) > 1e-4 ? moveDz : dz;
          if (Math.abs(useDx) >= Math.abs(useDz)) pk.dir = useDx < 0 ? 1 : 3;
          else pk.dir = useDz > 0 ? 0 : 2;
          pk.dir8 = this._quantizeDir8(useDx, useDz);
        } else {
          // Trigger station emotion/animation on arrival in Pueblo Paleta
          if (pk.zone === "exterior" && pk.activity) {
            const hubRef = this.palletSanctuaryHub;
            if (pk.activity === "picnic") {
              if (hubRef && hubRef.picnic) pk.dir8 = this._quantizeDir8(hubRef.picnic.x - pk.x, hubRef.picnic.z - pk.z);
              this._showPokemonEmotion(pk, "berry", 1.8);
              pk.happyJump = 0.32;
            } else if (pk.activity === "campfire") {
              if (hubRef && hubRef.campfire) pk.dir8 = this._quantizeDir8(hubRef.campfire.x - pk.x, hubRef.campfire.z - pk.z);
              this._showPokemonEmotion(pk, "sleep", 2.0);
            } else if (pk.activity === "tree2") {
              this._showPokemonEmotion(pk, "sleep", 2.4);
            } else if (pk.activity === "training") {
              const tDir = (hubRef && hubRef.training) ? this._quantizeDir8(hubRef.training.x - pk.x, hubRef.training.z - pk.z) : pk.dir8;
              const atkKind = Math.random() < 0.45 ? "special_attack" : "attack";
              this.triggerPokemonAnim(pk, atkKind, 0.85, tDir);
              this._showPokemonEmotion(pk, "spark", 1.4);
              if (hubRef && hubRef.training) {
                hubRef.training.shakeTimer = 0.75;
              }
            } else if (pk.activity === "ball") {
              if (this.sanctuaryBall) {
                const bDir = this._quantizeDir8(this.sanctuaryBall.x - pk.x, this.sanctuaryBall.z - pk.z);
                this.triggerPokemonAnim(pk, "attack", 0.52, bDir);
              }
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
        // Interacción social y separación entre Pokémon en Pueblo Paleta
        if (pk.socialCd > 0) pk.socialCd = Math.max(0, pk.socialCd - dt);
        if (pk.zone === "exterior" && !pk.isFlying && (pk.y || 0) < 0.4) {
          for (let j = i + 1; j < this.overworldPokemon.length; j++) {
            const other = this.overworldPokemon[j];
            if (!other || other.zone !== "exterior" || other.isFlying || (other.y || 0) >= 0.4) continue;
            const sdx = other.x - pk.x, sdz = other.z - pk.z;
            const sd = Math.hypot(sdx, sdz);
            const minPkSep = Math.max(0.85, Math.min(2.1, ((pk.baseScale || 1) + (other.baseScale || 1)) * 0.48));
            if (sd < minPkSep && sd > 0.001) {
              const push = (minPkSep - sd) * 0.5;
              pk.x -= (sdx / sd) * push;
              pk.z -= (sdz / sd) * push;
              other.x += (sdx / sd) * push;
              other.z += (sdz / sd) * push;
            }
            if (sd < 1.65 && (pk.socialCd || 0) <= 0 && (other.socialCd || 0) <= 0 && !pk.animStateTimer && !other.animStateTimer) {
              pk.socialCd = 6.5 + Math.random() * 4.0;
              other.socialCd = 6.5 + Math.random() * 4.0;
              const dirAB = this._quantizeDir8(sdx, sdz);
              const dirBA = this._quantizeDir8(-sdx, -sdz);
              pk.dir8 = dirAB;
              other.dir8 = dirBA;
              pk.pauseTimer = Math.max(pk.pauseTimer || 0, 0.85);
              other.pauseTimer = Math.max(other.pauseTimer || 0, 0.85);
              if (Math.random() < 0.40) {
                this.triggerPokemonAnim(pk, Math.random() < 0.5 ? "attack" : "special_attack", 0.65, dirAB);
                this.triggerPokemonAnim(other, "hurt", 0.48, dirBA);
                this._showPokemonEmotion(pk, "spark", 1.2);
              } else {
                this._showPokemonEmotion(pk, "heart", 1.3);
                this._showPokemonEmotion(other, "music", 1.3);
                pk.happyJump = 0.30;
                other.happyJump = 0.30;
              }
            }
          }
          if (this.companion && this.companion.pos && this.companion.group && this.companion.group.visible && (pk.socialCd || 0) <= 0) {
            const cdx = this.companion.pos.x - pk.x, cdz = this.companion.pos.z - pk.z;
            const cd = Math.hypot(cdx, cdz);
            if (cd < 1.55) {
              pk.socialCd = 7.0;
              pk.dir8 = this._quantizeDir8(cdx, cdz);
              pk.pauseTimer = Math.max(pk.pauseTimer || 0, 0.75);
              pk.happyJump = 0.28;
              this._showPokemonEmotion(pk, "heart", 1.4);
            }
          }
        }
        if (pk.tex) {
          if (pk.pmdData) {
            const forcedState = (pk.animState && pk.animStateTimer > 0) ? pk.animState : null;
            const isSleeping = forcedState === "sleep" || (!forcedState && !walking && pk.pauseTimer > 0 && (pk.activity === "campfire" || pk.activity === "tree2") && pk.pmdData.categories && pk.pmdData.categories.sleep && pk.pmdData.categories.sleep.count > 0);
            const catOrder = forcedState ? [forcedState, "attack", "movement", "idle", "other"] : (isSleeping ? ["sleep"] : ["movement", "idle", "attack", "special_attack", "other"]);
            const animRate = forcedState ? 0.010 : (pk.isFlying ? 0.014 : (walking ? 0.011 : (isSleeping ? 0.003 : 0.004)));
            const rawIdx = Math.floor(now * animRate + i * 3);
            const dir8 = pk.dir8 || "S";
            const info = this._applyPmdFrame(pk.tex, pk.pmdData, catOrder, rawIdx, isSleeping ? null : dir8);
            if (info) {
              pk.lastPmdKey = `${info.cat}_${dir8}_${info.fIdx}`;
              pk.pmdAspectSx = info.sx;
              pk.pmdAspectSy = info.sy;
              this._updatePokemonDirBadge(pk, dir8, info.cat);
              if (pk.mesh) {
                const pkSc = pk.baseScale || 1.0;
                pk.mesh.scale.set((info.flipX ? -1 : 1) * pkSc * info.sx, pkSc * info.sy, 1);
                pk.mesh.position.y = (0.72 * pkSc * info.sy) + (pk.canFly ? pk.flyAlt : 0) + jumpOff;
              }
            }
          } else if (pk.isSingleSprite) {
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
        if (pk.zone === "southForest" && !pk._isEditorPoke && this.playerPos && this._overworldEncounterCd <= 0 && !this._activeOverworldEncounter && ctx && typeof ctx.startTurnBasedBattle === "function" && Array.isArray(ctx.GEN1_DEX)) {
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

    showDirArrows: false,
    _dirBadgeTexCache: {},

    toggleDirArrows() {
      this.showDirArrows = !this.showDirArrows;
      if (Array.isArray(this.worldPokes)) {
        for (let i = 0; i < this.worldPokes.length; i++) {
          const pk = this.worldPokes[i];
          if (pk && pk.dirBadgeMesh && !this.showDirArrows) {
            pk.dirBadgeMesh.visible = false;
          }
        }
      }
      return this.showDirArrows;
    },

    _makeDirBadgeTex(dir8 = "S", catName = "movement") {
      const d = String(dir8 || "S").toUpperCase();
      const cShort = catName === "movement" ? "mov" : (catName === "idle" ? "idl" : (catName === "attack" ? "atk" : (catName === "special_attack" ? "spa" : String(catName || "").slice(0, 3))));
      const key = `${d}_${cShort}`;
      if (this._dirBadgeTexCache[key]) return this._dirBadgeTexCache[key];
      if (typeof document === "undefined" || typeof THREE === "undefined") return null;
      const arrows = { N: "↑", NE: "↗", E: "→", SE: "↘", S: "↓", SW: "↙", W: "←", NW: "↖" };
      const arrow = arrows[d] || "•";
      const cv = document.createElement("canvas");
      cv.width = 128; cv.height = 48;
      const ctx = cv.getContext("2d");
      if (!ctx) return null;
      ctx.clearRect(0, 0, 128, 48);
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(4, 4, 120, 40, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 22px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${arrow} ${d} · ${cShort}`, 64, 25);
      const tex = new THREE.CanvasTexture(cv);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      this._dirBadgeTexCache[key] = tex;
      return tex;
    },

    _updatePokemonDirBadge(pk, dir8, catName) {
      if (!pk || !pk.group || typeof THREE === "undefined") return;
      if (!this.showDirArrows) {
        if (pk.dirBadgeMesh) pk.dirBadgeMesh.visible = false;
        return;
      }
      const tex = this._makeDirBadgeTex(dir8, catName);
      if (!tex) return;
      if (!pk.dirBadgeMesh) {
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.36), mat);
        pk.group.add(m);
        pk.dirBadgeMesh = m;
      } else if (pk.dirBadgeMesh.material && pk.dirBadgeMesh.material.map !== tex) {
        pk.dirBadgeMesh.material.map = tex;
        pk.dirBadgeMesh.material.needsUpdate = true;
      }
      const pkSc = pk.baseScale || 1.0;
      const sy = pk.pmdAspectSy || 1.0;
      pk.dirBadgeMesh.position.set(0, (1.42 * pkSc * sy) + (pk.canFly ? (pk.flyAlt || 0) : 0) + 0.25, 0.12);
      pk.dirBadgeMesh.visible = true;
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
      trainGroup.position.set(10.8, 0, 8.6);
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
      this.obstacles.push({ x: 10.8, z: 8.6, r: 0.55 });
      this.polyColliders.push({ assetId: "sanctuary_training", template: "PRISM", omegaMove: [mkBox(10.35, 11.25, 8.15, 9.05)] });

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
      this.sanctuaryBall = { x: 9.4, z: 9.2, y: 0.36, homeX: 9.4, homeZ: 9.2, idleTimer: 0, vx: 0, vz: 0, vy: 0, mesh: ballMesh, shadow: ballShadow };

      this.giantTreeState = null;

      this.palletSanctuaryHub = {
        picnic: { x: 7.4, z: 6.4 },
        campfire: { x: 7.4, z: 11.4, flameMesh, light: campLight, seats: [{ x: 6.25, z: 11.4 }, { x: 8.55, z: 11.4 }] },
        training: { x: 10.8, z: 8.6, dummyPivot, shakeTimer: 0 }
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
      if (this.playerPos) near.dir8 = this._quantizeDir8(this.playerPos.x - near.x, this.playerPos.z - near.z);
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

      // Bouncing pixel Pokéball physics + obstacle bounce + 20s idle return to base
      const ball = this.sanctuaryBall;
      if (ball) {
        let wasPushed = false;
        const pushActor = (ax, az, force) => {
          const dx = ball.x - ax, dz = ball.z - az;
          const d = Math.hypot(dx, dz);
          if (d < 0.88 && d > 0.01) {
            ball.vx += (dx / d) * force;
            ball.vz += (dz / d) * force;
            if (ball.y <= 0.40) ball.vy = 2.4;
            wasPushed = true;
          }
        };
        if (this.playerPos) pushActor(this.playerPos.x, this.playerPos.z, 4.2 * dt * 8);
        if (this.companion && this.companion.pos && this.companion.group && this.companion.group.visible) {
          pushActor(this.companion.pos.x, this.companion.pos.z, 2.6 * dt * 8);
        }
        for (let i = 0; i < this.overworldPokemon.length; i++) {
          const pk = this.overworldPokemon[i];
          if (pk.zone === "exterior" && (pk.y || 0) < 0.5) {
            const dxB = ball.x - pk.x, dzB = ball.z - pk.z;
            const dB = Math.hypot(dxB, dzB);
            if (dB < 0.96 && dB > 0.01) {
              const kickForce = pk.activity === "ball" ? 5.8 : 2.8;
              ball.vx += (dxB / dB) * kickForce * dt * 8;
              ball.vz += (dzB / dB) * kickForce * dt * 8;
              if (ball.y <= 0.42) ball.vy = pk.activity === "ball" ? 3.1 : 2.4;
              wasPushed = true;
              if (pk.activity === "ball" && (!pk.animStateTimer || pk.animStateTimer <= 0)) {
                const kickDir = this._quantizeDir8(dxB, dzB);
                this.triggerPokemonAnim(pk, "attack", 0.52, kickDir);
                this._showPokemonEmotion(pk, "music", 1.2);
              }
            }
          }
        }
        const prevBX = ball.x, prevBZ = ball.z;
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
        const extCols = this._exteriorColliders || (!this.northLakeActive && !this.southForestActive ? this.polyColliders : null);
        if (typeof global.PG1_COLLISION_25D !== "undefined" && Array.isArray(extCols) && extCols.length) {
          const bRes = global.PG1_COLLISION_25D.resolveCircleConvexPolys(ball.x, ball.z, 0.30, extCols);
          if (bRes && bRes.collided) {
            const rdx = bRes.x - ball.x, rdz = bRes.z - ball.z;
            const rd = Math.hypot(rdx, rdz);
            ball.x = bRes.x;
            ball.z = bRes.z;
            if (rd > 0.0001) {
              const rnx = rdx / rd, rnz = rdz / rd;
              const vn = ball.vx * rnx + ball.vz * rnz;
              if (vn < 0) {
                ball.vx -= 1.65 * vn * rnx;
                ball.vz -= 1.65 * vn * rnz;
              }
            }
          }
        }
        const maxBallR = (this._getZoneCircleRadius ? this._getZoneCircleRadius("exterior") : 16.0) - 1.2;
        const br = Math.hypot(ball.x, ball.z);
        if (br > maxBallR && br > 0.001) {
          const nx = ball.x / br, nz = ball.z / br;
          ball.x = nx * maxBallR;
          ball.z = nz * maxBallR;
          const vn = ball.vx * nx + ball.vz * nz;
          if (vn > 0) {
            ball.vx -= 1.8 * vn * nx;
            ball.vz -= 1.8 * vn * nz;
          }
          if (ball.y <= 0.40) ball.vy = Math.max(ball.vy, 1.8);
        }
        const homeX = typeof ball.homeX === "number" ? ball.homeX : 9.4;
        const homeZ = typeof ball.homeZ === "number" ? ball.homeZ : 9.2;
        const movedDist = Math.hypot(ball.x - prevBX, ball.z - prevBZ);
        const speed = Math.hypot(ball.vx, ball.vz);
        const distHome = Math.hypot(ball.x - homeX, ball.z - homeZ);
        if (wasPushed || speed >= 0.08 || movedDist >= 0.003 || ball.y > 0.40 || distHome <= 0.25) {
          ball.idleTimer = 0;
        } else {
          ball.idleTimer = (ball.idleTimer || 0) + dt;
          if (ball.idleTimer >= 20.0) {
            ball.x = homeX;
            ball.z = homeZ;
            ball.y = 0.36;
            ball.vx = 0;
            ball.vz = 0;
            ball.vy = 0.9;
            ball.idleTimer = 0;
          }
        }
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
        { x: 12.4, z: -6.4, reward: { poke: 3 }, label: "+3 Poké Balls" },
        { x: -11.4, z: -7.8, reward: { razz: 2 }, label: "+2 Bayas" },
        { x: 10.2, z: 7.4, reward: { lure: 1 }, label: "+1 Señuelo" }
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
        this.companion = { group, mesh, silMesh, mat, shadow: sh, baseScale: 1.0, pos: group.position, pokeId: -1, anim: { tex: null, frames: 1, lastFrame: -1 } };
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

      const compSc = (this._pokemonWorldScales && this._pokemonWorldScales[pokeId]) || 1.0;
      if (comp.baseScale !== compSc) {
        comp.baseScale = compSc;
        const ax = comp.pmdAspectSx || 1.0;
        const ay = comp.pmdAspectSy || 1.0;
        const signX = comp.mesh.scale.x < 0 ? -1 : 1;
        comp.mesh.scale.set(signX * compSc * ax, compSc * ay, 1);
        comp.mesh.position.y = 0.75 * compSc * ay;
        if (comp.shadow) comp.shadow.scale.set(compSc, compSc, 1);
      }

      if (comp.pokeId !== pokeId) {
        comp.pokeId = pokeId;
        comp.pmdData = null;
        comp.anim.isPmd = false;
        comp.pmdAspectSx = 1.0;
        comp.pmdAspectSy = 1.0;
        comp.dir8 = comp.dir8 || "S";
        const applyCompLegacyFallback = () => {
          if (comp.pokeId !== pokeId || comp.pmdData) return;
          const owB64 = global.PG1_OVERWORLD_GEN1 && global.PG1_OVERWORLD_GEN1[String(pokeId)];
          if (owB64) {
            const owImg = new Image();
            owImg.onload = () => {
              if (comp.pokeId !== pokeId || comp.pmdData) return;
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
              comp.mesh.scale.x = comp.baseScale || 1.0;
              comp.mat.map = tex;
              comp.mat.needsUpdate = true;
            };
            owImg.src = `data:image/png;base64,${owB64}`;
          } else {
            let srcImg = null;
            try {
              const gF = typeof getFrontImage === "function" ? getFrontImage : global.getFrontImage;
              const gS = typeof getStandImage === "function" ? getStandImage : global.getStandImage;
              if (typeof gF === "function") srcImg = gF(pokeId);
              else if (typeof gS === "function") srcImg = gS(pokeId);
            } catch (_) {}
            if (srcImg) {
              const applyImg = () => {
                if (comp.pokeId !== pokeId || comp.pmdData) return;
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
        };
        this._attachPmdToCompanion(comp, pokeId, applyCompLegacyFallback);
      }

      // Smooth follow trailing directly behind Dawn/Lucas across all 8 directions (cardinal + diagonal)
      const trailD = compSc >= 2.5 ? 2.35 : (compSc >= 1.8 ? 1.95 : 1.65);
      const dDiag = trailD * 0.7071;
      const pDir = this.playerDir || 0;
      const pDir8 = this.playerDir8 || (["S", "W", "N", "E"][pDir] || "S");
      const dirOff8 = {
        S: [0, -trailD],
        N: [0, trailD],
        W: [trailD, 0],
        E: [-trailD, 0],
        SW: [dDiag, -dDiag],
        SE: [-dDiag, -dDiag],
        NW: [dDiag, dDiag],
        NE: [-dDiag, dDiag]
      };
      const dirOff = dirOff8[pDir8] || [0, -trailD];
      const tx = this.playerPos.x + dirOff[0];
      const tz = this.playerPos.z + dirOff[1];
      const ty = this.playerPos.y || 0;
      const dx = tx - comp.pos.x, dz = tz - comp.pos.z;
      const dist = Math.hypot(dx, dz);
      const isWalking = dist > 0.12;
      let compDir = pDir;
      if (isWalking) {
        const k = Math.min(1, dt * 5.2);
        comp.pos.x += dx * k;
        comp.pos.z += dz * k;
        // Face toward the player only when catching up from far away; otherwise match playerDir cleanly
        if (dist > trailD * 1.65) {
          const pdx = this.playerPos.x - comp.pos.x;
          const pdz = this.playerPos.z - comp.pos.z;
          if (Math.abs(pdx) >= Math.abs(pdz)) compDir = pdx < 0 ? 1 : 3;
          else compDir = pdz > 0 ? 0 : 2;
          comp.dir8 = this._quantizeDir8(pdx, pdz);
          if (!comp.anim.isOwGrid && !comp.anim.isPmd) comp.mesh.scale.x = (pdx > 0.05 ? -1 : 1) * (comp.baseScale || 1.0);
        } else {
          compDir = pDir;
          comp.dir8 = pDir8;
          if (!comp.anim.isOwGrid && !comp.anim.isPmd && (pDir === 1 || pDir === 3)) {
            comp.mesh.scale.x = (pDir === 3 ? -1 : 1) * (comp.baseScale || 1.0);
          }
        }
      } else {
        compDir = pDir;
        comp.dir8 = pDir8;
        if (!comp.anim.isOwGrid && !comp.anim.isPmd && (pDir === 1 || pDir === 3)) {
          comp.mesh.scale.x = (pDir === 3 ? -1 : 1) * (comp.baseScale || 1.0);
        }
      }
      comp.pos.y += (ty - comp.pos.y) * Math.min(1, dt * 10);

      if (comp.animStateTimer > 0) {
        comp.animStateTimer = Math.max(0, comp.animStateTimer - dt);
        if (comp.animStateTimer <= 0) comp.animState = null;
      }
      if (comp.pmdData && comp.anim.tex && comp.anim.isPmd) {
        const forcedCompState = (comp.animState && comp.animStateTimer > 0) ? comp.animState : null;
        const catOrder = forcedCompState ? [forcedCompState, "attack", "movement", "idle", "other"] : ["movement", "idle", "attack", "special_attack", "other"];
        const animRate = forcedCompState ? 0.010 : (isWalking ? 0.012 : 0.004);
        const rawIdx = Math.floor(now * animRate);
        const dir8 = comp.dir8 || "S";
        const info = this._applyPmdFrame(comp.anim.tex, comp.pmdData, catOrder, rawIdx, forcedCompState === "sleep" ? null : dir8);
        if (info) {
          comp.anim.lastPmdKey = `${info.cat}_${dir8}_${info.fIdx}`;
          comp.pmdAspectSx = info.sx;
          comp.pmdAspectSy = info.sy;
          const cSc = comp.baseScale || 1.0;
          comp.mesh.scale.set((info.flipX ? -1 : 1) * cSc * info.sx, cSc * info.sy, 1);
          comp.mesh.position.y = 0.75 * cSc * info.sy;
        }
      } else if (comp.anim.tex && comp.anim.frames > 1) {
        if (comp.anim.isOwGrid) {
          comp.mesh.scale.x = comp.baseScale || 1.0;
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
      this._rendererRef = renderer || null;
      this._cameraRef = camera || null;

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

      const extR = this._getZoneCircleRadius("exterior");
      const skyCol = zone.isDistortion ? 0x0f0728 : this._getZoneDarkBgColor("exterior");
      this._sceneRef = scene;
      this._outsideSkyColor = skyCol;
      scene.background = new THREE.Color(skyCol);
      scene.fog = new THREE.FogExp2(skyCol, 0.007);

      const assets = global.PG1_FARM_DAWN_ASSETS || {};

      const groundTex = this.createFarmGroundTexture(zone, pal, rand);
      if (groundTex) {
        groundTex.wrapS = THREE.RepeatWrapping;
        groundTex.wrapT = THREE.RepeatWrapping;
      }
      const floorMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96, metalness: 0.0 });
      if (!zone.isDistortion) this._applyWetGroundShader(floorMat, { curved: false });
      const floorGeo = new THREE.CircleGeometry(extR + 0.16, 64);
      const flPos = floorGeo.attributes && floorGeo.attributes.position;
      const flUv = floorGeo.attributes && floorGeo.attributes.uv;
      if (flPos && flUv) {
        for (let vi = 0; vi < flPos.count; vi++) {
          flUv.setXY(vi, (flPos.getX(vi) / 14.0) + 0.5, (flPos.getY(vi) / 14.0) + 0.5);
        }
        flUv.needsUpdate = true;
      }
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.exteriorGroup.add(floor);
      this._buildCircularDioramaStage(this.exteriorGroup, "exterior", extR, { addPerimeterTrees: true });

      // Nano Banana Pueblo Paleta Ground Map (clipped to extR + 0.16 without changing position, scale, or UV)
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
        this._applyWetGroundShader(palletMat, { curved: false, clipCircleRadius: extR + 0.16 });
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
        [12.8, -4.6, 1.20, 8.5],
        [-0.2,  6.8, 1.15, 8.5]
      ].forEach(([lx, lz, lint, ldist]) => {
        this._addProp(this.exteriorGroup, "lantern", lx, lz, 1.55, 3.45, { radius: 0.45, tilt: -0.2 });
        this._addLanternGlow(this.exteriorGroup, scene, lx, lz, 0xffaa44, lint, ldist);
      });
      this._addLanternGlow(this.exteriorGroup, scene, -4.4, -4.4, 0xffaa44, 1.15, 8.5);

      [-4.2, 6.2].forEach(fx => {
        this._addProp(this.exteriorGroup, "fence_h", fx, -12.4, 3.4, 1.25, { radius: 1.0 });
        this._addProp(this.exteriorGroup, "fence_h", fx, 12.4, 3.4, 1.25, { radius: 1.0 });
      });
      this._addProp(this.exteriorGroup, "fence_h", 7.8, -1.6, 3.3, 1.25, { radius: 0.95 });
      this._addProp(this.exteriorGroup, "fence_h", 11.0, -1.6, 3.3, 1.25, { radius: 0.95 });
      this._addProp(this.exteriorGroup, "fence_turn", 12.6, -1.2, 2.4, 2.4, { radius: 0.95 });
      this._addProp(this.exteriorGroup, "fence_h", -7.8, 5.6, 3.3, 1.25, { radius: 0.95 });
      this._addProp(this.exteriorGroup, "fence_h", -10.8, 5.6, 3.3, 1.25, { radius: 0.95 });

      // Perimeter trees for Pueblo Paleta are placed densely along the circular green rim in _buildCircularDioramaStage.
      this._addProp(this.exteriorGroup, "tree", 7.6, -10.8, 4.4, 5.4, { radius: 1.15, tilt: -0.2 });
      // Small Lake on the right side well inside R = 16.0 (never clipped by the green rim)
      this._buildLakeAndReflections(this.exteriorGroup, 9.2, -6.2, 5.6, 4.4);
      this._addInteractiveChests(this.exteriorGroup);
      this._buildPalletSanctuaryHub(this.exteriorGroup, scene);
      // Pure 2.5D mode (3D hay cart/crates disabled)
      this._pendingNorthLake = { worldGroup, pal };
      this._pendingSouthForest = { worldGroup, pal, ctx };

      const rockKeys = ["rock1", "rock2", "rock3"];
      const fixedRocks = [
        [6.4, -10.2], [12.4, -3.0], [6.8, -2.6],
        [-11.8, 4.6], [11.6, 4.8], [-9.6, 9.6], [9.6, 10.2]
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
          for (let col = 0; col < 10; col++) {
            palletTuftCoords.push([
              Number((-10.2 + col * 0.56).toFixed(2)),
              Number((7.2 + row * 0.68).toFixed(2))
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
        [-9.8, 6.5], [-8.0, 6.5], [-6.2, 6.5], [-4.6, 6.5],
        // Orilla derecha (3)
        [-4.1, 7.5], [-4.1, 8.7], [-4.1, 9.7],
        // Orilla inferior (4)
        [-5.2, 10.2], [-7.0, 10.2], [-8.8, 10.2], [-10.2, 10.1],
        // Orilla izquierda (3)
        [-10.8, 9.1], [-10.8, 8.0], [-10.6, 7.0]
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
      this._exteriorColliders = this.polyColliders;
      this._exteriorObstacles = this.obstacles;
      if (typeof this._buildBakedMapProps === "function") this._buildBakedMapProps("exterior");
      if (typeof this._restoreMapEditorZone === "function") this._restoreMapEditorZone("exterior");
      if (typeof this._restorePokeEditorZone === "function") this._restorePokeEditorZone("exterior");
      if (typeof this._scheduleZonePrewarm === "function") this._scheduleZonePrewarm();
    },

    _scheduleZonePrewarm() {
      if (this._prewarmScheduled || typeof window === "undefined") return;
      this._prewarmScheduled = true;
      const runNextFrame = (fn) => {
        if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(fn);
        else setTimeout(fn, 16);
      };
      const decodeAssets = () => {
        const assets = global.PG1_FARM_DAWN_ASSETS || {};
        const fAssets = global.PG1_FOREST_ASURIS_ASSETS || {};
        const keys = [
          ["prop_forest_oak_tree", fAssets.forest_oak_tree || assets.tree],
          ["prop_forest_arch_trees", fAssets.forest_arch_trees || assets.tree],
          ["prop_forest_rock_moss", fAssets.forest_rock_moss || assets.rock1],
          ["forest_asuris_ground_paths", fAssets.forest_ground_paths],
          ["north_lake_meadow_ground", assets.lake_meadow_ground],
          ["north_lake_water_bg", assets.lake_water_bg],
          ["north_lake_cliff_ridge_wide", assets.lake_cliff_ridge_wide]
        ];
        let idx = 0;
        const stepDecode = () => {
          let budget = 2;
          while (idx < keys.length && budget > 0) {
            const [k, b64] = keys[idx++];
            if (b64) {
              const tex = this._loadB64Tex(k, b64, k.includes("ground") || k.includes("water"));
              if (tex && tex.image && typeof tex.image.decode === "function") {
                tex.image.decode().catch(() => {});
              }
            }
            budget--;
          }
          if (idx < keys.length) {
            runNextFrame(stepDecode);
          } else {
            runNextFrame(buildHiddenZones);
          }
        };
        const buildHiddenZones = () => {
          if (!this.southForestGroup && this._pendingSouthForest) {
            const psf = this._pendingSouthForest;
            this._pendingSouthForest = null;
            this._buildSouthForestZone(psf.worldGroup, psf.pal, psf.ctx);
            if (this.southForestGroup && !this.southForestActive) this.southForestGroup.visible = false;
            runNextFrame(buildHiddenZones);
            return;
          }
          if (!this.northLakeGroup && this._pendingNorthLake) {
            const pnl = this._pendingNorthLake;
            this._pendingNorthLake = null;
            this._buildNorthLakeZone(pnl.worldGroup, pnl.pal);
            if (this.northLakeGroup && !this.northLakeActive) this.northLakeGroup.visible = false;
            runNextFrame(compileAllShaders);
            return;
          }
          compileAllShaders();
        };
        const compileAllShaders = () => {
          const renderer = this._rendererRef;
          const scene = this._sceneRef;
          const camera = this._cameraRef;
          if (!renderer || !scene || !camera || typeof renderer.compile !== "function") return;
          try {
            const prevS = this.southForestGroup ? this.southForestGroup.visible : false;
            const prevN = this.northLakeGroup ? this.northLakeGroup.visible : false;
            if (this.southForestGroup) this.southForestGroup.visible = true;
            if (this.northLakeGroup) this.northLakeGroup.visible = true;
            renderer.compile(scene, camera);
            if (this.southForestGroup) this.southForestGroup.visible = prevS;
            if (this.northLakeGroup) this.northLakeGroup.visible = prevN;
          } catch (_) {}
        };
        stepDecode();
      };
      setTimeout(() => runNextFrame(decodeAssets), 850);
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
      mesh.renderOrder = 8;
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
        anim.tex1x = tex;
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

    _getBattlePokemonScale(pokeId, isAlly) {
      const id = Number(pokeId) || (isAlly ? 1 : 16);
      const worldSc = (this._pokemonWorldScales && this._pokemonWorldScales[id]) || 1.0;
      const mul = worldSc > 1.0 ? (1.0 + (worldSc - 1.0) * 0.65) : worldSc;
      return Math.round(((isAlly ? 1.65 : 1.32) * mul) * 1000) / 1000;
    },

    updateBattleAlly(allyMember) {
      const bs = this.battleState;
      if (!bs || !bs.active || !bs.stageGroup || !allyMember) return;
      const allyId = allyMember.id || 1;
      const allyScale = this._getBattlePokemonScale(allyId, true);
      if (bs.allyObj && bs.allyObj.group) {
        bs.stageGroup.remove(bs.allyObj.group);
      }
      const nextAlly = this._makePokemonPlane(allyId, true, bs.biomeInfo || null);
      nextAlly.baseScale = allyScale;
      nextAlly.group.position.set(-4.35, 0, 2.05);
      nextAlly.group.scale.set(allyScale, allyScale, allyScale);
      if (nextAlly.shadow) nextAlly.shadow.visible = false;
      bs.stageGroup.add(nextAlly.group);
      bs.allyObj = nextAlly;
      bs.allyAnim = null;
      if (bs.allyCircle) {
        const ringSc = 1.42 * Math.min(1.85, Math.sqrt(Math.max(0.5, allyScale / 1.65)));
        bs.allyCircle.scale.set(ringSc, ringSc, 1);
      }
    },

    enterBattle(enemyPoke, allyMember, worldGroup, biomeInfo = null) {
      if (!worldGroup || !this.playerPos) return;
      this.exitBattle(worldGroup);

      const curZone = this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior");
      this._preBattlePos = { x: this.playerPos.x, y: this.playerPos.y || 0, z: this.playerPos.z, zone: curZone };

      const stageGroup = new THREE.Group();
      const zRad = this._getZoneCircleRadius ? this._getZoneCircleRadius() : 15.8;
      // Keep the fixed exploration camera angle (yaw = 0) so all 2.5D sprites stay properly oriented,
      // while clamping (cx, cz) safely inside the zone so the enemy always has lush terrain/trees behind it.
      const cxMin = Math.min(-0.5, -(zRad - 12.2));
      const cxMax = Math.max(0.5, zRad - 12.8);
      const czMin = Math.min(-0.5, -(zRad - 12.5));
      const czMax = Math.max(1.0, zRad - 9.0);
      let cx = Math.max(cxMin, Math.min(cxMax, this.playerPos.x));
      let cz = Math.max(czMin, Math.min(czMax, this.playerPos.z));
      const yaw = 0;
      stageGroup.position.set(cx, 0, cz);
      stageGroup.rotation.y = 0;

      // Biome ground circles added SEPARATELY on stageGroup so they stay fixed on the ground during attacks!
      const allyId = allyMember ? allyMember.id : 1;
      const enemyId = enemyPoke ? enemyPoke.id : 16;
      const allyScale = this._getBattlePokemonScale(allyId, true);
      const enemyScale = this._getBattlePokemonScale(enemyId, false) * 0.78;
      const allyRingScale = 1.42 * Math.min(1.85, Math.sqrt(Math.max(0.5, allyScale / 1.65)));
      const enemyRingScale = 1.22 * Math.min(1.85, Math.sqrt(Math.max(0.5, enemyScale / 1.32)));

      const allyCircle = this._makeBiomeCircle(biomeInfo);
      allyCircle.position.set(-3.35, 0.018, 0.85);
      allyCircle.scale.set(allyRingScale, allyRingScale, 1);
      allyCircle.visible = false;
      stageGroup.add(allyCircle);

      const enemyCircle = this._makeBiomeCircle(biomeInfo);
      enemyCircle.position.set(4.35, 0.018, -2.35);
      enemyCircle.scale.set(enemyRingScale, enemyRingScale, 1);
      enemyCircle.visible = false;
      stageGroup.add(enemyCircle);

      const allyObj = this._makePokemonPlane(allyId, true, biomeInfo);
      allyObj.baseScale = allyScale;
      allyObj.group.position.set(-4.35, 0, 2.05);
      allyObj.group.scale.set(allyScale, allyScale, allyScale);
      if (allyObj.shadow) allyObj.shadow.visible = false;
      stageGroup.add(allyObj.group);

      const enemyObj = this._makePokemonPlane(enemyId, false, biomeInfo);
      enemyObj.baseScale = enemyScale;
      enemyObj.group.position.set(4.15, 0.06, -1.95);
      enemyObj.group.scale.set(enemyScale, enemyScale, enemyScale);
      if (enemyObj.shadow) enemyObj.shadow.visible = false;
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
      const pxW = cx - 4.75, pzW = cz + 0.55;
      if (this.playerShadow) this.playerShadow.visible = false;
      if (this.playerMesh) {
        this.playerMesh.visible = false;
        this.playerMesh.scale.set(1, 1, 1);
        this.playerMesh.rotation.set(-0.18, 0, 0);
        this.playerMesh.position.set(pxW, 1.18, pzW);
        this.playerMesh.scale.set(1.16, 1.16, 1.16);
        this.playerMesh.rotation.z = 0;
        if (this.playerShadow) this.playerShadow.position.set(pxW, 0.03, pzW);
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
      const axW = cx - 4.35, azW = cz + 2.05;
      const exW = cx + 4.15, ezW = cz - 1.95;
      const isBlocking = (px, pz, r = 0, isOuter = false) => {
        // Keep north/background outer border trees visible behind the enemy
        if (isOuter && pz <= cz - 1.5) return false;
        if (Math.hypot(px - pxW, pz - pzW) < 3.4 + r) return true;
        if (Math.hypot(px - axW, pz - azW) < 4.5 + r) return true;
        if (Math.hypot(px - exW, pz - ezW) < 4.6 + r) return true;
        // Clear full frontal corridor and area around both Pokémon so tall grass never hides them
        if (px > cx - 9.5 - r && px < exW + 3.5 + r && pz > ezW - 2.2 - r && pz < cz + 15.2 + r) return true;
        return false;
      };
      if (Array.isArray(this.envProps)) {
        for (let i = 0; i < this.envProps.length; i++) {
          const ep = this.envProps[i];
          if (!ep || ep.isHouse || !ep.mesh) continue;
          if (isBlocking(ep.x, ep.z, (ep.w || 1) * 0.25, !!ep.isOuterBorder)) {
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
        active: true, stageGroup, cx, cz, yaw: 0, cosY: 1, sinY: 0, allyObj, enemyObj, allyCircle, enemyCircle, biomeInfo, allyAnim: null, enemyAnim: null, hiddenItems,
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

      const tlHud = document.getElementById("hudTopLeftPanel");
      if (tlHud) tlHud.classList.add("hidden");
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

      const curZoneExit = this.northLakeActive ? "northLake" : (this.southForestActive ? "southForest" : "exterior");
      if (this._preBattlePos && this._preBattlePos.zone === curZoneExit && this.playerPos) {
        this.playerPos.x = this._preBattlePos.x;
        this.playerPos.y = this._preBattlePos.y;
        this.playerPos.z = this._preBattlePos.z;
      }
      this._preBattlePos = null;

      if (this.playerShadow) this.playerShadow.visible = true;
      if (this.playerMesh) {
        this.playerMesh.visible = true;
        const idleOrWalk = this._dawnIdleTex || this._dawnWalkTex;
        if (idleOrWalk) {
          this.playerMesh.material.map = idleOrWalk;
          this.playerMesh.material.needsUpdate = true;
          this._lastKey = "";
        }
        this.playerMesh.scale.set(0.95, 1, 1);
        this.playerMesh.rotation.set(-0.18, 0, 0);
        if (this.playerPos) {
          this.playerMesh.position.set(this.playerPos.x, (this.playerPos.y || 0) + 1.12, this.playerPos.z);
          if (this.playerShadow) this.playerShadow.position.set(this.playerPos.x, (this.playerPos.y || 0) + 0.03, this.playerPos.z);
        }
      }

      const tlHud = document.getElementById("hudTopLeftPanel");
      if (tlHud) tlHud.classList.remove("hidden");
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

      this._updateZonePerimeterDust(dt);
      if (this._updateFxLab) this._updateFxLab(dt, now);
      let moved = false;
      if (this._teleTrans && this._teleTrans.active) {
        const tt = this._teleTrans;
        tt.elapsed += dt;
        const e = tt.elapsed;
        const tSpinEnd = tt.spinDur;
        const tHoldEnd = tSpinEnd + tt.holdDur;
        const tDropEnd = tHoldEnd + tt.dropDur;
        const tTotal = tDropEnd + tt.landDur;
        const wg = this.worldGroupRef;
        const ySpinPeak = 7.4;
        const ySpinEnd = Math.sin(0.82 * Math.PI) * ySpinPeak;
        const yHopPeak = ySpinEnd + 1.35;

        if (e < tSpinEnd) {
          const t = e / tt.spinDur;
          const spinArc = Math.sin(t * Math.PI);
          const liftY = Math.sin(t * Math.PI * 0.82) * ySpinPeak;
          this._setTransitionSpriteSilhouette(true);
          this._setZoneTransBlurOverlay(true, Math.pow(spinArc, 0.65) * 22.0, 0.16 + spinArc * 0.66, 1.0 + spinArc * 0.04, 0);
          if (wg) {
            wg.scale.set(1, 1, 1);
            wg.position.set(0, liftY, 0);
            wg.rotation.set(t * Math.PI * 2, Math.sin(t * Math.PI) * 0.28, 0);
          }
          if (t >= 0.5 && !tt.swapped) {
            tt.swapped = true;
            this._setTransitionSpriteSilhouette(false);
            if (tt.targetZone === "northLake") this._setNorthLakeActive(true, tt.state);
            else if (tt.targetZone === "southForest") this._setSouthForestActive(true, tt.state);
            else if (tt.targetZone === "exteriorFromNorth") this._setNorthLakeActive(false, tt.state);
            else if (tt.targetZone === "exteriorFromSouth") this._setSouthForestActive(false, tt.state);
            // Mantener TODOS los props (incluyendo árboles del borde) acostados para levantarse en ola al caer
            if (Array.isArray(this.envProps)) {
              for (let ei = 0; ei < this.envProps.length; ei++) {
                const ep = this.envProps[ei];
                if (!ep || ep.isHouse || !ep.popPivot || ep.noPop) continue;
                ep.isPopped = false;
                ep.stayUp = false;
                ep._wavePopAt = null;
                ep._wavePopActive = true;
                ep.curPopRot = -Math.PI * 0.48;
                ep.popPivot.rotation.x = -Math.PI * 0.48;
              }
            }
            this._setTransitionSpriteSilhouette(true);
          }
        } else if (e < tHoldEnd) {
          const tHold = (e - tSpinEnd) / tt.holdDur;
          const hover = Math.sin(tHold * Math.PI * 2.0) * 0.12;
          this._setTransitionSpriteSilhouette(true);
          this._setZoneTransBlurOverlay(true, 9.0, 0.30, 1.0, 0);
          if (wg) {
            wg.position.set(0, ySpinEnd + hover, 0);
            wg.rotation.set(0, 0, 0);
          }
        } else if (e < tDropEnd) {
          const tDrop = (e - tHoldEnd) / tt.dropDur;
          this._setTransitionSpriteSilhouette(false);
          if (wg) wg.rotation.set(0, 0, 0);
          if (tDrop < 0.38) {
            const u = tDrop / 0.38;
            const easeUp = 1 - Math.pow(1 - u, 2);
            const yNow = ySpinEnd + (yHopPeak - ySpinEnd) * easeUp;
            if (wg) wg.position.set(0, yNow, 0);
            this._setZoneTransBlurOverlay(true, 9.0 * (1 - u * 0.45), 0.30 * (1 - u * 0.35), 1.0, 0);
          } else {
            const f = (tDrop - 0.38) / 0.62;
            const easeFall = f * f * f;
            const yNow = (1 - easeFall) * yHopPeak;
            if (wg) wg.position.set(0, yNow, 0);
            this._setZoneTransBlurOverlay(true, (1 - easeFall) * 5.0, (1 - easeFall) * 0.20, 1.0, 0);
          }
        } else {
          const eLand = e - tDropEnd;
          const tStand = Math.min(1.0, eLand / 0.55);
          this._setTransitionSpriteSilhouette(false);
          if (!tt.lockedIn) {
            tt.lockedIn = true;
            this._zoneSnapShake = { active: true, p: 0, dur: 0.42, amp: 0.68, baseFov: tt.baseFov || 44 };
            this._spawnZonePerimeterDust();
            if (Array.isArray(this.envProps)) {
              const waveR = this._getZoneCircleRadius ? this._getZoneCircleRadius() : 16.0;
              for (let ei = 0; ei < this.envProps.length; ei++) {
                const ep = this.envProps[ei];
                if (!ep || ep.isHouse || !ep.popPivot || ep.noPop) continue;
                const rDist = Math.min(1.0, Math.hypot(ep.x || 0, ep.z || 0) / Math.max(1, waveR));
                ep._wavePopActive = true;
                ep._wavePopAt = now + rDist * 480;
              }
            }
          }
          const flash = Math.max(0, 1 - tStand * 1.6);
          this._setZoneTransBlurOverlay(flash > 0.02, 0, flash * 0.14, 1.0, flash);
          if (wg) {
            const settleY = -0.26 * Math.exp(-tStand * 8.5) * Math.cos(tStand * Math.PI * 2.5);
            wg.position.set(0, settleY, 0);
            wg.rotation.set(0, 0, 0);
          }
        }

        if (this.playerMesh) {
          this.playerMesh.position.set(this.playerPos.x, 1.15, this.playerPos.z);
        }
        if (e >= tTotal) {
          this.playerPos.y = 0;
          this._camReturnTimer = 1.05;
          this._setTransitionSpriteSilhouette(false);
          if (wg) {
            wg.scale.set(1, 1, 1);
            wg.rotation.set(0, 0, 0);
            wg.position.set(0, 0, 0);
          }
          this._setZoneTransBlurOverlay(false);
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
          const curZoneR = this._getZoneCircleRadius();
          const minXLim = -(curZoneR - 0.5);
          const maxXLim =  (curZoneR - 0.5);
          const minZLim = this.northLakeActive ? -1.60 : -(curZoneR - 0.8);
          const maxZLim = curZoneR - 0.8;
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
            let pxOut = resolved.x, pzOut = resolved.z;
            if (!this.northLakeActive && !this.southForestActive && (!this.houseState || this.houseState.floor === 0) && !(this.giantTreeState && this.giantTreeState.floor > 0)) {
              if (this.sanctuaryBall) {
                const bdx = pxOut - this.sanctuaryBall.x, bdz = pzOut - this.sanctuaryBall.z;
                const bd = Math.hypot(bdx, bdz);
                const minBallD = hbR + 0.27;
                if (bd < minBallD) {
                  if (bd > 0.001) {
                    pxOut = this.sanctuaryBall.x + (bdx / bd) * minBallD;
                    pzOut = this.sanctuaryBall.z + (bdz / bd) * minBallD;
                  } else {
                    pzOut = this.sanctuaryBall.z + minBallD;
                  }
                }
              }
              if (Array.isArray(this.overworldPokemon)) {
                for (let pi = 0; pi < this.overworldPokemon.length; pi++) {
                  const pk = this.overworldPokemon[pi];
                  if (!pk || pk.zone !== "exterior" || pk.isFlying) continue;
                  const pdx = pxOut - pk.x, pdz = pzOut - pk.z;
                  const pd = Math.hypot(pdx, pdz);
                  const minPkD = hbR + (pk.colRadius || 0.39);
                  if (pd < minPkD) {
                    if (pd > 0.001) {
                      pxOut = pk.x + (pdx / pd) * minPkD;
                      pzOut = pk.z + (pdz / pd) * minPkD;
                    } else {
                      pzOut = pk.z + minPkD;
                    }
                  }
                }
              }
            }
            const dbgMargin = (this.debugConfig && typeof this.debugConfig.circleMargin === 'number') ? this.debugConfig.circleMargin : 0.55;
            const cPos = this._clampToZoneCircle(pxOut, pzOut, dbgMargin);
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
          this.playerDir8 = this._quantizeDir8(dx, dz);
        } else {
          this.walkTime = 0;
          this.isRunning = false;
        }

        // House doorway -> Floor 1 (spacious 14x10) <-> Floor 2 (with windows looking outside) -> Exit
        if (this._zoneTransitionCd > 0) this._zoneTransitionCd = Math.max(0, this._zoneTransitionCd - dt);
        const hs = this.houseState;
        if (this._zoneTransitionCd <= 0 && (!hs || hs.floor === 0) && !(this._teleTrans && this._teleTrans.active)) {
          const extR = this._getZoneCircleRadius("exterior");
          const nlR = this._getZoneCircleRadius("northLake");
          const sfR = this._getZoneCircleRadius("southForest");
          if (!this.northLakeActive && !this.southForestActive && Math.abs(this.playerPos.x - 2.0) <= 2.8 && this.playerPos.z <= -(extR - 1.6) && dz < -0.1) {
            this._startTelekinesisTransition("northLake", state);
          } else if (this.northLakeActive && Math.abs(this.playerPos.x) <= 2.8 && this.playerPos.z >= (nlR - 1.6) && dz > 0.1) {
            this._startTelekinesisTransition("exteriorFromNorth", state);
          } else if (!this.northLakeActive && !this.southForestActive && Math.abs(this.playerPos.x - 2.0) <= 2.8 && this.playerPos.z >= (extR - 1.6) && dz > 0.1) {
            this._startTelekinesisTransition("southForest", state);
          } else if (this.southForestActive && Math.abs(this.playerPos.x) <= 2.8 && this.playerPos.z <= -(sfR - 1.6) && dz < -0.1) {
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
          if (gp.mat && gp.mat.color && !gp.sharedMat) gp.mat.color.setHex(steppedG ? 0x628c88 : 0xffffff);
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
          if (!ep || ep.isHouse || !ep.popPivot || ep.noPop || (ep.isOuterBorder && !ep._wavePopActive)) continue;
          const epZone = ep.inNorthLake ? "northLake" : (ep.inSouthForest ? "southForest" : "exterior");
          if (epZone !== curZoneTufts) continue;
          if (ep._wavePopAt && now >= ep._wavePopAt) {
            ep.isPopped = true;
            ep.stayUp = true;
            ep._wavePopAt = null;
          }
          const dPop = Math.hypot(pxG - ep.x, pzG - ep.z);
          const dbgPopR = (this.debugConfig && typeof this.debugConfig.popRadius === 'number') ? this.debugConfig.popRadius : 8.6;
          if (!ep._wavePopAt && (inBatNow || dPop <= dbgPopR)) {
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

        let ax = -4.35 + (bs.aUx || 0) * 0.025, az = 2.05, ay = -(bs.aUy || 0) * 0.015;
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
        let wantTransFov = null;
        if (this._teleTrans && this._teleTrans.active) {
          const tt = this._teleTrans;
          const e = tt.elapsed;
          const tSpinEnd = tt.spinDur;
          const tHoldEnd = tSpinEnd + tt.holdDur;
          const tDropEnd = tHoldEnd + tt.dropDur;
          const destX = this.playerPos.x;
          const destZ = this.playerPos.z;
          const ySpinPeak = 7.4;
          const ySpinEnd = Math.sin(0.82 * Math.PI) * ySpinPeak;

          if (e < tSpinEnd) {
            const t = e / tt.spinDur;
            const spinArc = Math.sin(t * Math.PI);
            const liftY = Math.sin(t * Math.PI * 0.82) * ySpinPeak;
            wantPos = new THREE.Vector3(0, 26.5 + spinArc * 9.5, 36.5 + spinArc * 12.0);
            wantLook = new THREE.Vector3(0, liftY * 0.45, 0);
          } else if (e < tHoldEnd) {
            wantPos = new THREE.Vector3(0, 25.0, 34.0);
            wantLook = new THREE.Vector3(0, ySpinEnd * 0.35, 0);
          } else if (e < tDropEnd) {
            const tDrop = (e - tHoldEnd) / tt.dropDur;
            if (tDrop < 0.38) {
              const u = tDrop / 0.38;
              const easeUp = 1 - Math.pow(1 - u, 2);
              wantPos = new THREE.Vector3(destX * 0.35, 24.5 + easeUp * 1.2, 33.0);
              wantLook = new THREE.Vector3(destX * 0.35, ySpinEnd * 0.35, destZ * 0.35);
            } else {
              const f = (tDrop - 0.38) / 0.62;
              const easeFall = f * f * f;
              wantPos = new THREE.Vector3(destX * (0.35 + easeFall * 0.65), 25.7 - easeFall * 13.3, (33.0 * (1 - easeFall)) + (destZ + 12.4) * easeFall);
              wantLook = new THREE.Vector3(destX * (0.35 + easeFall * 0.65), 0.6 + (1 - easeFall) * 0.8, destZ - 0.5);
            }
          } else {
            const eLand = e - tDropEnd;
            if (eLand >= 0.60) {
              const tZoom = Math.min(1.0, (eLand - 0.60) / Math.max(0.01, tt.landDur - 0.60));
              const easeZoom = 1 - Math.pow(1 - tZoom, 3);
              wantPos = new THREE.Vector3(destX, 12.4 - easeZoom * 3.8, destZ + 12.4 - easeZoom * 3.8);
              wantLook = new THREE.Vector3(destX, 0.6 + easeZoom * 0.28, destZ - 0.45);
              wantTransFov = (tt.baseFov || 44) - easeZoom * 3.5;
            } else {
              wantPos = new THREE.Vector3(destX, 12.4, destZ + 12.4);
              wantLook = new THREE.Vector3(destX, 0.6, destZ - 0.5);
            }
          }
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
          wantPos = new THREE.Vector3(bs.cx + 0.35, 8.8, bs.cz + 11.4);
          wantLook = new THREE.Vector3(bs.cx + 0.35, 0.45, bs.cz - 0.85);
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
            const curCamR = this._getZoneCircleRadius();
            const edgeX = this.northLakeActive ? (curCamR + 2.0) : (curCamR + 2.2);
            const edgeZ = this.northLakeActive ? curCamR : (curCamR + 1.6);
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
        if (this._camReturnTimer > 0) this._camReturnTimer = Math.max(0, this._camReturnTimer - dt);
        const camRate = (this._teleTrans && this._teleTrans.active)
          ? 12.0
          : (this._camReturnTimer > 0 ? 2.6 : ((this.houseState && this.houseState.paperTrans) ? 16.0 : 7.5));
        const k = 1 - Math.exp(-camRate * dt);
        this._camCurPos.lerp(wantPos, k);
        this._camCurLook.lerp(wantLook, k);
        camera.position.copy(this._camCurPos);
        camera.lookAt(this._camCurLook);
        if (((this._teleTrans && this._teleTrans.active) || this._camReturnTimer > 0) && typeof camera.fov === "number" && !(this._zoneSnapShake && this._zoneSnapShake.active)) {
          const targetFov = wantTransFov !== null ? wantTransFov : (this._teleTransBaseFov || 44);
          if (Math.abs(camera.fov - targetFov) > 0.03) {
            const fovRate = (this._camReturnTimer > 0 && !(this._teleTrans && this._teleTrans.active)) ? 3.2 : 10.0;
            camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-fovRate * dt));
            if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
          }
        }
        if (this._zoneSnapShake && this._zoneSnapShake.active) {
          const zs = this._zoneSnapShake;
          zs.p = Math.min(1.0, zs.p + dt / zs.dur);
          const st = zs.p;
          const env = Math.exp(-st * 7.2) * (1 - st);
          const amp = zs.amp || 0.52;
          const sy = Math.sin(st * Math.PI * 11.0) * env * amp;
          const sx = Math.cos(st * Math.PI * 15.0) * env * amp * 0.48;
          const sz = Math.sin(st * Math.PI * 9.0) * env * amp * 0.55;
          camera.position.x += sx;
          camera.position.y += sy;
          camera.position.z += sz;
          camera.lookAt(this._camCurLook.x + sx * 0.45, this._camCurLook.y + sy * 0.55, this._camCurLook.z);
          if (typeof camera.fov === "number" && zs.baseFov) {
            camera.fov = zs.baseFov + 1.8 * Math.exp(-st * 11.0) * (1 - st);
            if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
          }
          if (zs.p >= 1.0) {
            if (typeof camera.fov === "number" && zs.baseFov && camera.fov !== zs.baseFov) {
              camera.fov = zs.baseFov;
              if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
            }
            zs.active = false;
            this._zoneSnapShake = null;
          }
        }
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
          compEl.textContent = `MUNDO 2.5D ${(typeof global.__PG1_ASSET_VER__ === "string" ? global.__PG1_ASSET_VER__ : "v113i")} · ${dirLabels[this.playerDir] || "SUR"}`;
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


  // =========================================================================
  // =========================================================================
  // BAKED USER-PLACED MAP PROPS (v113o)
  // =========================================================================
  const PG1_BAKED_KIND_MAP = {
    g: "grass", b: "bush", t: "tree", o: "oak", a: "arch",
    r: "rock", l: "lantern", s: "sign", L: "log", B: "bench", p: "pebbles"
  };
  const PG1_BAKED_MAP_PROPS = {"exterior":"g:6.82,15.13;g:7.12,15.5;g:6.61,15.95;g:5.93,15.88;g:5.56,13.86;g:8.75,15.88;g:7.89,15.98;g:9.39,16.78;g:8.44,17.33;g:10.34,17.33;g:8.03,17.87;g:7.08,18.42;g:8.98,18.42;g:6.26,16.7;g:7.21,17.25;g:5.38,16.52;g:6.33,17.07;g:6.02,17.84;g:5.42,18.73;g:6.37,19.28;g:6.21,20.04;g:5.26,20.59;g:7.16,20.59;g:6.98,19.84;g:6.03,20.39;g:7.92,20.36;g:7.74,19.53;g:6.79,20.08;g:8.68,20.05;g:8.26,18.95;g:7.31,19.5;g:9.21,19.5;g:9.17,17.88;g:8.22,18.43;g:10.12,18.43;g:9.19,18.24;g:8.24,18.79;g:10.14,18.79;g:10.47,17.12;g:9.52,17.67;g:11.42,17.67;g:11.84,16.24;g:10.89,16.79;g:12.79,16.79;g:12.28,15.56;g:11.33,16.11;g:13.23,16.11;g:11.4,14.35;g:10.45,14.9;g:12.35,14.9;g:10.46,14.04;g:9.51,14.59;g:11.41,14.59;g:9.26,14.86;g:8.31,15.41;g:10.21,15.41;g:7.97,15.17;g:7.02,15.72;g:8.92,15.72;g:6.61,14.21;g:8.51,14.21;g:8.73,14.71;g:7.78,15.26;g:9.68,15.26;g:9.91,15.55;g:8.96,16.1;g:10.86,16.1;g:11.88,15.06;g:10.93,15.61;g:12.83,15.61;g:12.89,14.75;g:11.94,15.3;g:13.84,15.3;g:13.42,13.37;g:12.47,13.92;g:14.37,13.92;g:13.77,12.41;g:12.82,12.96;g:14.72,12.96;g:13.87,13.21;g:12.92,13.76;g:14.82,13.76;g:13.7,13.01;g:12.75,13.56;g:14.65,13.56;g:13.27,11.36;g:12.32,11.91;g:14.22,11.91;g:12.3,11.72;g:13.25,12.27;g:11.75,13.05;g:11.43,13.62;g:12.23,13.28;g:11.28,13.83;g:13.18,13.83;g:13.66,13.54;g:12.71,14.09;g:14.61,14.09;g:14.11,12.16;g:13.16,12.71;g:15.06,12.71;g:14.4,10.59;g:15.35,11.14;g:15,9.94;g:14.05,10.49;g:15.95,10.49;g:14.89,9.14;g:13.94,9.69;g:15.84,9.69;g:15.15,8.89;g:14.2,9.44;g:16.1,9.44;g:15.51,10.15;g:14.56,10.7;g:16.46,10.7;g:15.8,10.4;g:14.85,10.95;g:16.75,10.95;g:16.33,9.15;g:15.38,9.7;g:17.28,9.7;g:16.39,9.61;g:15.44,10.16;g:17.34,10.16;g:16.16,11.5;g:15.21,12.05;g:17.11,12.05;g:16.61,12.56;g:15.66,13.11;g:17.51,13.07;g:16.56,13.43;g:15.61,13.98;g:17.07,13.64;g:16.72,13.83;g:15.77,14.38;g:16.95,13.79;g:16.63,14.01;g:15.68,14.56;g:16.83,13.94;g:14.97,14.38;g:14.02,14.93;g:15.92,14.93;g:13.5,15.16;g:12.55,15.71;g:14.45,15.71;g:12.78,16.37;g:11.83,16.92;g:13.73,16.92;g:12.34,17.82;g:11.39,18.37;g:12.81,17.7;g:11.36,18.44;g:10.41,18.99;g:11.88,18.34;g:10.13,18.8;g:9.18,19.35;g:10.86,18.96;g:9.39,18.93;g:8.44,19.48;g:10.25,19.3;g:8.17,19.26;g:7.22,19.81;g:9.12,19.81;g:6.92,18.3;g:5.97,18.85;g:7.87,18.85;g:5.3,13.35;g:5.31,21.19;g:6.04,21;g:6.17,20.96;g:6.86,20.75;g:5.95,21.02;g:6.64,20.82;g:5.47,19.43;g:6.42,19.98;g:17.66,7.79;g:16.71,8.34;g:18.61,8.34;g:18.33,7.29;g:17.38,7.84;g:19.28,7.84;g:18.02,8.5;g:17.07,9.05;g:18.97,9.05;g:18.32,8.79;g:17.37,9.34;g:19.27,9.34;g:19.77,6.17;g:18.82,6.72;g:20.72,6.72;g:19.93,5.22;g:18.98,5.77;g:20.88,5.77;g:17.89,4.54;g:16.94,5.09;g:18.84,5.09;g:16.98,5.34;g:16.03,5.89;g:17.93,5.89;g:16.57,5.25;g:15.62,5.8;g:17.52,5.8;g:16.12,5.55;g:15.17,6.1;g:17.07,6.1;g:16.14,7.59;g:15.19,8.14;g:17.09,8.14;g:15.91,7.41;g:14.96,7.96;g:16.86,7.96;g:15.81,6.43;g:14.86,6.98;g:16.76,6.98;g:16.6,5.22;g:15.65,5.77;g:17.55,5.77;g:13.11,6.26;g:14.06,6.81;g:18.94,10.81;g:17.99,11.36;g:18.97,10.84;g:21.13,-3.79;g:20.18,-3.24;g:21.62,-3.17;g:19.81,-3.97;g:18.86,-3.42;g:20.76,-3.42;g:19.2,-2.85;g:18.25,-2.3;g:20.15,-2.3;g:19.3,-2.15;g:18.35,-1.6;g:20.25,-1.6;g:19.79,-1.89;g:18.84,-1.34;r:6.37,-3.77;g:8.69,-17.9,1.5;g:7.74,-17.35,1.5;g:9.64,-17.35,1.5;g:13.34,-15.03,1.5;g:11.13,-11.83,1.5;g:10.18,-11.28,1.5;g:12.08,-11.28,1.5;g:15.82,-11.23,1.5;g:14.87,-10.68,1.5;g:16.77,-10.68,1.5;g:15.85,-8.17,1.5;g:14.9,-7.62,1.5;g:16.8,-7.62,1.5;g:15.25,-3.78,1.5;g:14.3,-3.23,1.5;g:16.2,-3.23,1.5;b:11.96,-10.34,1.5;b:11.01,-9.79,1.5;b:12.91,-9.79,1.5;b:8.5,-17.03,1.5;b:13.97,-13.24,1.5;g:11.77,-15.61,1.5;g:10.94,-15.46,1.5;b:9.94,-13.86,1.5;b:16.34,-6.4,1.5;b:18.69,-5.11,1.5;b:19.01,-8.61,1.5;g:16.75,-13.77;g:16.23,-13.63;g:16.9,-13;g:16.79,-10.51;g:15.77,-9.8;g:16.73,-9.58;g:14.2,-12.69;g:13.74,-12.17;g:12.12,-13.95;g:12.39,-15.3;g:12.91,-14.05;g:12.52,-13.28;g:12.69,-12.84;g:9.41,-16.52;g:8.39,-19.19;g:7.74,-19.94;g:11.68,-18.32;g:7.79,-16.44;g:7.96,-15.91;g:8.46,-15.03;g:8.45,-14.26;g:9.47,-16.36;g:6.05,-18.57;g:6.6,-16.83;g:7.28,-16.08;g:6.57,-15.77;g:6.56,-14.72;b:5.43,-13.98;b:5.04,-13.71;b:6.55,-13.85;g:7.68,-13.83;g:5.86,-16.5;g:8.87,-10.42;g:8.29,-12.2;g:6.82,-11.51;g:6.94,-10.73;g:7.96,-11.27;g:6.5,-10.64;g:7.08,-10.25;g:5.48,-10.41;g:6.29,-9.79;g:5.95,-9.06;g:5.22,-8.86;b:9.17,-8.7;b:10.96,-9.08;b:8.17,-9.12,1.5;b:10.55,-9.18,1.5;g:9.57,-12.92,0.75;g:8.82,-13.51,0.75;g:9.76,-12.47,0.75;g:11.02,-13.44,0.75;g:7.23,-15.62,0.75;g:11.54,-14.84,0.75;g:11.93,-17.9,0.75;g:12,-17.67,0.75;g:11.12,-17.69,0.75;g:12.72,-17.62,0.75;g:15.8,-13.27,0.75;g:15.91,-12.59,0.75;g:14.49,-11.85,0.75;g:13.74,-11.23,0.75;g:14.59,-9.15,0.75;g:13.29,-8.93,0.75;g:12.22,-9.59,0.75;g:13.17,-8.43,0.75;g:12.57,-8.6,0.75;g:14.15,-8.14,0.75;g:14.9,-10.18,0.75;g:14.22,-9.68,0.75;g:18.06,-10.08,0.75;g:17.78,-9.25,0.75;g:18.87,-11.02,0.75;g:19.04,-10.68,0.75;g:18.89,-6.12,0.75;g:18.37,-6.33,0.75;g:19.8,-7.39,0.75;g:18.84,-7.7,0.75;g:19.05,-7.51,0.75;g:17.12,-6.33,0.75;g:17.89,-4.69,0.75;g:16.93,-4.83,0.75;g:17.4,-5.64,0.75;g:17.26,-6.17,0.75;g:16.11,-5.44,0.75;g:15.94,-6.58,0.75;g:15.66,-5.34,0.75;g:15.29,-6.58,0.75;g:14.68,-5.29,0.75;g:15.06,-7.15,0.75;g:14.63,-5.12,0.75;g:14.2,-6.22,0.75;g:13.85,-4.51,0.75;g:14.5,-7.39,0.75;g:13.63,-4.93,0.75;g:13.38,-4.9,0.75;g:12.98,-5.24,0.75;g:14.02,-8.43,0.75;g:13.4,-7.95,0.75;g:12.93,-7.98,0.75;g:14.67,-6.06,0.75;g:15.01,-2.93,0.75;g:14.34,-2.46,0.75;g:13.89,-3.49,0.75;g:13.29,-3.55,0.75;g:13.09,-4.27,0.75;g:12.69,-3.21,0.75;g:16.97,-3.03,0.75;g:16.25,-2.76,0.75;g:15.45,-2.3,0.75;g:17.42,-2.52,0.75;g:16.58,-2.54,0.75;a:15.49,-1.56,1.25;L:13.62,-0.84,1.25;L:17.87,-1.74,1.25;g:14.12,-1.26,0.75;g:14.36,-0.86,0.75;g:13.97,-0.19,0.75;g:13.28,-0.53,0.75;g:12.53,-0.47,0.75;g:12.62,-2.16,0.75;g:13.19,-1.82,0.75;g:16.39,-1.1,0.75;g:17.69,-1.53,0.75;g:17.21,-1.02,0.75;g:17.68,-1.04,0.75;g:17.66,-0.62,0.75;o:-14.27,7.38,1.5;g:-15.87,5.89,1.5;g:-16.5,6.92,1.5;g:-16.07,7.83,1.5;g:-15.18,8.28,1.5;g:-13.25,8.18,1.5;g:-12.32,6.19,1.5;g:-12.19,6.22,1.5;g:-12.25,6.67,1.5;g:-14.2,5.09,1.5;b:-15.98,8.4,1.5;b:-12.48,9.41,1.5;b:-13.8,11.73,1.5;b:-10.88,14.19,1.5;b:-7.15,16.42,1.5;b:-2.94,16.96,1.5;b:-3.9,18.12,1.5;t:-4.27,16.06,1.5;g:-4.01,18.22,0.75;g:-4.96,18.77,0.75;g:-3.06,18.77,0.75;g:-5.62,17.74,0.75;g:-6.57,18.29,0.75;g:-4.67,18.29,0.75;g:-5.42,16.47,0.75;g:-6.37,17.02,0.75;g:-4.47,17.02,0.75;g:-5.41,14.93,0.75;g:-6.36,15.48,0.75;g:-4.46,15.48,0.75;g:-7.41,15.33,0.75;g:-8.36,15.88,0.75;g:-6.46,15.88,0.75;g:-8.25,15.43,0.75;g:-9.2,15.98,0.75;g:-7.3,15.98,0.75;g:-7.63,16.6,0.75;g:-8.58,17.15,0.75;g:-6.68,17.15,0.75;g:-5.85,16.83,0.75;g:-6.8,17.38,0.75;g:-4.9,17.38,0.75;g:-6.21,15.87,0.75;g:-7.16,16.42,0.75;g:-5.26,16.42,0.75;g:-9.12,15.87,0.75;g:-10.07,16.42,0.75;g:-8.17,16.42,0.75;g:-9.64,16.13,0.75;g:-10.59,16.68,0.75;g:-8.69,16.68,0.75;g:-8.73,15.16,0.75;g:-9.68,15.71,0.75;g:-7.78,15.71,0.75;g:-8.9,15.67,0.75;g:-9.85,16.22,0.75;g:-7.95,16.22,0.75;g:-9.7,14.17,0.75;g:-10.65,14.72,0.75;g:-8.75,14.72,0.75;g:-8.51,12.31,0.75;g:-9.46,12.86,0.75;g:-7.56,12.86,0.75;g:-9.46,13.97,0.75;g:-10.41,14.52,0.75;g:-8.51,14.52,0.75;g:-11.61,14.23,0.75;g:-12.56,14.78,0.75;g:-10.66,14.78,0.75;g:-9.93,11.29,0.75;g:-10.88,11.84,0.75;g:-8.98,11.84,0.75;g:-11.81,12.82,0.75;g:-12.76,13.37,0.75;g:-10.86,13.37,0.75;g:-12.25,10.46,0.75;g:-13.2,11.01,0.75;g:-11.3,11.01,0.75;g:-13.56,11.02,0.75;g:-14.51,11.57,0.75;g:-12.61,11.57,0.75;g:-12.78,12.04,0.75;g:-13.73,12.59,0.75;g:-11.83,12.59,0.75;g:-14.23,12.8,0.75;g:-15.18,13.35,0.75;g:-13.28,13.35,0.75;g:-14.91,10.82,0.75;g:-15.86,11.37,0.75;g:-13.96,11.37,0.75;g:-15.04,10.2,0.75;g:-15.99,10.75,0.75;g:-14.09,10.75,0.75;g:-16.01,10.72,0.75;g:-16.96,11.27,0.75;g:-15.06,11.27,0.75;g:-15.14,8.77,0.75;g:-16.09,9.32,0.75;g:-14.19,9.32,0.75;g:-16.33,8.85,0.75;g:-17.28,9.4,0.75;g:-15.38,9.4,0.75;g:-17.18,8.1,0.75;g:-18.13,8.65,0.75;g:-16.23,8.65,0.75;g:-17.42,5.69,0.75;g:-18.37,6.24,0.75;g:-16.47,6.24,0.75;g:-13.16,10.34,0.75;g:-14.11,10.89,0.75;g:-12.21,10.89,0.75;g:-18.54,6.88,0.75;g:-19.49,7.43,0.75;g:-17.59,7.43,0.75;g:-18.56,4.64,0.75;g:-19.51,5.19,0.75;g:-17.61,5.19,0.75;g:-19.05,3.83,0.75;g:-20,4.38,0.75;g:-18.1,4.38,0.75;g:-19.28,4.76,0.75;g:-20.23,5.31,0.75;g:-18.33,5.31,0.75;g:-18.96,8.97,0.75;g:-19.71,9.42,0.75;g:-18.01,9.52,0.75;g:-18.95,10.53,0.75;g:-19.09,10.63,0.75;g:-18,11.08,0.75;g:-19.1,10.62,0.75;g:-19.09,10.63,0.75;g:-18.24,11.22,0.75;g:-18.07,11.74,0.75;g:-18.35,11.86,0.75;g:-17.12,12.29,0.75;g:-17.91,12.22,0.75;g:-18.09,12.25,0.75;g:-16.96,12.77,0.75;g:-18,9.18,0.75;g:-18.95,9.73,0.75;g:-17.05,9.73,0.75;g:-18.05,11.63,0.75;g:-18.4,11.79,0.75;g:-17.1,12.18,0.75;g:-16.9,12.98,0.75;g:-17.41,13.2,0.75;g:-15.95,13.53,0.75;g:-16.3,14.55,0.75;g:-16.43,14.4,0.75;g:-15.61,15.29,0.75;g:-15.41,14.55,0.75;g:-16.06,14.82,0.75;g:-14.46,15.1,0.75;g:-14.31,14.6,0.75;g:-15.26,15.15,0.75;g:-13.36,15.15,0.75;g:-14.86,16.02,0.75;g:-15.08,15.81,0.75;g:-13.98,16.65,0.75;g:-13.19,14.02,0.75;g:-14.14,14.57,0.75;g:-12.24,14.57,0.75;g:-13.08,16.35,0.75;g:-13.96,16.81,0.75;g:-12.13,16.9,0.75;g:-11.04,16.37,0.75;g:-11.99,16.92,0.75;g:-10.09,16.92,0.75;g:-10.89,17.22,0.75;g:-11.84,17.77,0.75;g:-9.94,17.77,0.75;g:-11.48,15.2,0.75;g:-12.43,15.75,0.75;g:-10.53,15.75,0.75;g:-12.56,16.57,0.75;g:-13.51,17.12,0.75;g:-11.61,17.12,0.75;g:-12.15,15.18,0.75;g:-13.1,15.73,0.75;g:-11.2,15.73,0.75;g:-12.14,18.16,0.75;g:-12.52,17.91,0.75;g:-11.23,18.74,0.75;g:-10.56,19.13,0.75;g:-11.01,18.87,0.75;g:-9.63,19.61,0.75;g:-9.49,19.16,0.75;g:-10.22,19.31,0.75;g:-8.54,19.71,0.75;g:-8.51,18.29,0.75;g:-9.46,18.84,0.75;g:-7.56,18.84,0.75;g:-8.89,19.96,0.75;g:-9.45,19.7,0.75;g:-7.89,20.37,0.75;g:-8.23,19.01,0.75;g:-9.18,19.56,0.75;g:-7.28,19.56,0.75;g:-8.04,17.7,0.75;g:-8.99,18.25,0.75;g:-7.09,18.25,0.75;g:-9.24,19.8,0.75;g:-9.77,19.54,0.75;g:-8.28,20.22,0.75;g:-8.04,19.93,0.75;g:-8.78,20.01,0.75;g:-7.09,20.48,0.75;g:-7.54,19.78,0.75;g:-8.42,20.16,0.75;g:-6.59,20.33,0.75;g:-9.56,19.65,0.75;g:-10.07,19.39,0.75;g:-8.58,20.09,0.75;g:-10.63,19.09,0.75;g:-11.08,18.83,0.75;g:-9.69,19.58,0.75;g:-7.89,20.24,0.75;g:-8.55,20.11,0.75;g:-6.92,20.72,0.75;g:-6.53,20.85,0.75;g:-7.21,20.63,0.75;g:-5.52,21.14,0.75;g:-4.74,20.35,0.75;g:-5.69,20.9,0.75;g:-3.79,20.9,0.75;g:-4.14,19.04,0.75;g:-5.09,19.59,0.75;g:-3.19,19.59,0.75;g:-5.99,18.72,0.75;g:-6.94,19.27,0.75;g:-5.04,19.27,0.75;g:-5.36,20.05,0.75;g:-6.31,20.6,0.75;g:-4.41,20.6,0.75;g:-4.11,21.13,0.75;g:-4.96,21.28,0.75;g:-3.15,21.62,0.75;g:-3.01,19.93,0.75;g:-3.96,20.48,0.75;g:-2.06,20.48,0.75;g:-2.88,18.99,0.75;g:-3.83,19.54,0.75;g:-1.93,19.54,0.75;g:-3.18,21.05,0.75;g:-4.11,21.46,0.75;g:-2.23,21.6,0.75;g:-2.28,20.98,0.75;g:-3.23,21.53,0.75;g:-1.58,19.95,0.75;g:-2.53,20.5,0.75;g:-1.61,21.45,0.75;g:-2.53,21.7,0.75;g:-1.73,18.8,0.75;g:-1.79,18.05,0.75;g:-2.74,18.6,0.75;g:-2.15,15.18,0.75;g:-3.1,15.73,0.75;g:-1.2,15.73,0.75;g:-2.66,16.3,0.75;g:-3.61,16.85,0.75;g:-1.71,16.85,0.75;g:-2.49,17.06,0.75;g:-3.44,17.61,0.75;g:-1.54,17.61,0.75;g:-3.51,16.02,0.75;g:-4.46,16.57,0.75;g:-2.56,16.57,0.75;g:-3.98,14.2,0.75;g:-4.93,14.75,0.75;g:-3.03,14.75,0.75;g:-2.67,13.4,0.75;g:-3.62,13.95,0.75;g:-1.72,13.95,0.75;g:-4.87,14.83,0.75;g:-5.82,15.38,0.75;g:-3.92,15.38,0.75;g:-6.31,12.95,0.75;g:-7.26,13.5,0.75;g:-5.36,13.5,0.75;g:-6.51,12.71,0.75;g:-7.46,13.26,0.75;g:-5.56,13.26,0.75;g:-7.39,12.71,0.75;g:-8.34,13.26,0.75;g:-6.44,13.26,0.75;g:-5.12,13.9,0.75;g:-6.07,14.45,0.75;g:-4.17,14.45,0.75;g:-7.02,10.66,0.75;g:-7.97,11.21,0.75;g:-6.07,11.21,0.75;g:-5.53,10.86,0.75;g:-6.48,11.41,0.75;g:-4.58,11.41,0.75;g:-8.44,11.69,0.75;g:-9.39,12.24,0.75;g:-7.49,12.24,0.75;g:-13.79,12.66,0.75;g:-14.74,13.21,0.75;g:-12.84,13.21,0.75;g:-15.12,12.22,0.75;g:-16.07,12.77,0.75;g:-14.17,12.77,0.75;g:-15.29,11.35,0.75;g:-16.24,11.9,0.75;g:-14.34,11.9,0.75;g:-15.36,11.42,0.75;g:-16.31,11.97,0.75;g:-14.41,11.97,0.75;g:-14.38,12.67,0.75;g:-15.33,13.22,0.75;g:-13.43,13.22,0.75;g:-14.39,14.28,0.75;g:-15.34,14.83,0.75;g:-13.44,14.83,0.75;g:-15.15,13.32,0.75;g:-16.1,13.87,0.75;g:-14.2,13.87,0.75;g:-14.28,12.73,0.75;g:-15.23,13.28,0.75;g:-13.33,13.28,0.75;g:-14.89,9.61,0.75;g:-15.84,10.16,0.75;g:-13.94,10.16,0.75;g:-15.88,9.19,0.75;g:-16.83,9.74,0.75;g:-14.93,9.74,0.75;g:-16.56,9.5,0.75;g:-17.51,10.05,0.75;g:-15.61,10.05,0.75;g:-17.53,8.8,0.75;g:-18.48,9.35,0.75;g:-16.58,9.35,0.75;g:-18.53,6.17,0.75;g:-19.48,6.72,0.75;g:-17.58,6.72,0.75;g:-18.76,5.89,0.75;g:-19.71,6.44,0.75;g:-17.81,6.44,0.75;g:-19.04,-4.16,0.75;g:-17.14,-4.16,0.75;g:-17.59,-2.45,0.75;g:-18.54,-1.9,0.75;g:-16.64,-1.9,0.75;g:-17.11,-1.46,0.75;g:-18.06,-0.91,0.75;g:-16.16,-0.91,0.75;g:-15.62,-2.23,0.75;g:-16.57,-1.68,0.75;g:-14.67,-1.68,0.75;g:-15.97,-3.74,0.75;g:-14.07,-3.74,0.75;B:-16.56,-3.48,0.75;l:-17.93,-4.21,1.5;r:-20.34,-3.66,1.5;r:-20.34,-3.73,1.5;r:-20.25,-3.02,1.5;r:-19.89,-1.62,1.5;r:-20.32,-2.95,1.5;r:-20.42,-2.04,1.5;r:-20.31,-0.67,1.5;r:-20.68,0.05,1.5;r:-20.77,0.56,1.5;r:-20.49,1.38,1.5;r:-20.73,1.77,1.5;r:-20.27,2.89,1.5;r:-20.47,4.86,1.5;r:-20.23,3.38,1.5;r:-20.56,2.61,1.5;r:-20.5,3.31,1.5;r:-20.62,3.56,1.5;r:-20.34,-1.63,1.25;r:-19.86,-1.05,1.25;r:-19.83,-1.66,1.25;r:-19.53,-0.11,1.25;r:-19.95,-0.03,1.25;r:-19.52,0.94,1.25;r:-19.65,1.71,1.25;r:-19.47,2.2,1.25;r:-19.57,2.47,1.25;r:-19.77,2.55,1.25;r:-19.99,1.42,1.25;r:-20.14,-1.13,1.25;r:-20.59,-2.85,1.25;r:-21.01,-4.66,1.25;r:-20.74,-5.55,1.25;r:-21.12,-4.27,1.25;r:-21.73,-2.26,1.25;r:-21.5,-2.32,1.25;r:-21.69,-2.66,1.25;g:-20.73,-4.12,0.75;g:-21.56,-3.55,0.75;g:-19.78,-3.57,0.75;g:-20.07,-2.78,0.75;g:-21.02,-2.23,0.75;g:-19.12,-2.23,0.75;g:-20,-1.66,0.75;g:-20.95,-1.11,0.75;g:-19.05,-1.11,0.75;g:-19.89,-0.93,0.75;g:-20.84,-0.38,0.75;g:-18.94,-0.38,0.75;g:-20.3,-3.02,0.75;g:-21.25,-2.47,0.75;g:-19.35,-2.47,0.75;g:-20.85,-2.16,0.75;g:-21.79,-1.61,0.75;g:-19.9,-1.61,0.75;g:-20.44,-0.43,0.75;g:-21.39,0.12,0.75;g:-19.49,0.12,0.75;g:-20.13,0.58,0.75;g:-21.08,1.13,0.75;g:-19.18,1.13,0.75;g:-19.96,0.17,0.75;g:-20.91,0.72,0.75;g:-19.01,0.72,0.75;g:-20.12,0.92,0.75;g:-21.07,1.47,0.75;g:-19.17,1.47,0.75;g:-19.98,2.05,0.75;g:-20.93,2.6,0.75;g:-19.03,2.6,0.75;g:-19.88,2.97,0.75;g:-20.83,3.52,0.75;g:-18.93,3.52,0.75;g:-20.29,2.74,0.75;g:-21.24,3.29,0.75;g:-19.34,3.29,0.75;g:-20.3,3.33,0.75;g:-21.25,3.88,0.75;g:-19.35,3.88,0.75;g:-20.3,4.31,0.75;g:-21.25,4.86,0.75;g:-19.35,4.86,0.75;g:-20.32,2.8,0.75;g:-21.27,3.35,0.75;g:-19.37,3.35,0.75;g:-20.55,1.11,0.75;g:-21.5,1.66,0.75;g:-19.6,1.66,0.75;r:-20.91,-5.94,0.75;r:-20.3,-6.37,0.75;r:-19.73,-4.78,0.75;r:-20.15,-5.3,0.75;r:-20.02,-5.92,0.75;r:-18.83,-4.46,0.75;r:-19.2,-4.36,0.75;r:-19.44,-5.08,0.75;r:-20.12,-5.57,0.75;r:-19.74,-4.75,1.5;r:-19.62,-4.46,1.5;r:-19.45,-4.43,1.5;r:-19.68,-5.15,1.5;r:-19.15,-4.25,1.5;r:-19.47,-4.43,1.5;r:-19.67,-4.11,1.5;r:-20.1,-4.15,1.5;r:-19.96,-5.49,1.5;r:-21.36,-3.15,1.5;r:-21.05,-2.35,1.5;r:-20.53,0.05,1.5;r:-20.76,-2.92,1.5;o:-16.96,-7,1.5;g:-14.74,-7.31,1.25;g:-13.79,-6.76,1.25;g:-13.92,-5.62,1.25;g:-12.97,-5.07,1.25;g:-13.17,-4.76,1.25;g:-14.24,-4.72,1.25;g:-13.29,-4.17,1.25;g:-14.16,-4.47,1.25;g:-15.11,-3.92,1.25;g:-13.21,-3.92,1.25;g:-13.94,-5.24,1.25;g:-12.99,-4.69,1.25;g:-20.45,-5.28,1.25;g:-19.55,-5.18,1.25;g:-20.5,-4.63,1.25;g:-19.42,-5.05,1.25;g:-20.37,-4.5,1.25;g:-19.41,-4.41,1.25;g:-20.36,-3.86,1.25;g:-18.46,-3.86,1.25;g:-19.41,-4.72,1.25;g:-20.36,-4.17,1.25;g:-18.46,-4.17,1.25;g:-19.22,-4.95,1.25;g:-20.17,-4.4,1.25;g:-19.54,-5.69,1.25;g:-20.49,-5.14,1.25;g:-19.95,-5.86,1.25;g:-20.9,-5.31,1.25;g:-16.4,-7.45,1.25;g:-17.49,-7.49,1.25;g:-18.16,-7.76,1.25;g:-17.21,-7.21,1.25;g:-18.91,-7.62,1.25;g:-19.86,-7.07,1.25;g:-19.72,-6.19,1.25;g:-20.05,-5.84,1.25;g:-20.26,-6.27,1.25;a:-16.85,-4.77,1.5;g:-16.75,-3.79,1.5;b:-15.7,-8.09,1.5;b:-14.1,-6.84,1.5;b:-17.51,-8.67,1.5;b:-18.69,-8.65,1.5;b:-14.31,-7.13,1.5;b:-14.24,-6.17,1.5;g:-15.56,-6.04,0.75;g:-15.61,-5.43,0.75;g:-17.37,-6.93,0.75;b:-19.32,-7.4,1.25;b:-19.39,-6.66,1.25;b:-19.35,-6.5,1.25;b:-18.95,-5.97,1.25;g:-13.62,-15.93,1.25;g:-13.75,-14.4,1.25;g:-14.33,-13.69,1.25;g:-14.79,-12.97,1.25;g:-15.57,-14.67,1.25;g:-15.75,-13,1.25;g:-16.23,-12.85,1.25;g:-16.28,-12.62,1.25;g:-14.34,-12.04,1.25;g:-13.73,-12.45,1.25;g:-14.87,-11.59,1.25;g:-16.14,-12.13,1.25;g:-17.2,-11.88,1.25;g:-17.65,-11.76,1.25;g:-17.94,-11.94,1.25;g:-18.32,-11.49,1.25;g:-18.59,-11.09,1.25;g:-18.65,-10.84,1.25;g:-1.28,-21.45,1.25;g:-1.55,-20.58,1.25;g:-2.1,-21.22,1.25;g:-2.22,-21.74,1.25;g:-2.82,-21.22,1.25;g:-3.27,-20.61,1.25;g:-3.9,-21.32,1.25;g:-4.5,-21.06,1.25;g:-4.75,-20.67,1.25;g:-5.54,-20.8,1.25;g:-6.52,-20.77,1.25;g:-6.92,-20.55,1.25;g:-7.57,-20.46,1.25;g:-7.98,-20.34,1.25;g:-1.59,-19.81,0.75;g:-2.97,-20,0.75;g:-3.55,-20,0.75;g:-3.89,-20.46,0.75;g:-4.41,-20.11,0.75;g:-5.97,-20.35,0.75;g:-6.43,-20.11,0.75;g:-6.39,-19.66,0.75;g:-5.96,-20.28,0.75;g:-3.71,-20.75,0.75;g:-6.4,-20.07,0.75;g:-6.95,-20.14,0.75;g:-7.53,-20.51,0.75;g:-7.72,-20.43,0.75;g:-5.07,-20.46,0.75;g:-5.49,-20.18,0.75;g:-1.14,-20,0.75;g:-1.03,-20,0.75;g:-3.43,-20.25,0.75;g:5.19,-19.34,0.75;g:4.75,-19.35,0.75;g:5.01,-18.41,0.75;g:5.76,-18.44,0.75;g:5.88,-19.41,0.75;g:6.88,-20.1,0.75;g:3.66,-20.2,0.75;g:3.94,-21.2,0.75;g:4.96,-20.7,0.75;g:5.23,-20.81,0.75;g:6.83,-20.74,0.75;g:6.32,-20.47,0.75;g:6.25,-20.53,0.75;g:5.9,-20.7,0.75;g:5.77,-20.57,0.75;g:4.74,-20.57,0.75;g:4.73,-21.05,0.75;g:5.05,-17.91,0.75;g:0.25,-20.5,0.75;g:0.22,-21.38,0.75;g:0.15,-21.85,0.75;g:0.24,-20.23,0.75;g:0.15,-20.3,0.75;g:-0.11,-20.94,0.75;g:-0.44,-20.09,0.75;g:-0.22,-19.4,0.75;g:0.3,-20.4,0.75;s:0.66,-19.3,0.75;L:-0.56,-21.74,0.75;L:4.6,-21.02,0.75;b:15.05,7.59,0.75;b:15.78,9.4,0.75;b:14.45,4.8,0.75;b:15.62,4.37,0.75;b:14.26,4.39,0.75;b:14.43,4.97,0.75;b:13.53,4.66,0.75;b:11.94,5.31,0.75;b:11.25,5.17,0.75;b:10.5,4.83,0.75;b:12.71,4.73,0.75;g:14.06,4.73,1.25;g:14.18,5.39,1.25;g:12.92,5.33,1.25;g:11.99,5.36,0.75;g:11.59,5.74,0.75;g:10.94,5.54,0.75;g:10.42,5.01,0.75;g:12.25,3.94,1.25;g:11.62,4.06,1.25;g:10.42,4.16,1.25;g:13.12,4,1.25","southForest":"g:-3.47,-19.7,0.75;g:-4.98,-19.19,0.75;g:-5.9,-18.35,0.75;g:-6.27,-18.54,0.75;g:-7.69,-18.32,0.75;g:-8.09,-19.09,0.75;g:-8.64,-18.26,0.75;g:-8.8,-17.66,0.75;g:-9.65,-18.6,0.75;g:-7.92,-19.82,0.75;g:-9.37,-18.32,0.75;g:-6.55,-19.73,0.75;g:-4.57,-19.35,0.75;g:-6.16,-16.74,0.75;g:-7.41,-16.93,0.75;g:-5.81,-16.32,0.75;g:-5,-15.9,0.75;g:-5.26,-14.65,0.75;g:-6.61,-15.3,0.75;g:-5.27,-17.81,0.75;g:-4.22,-17.93,0.75;g:-3.04,-17.69,0.75;g:-4.95,-16.15,0.75;g:-4.74,-18.32,0.75;g:-4.3,-19.29,0.75;g:-4.64,-19.32,0.75;g:-4.31,-17.04,0.75;g:-4.73,-17.15,0.75;g:-3.68,-18.72,0.75;g:-3.91,-18.05,0.75;g:-2.77,-17.84,0.75;g:-4.16,-17.52,0.75;g:-3.35,-15.95,0.75;g:-4.16,-15.47,0.75;g:-4.93,-17.08,0.75;g:-5.88,-16.53,0.75;g:-3.98,-16.53,0.75;g:-4.26,-16.83,0.75;g:-5.21,-16.28,0.75;g:-3.31,-16.28,0.75;g:-2.89,-18.32,0.75;g:-3.84,-17.77,0.75;g:-1.94,-17.77,0.75;g:-3.49,-16.97,0.75;g:-4.44,-16.42,0.75;g:-2.54,-16.42,0.75;g:-4.09,-16.87,0.75;g:-5.04,-16.32,0.75;g:-3.14,-16.32,0.75;g:-3.34,-17.45,0.75;g:-4.29,-16.9,0.75;g:-2.39,-16.9,0.75;g:-3.69,-16.65,0.75;g:-4.64,-16.1,0.75;g:-2.74,-16.1,0.75;g:-4.77,-15.98,0.75;g:-5.72,-15.43,0.75;g:-3.82,-15.43,0.75;g:-5.71,-14.48,0.75;g:-6.66,-13.93,0.75;g:-4.76,-13.93,0.75;g:-6.97,-14.42,0.75;g:-7.92,-13.87,0.75;g:-6.02,-13.87,0.75;g:-5.39,-14.2,0.75;g:-6.34,-13.65,0.75;g:-4.44,-13.65,0.75;g:-3.47,-13.59,0.75;g:-4.42,-13.04,0.75;g:-2.52,-13.04,0.75;g:-5.24,-12.97,0.75;g:-6.19,-12.42,0.75;g:-4.29,-12.42,0.75;g:-6.21,-12.21,0.75;g:-7.16,-11.66,0.75;g:-5.26,-11.66,0.75;g:-6.68,-12.45,0.75;g:-7.63,-11.9,0.75;g:-5.73,-11.9,0.75;g:-5.49,-11.93,0.75;g:-6.44,-11.38,0.75;g:-4.54,-11.38,0.75;g:-5.12,-11.51,0.75;g:-6.07,-10.96,0.75;g:-4.17,-10.96,0.75;g:-4.35,-11.45,0.75;g:-5.3,-10.9,0.75;g:-3.4,-10.9,0.75;g:-4.55,-11.72,0.75;g:-5.5,-11.17,0.75;g:-3.6,-11.17,0.75;g:-4.96,-11.8,0.75;g:-5.91,-11.25,0.75;g:-4.01,-11.25,0.75;g:-4.17,-12.35,0.75;g:-5.12,-11.8,0.75;g:-3.22,-11.8,0.75;g:-6.07,-13.09,0.75;g:-7.02,-12.54,0.75;g:-5.12,-12.54,0.75;g:-7.14,-12.54,0.75;g:-8.09,-11.99,0.75;g:-6.19,-11.99,0.75;g:-8.35,-12.46,0.75;g:-9.3,-11.91,0.75;g:-7.4,-11.91,0.75;g:-9.16,-11.91,0.75;g:-10.11,-11.36,0.75;g:-8.21,-11.36,0.75;g:-10.39,-12.05,0.75;g:-11.34,-11.5,0.75;g:-9.44,-11.5,0.75;g:-10.38,-12.15,0.75;g:-11.33,-11.6,0.75;g:-9.43,-11.6,0.75;g:-11.44,-12.49,0.75;g:-12.39,-11.94,0.75;g:-10.49,-11.94,0.75;g:-12.05,-13.28,0.75;g:-13,-12.73,0.75;g:-11.1,-12.73,0.75;g:-13.23,-13.85,0.75;g:-14.18,-13.3,0.75;g:-12.28,-13.3,0.75;g:-12.79,-15.13,0.75;g:-13.74,-14.58,0.75;g:-11.84,-14.58,0.75;g:-14.59,-13.65,0.75;g:-15.54,-13.1,0.75;g:-13.64,-13.1,0.75;g:-15.07,-13.46,0.75;g:-16.02,-12.91,0.75;g:-14.12,-12.91,0.75;g:-14.84,-14.09,0.75;g:-15.79,-13.54,0.75;g:-13.89,-13.54,0.75;g:-15.86,-13.6,0.75;g:-16.81,-13.05,0.75;g:-14.91,-13.05,0.75;g:-16.28,-12.14,0.75;g:-17.23,-11.59,0.75;g:-15.33,-11.59,0.75;g:-16.69,-11.8,0.75;g:-17.64,-11.25,0.75;g:-15.74,-11.25,0.75;g:-16.79,-11.24,0.75;g:-17.74,-10.69,0.75;g:-15.84,-10.69,0.75;g:-16.84,-10.94,0.75;g:-17.79,-10.39,0.75;g:-15.89,-10.39,0.75;g:-16.42,-11.29,0.75;g:-17.37,-10.74,0.75;g:-15.47,-10.74,0.75;g:-16.37,-11.03,0.75;g:-17.32,-10.48,0.75;g:-15.42,-10.48,0.75;g:-16.59,-10.47,0.75;g:-17.54,-9.92,0.75;g:-15.64,-9.92,0.75;g:-16.24,-9.88,0.75;g:-17.19,-9.33,0.75;g:-15.29,-9.33,0.75;g:-15.44,-9.68,0.75;g:-16.39,-9.13,0.75;g:-14.49,-9.13,0.75;g:-15.23,-9.62,0.75;g:-16.18,-9.07,0.75;g:-14.28,-9.07,0.75;g:-14.62,-10.54,0.75;g:-15.57,-9.99,0.75;g:-13.67,-9.99,0.75;g:-14.19,-11.03,0.75;g:-15.14,-10.48,0.75;g:-13.24,-10.48,0.75;g:-12.53,-11.7,0.75;g:-13.48,-11.15,0.75;g:-11.58,-11.15,0.75;g:-10.6,-12.26,0.75;g:-11.55,-11.71,0.75;g:-9.65,-11.71,0.75;g:-9.93,-11.63,0.75;g:-10.88,-11.08,0.75;g:-8.98,-11.08,0.75;g:-9.62,-11.24,0.75;g:-10.57,-10.69,0.75;g:-8.67,-10.69,0.75;g:-7.91,-11.18,0.75;g:-8.86,-10.63,0.75;g:-6.96,-10.63,0.75;g:-6.99,-9.94,0.75;g:-7.94,-9.39,0.75;g:-6.04,-9.39,0.75;g:-7.18,-9.56,0.75;g:-8.13,-9.01,0.75;g:-6.23,-9.01,0.75;g:-6.09,-10.08,0.75;g:-7.04,-9.53,0.75;g:-5.14,-9.53,0.75;g:-5.57,-9.48,0.75;g:-6.52,-8.93,0.75;g:-4.62,-8.93,0.75;g:-6.88,-8.68,0.75;g:-7.83,-8.13,0.75;g:-5.93,-8.13,0.75;g:-7.3,-9.17,0.75;g:-8.25,-8.62,0.75;g:-6.35,-8.62,0.75;g:-7.47,-8.48,0.75;g:-8.42,-7.93,0.75;g:-6.52,-7.93,0.75;g:-8.78,-9.12,0.75;g:-9.73,-8.57,0.75;g:-7.83,-8.57,0.75;g:-9.02,-9.09,0.75;g:-9.97,-8.54,0.75;g:-8.07,-8.54,0.75;g:-10.38,-8.52,0.75;g:-11.33,-7.97,0.75;g:-9.43,-7.97,0.75;g:-10.54,-7.48,0.75;g:-11.49,-6.93,0.75;g:-9.59,-6.93,0.75;g:-9.2,-6.77,0.75;g:-10.15,-6.22,0.75;g:-8.25,-6.22,0.75;g:-8.19,-6.25,0.75;g:-9.14,-5.7,0.75;g:-7.24,-5.7,0.75;g:-8.63,-6,0.75;g:-9.58,-5.45,0.75;g:-7.68,-5.45,0.75;g:-8.47,-7.29,0.75;g:-9.42,-6.74,0.75;g:-7.52,-6.74,0.75;g:-6.51,-7.51,0.75;g:-7.46,-6.96,0.75;g:-5.56,-6.96,0.75;g:-4.95,-7.22,0.75;g:-5.9,-6.67,0.75;g:-4,-6.67,0.75;g:-3.72,-7.34,0.75;g:-4.67,-6.79,0.75;g:-2.77,-6.79,0.75;g:-3.45,-8,0.75;g:-4.4,-7.45,0.75;g:-2.5,-7.45,0.75;g:-3.05,-7.6,0.75;g:-4,-7.05,0.75;g:-2.1,-7.05,0.75;g:-2.28,-8.96,0.75;g:-3.23,-8.41,0.75;g:-1.33,-8.41,0.75;g:-3.33,-9.97,0.75;g:-4.28,-9.42,0.75;g:-2.38,-9.42,0.75;g:-3.98,-9.3,0.75;g:-4.93,-8.75,0.75;g:-3.03,-8.75,0.75;g:-3.68,-8.1,0.75;g:-4.63,-7.55,0.75;g:-2.73,-7.55,0.75;g:-3.19,-6.38,0.75;g:-4.14,-5.83,0.75;g:-2.24,-5.83,0.75;g:-1.98,-5.28,0.75;g:-2.93,-4.73,0.75;g:-1.03,-4.73,0.75;g:-2.97,-5.11,0.75;g:-3.92,-4.56,0.75;g:-2.02,-4.56,0.75;g:-4.32,-5.18,0.75;g:-5.27,-4.63,0.75;g:-3.37,-4.63,0.75;g:-3.84,-5.51,0.75;g:-4.79,-4.96,0.75;g:-2.89,-4.96,0.75;g:-2.78,-4.92,0.75;g:-3.73,-4.37,0.75;g:-1.83,-4.37,0.75;g:-2.75,-3.78,0.75;g:-3.7,-3.23,0.75;g:-4.02,-4.09,0.75;g:-4.97,-3.54,0.75;g:-3.07,-3.54,0.75;g:-4.13,-4.33,0.75;g:-5.08,-3.78,0.75;g:-3.18,-3.78,0.75;g:-2.77,-3.85,0.75;g:-3.72,-3.3,0.75;g:-1.82,-3.3,0.75;g:-2.02,-3.7,0.75;g:-2.97,-3.15,0.75;g:-2.1,-5.68,0.75;g:-3.05,-5.13,0.75;g:-1.15,-5.13,0.75;g:-1.82,-6.59,0.75;g:-2.77,-6.04,0.75;g:-0.87,-6.04,0.75;g:-1.06,-5.44,0.75;g:-2.01,-4.89,0.75;g:-0.91,-5.03,0.75;g:-1.86,-4.48,0.75;g:-1.72,-5.87,0.75;g:-2.67,-5.32,0.75;g:-0.77,-5.32,0.75;g:4.89,-7.94,0.75;g:3.94,-7.39,0.75;g:5.84,-7.39,0.75;g:5.12,-8.34,0.75;g:4.17,-7.79,0.75;g:6.07,-7.79,0.75;g:5.21,-8.7,0.75;g:4.26,-8.15,0.75;g:6.16,-8.15,0.75;g:4.35,-8.16,0.75;g:3.4,-7.61,0.75;g:5.3,-7.61,0.75;g:4.35,-8.73,0.75;g:3.4,-8.18,0.75;g:5.3,-8.18,0.75;g:4.2,-8.52,0.75;g:3.25,-7.97,0.75;g:5.15,-7.97,0.75;g:4.38,-7.66,0.75;g:3.43,-7.11,0.75;g:5.33,-7.11,0.75;g:4.48,-5.9,0.75;g:3.53,-5.35,0.75;g:5.43,-5.35,0.75;g:4.57,-5.21,0.75;g:3.62,-4.66,0.75;g:5.52,-4.66,0.75;g:4.48,-5.52,0.75;g:3.53,-4.97,0.75;g:5.43,-4.97,0.75;g:4.34,-6.71,0.75;g:3.39,-6.16,0.75;g:5.29,-6.16,0.75;g:4.01,-7.26,0.75;g:3.06,-6.71,0.75;g:4.96,-6.71,0.75;g:4,-8.77,0.75;g:3.05,-8.22,0.75;g:4.95,-8.22,0.75;g:3.59,-9.16,0.75;g:2.64,-8.61,0.75;g:4.54,-8.61,0.75;g:4.14,-10.02,0.75;g:3.19,-9.47,0.75;g:5.09,-9.47,0.75;g:3.84,-10.45,0.75;g:2.89,-9.9,0.75;g:4.79,-9.9,0.75;g:3.9,-11.2,0.75;g:2.95,-10.65,0.75;g:4.85,-10.65,0.75;g:6.14,-12.66,0.75;g:5.19,-12.11,0.75;g:7.09,-12.11,0.75;g:6.56,-13.55,0.75;g:5.61,-13,0.75;g:7.51,-13,0.75;g:5.33,-16.43,0.75;g:4.38,-15.88,0.75;g:6.28,-15.88,0.75;g:4.11,-15.25,0.75;g:3.16,-14.7,0.75;g:5.06,-14.7,0.75;g:4.16,-14.13,0.75;g:3.21,-13.58,0.75;g:5.11,-13.58,0.75;g:3.8,-14.58,0.75;g:2.85,-14.03,0.75;g:4.75,-14.03,0.75;g:3.85,-15.78,0.75;g:2.9,-15.23,0.75;g:4.8,-15.23,0.75;g:4.14,-17.19,0.75;g:3.19,-16.64,0.75;g:5.09,-16.64,0.75;g:8.13,-14.98,0.75;g:7.18,-14.43,0.75;g:9.08,-14.43,0.75;g:10.91,-15.03,0.75;g:9.96,-14.48,0.75;g:11.86,-14.48,0.75;g:10.38,-15.4,0.75;g:9.43,-14.85,0.75;g:11.33,-14.85,0.75;g:10,-15.24,0.75;g:9.05,-14.69,0.75;g:10.95,-14.69,0.75;g:9.89,-12.89,0.75;g:8.94,-12.34,0.75;g:10.84,-12.34,0.75;g:9.65,-11.44,0.75;g:8.7,-10.89,0.75;g:10.6,-10.89,0.75;g:9.27,-10.47,0.75;g:8.32,-9.92,0.75;g:10.22,-9.92,0.75;g:7.54,-10.44,0.75;g:6.59,-9.89,0.75;g:8.49,-9.89,0.75;g:6.97,-9.19,0.75;g:6.02,-8.64,0.75;g:7.92,-8.64,0.75;g:7.44,-9.48,0.75;g:6.49,-8.93,0.75;g:8.39,-8.93,0.75;g:12.95,-14.2,0.75;g:12,-13.65,0.75;g:13.9,-13.65,0.75;g:13.88,-12.14,0.75;g:12.93,-11.59,0.75;g:14.83,-11.59,0.75;g:14.52,-12,0.75;g:13.57,-11.45,0.75;g:15.47,-11.45,0.75;g:14.75,-12.87,0.75;g:13.8,-12.32,0.75;g:15.7,-12.32,0.75;g:15.15,-12.33,0.75;g:14.2,-11.78,0.75;g:16.1,-11.78,0.75;g:15.04,-10.91,0.75;g:14.09,-10.36,0.75;g:15.99,-10.36,0.75;g:14.13,-10.14,0.75;g:13.18,-9.59,0.75;g:15.08,-9.59,0.75;g:14.03,-10.11,0.75;g:13.08,-9.56,0.75;g:14.98,-9.56,0.75;g:14.87,-11.35,0.75;g:13.92,-10.8,0.75;g:15.82,-10.8,0.75;g:16.23,-12.57,0.75;g:15.28,-12.02,0.75;g:17.18,-12.02,0.75;g:16.64,-11.67,0.75;g:15.69,-11.12,0.75;g:17.59,-11.12,0.75;g:17.34,-12.1,0.75;g:16.39,-11.55,0.75;g:18.05,-11.4,0.75;g:11.01,-10,0.75;g:10.06,-9.45,0.75;g:11.96,-9.45,0.75;g:10.3,-8.65,0.75;g:9.35,-8.1,0.75;g:11.25,-8.1,0.75;g:9.99,-8.35,0.75;g:9.04,-7.8,0.75;g:10.94,-7.8,0.75;g:9.5,-7.57,0.75;g:8.55,-7.02,0.75;g:10.45,-7.02,0.75;g:9.19,-7.72,0.75;g:8.24,-7.17,0.75;g:10.14,-7.17,0.75;g:8.83,-7.99,0.75;g:7.88,-7.44,0.75;g:9.78,-7.44,0.75;g:7.69,-7.35,0.75;g:6.74,-6.8,0.75;g:8.64,-6.8,0.75;g:6.96,-6.59,0.75;g:6.01,-6.04,0.75;g:7.91,-6.04,0.75;g:7.63,-6.34,0.75;g:6.68,-5.79,0.75;g:8.58,-5.79,0.75;g:8.12,-5.36,0.75;g:7.17,-4.81,0.75;g:9.07,-4.81,0.75;g:7.43,-5.35,0.75;g:6.48,-4.8,0.75;g:8.38,-4.8,0.75;g:6.05,-4.78,0.75;g:5.1,-4.23,0.75;g:7,-4.23,0.75;g:5.41,-3.54,0.75;g:4.46,-2.99,0.75;g:6.36,-2.99,0.75;g:5.98,-2.63,0.75;g:5.03,-2.08,0.75;g:6.93,-2.08,0.75;g:4.34,-2.01,0.75;g:3.39,-1.46,0.75;g:5.29,-1.46,0.75;g:3.14,-1.53,0.75;g:2.19,-0.98,0.75;g:4.09,-0.98,0.75;g:1.85,-0.78,0.75;g:0.9,-0.23,0.75;g:2.8,-0.23,0.75;g:1.54,0.2,0.75;g:0.59,0.75,0.75;g:2.49,0.75,0.75;g:1.45,0.62,0.75;g:0.5,1.17,0.75;g:2.4,1.17,0.75;g:3.7,0.26,0.75;g:2.75,0.81,0.75;g:4.65,0.81,0.75;g:4.87,0.36,0.75;g:3.92,0.91,0.75;g:5.82,0.91,0.75;g:5.73,0.33,0.75;g:4.78,0.88,0.75;g:5.73,0.56,0.75;g:4.78,1.11,0.75;g:5.62,0.94,0.75;g:4.67,1.49,0.75;g:7,-0.47,0.75;g:6.05,0.08,0.75;g:8.23,-1.8,0.75;g:7.28,-1.25,0.75;g:5.93,0.81,0.75;g:4.98,1.36,0.75;g:5.53,0.92,0.75;g:4.58,1.47,0.75;g:5.74,1.03,0.75;g:4.79,1.58,0.75;g:5.63,1.63,0.75;g:1.73,0.87,0.75;g:0.78,1.42,0.75;g:2.68,1.42,0.75;g:2.24,0.97,0.75;g:1.29,1.52,0.75;g:3.19,1.52,0.75;g:4.55,-3.07,0.75;g:3.6,-2.52,0.75;g:5.5,-2.52,0.75;g:4.19,-3.79,0.75;g:3.24,-3.24,0.75;g:5.14,-3.24,0.75;g:4.7,-5.23,0.75;g:3.75,-4.68,0.75;g:5.65,-4.68,0.75;g:5.06,-5.97,0.75;g:4.11,-5.42,0.75;g:6.01,-5.42,0.75;g:4.24,-5.07,0.75;g:3.29,-4.52,0.75;g:5.19,-4.52,0.75;g:3.43,-4.08,0.75;g:2.48,-3.53,0.75;g:4.38,-3.53,0.75;g:3.24,-4.2,0.75;g:2.29,-3.65,0.75;g:4.19,-3.65,0.75;g:3.03,-2.83,0.75;g:2.08,-2.28,0.75;g:3.98,-2.28,0.75;g:-1.9,-4.17,0.75;g:-2.85,-3.62,0.75;g:-0.91,-4.58,0.75;g:-1.86,-4.03,0.75;g:-4.08,-2.22,0.75;g:-8.23,-0.33,0.75;g:-9.18,0.22,0.75;g:-7.28,0.22,0.75;g:-7.7,0.35,0.75;g:-8.65,0.9,0.75;g:-6.75,0.9,0.75;g:-7.29,2.76,0.75;g:-8.24,3.31,0.75;g:-6.34,3.31,0.75;g:-6.14,3.98,0.75;g:-7.09,4.53,0.75;g:-5.19,4.53,0.75;g:-5.81,5.37,0.75;g:-6.76,5.92,0.75;g:-4.86,5.92,0.75;g:-6.16,6.31,0.75;g:-7.11,6.86,0.75;g:-5.21,6.86,0.75;g:-8.94,7.45,0.75;g:-9.89,8,0.75;g:-7.99,8,0.75;g:-8.42,4.96,0.75;g:-9.37,5.51,0.75;g:-7.47,5.51,0.75;g:-10.06,1.58,0.75;g:-11.01,2.13,0.75;g:-9.11,2.13,0.75;g:-10.96,-0.56,0.75;g:-11.91,-0.01,0.75;g:-10.01,-0.01,0.75;g:-13.53,-0.6,0.75;g:-14.48,-0.05,0.75;g:-12.58,-0.05,0.75;g:-14.11,-0.18,0.75;g:-15.06,0.37,0.75;g:-13.16,0.37,0.75;g:-15.57,-0.68,0.75;g:-16.52,-0.13,0.75;g:-14.62,-0.13,0.75;g:-16.88,-0.12,0.75;g:-17.83,0.43,0.75;g:-15.93,0.43,0.75;g:-18.64,1.94,0.75;g:-19.59,2.49,0.75;g:-17.69,2.49,0.75;g:-19.24,2.15,0.75;g:-20.19,2.7,0.75;g:-18.29,2.7,0.75;g:-19.32,4.25,0.75;g:-20.27,4.8,0.75;g:-18.37,4.8,0.75;g:-19.04,5.58,0.75;g:-19.99,6.13,0.75;g:-18.09,6.13,0.75;g:-17.69,3.84,0.75;g:-18.64,4.39,0.75;g:-16.74,4.39,0.75;g:-18.89,3.96,0.75;g:-19.84,4.51,0.75;g:-17.94,4.51,0.75;g:-19.67,5.05,0.75;g:-20.6,5.59,0.75;g:-18.72,5.6,0.75;g:-18.51,3.47,0.75;g:-19.46,4.02,0.75;g:-17.56,4.02,0.75;g:-18.85,3.73,0.75;g:-19.8,4.28,0.75;g:-17.9,4.28,0.75;g:-19.64,4.29,0.75;g:-20.59,4.84,0.75;g:-18.69,4.84,0.75;g:-19.22,5.48,0.75;g:-20.17,6.03,0.75;g:-18.27,6.03,0.75;g:-17.97,6.12,0.75;g:-18.92,6.67,0.75;g:-17.02,6.67,0.75;g:-17.17,7.16,0.75;g:-18.12,7.71,0.75;g:-16.22,7.71,0.75;g:-16.84,8.67,0.75;g:-17.79,9.22,0.75;g:-15.89,9.22,0.75;g:-16.76,9.53,0.75;g:-17.71,10.08,0.75;g:-15.81,10.08,0.75;g:-16.44,8.22,0.75;g:-17.39,8.77,0.75;g:-15.49,8.77,0.75;g:-15.2,5.43,0.75;g:-16.15,5.98,0.75;g:-14.25,5.98,0.75;g:-15.51,7.12,0.75;g:-16.46,7.67,0.75;g:-14.56,7.67,0.75;g:-16.71,10.26,0.75;g:-17.66,10.81,0.75;g:-15.76,10.81,0.75;g:-15.77,10.9,0.75;g:-16.72,11.45,0.75;g:-14.82,11.45,0.75;g:-15.53,12.27,0.75;g:-16.48,12.82,0.75;g:-14.58,12.82,0.75;g:-15.44,11.6,0.75;g:-16.39,12.15,0.75;g:-14.49,12.15,0.75;g:-16.59,12.17,0.75;g:-17.28,12.54,0.75;g:-15.64,12.72,0.75;g:-16.3,13.78,0.75;g:-16.42,13.65,0.75;g:-15.63,14.54,0.75;g:-15.62,14.55,0.75;g:-15.77,14.39,0.75;g:-14.92,15.27,0.75;g:-16.48,13.13,0.75;g:-16.79,13.18,0.75;g:-15.53,13.68,0.75;g:-16.68,11.47,0.75;g:-17.63,12.02,0.75;g:-15.73,12.02,0.75;g:-17.49,11.53,0.75;g:-17.86,11.7,0.75;g:-16.54,12.08,0.75;g:-17.85,11.71,0.75;g:-17.88,11.66,0.75;g:-16.98,12.31,0.75;g:-17.93,11.25,0.75;g:-18.1,11.32,0.75;g:-16.98,11.8,0.75;g:-17.72,10.73,0.75;g:-18.27,11.04,0.75;g:-16.77,11.28,0.75;g:-16.16,12.78,0.75;g:-16.84,13.12,0.75;g:-15.21,13.33,0.75;g:-14.86,11.44,0.75;g:-15.81,11.99,0.75;g:-13.91,11.99,0.75;g:-14.84,12.14,0.75;g:-15.79,12.69,0.75;g:-13.89,12.69,0.75;g:-14.2,10.01,0.75;g:-15.15,10.56,0.75;g:-13.25,10.56,0.75;g:-15.2,6.95,0.75;g:-16.15,7.5,0.75;g:-14.25,7.5,0.75;g:-14.89,7.4,0.75;g:-15.84,7.95,0.75;g:-13.94,7.95,0.75;g:-14.09,9.7,0.75;g:-15.04,10.25,0.75;g:-13.14,10.25,0.75;g:-11.36,9.45,0.75;g:-12.31,10,0.75;g:-10.41,10,0.75;g:-9.92,9.06,0.75;g:-10.87,9.61,0.75;g:-8.97,9.61,0.75;g:-8.72,6.68,0.75;g:-9.67,7.23,0.75;g:-7.77,7.23,0.75;g:-7.79,6.72,0.75;g:-8.74,7.27,0.75;g:-6.84,7.27,0.75;g:-8.26,8.22,0.75;g:-9.21,8.77,0.75;g:-7.31,8.77,0.75;g:-10.08,9.48,0.75;g:-11.03,10.03,0.75;g:-9.13,10.03,0.75;g:-10.15,11.34,0.75;g:-11.1,11.89,0.75;g:-9.2,11.89,0.75;g:-9.98,11.1,0.75;g:-10.93,11.65,0.75;g:-9.03,11.65,0.75;g:-9.52,9.09,0.75;g:-10.47,9.64,0.75;g:-8.57,9.64,0.75;g:-7.66,7.86,0.75;g:-8.61,8.41,0.75;g:-6.71,8.41,0.75;g:-6.89,10.21,0.75;g:-7.84,10.76,0.75;g:-5.94,10.76,0.75;g:-6.43,8.02,0.75;g:-7.38,8.57,0.75;g:-5.48,8.57,0.75;g:-5.58,7.39,0.75;g:-6.53,7.94,0.75;g:-4.63,7.94,0.75;g:-5.16,6.03,0.75;g:-6.11,6.58,0.75;g:-4.21,6.58,0.75;g:-5.82,6.78,0.75;g:-6.77,7.33,0.75;g:-4.87,7.33,0.75;g:-5.55,6.15,0.75;g:-6.5,6.7,0.75;g:-4.6,6.7,0.75;g:-3.57,7.05,0.75;g:-4.52,7.6,0.75;g:-2.98,5.13,0.75;g:-3.93,5.68,0.75;g:-3.44,6.87,0.75;g:-4.39,7.42,0.75;g:-5.37,7.51,0.75;g:-6.32,8.06,0.75;g:-4.42,8.06,0.75;g:-6.26,7.65,0.75;g:-7.21,8.2,0.75;g:-5.31,8.2,0.75;g:-5.29,7.98,0.75;g:-6.24,8.53,0.75;g:-4.34,8.53,0.75;g:-4.61,8.35,0.75;g:-5.56,8.9,0.75;g:-3.8,7.16,0.75;g:-4.75,7.71,0.75;g:-3.72,6.14,0.75;g:-4.67,6.69,0.75;g:-5.81,9.87,0.75;g:-6.76,10.42,0.75;g:-5.71,9.77,0.75;g:-6.66,10.32,0.75;g:-6.64,10.3,0.75;g:-7.59,10.85,0.75;g:-5.69,10.85,0.75;g:-6.8,10.58,0.75;g:-7.75,11.13,0.75;g:-5.85,11.13,0.75;g:-7.26,11.2,0.75;g:-8.21,11.75,0.75;g:-6.31,11.75,0.75;g:-7.77,11.14,0.75;g:-8.72,11.69,0.75;g:-6.82,11.69,0.75;g:-2.6,13.42,0.75;g:-3.55,13.97,0.75;g:-1.65,13.97,0.75;g:-2.41,14.65,0.75;g:-3.36,15.2,0.75;g:-1.46,15.2,0.75;g:-2.25,14.99,0.75;g:-3.2,15.54,0.75;g:-1.3,15.54,0.75;g:-1.75,15.15,0.75;g:-2.7,15.7,0.75;g:-0.8,15.7,0.75;g:-2.57,16.31,0.75;g:-3.52,16.86,0.75;g:-1.62,16.86,0.75;g:-2.76,16.86,0.75;g:-3.71,17.41,0.75;g:-1.81,17.41,0.75;g:-3.27,16.13,0.75;g:-4.22,16.68,0.75;g:-2.32,16.68,0.75;g:-3.87,15.19,0.75;g:-4.82,15.74,0.75;g:-2.92,15.74,0.75;g:-4.17,15.54,0.75;g:-5.12,16.09,0.75;g:-3.22,16.09,0.75;g:-3.46,18.01,0.75;g:-4.41,18.56,0.75;g:-2.51,18.56,0.75;g:-3.36,17.54,0.75;g:-4.31,18.09,0.75;g:-2.41,18.09,0.75;g:-4.26,18.31,0.75;g:-5.21,18.86,0.75;g:-3.31,18.86,0.75;g:-4.95,18.36,0.75;g:-5.9,18.91,0.75;g:-4,18.91,0.75;g:-5.02,18.58,0.75;g:-5.97,19.13,0.75;g:-4.07,19.13,0.75;g:-5.1,18.48,0.75;g:-6.05,19.03,0.75;g:-4.15,19.03,0.75;g:-5.5,18.62,0.75;g:-6.45,19.17,0.75;g:-4.55,19.17,0.75;g:-6.16,17.52,0.75;g:-7.11,18.07,0.75;g:-5.21,18.07,0.75;g:-7.13,17.78,0.75;g:-8.08,18.33,0.75;g:-6.18,18.33,0.75;g:-8.42,16.66,0.75;g:-9.37,17.21,0.75;g:-7.47,17.21,0.75;g:-8.68,16.34,0.75;g:-9.63,16.89,0.75;g:-7.73,16.89,0.75;g:-9.36,16.16,0.75;g:-10.31,16.71,0.75;g:-8.41,16.71,0.75;g:-8.26,17.13,0.75;g:-9.21,17.68,0.75;g:-7.31,17.68,0.75;g:-8.73,17.05,0.75;g:-9.68,17.6,0.75;g:-7.78,17.6,0.75;g:-4.42,19.63,0.75;g:-5.37,20.18,0.75;g:-3.47,20.18,0.75;g:-5.05,19.78,0.75;g:-6,20.33,0.75;g:-4.1,20.33,0.75;g:-5.58,20.08,0.75;g:-6.44,20.36,0.75;g:-4.63,20.63,0.75;g:-5.35,20.67,0.75;g:-6.07,20.47,0.75;g:-4.34,20.9,0.75;g:-4.6,20.85,0.75;g:-5.35,20.67,0.75;g:-3.59,21.05,0.75;g:-3.57,21.05,0.75;g:-4.36,20.9,0.75;g:-2.57,21.19,0.75;g:-3.46,21.07,0.75;g:-4.26,20.92,0.75;g:-2.48,21.21,0.75;g:-6,20.19,0.75;g:-6.78,20.24,0.75;g:-5.05,20.74,0.75;g:-6.84,19.57,0.75;g:-7.7,19.91,0.75;g:-5.89,20.12,0.75;g:-7.82,19.01,0.75;g:-8.73,19.48,0.75;g:-6.87,19.56,0.75;g:-8.66,18.49,0.75;g:-9.61,19.04,0.75;g:-7.71,19.04,0.75;g:-9.12,17.86,0.75;g:-10.07,18.41,0.75;g:-8.17,18.41,0.75;g:-10.02,16.89,0.75;g:-10.97,17.44,0.75;g:-9.07,17.44,0.75;g:-9.76,15.73,0.75;g:-10.71,16.28,0.75;g:-8.81,16.28,0.75;g:-8.68,17.08,0.75;g:-9.63,17.63,0.75;g:-7.73,17.63,0.75;g:-8.34,18.8,0.75;g:-9.24,19.25,0.75;g:-7.39,19.35,0.75;g:-9.34,17.78,0.75;g:-10.29,18.33,0.75;g:-8.39,18.33,0.75;g:-9.05,17.57,0.75;g:-10,18.12,0.75;g:-8.1,18.12,0.75;g:-9.94,16.77,0.75;g:-10.89,17.32,0.75;g:-8.99,17.32,0.75;g:-10.8,16.67,0.75;g:-11.75,17.22,0.75;g:-9.85,17.22,0.75;g:-11.53,16.14,0.75;g:-12.48,16.69,0.75;g:-10.58,16.69,0.75;g:-12.04,17.08,0.75;g:-12.67,17.19,0.75;g:-11.09,17.63,0.75;g:-12.1,17.33,0.75;g:-12.59,17.24,0.75;g:-11.15,17.88,0.75;g:-11.15,17.99,0.75;g:-11.67,17.88,0.75;g:-10.2,18.54,0.75;g:-11.09,15.79,0.75;g:-12.04,16.34,0.75;g:-10.14,16.34,0.75;g:-11.03,15.16,0.75;g:-11.98,15.71,0.75;g:-10.08,15.71,0.75;g:-10.66,15.33,0.75;g:-11.61,15.88,0.75;g:-9.71,15.88,0.75;g:4.27,18.44,0.75;g:3.32,18.99,0.75;g:5.22,18.99,0.75;g:2.83,18.22,0.75;g:1.88,18.77,0.75;g:3.78,18.77,0.75;g:2.8,19.67,0.75;g:1.85,20.22,0.75;g:3.75,20.22,0.75;g:3.99,19.62,0.75;g:3.04,20.17,0.75;g:4.94,20.17,0.75;g:1.92,19.92,0.75;g:0.97,20.47,0.75;g:2.87,20.47,0.75;g:3.02,20.19,0.75;g:2.07,20.74,0.75;g:3.97,20.74,0.75;g:2.2,18.49,0.75;g:1.25,19.04,0.75;g:3.15,19.04,0.75;g:1.51,18.86,0.75;g:0.56,19.41,0.75;g:2.46,19.41,0.75;g:3.47,16.93,0.75;g:2.52,17.48,0.75;g:4.42,17.48,0.75;g:3.33,16.1,0.75;g:2.38,16.65,0.75;g:4.28,16.65,0.75;g:3.16,15.66,0.75;g:2.21,16.21,0.75;g:4.11,16.21,0.75;g:4.11,19.08,0.75;g:3.16,19.63,0.75;g:5.06,19.63,0.75;g:6.78,17.75,0.75;g:5.83,18.3,0.75;g:7.73,18.3,0.75;g:6.63,17.14,0.75;g:5.68,17.69,0.75;g:7.58,17.69,0.75;g:6.23,17.29,0.75;g:5.28,17.84,0.75;g:7.18,17.84,0.75;g:6.57,19.16,0.75;g:5.62,19.71,0.75;g:7.52,19.71,0.75;g:6.84,19.92,0.75;g:5.89,20.47,0.75;g:7.59,19.96,0.75;g:7.67,18.96,0.75;g:6.72,19.51,0.75;g:8.62,19.51,0.75;g:8.24,18.17,0.75;g:7.29,18.72,0.75;g:9.19,18.72,0.75;g:8.83,17.14,0.75;g:7.88,17.69,0.75;g:9.78,17.69,0.75;g:8.72,16.36,0.75;g:7.77,16.91,0.75;g:9.67,16.91,0.75;g:9.38,19.11,0.75;g:8.41,19.62,0.75;g:9.93,18.9,0.75;g:10.36,17.6,0.75;g:9.41,18.15,0.75;g:11.29,18.12,0.75;g:10,16.21,0.75;g:9.05,16.76,0.75;g:10.95,16.76,0.75;g:8.56,15.63,0.75;g:7.61,16.18,0.75;g:9.51,16.18,0.75;g:7.62,15.17,0.75;g:6.67,15.72,0.75;g:8.57,15.72,0.75;g:6.22,15.34,0.75;g:5.27,15.89,0.75;g:7.17,15.89,0.75;g:4.92,14.73,0.75;g:3.97,15.28,0.75;g:5.87,15.28,0.75;g:4.55,15.54,0.75;g:3.6,16.09,0.75;g:5.5,16.09,0.75;g:5.4,15.33,0.75;g:4.45,15.88,0.75;g:6.35,15.88,0.75;g:4.97,15.92,0.75;g:4.02,16.47,0.75;g:5.92,16.47,0.75;g:3.78,16.21,0.75;g:2.83,16.76,0.75;g:4.73,16.76,0.75;g:3.88,18.02,0.75;g:2.93,18.57,0.75;g:4.83,18.57,0.75;g:3.84,17.23,0.75;g:2.89,17.78,0.75;g:4.79,17.78,0.75;g:10.34,16.63,0.75;g:9.39,17.18,0.75;g:11.29,17.18,0.75;g:11.02,13,0.75;g:10.07,13.55,0.75;g:11.97,13.55,0.75;g:13.19,13.17,0.75;g:12.24,13.72,0.75;g:14.14,13.72,0.75;g:14.08,12.98,0.75;g:13.13,13.53,0.75;g:15.03,13.53,0.75;g:14.23,12.86,0.75;g:13.28,13.41,0.75;g:15.18,13.41,0.75;g:13.55,14.35,0.75;g:12.6,14.9,0.75;g:14.5,14.9,0.75;g:13.6,15.16,0.75;g:12.65,15.71,0.75;g:14.51,15.66,0.75;g:12.59,16.28,0.75;g:11.64,16.83,0.75;g:13.38,16.63,0.75;g:11.78,16.39,0.75;g:10.83,16.94,0.75;g:12.73,16.94,0.75;g:11.16,17.53,0.75;g:10.21,18.08,0.75;g:11.88,17.74,0.75;g:12.19,16.66,0.75;g:11.24,17.21,0.75;g:12.96,16.97,0.75;g:12.04,14.28,0.75;g:11.09,14.83,0.75;g:12.99,14.83,0.75;g:10.76,15.4,0.75;g:9.81,15.95,0.75;g:11.71,15.95,0.75;g:13.89,15.3,0.75;g:12.94,15.85,0.75;g:14.59,15.59,0.75;g:14.09,15.47,0.75;g:13.14,16.02,0.75;g:14.62,15.56,0.75;g:14.65,14.12,0.75;g:13.7,14.67,0.75;g:15.56,14.62,0.75;g:15.08,13.06,0.75;g:14.13,13.61,0.75;g:16.03,13.61,0.75;g:14.64,13.33,0.75;g:13.69,13.88,0.75;g:15.59,13.88,0.75;g:14.69,12.92,0.75;g:13.74,13.47,0.75;g:15.64,13.47,0.75;g:15.12,11.54,0.75;g:14.17,12.09,0.75;g:16.07,12.09,0.75;g:15.98,10.25,0.75;g:15.03,10.8,0.75;g:16.93,10.8,0.75;g:17.04,9.39,0.75;g:16.09,9.94,0.75;g:17.99,9.94,0.75;g:17.49,9.62,0.75;g:16.54,10.17,0.75;g:18.44,10.17,0.75;g:15.69,12.54,0.75;g:14.74,13.09,0.75;g:16.64,13.09,0.75;g:5.63,12,0.75;g:4.68,12.55,0.75;g:6.58,12.55,0.75;g:17.61,9.41,0.75;g:16.66,9.96,0.75;g:18.56,9.96,0.75;g:15.64,10.7,0.75;g:14.69,11.25,0.75;g:16.59,11.25,0.75;g:17.22,8.16,0.75;g:16.27,8.71,0.75;g:18.17,8.71,0.75;g:14.48,9,0.75;g:13.53,9.55,0.75;g:15.43,9.55,0.75;g:14.22,8.74,0.75;g:13.27,9.29,0.75;g:15.17,9.29,0.75;g:15.1,8.61,0.75;g:14.15,9.16,0.75;g:16.05,9.16,0.75;g:16.12,9.22,0.75;g:15.17,9.77,0.75;g:17.07,9.77,0.75;g:15.73,9.81,0.75;g:14.78,10.36,0.75;g:16.68,10.36,0.75;g:13.11,11.06,0.75;g:12.16,11.61,0.75;g:14.06,11.61,0.75;g:10.86,10.43,0.75;g:9.91,10.98,0.75;g:11.81,10.98,0.75;g:10.06,10.1,0.75;g:9.11,10.65,0.75;g:11.01,10.65,0.75;g:9.74,9.93,0.75;g:8.79,10.48,0.75;g:10.69,10.48,0.75;g:9.08,10.62,0.75;g:8.13,11.17,0.75;g:10.03,11.17,0.75;g:8.95,10.78,0.75;g:8,11.33,0.75;g:9.9,11.33,0.75;g:6.29,11,0.75;g:5.34,11.55,0.75;g:7.24,11.55,0.75;g:4.56,11.28,0.75;g:3.61,11.83,0.75;g:5.51,11.83,0.75;g:5.09,11.1,0.75;g:4.14,11.65,0.75;g:6.04,11.65,0.75;g:3.56,12.35,0.75;g:2.61,12.9,0.75;g:4.51,12.9,0.75;g:3.68,11.04,0.75;g:2.73,11.59,0.75;g:4.63,11.59,0.75;g:3.33,9.64,0.75;g:2.38,10.19,0.75;g:4.28,10.19,0.75;g:2.8,9.25,0.75;g:1.85,9.8,0.75;g:3.75,9.8,0.75;g:4.33,9.27,0.75;g:3.38,9.82,0.75;g:5.28,9.82,0.75;g:4.25,8.04,0.75;g:3.3,8.59,0.75;g:5.2,8.59,0.75;g:3.55,7.44,0.75;g:2.6,7.99,0.75;g:4.5,7.99,0.75;g:2.48,7.62,0.75;g:1.53,8.17,0.75;g:3.43,8.17,0.75;g:2.02,8.2,0.75;g:1.07,8.75,0.75;g:2.97,8.75,0.75;g:1.85,8.78,0.75;g:0.9,9.33,0.75;g:2.8,9.33,0.75;g:1.37,8.69,0.75;g:0.42,9.24,0.75;g:2.32,9.24,0.75;g:1.65,7.81,0.75;g:0.7,8.36,0.75;g:2.6,8.36,0.75;g:1.99,6.31,0.75;g:1.04,6.86,0.75;g:2.94,6.86,0.75;g:1.99,6.64,0.75;g:1.04,7.19,0.75;g:2.94,7.19,0.75;g:1.36,5.66,0.75;g:0.41,6.21,0.75;g:2.31,6.21,0.75;g:4.36,7.48,0.75;g:3.41,8.03,0.75;g:5.31,8.03,0.75;g:5.91,9.03,0.75;g:4.96,9.58,0.75;g:6.86,9.58,0.75;g:7.93,10.03,0.75;g:6.98,10.58,0.75;g:8.88,10.58,0.75;g:10.29,9.66,0.75;g:9.34,10.21,0.75;g:11.24,10.21,0.75;g:11.56,8.25,0.75;g:10.61,8.8,0.75;g:12.51,8.8,0.75;g:11.07,6.75,0.75;g:10.12,7.3,0.75;g:12.02,7.3,0.75;g:10.58,6.57,0.75;g:9.63,7.12,0.75;g:11.53,7.12,0.75;g:10.09,8.2,0.75;g:9.14,8.75,0.75;g:11.04,8.75,0.75;g:9.85,7.38,0.75;g:8.9,7.93,0.75;g:10.8,7.93,0.75;g:8.91,6.38,0.75;g:7.96,6.93,0.75;g:9.86,6.93,0.75;g:8.38,6.61,0.75;g:7.43,7.16,0.75;g:9.33,7.16,0.75;g:16.32,8.32,0.75;g:15.37,8.87,0.75;g:17.27,8.87,0.75;g:16.55,6.23,0.75;g:15.6,6.78,0.75;g:17.5,6.78,0.75;g:16.53,4.24,0.75;g:15.58,4.79,0.75;g:17.48,4.79,0.75;g:15.88,3.81,0.75;g:14.93,4.36,0.75;g:16.83,4.36,0.75;g:15.13,5.34,0.75;g:14.18,5.89,0.75;g:16.08,5.89,0.75;g:14.63,6.1,0.75;g:13.68,6.65,0.75;g:15.58,6.65,0.75;g:13.93,6.51,0.75;g:12.98,7.06,0.75;g:14.88,7.06,0.75;g:15.02,6.95,0.75;g:14.07,7.5,0.75;g:15.97,7.5,0.75;g:17.86,4.8,0.75;g:16.91,5.35,0.75;g:18.81,5.35,0.75;g:13.43,4.85,0.75;g:12.48,5.4,0.75;g:14.38,5.4,0.75;g:14.02,3.73,0.75;g:13.07,4.28,0.75;g:14.97,4.28,0.75;g:13.84,3.91,0.75;g:12.89,4.46,0.75;g:14.79,4.46,0.75;g:13.88,4.59,0.75;g:12.93,5.14,0.75;g:14.83,5.14,0.75;g:13.63,5.48,0.75;g:12.68,6.03,0.75;g:14.58,6.03,0.75;g:14.49,4.56,0.75;g:13.54,5.11,0.75;g:15.44,5.11,0.75;g:19.61,3.44,0.75;g:18.66,3.99,0.75;g:20.56,3.99,0.75;g:20.47,2.83,0.75;g:19.52,3.38,0.75;g:21.09,3.33,0.75;g:20.65,2.93,0.75;g:19.7,3.48,0.75;g:21.08,3.39,0.75;g:20.97,3.08,0.75;g:20.02,3.63,0.75;g:21.06,3.49,0.75;g:21.04,2.65,0.75;g:20.09,3.2,0.75;g:21.13,3.07,0.75;g:20.75,0.84,0.75;g:19.8,1.39,0.75;g:21.31,1.36,0.75;g:20.1,0.17,0.75;g:19.15,0.72,0.75;g:21.05,0.72,0.75;g:20.29,0.2,0.75;g:19.34,0.75,0.75;g:21.24,0.75,0.75;g:20.28,0.82,0.75;g:19.33,1.37,0.75;g:21.23,1.37,0.75;g:21.3,-0.01,0.75;g:20.35,0.54,0.75;g:21.34,0.51,0.75;g:21.32,-1.05,0.75;g:20.53,-0.51,0.75;g:21.34,-0.49,0.75;g:21.29,-1.63,0.75;g:20.63,-1.1,0.75;g:21.32,-1.04,0.75;g:21.26,-1.91,0.75;g:20.47,-1.38,0.75;g:21.31,-1.31,0.75;g:21.15,-1.39,0.75;g:20.2,-0.84,0.75;g:21.33,-0.81,0.75;g:20.57,0.48,0.75;g:19.62,1.03,0.75;g:21.33,1.02,0.75;g:18.79,2.01,0.75;g:17.84,2.56,0.75;g:19.74,2.56,0.75;g:17.92,1.81,0.75;g:16.97,2.36,0.75;g:18.87,2.36,0.75;g:18.07,0.95,0.75;g:17.12,1.5,0.75;g:19.02,1.5,0.75;g:18.72,0.79,0.75;g:17.77,1.34,0.75;g:19.67,1.34,0.75;g:19.09,2.19,0.75;g:18.14,2.74,0.75;g:20.04,2.74,0.75;g:19.07,2.88,0.75;g:18.12,3.43,0.75;g:20.02,3.43,0.75;g:19.21,1.95,0.75;g:18.26,2.5,0.75;g:20.16,2.5,0.75;g:18.5,1.44,0.75;g:17.55,1.99,0.75;g:19.45,1.99,0.75;g:17.94,1.51,0.75;g:16.99,2.06,0.75;g:18.89,2.06,0.75;g:17.73,1.89,0.75;g:16.78,2.44,0.75;g:18.68,2.44,0.75;g:17.63,1.79,0.75;g:16.68,2.34,0.75;g:18.58,2.34,0.75;g:17.13,1.47,0.75;g:16.18,2.02,0.75;g:18.08,2.02,0.75;g:16.73,1.4,0.75;g:15.78,1.95,0.75;g:17.68,1.95,0.75;g:16.46,1.66,0.75;g:15.51,2.21,0.75;g:17.41,2.21,0.75;g:15.79,2.46,0.75;g:14.84,3.01,0.75;g:16.74,3.01,0.75;g:15.88,2.66,0.75;g:14.93,3.21,0.75;g:16.83,3.21,0.75;g:16.44,2.58,0.75;g:15.49,3.13,0.75;g:17.39,3.13,0.75;g:17.46,1.51,0.75;g:16.51,2.06,0.75;g:18.41,2.06,0.75;g:16.87,0.33,0.75;g:15.92,0.88,0.75;g:17.82,0.88,0.75;g:14.11,0.69,0.75;g:13.16,1.24,0.75;g:15.06,1.24,0.75;g:13.49,1.86,0.75;g:12.54,2.41,0.75;g:14.44,2.41,0.75;g:13.71,0,0.75;g:12.76,0.55,0.75;g:14.66,0.55,0.75;g:14.65,-2.19,0.75;g:13.7,-1.64,0.75;g:15.6,-1.64,0.75;g:14.77,-2.16,0.75;g:13.82,-1.61,0.75;g:15.72,-1.61,0.75;g:14.31,-2.96,0.75;g:13.36,-2.41,0.75;g:15.26,-2.41,0.75;g:16.47,-2.69,0.75;g:15.52,-2.14,0.75;g:17.42,-2.14,0.75;g:16.27,-1.29,0.75;g:15.32,-0.74,0.75;g:17.22,-0.74,0.75;g:13.55,-2.57,0.75;g:12.6,-2.02,0.75;g:14.5,-2.02,0.75;g:13.39,0.05,0.75;g:12.44,0.6,0.75;g:14.34,0.6,0.75;g:13.31,-0.13,0.75;g:12.36,0.42,0.75;g:14.26,0.42,0.75;g:13.78,-0.95,0.75;g:12.83,-0.4,0.75;g:14.73,-0.4,0.75;g:13.19,-0.29,0.75;g:12.24,0.26,0.75;g:14.14,0.26,0.75;g:12.61,0.28,0.75;g:11.66,0.83,0.75;g:13.56,0.83,0.75;g:12.04,1.45,0.75;g:11.09,2,0.75;g:12.99,2,0.75;g:11.99,1.5,0.75;g:11.04,2.05,0.75;g:12.94,2.05,0.75;g:17.18,0,0.75;g:16.23,0.55,0.75;g:18.13,0.55,0.75;g:16.65,-0.2,0.75;g:15.7,0.35,0.75;g:17.6,0.35,0.75;g:15.77,-1.07,0.75;g:14.82,-0.52,0.75;g:16.72,-0.52,0.75;g:15.8,-2.44,0.75;g:14.85,-1.89,0.75;g:16.75,-1.89,0.75;g:15.79,-2.76,0.75;g:14.84,-2.21,0.75;g:16.74,-2.21,0.75;g:14.22,-3.66,0.75;g:13.27,-3.11,0.75;g:15.17,-3.11,0.75;g:14.4,-4.48,0.75;g:13.45,-3.93,0.75;g:15.35,-3.93,0.75;g:14.11,-5,0.75;g:13.16,-4.45,0.75;g:15.06,-4.45,0.75;g:19.14,-2.73,0.75;g:18.19,-2.18,0.75;g:20.09,-2.18,0.75;g:19.93,-3.07,0.75;g:18.98,-2.52,0.75;g:20.88,-2.52,0.75;g:19.61,-2.53,0.75;g:18.66,-1.98,0.75;g:20.56,-1.98,0.75;g:19.14,-0.88,0.75;g:18.19,-0.33,0.75;g:20.09,-0.33,0.75;g:19.61,-0.93,0.75;g:18.66,-0.38,0.75;g:20.56,-0.38,0.75;g:21.12,-3.1,0.75;g:20.62,-2.61,0.75;g:21.21,-2.46,0.75;g:19.93,-3.28,0.75;g:18.98,-2.73,0.75;g:20.88,-2.73,0.75;g:17.71,-2.73,0.75;g:16.76,-2.18,0.75;g:18.66,-2.18,0.75;g:21,-3.85,0.75;g:20.12,-3.31,0.75;g:21.11,-3.17,0.75;g:19.19,-3.64,0.75;g:18.24,-3.09,0.75;g:20.14,-3.09,0.75;g:19.15,-4.24,0.75;g:18.2,-3.69,0.75;g:20.1,-3.69,0.75;g:20.19,-2.85,0.75;g:19.24,-2.3,0.75;g:21.14,-2.3,0.75;g:19.83,-3.46,0.75;g:18.88,-2.91,0.75;g:20.78,-2.91,0.75;g:19.67,-5.6,0.75;g:18.72,-5.05,0.75;g:20.62,-5.05,0.75;g:18.53,-4.95,0.75;g:17.58,-4.4,0.75;g:19.48,-4.4,0.75;g:19.23,-5.51,0.75;g:18.28,-4.96,0.75;g:20.18,-4.96,0.75;g:19.02,-5.91,0.75;g:18.07,-5.36,0.75;g:19.97,-5.36,0.75;g:19.46,-6.54,0.75;g:18.51,-5.99,0.75;g:20.41,-5.99,0.75;g:20.09,-6.53,0.75;g:19.02,-6.94,0.75;g:16.68,-5.92,0.75;g:15.73,-5.37,0.75;g:17.63,-5.37,0.75;g:17.16,-5.71,0.75;g:16.21,-5.16,0.75;g:18.11,-5.16,0.75;g:15.8,-12,0.75;g:14.85,-11.45,0.75;g:16.75,-11.45,0.75;g:15.73,-11.03,0.75;g:14.78,-10.48,0.75;g:16.68,-10.48,0.75;g:14.46,-12.02,0.75;g:13.51,-11.47,0.75;g:15.41,-11.47,0.75;g:12.79,-10.72,0.75;g:11.84,-10.17,0.75;g:13.74,-10.17,0.75;g:11.18,-10.66,0.75;g:10.23,-10.11,0.75;g:12.13,-10.11,0.75;g:9.58,-9.41,0.75;g:8.63,-8.86,0.75;g:10.53,-8.86,0.75;g:8.43,-8.18,0.75;g:7.48,-7.63,0.75;g:9.38,-7.63,0.75;g:7.28,-7.25,0.75;g:6.33,-6.7,0.75;g:8.23,-6.7,0.75;g:7.17,-7.76,0.75;g:6.22,-7.21,0.75;g:8.12,-7.21,0.75;g:7.74,-8.28,0.75;g:6.79,-7.73,0.75;g:8.69,-7.73,0.75;g:7.3,-4.53,0.75;g:6.35,-3.98,0.75;g:8.25,-3.98,0.75;g:7.59,-3.67,0.75;g:6.64,-3.12,0.75;g:8.54,-3.12,0.75;g:6.72,-2.18,0.75;g:5.77,-1.63,0.75;g:7.67,-1.63,0.75;g:6.2,-2.21,0.75;g:5.25,-1.66,0.75;g:7.15,-1.66,0.75;g:5.27,-1.17,0.75;g:4.32,-0.62,0.75;g:6.22,-0.62,0.75;g:4.43,-0.5,0.75;g:3.48,0.05,0.75;g:5.38,0.05,0.75;g:4.42,-1.98,0.75;g:3.47,-1.43,0.75;g:5.37,-1.43,0.75;g:3.17,-1.36,0.75;g:2.22,-0.81,0.75;g:4.12,-0.81,0.75;g:7.13,-17.06,0.75;g:6.18,-16.51,0.75;g:8.08,-16.51,0.75;p:-6.63,-3.1,1.5;p:-7.58,-2.55,1.5;p:-5.68,-2.55,1.5;p:-7.16,-2.06,1.5;p:-8.11,-1.51,1.5;p:-6.21,-1.51,1.5;p:-7.22,-0.9,1.5;p:-8.17,-0.35,1.5;p:-6.27,-0.35,1.5;p:-5.36,-1.83,1.5;p:-6.31,-1.28,1.5;p:-4.41,-1.28,1.5;p:-6.46,-3.52,0.75;p:-7.41,-2.97,0.75;p:-5.51,-2.97,0.75;p:-6.51,-4.15,0.75;p:-7.46,-3.6,0.75;p:-5.56,-3.6,0.75;p:-6.66,-4.43,0.75;p:-7.61,-3.88,0.75;p:-5.71,-3.88,0.75;p:-4.83,-3.73,0.75;p:-5.78,-3.18,0.75;p:-3.88,-3.18,0.75;p:-4.76,-3.47,0.75;p:-5.71,-2.92,0.75;p:-3.81,-2.92,0.75;p:-4.6,-3.27,0.75;p:-5.55,-2.72,0.75;p:-3.65,-2.72,0.75;p:-4.8,-3.84,0.75;p:-5.75,-3.29,0.75;p:-3.85,-3.29,0.75;p:-5.04,-4.2,0.75;p:-5.99,-3.65,0.75;p:-4.09,-3.65,0.75;p:-4.03,-3.18,0.75;p:-4.98,-2.63,0.75;p:-3.08,-2.63,0.75;p:-7.14,0.48,0.75;p:-8.09,1.03,0.75;p:-6.19,1.03,0.75;p:-7.08,-0.11,0.75;p:-8.03,0.44,0.75;p:-6.13,0.44,0.75;p:-8.63,0.08,0.75;p:-9.58,0.63,0.75;p:-7.68,0.63,0.75;p:-5.49,-1.09;p:-6.44,-0.54;p:-4.54,-0.54;p:-8.64,-2.66,0.75;p:-9.59,-2.11,0.75;p:-7.69,-2.11,0.75;p:-8.71,-1.54,0.75;p:-9.66,-0.99,0.75;p:-7.76,-0.99,0.75;p:-8.97,-0.59,0.75;p:-9.92,-0.04,0.75;p:-8.02,-0.04,0.75;p:-9.45,0.18,0.75;p:-10.4,0.73,0.75;p:-8.5,0.73,0.75;p:-9.03,-13.82,0.75;p:-9.98,-13.27,0.75;p:-8.08,-13.27,0.75;p:-8.59,-13.29,0.75;p:-9.54,-12.74,0.75;p:-7.64,-12.74,0.75;b:14.03,-3.38,0.75;b:13.08,-2.83,0.75;b:14.98,-2.83,0.75;b:20.05,-2.48,0.75;b:19.1,-1.93,0.75;b:21,-1.93,0.75;b:15.28,-0.51,0.75;b:14.33,0.04,0.75;b:16.23,0.04,0.75","northLake":"L:-15.02,-2.16,1.5;L:-12.64,-2.76,1.5;L:-10.09,-2.41,1.5;L:-16.68,-0.05,1.5;L:11.75,-1.77,1.5;L:14.55,-2.57,1.5;L:17.11,-2.67,1.5;b:11.31,-1.81,1.5;b:10.36,-1.26,1.5;b:12.26,-1.26,1.5;b:14.55,-1.94,1.5;b:13.6,-1.39,1.5;b:15.5,-1.39,1.5;b:16.73,-1.5,1.5;b:15.78,-0.95,1.5;b:17.68,-0.95,1.5;b:9.31,-1.8,1.5;b:8.36,-1.25,1.5;b:10.26,-1.25,1.5;g:12.56,-2.62,1.5;g:11.61,-2.07,1.5;g:13.51,-2.07,1.5;g:13.11,-2.23,1.5;g:12.16,-1.68,1.5;g:14.06,-1.68,1.5;g:12.69,-1.47,1.5;g:11.74,-0.92,1.5;g:13.64,-0.92,1.5;g:13.73,-1.35,1.5;g:12.78,-0.8,1.5;g:14.68,-0.8,1.5;g:16.72,-1.53,1.5;g:15.77,-0.98,1.5;g:17.67,-0.98,1.5;g:11.72,-1.78,1.5;g:10.77,-1.23,1.5;g:12.67,-1.23,1.5;g:10.37,-1.44,1.5;g:9.42,-0.89,1.5;g:11.32,-0.89,1.5;g:9.62,-0.74,1.5;g:8.67,-0.19,1.5;g:10.57,-0.19,1.5;g:9.35,-0.88,1.5;g:8.4,-0.33,1.5;g:10.3,-0.33,1.5;g:14.67,-0.88,1.5;g:13.72,-0.33,1.5;g:15.62,-0.33,1.5;g:16.38,-1.17,1.5;g:15.43,-0.62,1.5;g:17.33,-0.62,1.5;t:12.71,-2.4,1.5;t:16.68,-2.46,1.5;t:10.91,-2.31,1.5;t:-12.02,-1.63,1.5;t:-14.25,-2.09,1.5;t:-16.39,-0.34,1.5;t:-9.98,-2,1.5;g:-12.44,-1.36,1.25;g:-13.39,-0.81,1.25;g:-11.49,-0.81,1.25;g:-12.55,-1.85,1.25;g:-13.5,-1.3,1.25;g:-11.6,-1.3,1.25;g:-14.46,-0.29,1.25;g:-15.41,0.26,1.25;g:-13.51,0.26,1.25;g:-15.72,-0.17,1.25;g:-16.67,0.38,1.25;g:-14.77,0.38,1.25;g:-16.2,-0.05,1.25;g:-17.15,0.5,1.25;g:-15.25,0.5,1.25;g:-16.28,-0.02,1.25;g:-17.23,0.53,1.25;g:-15.33,0.53,1.25;g:-16.23,0.54,1.25;g:-17.18,1.09,1.25;g:-15.28,1.09,1.25;g:-15.44,-1.92,1.25;g:-16.39,-1.37,1.25;g:-14.49,-1.37,1.25;g:-10.62,-1.6,1.25;g:-11.57,-1.05,1.25;g:-9.67,-1.05,1.25;g:-9.85,-1.4,1.25;g:-10.8,-0.85,1.25;g:-8.9,-0.85,1.25;g:-9.46,-0.48,1.25;g:-10.41,0.07,1.25;g:-8.51,0.07,1.25;g:-8.8,-1.53,1.25;g:-9.75,-0.98,1.25;g:-7.85,-0.98,1.25;g:-10.93,1.86,0.75;g:-11.88,2.41,0.75;g:-9.98,2.41,0.75;g:-11.63,2.17,0.75;g:-12.58,2.72,0.75;g:-10.68,2.72,0.75;g:-13.14,3.27,0.75;g:-14.09,3.82,0.75;g:-12.19,3.82,0.75;g:-14.27,2.96,0.75;g:-15.22,3.51,0.75;g:-13.32,3.51,0.75;g:-13.18,1.1,0.75;g:-14.13,1.65,0.75;g:-12.23,1.65,0.75;g:-14.62,2.45,0.75;g:-15.57,3,0.75;g:-13.67,3,0.75;g:-15.49,3.17,0.75;g:-16.44,3.72,0.75;g:-14.54,3.72,0.75;g:-15.86,1.4,0.75;g:-16.81,1.95,0.75;g:-14.91,1.95,0.75;g:-15.95,2.91,0.75;g:-16.9,3.46,0.75;g:-15,3.46,0.75;g:-14.49,5.86,0.75;g:-15.44,6.41,0.75;g:-13.54,6.41,0.75;g:-13.08,6.82,0.75;g:-14.03,7.37,0.75;g:-12.13,7.37,0.75;g:-11.98,5.63,0.75;g:-12.93,6.18,0.75;g:-11.03,6.18,0.75;g:-12.11,4.39,0.75;g:-13.06,4.94,0.75;g:-11.16,4.94,0.75;g:-13.8,4.98,0.75;g:-14.75,5.53,0.75;g:-12.85,5.53,0.75;g:-14.87,3.95,0.75;g:-15.82,4.5,0.75;g:-13.92,4.5,0.75;g:-12.46,3.42,0.75;g:-13.41,3.97,0.75;g:-11.51,3.97,0.75;g:-10.9,6.03,0.75;g:-11.85,6.58,0.75;g:-9.95,6.58,0.75;g:-10.62,6.54,0.75;g:-11.57,7.09,0.75;g:-9.67,7.09,0.75;g:-12.64,8.1,0.75;g:-13.59,8.65,0.75;g:-11.69,8.65,0.75;g:-8.84,5.6,0.75;g:-9.79,6.15,0.75;g:-7.89,6.15,0.75;g:-8.57,3.41,0.75;g:-9.52,3.96,0.75;g:-7.62,3.96,0.75;g:-9.51,2.88,0.75;g:-10.46,3.43,0.75;g:-8.56,3.43,0.75;g:-9.26,2.46,0.75;g:-10.21,3.01,0.75;g:-8.31,3.01,0.75;g:-7.69,3.89,0.75;g:-8.64,4.44,0.75;g:-6.74,4.44,0.75;g:-7.14,4.2,0.75;g:-8.09,4.75,0.75;g:-6.19,4.75,0.75;g:-6.9,2.38,0.75;g:-7.85,2.93,0.75;g:-5.95,2.93,0.75;g:-6.42,0.78,0.75;g:-7.37,1.33,0.75;g:-5.47,1.33,0.75;g:-5.36,-0.31,0.75;g:-6.31,0.24,0.75;g:-4.41,0.24,0.75;g:-6.77,-2.04,0.75;g:-7.72,-1.49,0.75;g:-5.82,-1.49,0.75;g:-7.85,-0.06,0.75;g:-8.8,0.49,0.75;g:-6.9,0.49,0.75;g:-8.67,0.94,0.75;g:-9.62,1.49,0.75;g:-7.72,1.49,0.75;g:-9.22,1.53,0.75;g:-10.17,2.08,0.75;g:-8.27,2.08,0.75;g:-10.04,0.27,0.75;g:-10.99,0.82,0.75;g:-9.09,0.82,0.75;g:-11.45,-0.22,0.75;g:-12.4,0.33,0.75;g:-10.5,0.33,0.75;g:-11.59,-0.13,0.75;g:-12.54,0.42,0.75;g:-10.64,0.42,0.75;g:-9.44,4.38,0.75;g:-10.39,4.93,0.75;g:-8.49,4.93,0.75;g:-9.63,5.85,0.75;g:-10.58,6.4,0.75;g:-8.68,6.4,0.75;g:-10.29,7.21,0.75;g:-11.24,7.76,0.75;g:-9.34,7.76,0.75;g:-10.76,8.76,0.75;g:-11.71,9.31,0.75;g:-9.81,9.31,0.75;g:-10.8,9.38,0.75;g:-11.75,9.93,0.75;g:-9.85,9.93,0.75;g:-11.19,10.08,0.75;g:-12.14,10.63,0.75;g:-10.24,10.63,0.75;g:-11.4,10.56,0.75;g:-12.35,11.11,0.75;g:-10.45,11.11,0.75;g:-11.4,10.89,0.75;g:-12.35,11.44,0.75;g:-10.45,11.44,0.75;g:-11.59,11.26,0.75;g:-12.54,11.81,0.75;g:-10.64,11.81,0.75;g:-12.15,11.73,0.75;g:-13.03,12.2,0.75;g:-11.2,12.28,0.75;g:-12.37,11.97,0.75;g:-13.01,12.23,0.75;g:-11.42,12.52,0.75;g:-13.01,10.81,0.75;g:-13.84,11.27,0.75;g:-12.06,11.36,0.75;g:-13.96,10.01,0.75;g:-14.57,10.31,0.75;g:-13.01,10.56,0.75;g:-13.97,7.62,0.75;g:-14.92,8.17,0.75;g:-13.02,8.17,0.75;g:-13.88,6.61,0.75;g:-14.83,7.16,0.75;g:-12.93,7.16,0.75;g:-12.76,8.49,0.75;g:-13.71,9.04,0.75;g:-11.81,9.04,0.75;g:-12.44,10.18,0.75;g:-13.39,10.73,0.75;g:-11.49,10.73,0.75;g:-13.56,9.74,0.75;g:-14.51,10.29,0.75;g:-12.61,10.29,0.75;g:-12.7,10.95,0.75;g:-13.65,11.5,0.75;g:-11.75,11.5,0.75;g:-11.49,12.22,0.75;g:-12.44,12.77,0.75;g:-10.54,12.77,0.75;g:-10.61,11.95,0.75;g:-11.56,12.5,0.75;g:-9.66,12.5,0.75;g:-8.84,9.55,0.75;g:-9.79,10.1,0.75;g:-7.89,10.1,0.75;g:-7.54,8.76,0.75;g:-8.49,9.31,0.75;g:-6.59,9.31,0.75;g:-6.5,9.32,0.75;g:-7.45,9.87,0.75;g:-5.55,9.87,0.75;g:-6.35,10.14,0.75;g:-7.3,10.69,0.75;g:-5.4,10.69,0.75;g:-6.5,10.02,0.75;g:-7.45,10.57,0.75;g:-5.55,10.57,0.75;g:-6.81,10.74,0.75;g:-7.76,11.29,0.75;g:-5.86,11.29,0.75;g:-7.08,12.85,0.75;g:-8.03,13.4,0.75;g:-6.13,13.4,0.75;g:-7.49,12.79,0.75;g:-8.44,13.34,0.75;g:-6.54,13.34,0.75;g:-7.21,11.28,0.75;g:-6.26,11.83,0.75;g:-6.15,10.21,0.75;g:-7.1,10.76,0.75;g:-5.2,10.76,0.75;g:-5.26,9.35,0.75;g:-6.21,9.9,0.75;g:-4.31,9.9,0.75;g:-5.22,8.17,0.75;g:-6.17,8.72,0.75;g:-4.27,8.72,0.75;g:-9.1,8.38,0.75;g:-10.05,8.93,0.75;g:-8.15,8.93,0.75;g:-7.99,6.41,0.75;g:-8.94,6.96,0.75;g:-7.04,6.96,0.75;g:-8.51,7.69,0.75;g:-9.46,8.24,0.75;g:-7.56,8.24,0.75;g:-8.66,8.06,0.75;g:-9.61,8.61,0.75;g:-7.71,8.61,0.75;g:-2.1,9.5,0.75;g:-3.05,10.05,0.75;g:-1.15,10.05,0.75;g:-2.03,10.09,0.75;g:-2.98,10.64,0.75;g:-1.08,10.64,0.75;g:-1.52,10.86,0.75;g:-2.47,11.41,0.75;g:-0.57,11.41,0.75;g:-1.3,11.32,0.75;g:-2.25,11.87,0.75;g:-0.35,11.87,0.75;g:-4.58,12.9,0.75;g:-5.53,13.45,0.75;g:-3.63,13.45,0.75;g:-4.82,13.1,0.75;g:-5.77,13.65,0.75;g:-3.87,13.65,0.75;g:-4.82,11.56,0.75;g:-5.77,12.11,0.75;g:-3.87,12.11,0.75;g:-4.83,11.32,0.75;g:-5.78,11.87,0.75;g:-3.88,11.87,0.75;g:-4.42,13.37,0.75;g:-5.37,13.92,0.75;g:-3.47,13.92,0.75;g:-3.73,14.11,0.75;g:-4.68,14.66,0.75;g:-2.78,14.66,0.75;g:-3.09,13.83,0.75;g:-4.04,14.38,0.75;g:-2.14,14.38,0.75;g:0.83,13.08,0.75;g:-0.12,13.63,0.75;g:1.78,13.63,0.75;g:-0.91,14.55,0.75;g:-1.86,15.1,0.75;g:0.04,15.1,0.75;g:-1.96,15.44,0.75;g:-2.91,15.99,0.75;g:-1.01,15.99,0.75;g:-1.73,14.73,0.75;g:-2.68,15.28,0.75;g:-0.78,15.28,0.75;g:-1.39,15.5,0.75;g:-2.34,16.05,0.75;g:-0.44,16.05,0.75;g:-1.83,15.74,0.75;g:-2.78,16.29,0.75;g:-0.88,16.29,0.75;g:-2.54,16.35,0.75;g:-3.49,16.9,0.75;g:-1.59,16.9,0.75;g:-1.83,16.07,0.75;g:-2.78,16.62,0.75;g:-0.88,16.62,0.75;g:-0.4,15.48,0.75;g:-1.35,16.03,0.75;g:0.55,16.03,0.75;g:1.48,14.96,0.75;g:0.53,15.51,0.75;g:2.43,15.51,0.75;g:0.36,15.83,0.75;g:-0.59,16.38,0.75;g:1.31,16.38,0.75;g:0.71,16.08,0.75;g:-0.24,16.63,0.75;g:1.66,16.63,0.75;g:1.25,16.12,0.75;g:0.3,16.67,0.75;g:2.2,16.67,0.75;g:2.18,15.18,0.75;g:1.23,15.73,0.75;g:3.13,15.73,0.75;g:3.06,13.93,0.75;g:2.11,14.48,0.75;g:4.01,14.48,0.75;g:3.15,14.23,0.75;g:2.2,14.78,0.75;g:4.1,14.78,0.75;g:2.46,13.86,0.75;g:1.51,14.41,0.75;g:3.41,14.41,0.75;g:2.63,13.1,0.75;g:1.68,13.65,0.75;g:3.58,13.65,0.75;g:3.65,12.01,0.75;g:2.7,12.56,0.75;g:4.6,12.56,0.75;g:3.81,10.61,0.75;g:2.86,11.16,0.75;g:4.76,11.16,0.75;g:3.16,9.3,0.75;g:2.21,9.85,0.75;g:4.11,9.85,0.75;g:2.79,8.29,0.75;g:1.84,8.84,0.75;g:3.74,8.84,0.75;g:2.4,7.84,0.75;g:1.45,8.39,0.75;g:3.35,8.39,0.75;g:3.89,6.77,0.75;g:4.42,5.85,0.75;g:3.88,6.73,0.75;g:2.93,7.28,0.75;g:4.83,7.28,0.75;g:4.45,7.66,0.75;g:3.5,8.21,0.75;g:5.4,8.21,0.75;g:5.69,9.43,0.75;g:4.74,9.98,0.75;g:6.64,9.98,0.75;g:5.4,10.53,0.75;g:4.45,11.08,0.75;g:6.35,11.08,0.75;g:4.23,11.18,0.75;g:3.28,11.73,0.75;g:5.18,11.73,0.75;g:3.27,11.83,0.75;g:2.32,12.38,0.75;g:4.22,12.38,0.75;g:3.25,13.15,0.75;g:2.3,13.7,0.75;g:4.2,13.7,0.75;g:3.92,14.68,0.75;g:2.97,15.23,0.75;g:4.87,15.23,0.75;g:5.3,15.39,0.75;g:4.35,15.94,0.75;g:6.25,15.94,0.75;g:5.65,15.25,0.75;g:4.7,15.8,0.75;g:6.6,15.8,0.75;g:6.97,14.86,0.75;g:6.02,15.41,0.75;g:7.92,15.41,0.75;g:6.92,15.87,0.75;g:5.97,16.42,0.75;g:7.72,16.1,0.75;g:7.11,16.12,0.75;g:6.16,16.67,0.75;g:7.77,16.07,0.75;g:5.75,16.13,0.75;g:4.8,16.68,0.75;g:6.65,16.56,0.75;g:5.91,15.57,0.75;g:4.96,16.12,0.75;g:6.86,16.12,0.75;g:7.88,14.49,0.75;g:6.93,15.04,0.75;g:8.83,15.04,0.75;g:9.12,14.17,0.75;g:8.17,14.72,0.75;g:10.07,14.72,0.75;g:7.29,13.72,0.75;g:6.34,14.27,0.75;g:8.24,14.27,0.75;g:6.04,12.98,0.75;g:5.09,13.53,0.75;g:6.99,13.53,0.75;g:6.64,11.34,0.75;g:5.69,11.89,0.75;g:7.59,11.89,0.75;g:8.44,10.39,0.75;g:7.49,10.94,0.75;g:9.39,10.94,0.75;g:9.78,10.66,0.75;g:8.83,11.21,0.75;g:10.73,11.21,0.75;g:9.9,11.72,0.75;g:8.95,12.27,0.75;g:10.85,12.27,0.75;g:9.64,11.05,0.75;g:8.69,11.6,0.75;g:10.59,11.6,0.75;g:9.34,11.29,0.75;g:8.39,11.84,0.75;g:10.29,11.84,0.75;g:9.54,12.09,0.75;g:8.59,12.64,0.75;g:10.49,12.64,0.75;g:9.68,12.15,0.75;g:8.73,12.7,0.75;g:10.63,12.7,0.75;g:8.63,13.71,0.75;g:7.68,14.26,0.75;g:9.58,14.26,0.75;g:8.34,14.51,0.75;g:7.39,15.06,0.75;g:9.29,15.06,0.75;g:7.98,13.64,0.75;g:7.03,14.19,0.75;g:8.93,14.19,0.75;g:7.7,11.5,0.75;g:6.75,12.05,0.75;g:8.65,12.05,0.75;g:9.24,10.62,0.75;g:8.29,11.17,0.75;g:10.19,11.17,0.75;g:10.99,10.08,0.75;g:10.04,10.63,0.75;g:11.94,10.63,0.75;g:11.46,9.17,0.75;g:10.51,9.72,0.75;g:12.41,9.72,0.75;g:12.09,7.66,0.75;g:11.14,8.21,0.75;g:13.04,8.21,0.75;g:11.52,6.48,0.75;g:10.57,7.03,0.75;g:12.47,7.03,0.75;g:10.08,6.69,0.75;g:9.13,7.24,0.75;g:11.03,7.24,0.75;g:9.57,7.49,0.75;g:8.62,8.04,0.75;g:10.52,8.04,0.75;g:9.16,9.09,0.75;g:8.21,9.64,0.75;g:10.11,9.64,0.75;g:8.37,9.11,0.75;g:7.42,9.66,0.75;g:9.32,9.66,0.75;g:8.5,7.57,0.75;g:7.55,8.12,0.75;g:9.45,8.12,0.75;g:9.53,6.66,0.75;g:8.58,7.21,0.75;g:10.48,7.21,0.75;g:9.38,5.55,0.75;g:8.43,6.1,0.75;g:10.33,6.1,0.75;g:8.72,4.63,0.75;g:7.77,5.18,0.75;g:9.67,5.18,0.75;g:6.97,4.33,0.75;g:6.02,4.88,0.75;g:7.92,4.88,0.75;g:6.35,3.02,0.75;g:5.4,3.57,0.75;g:7.3,3.57,0.75;g:8.71,3.67,0.75;g:7.76,4.22,0.75;g:9.66,4.22,0.75;g:8.18,3.76,0.75;g:7.23,4.31,0.75;g:9.13,4.31,0.75;g:7.89,2.93,0.75;g:6.94,3.48,0.75;g:8.84,3.48,0.75;g:7.24,2.39,0.75;g:6.29,2.94,0.75;g:8.19,2.94,0.75;g:5.88,3.05,0.75;g:4.93,3.6,0.75;g:6.83,3.6,0.75;g:5.28,3.89,0.75;g:4.33,4.44,0.75;g:6.23,4.44,0.75;g:4.38,4.59,0.75;g:5.33,5.14,0.75;g:4.4,4.42,0.75;g:3.45,4.97,0.75;g:5.35,4.97,0.75;g:7.48,2.27,0.75;g:6.53,2.82,0.75;g:8.43,2.82,0.75;g:7.9,2.24,0.75;g:6.95,2.79,0.75;g:8.85,2.79,0.75;g:9.95,1.67,0.75;g:9,2.22,0.75;g:10.9,2.22,0.75;g:10.36,1.88,0.75;g:9.41,2.43,0.75;g:11.31,2.43,0.75;g:9.67,2.81,0.75;g:8.72,3.36,0.75;g:10.62,3.36,0.75;g:7.84,-0.16,0.75;g:6.89,0.39,0.75;g:8.79,0.39,0.75;g:7.42,0.54,0.75;g:6.47,1.09,0.75;g:8.37,1.09,0.75;g:7.09,0.78,0.75;g:6.14,1.33,0.75;g:8.04,1.33,0.75;g:7.97,0.48,0.75;g:7.02,1.03,0.75;g:8.92,1.03,0.75;g:8.49,-0.53,0.75;g:7.54,0.02,0.75;g:9.44,0.02,0.75;g:6.91,-0.5,0.75;g:5.96,0.05,0.75;g:7.86,0.05,0.75;g:6.56,-1.27,0.75;g:5.61,-0.72,0.75;g:7.51,-0.72,0.75;g:6.93,0.7,0.75;g:5.98,1.25,0.75;g:7.88,1.25,0.75;g:6.57,2.11,0.75;g:5.62,2.66,0.75;g:7.52,2.66,0.75;g:6.8,0.81,0.75;g:5.85,1.36,0.75;g:7.75,1.36,0.75;g:5.2,-1.55,0.75;g:4.25,-1,0.75;g:6.15,-1,0.75;g:4.53,-1.69,0.75;g:3.58,-1.14,0.75;g:5.48,-1.14,0.75;g:4.51,-1.73,0.75;g:3.56,-1.18,0.75;g:5.46,-1.18,0.75;g:7.59,1.74,0.75;g:6.64,2.29,0.75;g:8.54,2.29,0.75;g:7.7,4.16,0.75;g:6.75,4.71,0.75;g:8.65,4.71,0.75;g:11.14,4.72,0.75;g:10.19,5.27,0.75;g:12.09,5.27,0.75;g:11.73,3.8,0.75;g:10.78,4.35,0.75;g:12.68,4.35,0.75;g:11.2,2.36,0.75;g:10.25,2.91,0.75;g:12.15,2.91,0.75;g:12.37,1.42,0.75;g:11.42,1.97,0.75;g:13.32,1.97,0.75;g:11.58,0.69,0.75;g:10.63,1.24,0.75;g:12.53,1.24,0.75;g:13.14,1.88,0.75;g:12.19,2.43,0.75;g:14.09,2.43,0.75;g:14.1,2.37,0.75;g:13.15,2.92,0.75;g:15.05,2.92,0.75;g:14.39,3.02,0.75;g:13.44,3.57,0.75;g:15.34,3.57,0.75;g:13.3,4.28,0.75;g:12.35,4.83,0.75;g:14.25,4.83,0.75;g:14.01,5.75,0.75;g:13.06,6.3,0.75;g:14.96,6.3,0.75;g:14.34,6.96,0.75;g:13.39,7.51,0.75;g:15.29,7.51,0.75;g:14.51,7.8,0.75;g:13.56,8.35,0.75;g:15.46,8.35,0.75;g:15.32,7.79,0.75;g:14.37,8.34,0.75;g:15.88,8.15,0.75;g:14.13,9.35,0.75;g:13.18,9.9,0.75;g:14.92,9.8,0.75;g:13.89,10.05,0.75;g:12.94,10.6,0.75;g:14.52,10.38,0.75;g:13.69,10.97,0.75;g:12.74,11.52,0.75;g:14.03,11.04,0.75;g:12.99,12.25,0.75;g:12.26,12.98,0.75;g:13.14,12.08,0.75;g:12.16,13.07,0.75;g:11.41,13.73,0.75;g:12.37,12.87,0.75;g:11.1,13.98,0.75;g:10.3,14.58,0.75;g:11.37,13.76,0.75;g:10.28,14.33,0.75;g:9.33,14.88,0.75;g:10.75,14.25,0.75;g:8.34,14.25,0.75;g:7.39,14.8,0.75;g:9.29,14.8,0.75;g:6.99,15.16,0.75;g:6.04,15.71,0.75;g:7.94,15.71,0.75;g:-3.96,-0.91,0.75;g:-4.91,-0.36,0.75;g:-3.01,-0.36,0.75;g:-3.51,-1.1,0.75;g:-4.46,-0.55,0.75;g:-2.56,-0.55,0.75;g:-3.62,-2.07,0.75;g:-4.57,-1.52,0.75;g:-2.67,-1.52,0.75;g:-4.94,-1.58,0.75;g:-5.89,-1.03,0.75;g:-3.99,-1.03,0.75;g:-6.12,-0.46,0.75;g:-7.07,0.09,0.75;g:-5.17,0.09,0.75;g:-6.27,-0.03,0.75;g:-7.22,0.52,0.75;g:-5.32,0.52,0.75;g:-3.11,-1.84,1.5;g:-4.06,-1.29,1.5;g:-2.16,-1.29,1.5;g:-2.18,-1.52,1.5;g:-3.13,-0.97,1.5;g:-1.23,-0.97,1.5;g:-4.27,-1.71,1.5;g:-5.22,-1.16,1.5;g:-3.32,-1.16,1.5;g:-5.72,-2.11,1.5;g:-6.67,-1.56,1.5;g:-4.77,-1.56,1.5;g:-6.17,-1.74,1.5;g:-7.12,-1.19,1.5;g:-5.22,-1.19,1.5;g:-7.12,-3.01,1.5;g:-8.07,-2.46,1.5;g:-6.17,-2.46,1.5;g:-6.12,-4.3,1.5;g:-7.07,-3.75,1.5;g:-5.17,-3.75,1.5;g:-7.01,-3.56,1.5;g:-7.96,-3.01,1.5;g:-6.06,-3.01,1.5;g:-7.99,-2.24,1.5;g:-8.94,-1.69,1.5;g:-7.04,-1.69,1.5;g:-8.33,-1.91,1.5;g:-9.28,-1.36,1.5;g:-7.38,-1.36,1.5;g:-8.51,-2.97,1.5;g:-9.46,-2.42,1.5;g:-7.56,-2.42,1.5;g:7.49,-0.98,1.5;g:6.54,-0.43,1.5;g:8.44,-0.43,1.5;g:6.74,-1.87,1.5;g:5.79,-1.32,1.5;g:7.69,-1.32,1.5;g:5.61,-2.55,1.5;g:4.66,-2,1.5;g:6.56,-2,1.5;g:4.03,-1.97,1.5;g:3.08,-1.42,1.5;g:4.98,-1.42,1.5;g:4.34,-1.33,1.5;g:3.39,-0.78,1.5;g:5.29,-0.78,1.5;o:-8.17,15.87,1.5;r:-2.61,13.23,0.75;r:-2.3,13.55,0.75;r:-2.29,14.01,0.75;r:-2.22,14.4,0.75;r:3.6,12.96,0.75;r:3.99,13.18,0.75;r:3.89,13.76,0.75;r:3.95,14.16,0.75;r:4.05,14.35,0.75;r:-1.88,11.64,0.75;r:-1.93,11.07,0.75;r:-2.22,10.04,0.75;r:-2.44,8.73,0.75;r:-2.48,8.08,0.75;r:3.21,11.1,0.75;r:2.98,10.77,0.75;r:3.01,11.58,0.75;r:2.46,9.76,0.75;r:2.75,7.94,0.75;r:-2.71,7.16,0.75;r:-2.36,6.18,0.75;r:-2.64,5.58,0.75;g:-1.49,7.81,0.75;g:-1.62,8.63,0.75;g:-1.82,7.13,0.75;g:-2.61,6.82,0.75;g:-2.6,8.14,0.75;g:-2.76,8.78,0.75;g:-3.34,7.76,0.75;g:-4.1,6.53,0.75;g:-5.35,5.84,0.75;g:-5.08,4.99,0.75;g:-3.75,7.83,0.75;g:-3.15,8.01,0.75;g:-3.78,5.52,0.75;g:-4.11,7.19,0.75;g:-3.57,8.19,0.75;g:-3.42,9.01,0.75;g:-2.65,8.73,0.75;g:-2.51,7.83,0.75;g:-3.2,5.96,0.75;a:0.01,8.76,1.5;t:7.65,-0.62,1.5;o:-7.11,-2.38,1.5;g:7.89,-0.27,1.5;g:6.94,0.28,1.5;g:8.84,0.28,1.5;g:8.63,-0.52,1.5;g:7.68,0.03,1.5;g:9.58,0.03,1.5;g:7.71,0.2;g:6.76,0.75;g:8.66,0.75;g:7.65,0.99;g:6.7,1.54;g:8.6,1.54;g:7.3,0.55,1.25;g:6.35,1.1,1.25;g:8.25,1.1,1.25;g:7.77,0.41,1.25;g:6.82,0.96,1.25;g:8.72,0.96,1.25;g:7.15,1.16;g:6.2,1.71;g:8.1,1.71;g:7.98,0.72;g:7.03,1.27;g:8.93,1.27;g:9.44,0.59;g:8.49,1.14;g:10.39,1.14;g:16.21,1.34;g:15.26,1.89;g:17.16,1.89;g:16.59,-0.19;g:15.64,0.36;g:17.54,0.36;g:16.69,0.16;g:15.74,0.71;g:17.64,0.71;g:16.14,0.97;g:15.19,1.52;g:17.09,1.52;g:14.52,1.36;g:13.57,1.91;g:15.47,1.91;g:13.95,0.35;g:13,0.9;g:14.9,0.9;g:2.33,3.01;g:1.38,3.56;g:3.28,3.56;g:14.43,0.01;g:13.48,0.56;g:15.38,0.56;g:16.91,1;g:15.96,1.55;g:17.78,1.55;g:16.57,1.88;g:15.62,2.43;g:17.52,2.43;g:16.27,2.6;g:15.32,3.15;g:17.22,3.15;g:16.4,3.31;g:15.45,3.86;g:17.35,3.86;g:16.33,4.57;g:15.38,5.12;g:17.11,5.07;g:15.7,6.31;g:14.75,6.86;g:16.51,6.8;g:15.34,7.38;g:14.39,7.93;g:16.05,7.81;g:15.12,7.87;g:14.17,8.42;g:15.81,8.28;g:14.17,9.17;g:13.22,9.72;g:15.02,9.65;g:12.75,9.63;g:11.8,10.18;g:13.7,10.18;g:-2.19,12.07;g:-3.14,12.62;g:-1.24,12.62;g:-2.71,13.69;g:-3.66,14.24;g:-1.76,14.24;g:-2.82,11.96;g:-3.77,12.51;g:-1.87,12.51;g:-4.65,15.21;g:-5.6,15.76;g:-3.7,15.76;g:-5.54,15.53;g:-6.49,16.08;g:-4.59,16.08;g:-6.01,16.23;g:-6.84,16.49;g:-5.06,16.78;g:-5.46,16.17;g:-6.39,16.67;g:-4.51,16.72;g:-8.89,14.11;g:-9.84,14.66;g:-7.94,14.66"};

  PG1_WORLD_25D._buildBakedMapProps = function (zoneKey) {
    const group = zoneKey === "northLake" ? this.northLakeGroup
                : (zoneKey === "southForest" ? this.southForestGroup : this.exteriorGroup);
    if (!group || group._bakedPropsBuilt) return 0;
    group._bakedPropsBuilt = true;
    const raw = PG1_BAKED_MAP_PROPS[zoneKey];
    if (!raw) return 0;

    const assets = global.PG1_FARM_DAWN_ASSETS || {};
    const fAssets = global.PG1_FOREST_ASURIS_ASSETS || {};
    const isNorthLake = zoneKey === "northLake";
    const isSouthForest = zoneKey === "southForest";
    const zCols = isNorthLake ? this._northLakeColliders : (isSouthForest ? this._southForestColliders : null);
    const zObs = isNorthLake ? this._northLakeObstacles : (isSouthForest ? this._southForestObstacles : null);

    if (!this._bakedGeoCache) this._bakedGeoCache = {};
    if (!this._bakedMatCache) this._bakedMatCache = {};
    const getGeo = (w, h) => {
      const gk = w + "x" + h;
      if (!this._bakedGeoCache[gk]) this._bakedGeoCache[gk] = new THREE.PlaneGeometry(w, h);
      return this._bakedGeoCache[gk];
    };
    const getMat = (key, b64, windOpts) => {
      const mk = windOpts && windOpts.windAmp ? (key + "_w") : key;
      if (this._bakedMatCache[mk]) return this._bakedMatCache[mk];
      const tex = this._loadB64Tex("prop_" + key, b64);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.35,
        roughness: 0.88,
        metalness: 0.02,
        side: THREE.DoubleSide
      });
      if (typeof this._applyPropSnowShader === "function") {
        this._applyPropSnowShader(mat, {
          texelY: key.startsWith("rock") ? (1.0 / 32.0) : (1.0 / 64.0),
          minV: 0.24,
          isGroundProp: key.startsWith("rock"),
          windAmp: windOpts ? (windOpts.windAmp || 0) : 0,
          playerBend: windOpts ? (windOpts.playerBend || 0) : 0
        });
      }
      this._bakedMatCache[mk] = mat;
      return mat;
    };

    const tokens = raw.split(";");
    const instBuckets = { grass: [], pebbles: [] };
    let built = 0;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) continue;
      const colonIdx = tok.indexOf(":");
      if (colonIdx <= 0) continue;
      const shortK = tok.slice(0, colonIdx);
      const kind = PG1_BAKED_KIND_MAP[shortK];
      if (!kind) continue;
      const parts = tok.slice(colonIdx + 1).split(",");
      const x = parseFloat(parts[0]);
      const z = parseFloat(parts[1]);
      const sc = parts.length > 2 ? parseFloat(parts[2]) : 1.0;
      if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(sc)) continue;

      const spec = MAP_EDITOR_CATALOG.find((c) => c.kind === kind);
      if (!spec || spec.isEraser) continue;

      if ((kind === "grass" || kind === "pebbles") && typeof THREE.InstancedMesh === "function" && typeof THREE.Object3D === "function") {
        instBuckets[kind].push({ x, z, sc });
        if (kind === "pebbles") {
          const targetCols = zCols || this.polyColliders;
          const targetObs = zObs || this.obstacles;
          const pRad = Math.round(Math.max(0.45, 0.72 * sc) * 100) / 100;
          if (targetObs) targetObs.push({ x, z, r: pRad });
          if (targetCols && typeof global.PG1_COLLISION_25D !== "undefined") {
            const manifest = global.PG1_COLLISION_25D.buildPropManifestEntry(spec.assetKey, x, z, spec.w * sc, spec.h * sc, pRad);
            if (manifest) targetCols.push(manifest);
          }
        }
        continue;
      }

      const w = Math.round(spec.w * sc * 100) / 100;
      const h = Math.round(spec.h * sc * 100) / 100;

      if (spec.isBush16 && assets[spec.assetKey]) {
        const bMatKey = "bush16_" + spec.assetKey;
        let bMat = this._bakedMatCache[bMatKey];
        if (!bMat) {
          bMat = new THREE.MeshStandardMaterial({
            transparent: true, alphaTest: 0.35, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
          });
          if (typeof this._applyPropSnowShader === "function") {
            this._applyPropSnowShader(bMat, { texelY: 1.0 / 64.0, minV: 0.28, windAmp: 0.075, playerBend: 0.14 });
          }
          this._bakedMatCache[bMatKey] = bMat;
          if (typeof this._prepareBush16Strip === "function") {
            this._prepareBush16Strip(spec.assetKey, assets[spec.assetKey], (stripTex) => {
              const instTex = stripTex.clone();
              instTex.repeat.set(1 / 16, 1);
              instTex.offset.set(0, 0);
              instTex.needsUpdate = true;
              bMat.map = instTex;
              bMat.needsUpdate = true;
            });
          }
        }
        const bGroup = new THREE.Group();
        const bMesh = new THREE.Mesh(getGeo(w, h), bMat);
        bMesh.position.set(0, h * 0.46, 0);
        bMesh.rotation.x = spec.tilt !== undefined ? spec.tilt : -0.22;
        bGroup.add(bMesh);
        bGroup.position.set(x, 0.0, z);
        group.add(bGroup);
        if (!Array.isArray(this._lastGrassPatches)) this._lastGrassPatches = [];
        this._lastGrassPatches.push({
          x, z, zone: zoneKey, noBattle: true, mesh: bGroup, mat: bMat, sharedMat: true,
          w, h, baseY: h * 0.46, hasPokemon: false, bushTex: null, lastFrame: -1, leaves: [],
          curPopRot: 0, isPopped: true, popHoldUntil: 1e15
        });
        built++;
        continue;
      }

      let key = spec.assetKey;
      if (!assets[key] && !fAssets[key] && spec.fallbackKey) key = spec.fallbackKey;
      const b64 = assets[key] || fAssets[key];
      if (!b64) continue;

      let colRadius = 0;
      let noCollide = true;
      if (kind === "tree" || kind === "oak") {
        colRadius = Math.round(0.75 * sc * 100) / 100;
        noCollide = false;
      } else if (kind === "arch") {
        colRadius = Math.round(1.35 * sc * 100) / 100;
        noCollide = false;
      } else if (kind === "lantern") {
        colRadius = 0.42;
        noCollide = false;
      } else if (kind === "sign" || kind === "log" || kind === "bench" || kind === "barrel" || kind === "fence") {
        colRadius = Math.round((spec.radius || 0.55) * sc * 100) / 100;
        noCollide = false;
      } else if (kind === "rock") {
        colRadius = Math.round(Math.max(0.48, (spec.radius || 0.85) * sc) * 100) / 100;
        noCollide = false;
      }

      const mat = getMat(key, b64, { windAmp: spec.windAmp || 0, playerBend: spec.playerBend || 0 });
      const mesh = new THREE.Mesh(getGeo(w, h), mat);
      mesh.position.set(x, h * 0.48, z);
      mesh.rotation.x = spec.tilt !== undefined ? spec.tilt : -0.20;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);

      if (!noCollide) {
        const targetCols = zCols || this.polyColliders;
        const targetObs = zObs || this.obstacles;
        if (typeof global.PG1_COLLISION_25D !== "undefined") {
          const manifest = global.PG1_COLLISION_25D.buildPropManifestEntry(key, x, z, w, h, colRadius);
          if (manifest) targetCols.push(manifest);
        }
        if (kind === "arch") {
          const trunkOffX = Math.max(1.25, w * 0.34);
          const trunkR = Math.round(0.65 * sc * 100) / 100;
          targetObs.push({ x: x - trunkOffX, z, r: trunkR });
          targetObs.push({ x: x + trunkOffX, z, r: trunkR });
        } else if (colRadius > 0) {
          targetObs.push({ x, z, r: colRadius });
        }
      }
      if (spec.hasGlow) {
        this._addLanternGlow(group, this._sceneRef, x, z, 0xfbbf24, 1.95, 9.5);
      }
      built++;
    }

    // InstancedMesh batching for high-count ground props (grass & pebbles) -> 1 draw call per kind per zone
    for (const kind of ["grass", "pebbles"]) {
      const list = instBuckets[kind];
      if (!list || !list.length) continue;
      const spec = MAP_EDITOR_CATALOG.find((c) => c.kind === kind);
      const key = spec.assetKey;
      const b64 = assets[key] || fAssets[key];
      if (!b64) continue;
      const mat = getMat(key, b64, { windAmp: spec.windAmp || 0, playerBend: spec.playerBend || 0 });
      const geo = getGeo(spec.w, spec.h);
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.castShadow = false;
      im.receiveShadow = false;
      const dummy = new THREE.Object3D();
      const tilt = spec.tilt !== undefined ? spec.tilt : -0.18;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, (spec.h * it.sc) * 0.48, it.z);
        dummy.rotation.set(tilt, 0, 0);
        dummy.scale.set(it.sc, it.sc, 1);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      if (im.instanceMatrix) im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      group.add(im);
      built += list.length;
    }

    return built;
  };

  // MAP OBJECT PLACER / EDITOR (v113o) — Interactive 2.5D Prop Placement
  // =========================================================================
  const MAP_EDITOR_STORAGE_KEY = "pg1_map_editor_v1";
  const MAP_EDITOR_CATALOG = [
    { kind: "grass",   label: "🌿 Césped",    assetKey: "clumped_tall_grass", w: 2.05, h: 1.68, tilt: -0.18, radius: 0,    noShadow: true, windAmp: 0.22, playerBend: 0.42 },
    { kind: "bush",    label: "🌺 Arbusto",   assetKey: "bush_red",           w: 2.25, h: 1.85, tilt: -0.22, radius: 0,    isBush16: true, windAmp: 0.075, playerBend: 0.36 },
    { kind: "tree",    label: "🌳 Árbol",     assetKey: "tree",               w: 4.40, h: 5.40, tilt: -0.20, radius: 1.05, windAmp: 0.055 },
    { kind: "oak",     label: "🌲 Roble",     assetKey: "forest_oak_tree",    fallbackKey: "tree", w: 5.20, h: 6.40, tilt: -0.20, radius: 1.20, windAmp: 0.055 },
    { kind: "arch",    label: "🌿 Arco",      assetKey: "forest_arch_trees",  fallbackKey: "tree", w: 6.60, h: 4.50, tilt: -0.18, radius: 1.45, windAmp: 0.055 },
    { kind: "rock",    label: "🪨 Roca",      assetKey: "forest_rock_moss",   fallbackKey: "rock1", w: 2.20, h: 1.90, tilt: -0.22, radius: 0.85 },
    { kind: "lantern", label: "🏮 Farola",    assetKey: "lantern",            w: 1.45, h: 3.20, tilt: -0.20, radius: 0.42, hasGlow: true },
    { kind: "sign",    label: "🪧 Cartel",    assetKey: "sign",               w: 1.45, h: 1.75, tilt: -0.22, radius: 0.55 },
    { kind: "log",     label: "🪵 Tronco",    assetKey: "fallen_log",         w: 2.30, h: 1.50, tilt: -0.22, radius: 0.70 },
    { kind: "barrel",  label: "🛢️ Barril",    assetKey: "barrel",             w: 1.35, h: 1.65, tilt: -0.22, radius: 0.60 },
    { kind: "bench",   label: "🪑 Banca",     assetKey: "bench",              w: 2.40, h: 1.40, tilt: -0.22, radius: 0.80 },
    { kind: "fence",   label: "🪵 Valla",     assetKey: "fence_h",            w: 3.30, h: 1.25, tilt: -0.22, radius: 0.90 },
    { kind: "pebbles", label: "⚪ Piedritas", assetKey: "small_pebbles",      w: 1.60, h: 1.10, tilt: -0.45, radius: 0,    noShadow: true },
    { kind: "erase",   label: "🗑️ Borrar",    isEraser: true }
  ];

  PG1_WORLD_25D._ensureMapEditorState = function () {
    if (!this._mapEditor) {
      this._mapEditor = {
        active: false,
        tool: "grass",
        scale: 1.0,
        brush: 1,
        cleanView: false,
        zones: { exterior: [], southForest: [], northLake: [] },
        history: [],
        _meshes: { exterior: new Map(), southForest: new Map(), northLake: new Map() },
        _loadedStorage: false,
        _seq: 1
      };
    }
    if (!this._mapEditor._loadedStorage) {
      this._mapEditor._loadedStorage = true;
      try {
        if (typeof localStorage !== "undefined") {
          const raw = localStorage.getItem(MAP_EDITOR_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            const curVer = (typeof global.__PG1_ASSET_VER__ === "string" ? global.__PG1_ASSET_VER__ : "v113o");
            if (parsed && parsed.version !== curVer) {
              // Items from prior editor session (e.g. v113o) are now baked into v113o; clear to prevent duplication.
              localStorage.setItem(MAP_EDITOR_STORAGE_KEY, JSON.stringify({
                version: curVer,
                _seq: 1,
                zones: { exterior: [], southForest: [], northLake: [] }
              }));
            } else if (parsed && parsed.zones) {
              ["exterior", "southForest", "northLake"].forEach((zk) => {
                if (Array.isArray(parsed.zones[zk])) {
                  this._mapEditor.zones[zk] = parsed.zones[zk].map((it, idx) => ({
                    id: it.id || ("ed_" + zk + "_" + (idx + 1)),
                    kind: String(it.kind || "grass"),
                    x: Number(it.x) || 0,
                    z: Number(it.z) || 0,
                    w: Number(it.w) || 2.0,
                    h: Number(it.h) || 2.0,
                    scale: Number(it.scale) || 1.0
                  }));
                }
              });
            }
            if (typeof parsed._seq === "number" && parsed._seq > this._mapEditor._seq) {
              this._mapEditor._seq = parsed._seq;
            }
          }
        }
      } catch (_) {}
    }
    return this._mapEditor;
  };

  PG1_WORLD_25D._saveMapEditorStorage = function () {
    const ed = this._ensureMapEditorState();
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(MAP_EDITOR_STORAGE_KEY, JSON.stringify({
          version: (typeof global.__PG1_ASSET_VER__ === "string" ? global.__PG1_ASSET_VER__ : "v113o"),
          _seq: ed._seq,
          zones: ed.zones
        }));
      }
    } catch (_) {}
  };

  PG1_WORLD_25D.getMapEditorCatalog = function () {
    return MAP_EDITOR_CATALOG.map((c) => ({ kind: c.kind, label: c.label, isEraser: !!c.isEraser }));
  };

  PG1_WORLD_25D.getActiveZoneKey = function () {
    if (this.northLakeActive) return "northLake";
    if (this.southForestActive) return "southForest";
    return "exterior";
  };

  PG1_WORLD_25D._getZoneGroupByKey = function (zoneKey) {
    if (zoneKey === "northLake") return this.northLakeGroup || null;
    if (zoneKey === "southForest") return this.southForestGroup || null;
    return this.exteriorGroup || null;
  };

  PG1_WORLD_25D.getMapEditorState = function () {
    const ed = this._ensureMapEditorState();
    const zk = this.getActiveZoneKey();
    return {
      active: !!ed.active,
      tool: ed.tool,
      scale: ed.scale,
      brush: ed.brush,
      cleanView: !!ed.cleanView,
      zoneKey: zk,
      countInZone: (ed.zones[zk] || []).length,
      counts: {
        exterior: ed.zones.exterior.length,
        southForest: ed.zones.southForest.length,
        northLake: ed.zones.northLake.length
      }
    };
  };

  PG1_WORLD_25D.setMapEditorActive = function (on) {
    const ed = this._ensureMapEditorState();
    ed.active = !!on;
    if (!ed.active && ed.cleanView) this.setMapEditorCleanView(false);
    return ed.active;
  };

  PG1_WORLD_25D.setMapEditorTool = function (kind) {
    const ed = this._ensureMapEditorState();
    if (MAP_EDITOR_CATALOG.some((c) => c.kind === kind)) {
      ed.tool = kind;
    }
    return ed.tool;
  };

  PG1_WORLD_25D.setMapEditorScale = function (s) {
    const ed = this._ensureMapEditorState();
    const v = Math.max(0.5, Math.min(2.5, Number(s) || 1.0));
    ed.scale = Math.round(v * 100) / 100;
    return ed.scale;
  };

  PG1_WORLD_25D.setMapEditorBrush = function (n) {
    const ed = this._ensureMapEditorState();
    ed.brush = (Number(n) === 3) ? 3 : 1;
    return ed.brush;
  };

  PG1_WORLD_25D.setMapEditorCleanView = function (on) {
    const ed = this._ensureMapEditorState();
    ed.cleanView = !!on;
    if (typeof document !== "undefined") {
      const topLeft = document.getElementById("hudTopLeftPanel");
      const topRight = document.getElementById("hudTopRightPanel");
      const restoreBtn = document.getElementById("btnRestoreEditorHud");
      if (topLeft) topLeft.classList.toggle("hidden", ed.cleanView);
      if (topRight) topRight.classList.toggle("hidden", ed.cleanView);
      if (restoreBtn) restoreBtn.classList.toggle("hidden", !ed.cleanView);
    }
    return ed.cleanView;
  };

  PG1_WORLD_25D._spawnMapEditorItem = function (zoneKey, item) {
    const ed = this._ensureMapEditorState();
    const group = this._getZoneGroupByKey(zoneKey);
    if (!group || typeof THREE === "undefined") return null;
    const meshMap = ed._meshes[zoneKey];
    if (!meshMap || meshMap.has(item.id)) return null;

    const spec = MAP_EDITOR_CATALOG.find((c) => c.kind === item.kind);
    if (!spec || spec.isEraser) return null;

    const assets = global.PG1_FARM_DAWN_ASSETS || {};
    const fAssets = global.PG1_FOREST_ASURIS_ASSETS || {};
    const w = Math.round((item.w || spec.w) * 100) / 100;
    const h = Math.round((item.h || spec.h) * 100) / 100;
    const x = item.x;
    const z = item.z;
    const extraNodes = [];
    let mainPivot = null;

    if (spec.isBush16 && assets[spec.assetKey]) {
      const bMat = new THREE.MeshStandardMaterial({
        transparent: true, alphaTest: 0.35, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
      });
      if (typeof this._applyPropSnowShader === "function") {
        this._applyPropSnowShader(bMat, { texelY: 1.0 / 64.0, minV: 0.28, windAmp: spec.windAmp || 0.075, playerBend: spec.playerBend || 0.14 });
      }
      const gGroup = new THREE.Group();
      const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bMat);
      bMesh.position.y = h * 0.46;
      bMesh.rotation.x = spec.tilt !== undefined ? spec.tilt : -0.22;
      gGroup.add(bMesh);
      gGroup.position.set(x, 0.0, z);
      group.add(gGroup);
      if (!Array.isArray(this._lastGrassPatches)) this._lastGrassPatches = [];
      const edPatch = {
        x, z, zone: zoneKey, noBattle: true, mesh: gGroup, mat: bMat,
        w, h, baseY: h * 0.46, hasPokemon: false, bushTex: null, lastFrame: -1, leaves: [],
        curPopRot: 0, isPopped: true, popHoldUntil: 1e15, _editorId: item.id
      };
      this._lastGrassPatches.push(edPatch);
      if (typeof this._prepareBush16Strip === "function") {
        this._prepareBush16Strip(spec.assetKey, assets[spec.assetKey], (stripTex) => {
          const instTex = stripTex.clone();
          instTex.repeat.set(1 / 16, 1);
          instTex.offset.set(0, 0);
          instTex.needsUpdate = true;
          bMat.map = instTex;
          bMat.needsUpdate = true;
          edPatch.bushTex = instTex;
        });
      }
      mainPivot = gGroup;
    } else {
      let key = spec.assetKey;
      if (!assets[key] && !fAssets[key] && spec.fallbackKey) key = spec.fallbackKey;
      mainPivot = this._addProp(group, key, x, z, w, h, {
        noPop: true,
        noCollide: true,
        tilt: spec.tilt !== undefined ? spec.tilt : -0.20,
        noShadow: !!spec.noShadow,
        windAmp: spec.windAmp || 0,
        playerBend: spec.playerBend || 0,
        inNorthLake: zoneKey === "northLake",
        inSouthForest: zoneKey === "southForest"
      });
    }

    let colManifest = null, obsEntry = null, zoneCols = null, zoneObs = null;
    if (mainPivot && spec.radius > 0) {
      const scRatio = w / (spec.w || w || 1);
      const colR = Math.round(Math.max(0.28, spec.radius * scRatio) * 100) / 100;
      zoneCols = zoneKey === "northLake" ? this._northLakeColliders : (zoneKey === "southForest" ? this._southForestColliders : this._exteriorColliders);
      zoneObs = zoneKey === "northLake" ? this._northLakeObstacles : (zoneKey === "southForest" ? this._southForestObstacles : this._exteriorObstacles);
      if (!zoneCols && ((zoneKey === "northLake" && this.northLakeActive) || (zoneKey === "southForest" && this.southForestActive) || (zoneKey === "exterior" && !this.northLakeActive && !this.southForestActive))) {
        zoneCols = this.polyColliders;
        zoneObs = this.obstacles;
      }
      if (zoneCols && typeof global.PG1_COLLISION_25D !== "undefined") {
        colManifest = global.PG1_COLLISION_25D.buildPropManifestEntry(spec.assetKey, x, z, w, h, colR);
        if (colManifest) zoneCols.push(colManifest);
      }
      if (zoneObs && colR > 0) {
        if (spec.kind === "arch") {
          const trunkOffX = Math.max(1.25, w * 0.34);
          const trunkR = Math.round(0.65 * scRatio * 100) / 100;
          obsEntry = [{ x: x - trunkOffX, z, r: trunkR }, { x: x + trunkOffX, z, r: trunkR }];
          zoneObs.push(obsEntry[0], obsEntry[1]);
        } else {
          obsEntry = { x, z, r: colR };
          zoneObs.push(obsEntry);
        }
      }
    }

    if (mainPivot && spec.hasGlow && typeof THREE !== "undefined") {
      const prevLen = Array.isArray(this.lanternLights) ? this.lanternLights.length : 0;
      const prevChildCount = group.children ? group.children.length : 0;
      this._addLanternGlow(group, this._sceneRef, x, z, 0xfbbf24, 1.95, 9.5);
      if (Array.isArray(this.lanternLights) && this.lanternLights.length > prevLen) {
        for (let i = prevLen; i < this.lanternLights.length; i++) {
          extraNodes.push({ type: "lightEntry", entry: this.lanternLights[i] });
        }
      }
      if (group.children && group.children.length > prevChildCount) {
        for (let i = prevChildCount; i < group.children.length; i++) {
          extraNodes.push({ type: "child", node: group.children[i] });
        }
      }
    }

    if (mainPivot) {
      meshMap.set(item.id, { pivot: mainPivot, extraNodes, zoneKey, x, z, colManifest, obsEntry, zoneCols, zoneObs });
    }
    return mainPivot;
  };

  PG1_WORLD_25D._despawnMapEditorItem = function (zoneKey, id) {
    const ed = this._ensureMapEditorState();
    const meshMap = ed._meshes[zoneKey];
    const group = this._getZoneGroupByKey(zoneKey);
    if (!meshMap || !meshMap.has(id)) return false;
    const rec = meshMap.get(id);
    if (group && rec.pivot && group.remove) {
      group.remove(rec.pivot);
    }
    if (Array.isArray(rec.extraNodes)) {
      rec.extraNodes.forEach((ex) => {
        if (ex.type === "child" && group && ex.node && group.remove) {
          group.remove(ex.node);
        } else if (ex.type === "lightEntry" && ex.entry) {
          if (group && ex.entry.light && group.remove) group.remove(ex.entry.light);
          if (Array.isArray(this.lanternLights)) {
            const idx = this.lanternLights.indexOf(ex.entry);
            if (idx >= 0) this.lanternLights.splice(idx, 1);
          }
        }
      });
    }
    if (Array.isArray(this.envProps)) {
      for (let i = this.envProps.length - 1; i >= 0; i--) {
        if (this.envProps[i] && this.envProps[i].popPivot === rec.pivot) {
          if (this.envProps[i].shMesh && group && group.remove) {
            group.remove(this.envProps[i].shMesh);
          }
          this.envProps.splice(i, 1);
        }
      }
    }
    if (rec.colManifest && Array.isArray(rec.zoneCols)) {
      const ci = rec.zoneCols.indexOf(rec.colManifest);
      if (ci >= 0) rec.zoneCols.splice(ci, 1);
    }
    if (rec.obsEntry && Array.isArray(rec.zoneObs)) {
      const obsList = Array.isArray(rec.obsEntry) ? rec.obsEntry : [rec.obsEntry];
      obsList.forEach((oe) => {
        const oi = rec.zoneObs.indexOf(oe);
        if (oi >= 0) rec.zoneObs.splice(oi, 1);
      });
    }
    if (Array.isArray(this._lastGrassPatches)) {
      for (let i = this._lastGrassPatches.length - 1; i >= 0; i--) {
        if (this._lastGrassPatches[i] && this._lastGrassPatches[i]._editorId === id) {
          this._lastGrassPatches.splice(i, 1);
        }
      }
    }
    meshMap.delete(id);
    return true;
  };

  PG1_WORLD_25D._restoreMapEditorZone = function (zoneKey) {
    const ed = this._ensureMapEditorState();
    if (!ed.zones[zoneKey]) return 0;
    const meshMap = ed._meshes[zoneKey];
    if (meshMap) meshMap.clear();
    let count = 0;
    ed.zones[zoneKey].forEach((item) => {
      if (this._spawnMapEditorItem(zoneKey, item)) count++;
    });
    return count;
  };

  PG1_WORLD_25D.placeEditorObjectWorld = function (zoneKey, kind, x, z, scale) {
    const ed = this._ensureMapEditorState();
    const zk = (zoneKey === "northLake" || zoneKey === "southForest") ? zoneKey : "exterior";
    const spec = MAP_EDITOR_CATALOG.find((c) => c.kind === kind && !c.isEraser);
    if (!spec) return null;
    const R = (this._zoneRadii && this._zoneRadii[zk]) ? this._zoneRadii[zk] : 22.0;
    let px = Number(x) || 0;
    let pz = Number(z) || 0;
    const dist = Math.hypot(px, pz);
    const maxR = Math.max(2.0, R - 0.65);
    if (dist > maxR && dist > 0.001) {
      px = (px / dist) * maxR;
      pz = (pz / dist) * maxR;
    }
    const sc = Math.max(0.5, Math.min(2.5, Number(scale) || ed.scale || 1.0));
    const item = {
      id: "ed_" + zk + "_" + (ed._seq++),
      kind: spec.kind,
      x: Math.round(px * 100) / 100,
      z: Math.round(pz * 100) / 100,
      w: Math.round(spec.w * sc * 100) / 100,
      h: Math.round(spec.h * sc * 100) / 100,
      scale: Math.round(sc * 100) / 100
    };
    ed.zones[zk].push(item);
    ed.history.push({ zoneKey: zk, id: item.id });
    this._spawnMapEditorItem(zk, item);
    this._saveMapEditorStorage();
    return item;
  };

  PG1_WORLD_25D.eraseNearestEditorObject = function (zoneKey, x, z, maxDist) {
    const ed = this._ensureMapEditorState();
    const zk = (zoneKey === "northLake" || zoneKey === "southForest") ? zoneKey : "exterior";
    const list = ed.zones[zk] || [];
    const limit = typeof maxDist === "number" ? maxDist : 2.5;
    let bestIdx = -1;
    let bestD = limit;
    for (let i = 0; i < list.length; i++) {
      const d = Math.hypot(list[i].x - x, list[i].z - z);
      if (d <= bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) return null;
    const removed = list.splice(bestIdx, 1)[0];
    this._despawnMapEditorItem(zk, removed.id);
    ed.history = ed.history.filter((h) => !(h.zoneKey === zk && h.id === removed.id));
    this._saveMapEditorStorage();
    return removed;
  };

  PG1_WORLD_25D.undoMapEditor = function () {
    const ed = this._ensureMapEditorState();
    const zk = this.getActiveZoneKey();
    let idx = -1;
    for (let i = ed.history.length - 1; i >= 0; i--) {
      if (ed.history[i].zoneKey === zk) { idx = i; break; }
    }
    if (idx >= 0) {
      const entry = ed.history.splice(idx, 1)[0];
      const list = ed.zones[zk] || [];
      const itemIdx = list.findIndex((it) => it.id === entry.id);
      if (itemIdx >= 0) {
        const removed = list.splice(itemIdx, 1)[0];
        this._despawnMapEditorItem(zk, removed.id);
        this._saveMapEditorStorage();
        return removed;
      }
    }
    const list = ed.zones[zk] || [];
    if (list.length > 0) {
      const removed = list.pop();
      this._despawnMapEditorItem(zk, removed.id);
      this._saveMapEditorStorage();
      return removed;
    }
    return null;
  };

  PG1_WORLD_25D.clearMapEditorZone = function (zoneKey) {
    const ed = this._ensureMapEditorState();
    const zk = zoneKey || this.getActiveZoneKey();
    const list = ed.zones[zk] || [];
    const count = list.length;
    list.forEach((it) => this._despawnMapEditorItem(zk, it.id));
    ed.zones[zk] = [];
    ed.history = ed.history.filter((h) => h.zoneKey !== zk);
    this._saveMapEditorStorage();
    return count;
  };

  PG1_WORLD_25D.placeEditorObjectScreen = function (clientX, clientY, camera, domEl) {
    const ed = this._ensureMapEditorState();
    if (!ed.active || !camera || !domEl || typeof THREE === "undefined") return null;
    if (this.houseState && this.houseState.floor > 0) return null;
    const rect = domEl.getBoundingClientRect ? domEl.getBoundingClientRect() : { left: 0, top: 0, width: 1280, height: 720 };
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(groundPlane, hit)) return null;

    const zk = this.getActiveZoneKey();
    if (ed.tool === "erase") {
      const erased = this.eraseNearestEditorObject(zk, hit.x, hit.z, 2.5);
      return { action: "erase", zoneKey: zk, item: erased };
    }
    const isClusterable = (ed.tool === "grass" || ed.tool === "bush" || ed.tool === "pebbles");
    const offsets = (ed.brush === 3 && isClusterable)
      ? [[0, 0], [-0.95, 0.55], [0.95, 0.55]]
      : [[0, 0]];
    const placed = [];
    offsets.forEach(([ox, oz]) => {
      const it = this.placeEditorObjectWorld(zk, ed.tool, hit.x + ox, hit.z + oz, ed.scale);
      if (it) placed.push(it);
    });
    return { action: "place", zoneKey: zk, items: placed };
  };

  PG1_WORLD_25D.exportMapEditorJson = function (onlyCurrentZone) {
    const ed = this._ensureMapEditorState();
    const ver = (typeof global.__PG1_ASSET_VER__ === "string" ? global.__PG1_ASSET_VER__ : "v113o");
    const zk = this.getActiveZoneKey();
    const stripItem = (it) => ({
      kind: it.kind,
      x: Math.round(it.x * 100) / 100,
      z: Math.round(it.z * 100) / 100,
      w: Math.round(it.w * 100) / 100,
      h: Math.round(it.h * 100) / 100,
      scale: Math.round((it.scale || 1) * 100) / 100
    });
    const outZones = {};
    if (onlyCurrentZone) {
      outZones[zk] = (ed.zones[zk] || []).map(stripItem);
    } else {
      ["exterior", "southForest", "northLake"].forEach((k) => {
        if ((ed.zones[k] || []).length > 0 || k === zk) {
          outZones[k] = (ed.zones[k] || []).map(stripItem);
        }
      });
    }
    return JSON.stringify({
      version: ver,
      activeZone: zk,
      zones: outZones
    }, null, 2);
  };

  // =========================================================================
  // POKÉMON WORLD EDITOR (Colocar cualquier Pokémon Gen 1 y ajustar tamaño)
  // =========================================================================
  const POKE_EDITOR_STORAGE_KEY = "pg1_poke_editor_v1";

  PG1_WORLD_25D._ensurePokeEditorState = function () {
    if (!this._pokeEditor) {
      this._pokeEditor = {
        active: false,
        pokeId: 25,
        scale: 1.0,
        mode: "place",
        zones: { exterior: [], southForest: [], northLake: [] }
      };
      try {
        const raw = typeof localStorage !== "undefined" ? localStorage.getItem(POKE_EDITOR_STORAGE_KEY) : null;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            ["exterior", "southForest", "northLake"].forEach((zk) => {
              if (Array.isArray(parsed[zk])) this._pokeEditor.zones[zk] = parsed[zk];
            });
          }
        }
      } catch (_) {}
    }
    return this._pokeEditor;
  };

  PG1_WORLD_25D._savePokeEditor = function () {
    const pe = this._ensurePokeEditorState();
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(POKE_EDITOR_STORAGE_KEY, JSON.stringify(pe.zones));
      }
    } catch (_) {}
  };

  PG1_WORLD_25D.getPokeEditorState = function () {
    const pe = this._ensurePokeEditorState();
    const zk = (typeof this.getActiveZoneKey === "function" ? this.getActiveZoneKey() : "exterior");
    return {
      active: !!pe.active,
      pokeId: pe.pokeId,
      scale: pe.scale,
      mode: pe.mode,
      zoneKey: zk,
      items: (pe.zones[zk] || []).slice()
    };
  };

  PG1_WORLD_25D.setPokeEditorActive = function (active) {
    const pe = this._ensurePokeEditorState();
    pe.active = !!active;
    return pe.active;
  };

  PG1_WORLD_25D._pokemonWorldScales = {
    3: 2.75,   // Venusaur
    6: 2.75,   // Charizard
    9: 2.50,   // Blastoise
    31: 2.75,  // Nidoqueen
    34: 3.25,  // Nidoking
    38: 2.00,  // Ninetales
    59: 2.25,  // Arcanine
    68: 2.25,  // Machamp
    78: 3.00,  // Rapidash
    94: 2.75,  // Gengar
    95: 4.00,  // Onix
    112: 3.50, // Rhydon
    130: 3.50, // Gyarados
    131: 2.50, // Lapras
    144: 3.75, // Articuno
    145: 3.00, // Zapdos
    146: 3.00, // Moltres
    149: 2.75, // Dragonite
    150: 1.50  // Mewtwo
  };

  PG1_WORLD_25D.setPokeEditorSpecies = function (pokeId) {
    const pe = this._ensurePokeEditorState();
    const id = Math.max(1, Math.min(151, Number(pokeId) || 25));
    pe.pokeId = id;
    pe.scale = this._pokemonWorldScales[id] || 1.0;
    return id;
  };

  PG1_WORLD_25D.setPokeEditorScale = function (scale) {
    const pe = this._ensurePokeEditorState();
    const s = Math.max(0.3, Math.min(4.0, Math.round((Number(scale) || 1.0) * 100) / 100));
    pe.scale = s;
    return s;
  };

  PG1_WORLD_25D.setPokeEditorMode = function (mode) {
    const pe = this._ensurePokeEditorState();
    pe.mode = mode === "erase" ? "erase" : "place";
    return pe.mode;
  };

  PG1_WORLD_25D._spawnPokeEditorEntity = function (zoneKey, item) {
    if (!item || !item.id) return null;
    const existing = Array.isArray(this.overworldPokemon)
      ? this.overworldPokemon.find((p) => p && p._editorId === item.id)
      : null;
    if (existing) return existing;
    return this._spawnOverworldPokemon(zoneKey, item.pokeId, {
      x: item.x,
      z: item.z,
      scale: item.scale || 1.0,
      editorId: item.id
    });
  };

  PG1_WORLD_25D._despawnPokeEditorEntity = function (id) {
    if (!Array.isArray(this.overworldPokemon)) return false;
    for (let i = this.overworldPokemon.length - 1; i >= 0; i--) {
      const pk = this.overworldPokemon[i];
      if (pk && pk._editorId === id) {
        if (pk.group && pk.group.parent) pk.group.parent.remove(pk.group);
        this.overworldPokemon.splice(i, 1);
        return true;
      }
    }
    return false;
  };

  PG1_WORLD_25D._restorePokeEditorZone = function (zoneKey) {
    const pe = this._ensurePokeEditorState();
    const list = pe.zones[zoneKey] || [];
    list.forEach((it) => this._spawnPokeEditorEntity(zoneKey, it));
  };

  PG1_WORLD_25D.resizePokeEditorSpeciesInZone = function (pokeId, newScale) {
    const pe = this._ensurePokeEditorState();
    const zk = (typeof this.getActiveZoneKey === "function" ? this.getActiveZoneKey() : "exterior");
    const s = Math.max(0.3, Math.min(4.0, Math.round((Number(newScale) || 1.0) * 100) / 100));
    const pid = pokeId ? Number(pokeId) : null;
    let updated = 0;
    const list = pe.zones[zk] || [];
    list.forEach((it) => {
      if (!pid || it.pokeId === pid) {
        it.scale = s;
        updated++;
      }
    });
    if (Array.isArray(this.overworldPokemon)) {
      this.overworldPokemon.forEach((pk) => {
        if (pk && pk._isEditorPoke && pk.zone === zk && (!pid || pk.pokeId === pid)) {
          pk.baseScale = s;
          pk.colRadius = Math.round(0.39 * s * 100) / 100;
          if (pk.mesh) {
            pk.mesh.scale.set(s, s, 1);
            pk.mesh.position.y = 0.72 * s + (pk.flyAlt || 0);
          }
          if (pk.shadow) pk.shadow.scale.set(s, s, 1);
        }
      });
    }
    if (updated > 0) this._savePokeEditor();
    return updated;
  };

  PG1_WORLD_25D.resizePokeEditorItem = function (id, newScale) {
    const pe = this._ensurePokeEditorState();
    const zk = (typeof this.getActiveZoneKey === "function" ? this.getActiveZoneKey() : "exterior");
    const s = Math.max(0.3, Math.min(4.0, Math.round((Number(newScale) || 1.0) * 100) / 100));
    const list = pe.zones[zk] || [];
    const it = list.find((item) => item.id === id);
    if (!it) return false;
    it.scale = s;
    if (Array.isArray(this.overworldPokemon)) {
      const pk = this.overworldPokemon.find((p) => p && p._editorId === id);
      if (pk) {
        pk.baseScale = s;
        pk.colRadius = Math.round(0.39 * s * 100) / 100;
        if (pk.mesh) {
          pk.mesh.scale.set(s, s, 1);
          pk.mesh.position.y = 0.72 * s + (pk.flyAlt || 0);
        }
        if (pk.shadow) pk.shadow.scale.set(s, s, 1);
      }
    }
    this._savePokeEditor();
    return true;
  };

  PG1_WORLD_25D.removePokeEditorItem = function (id) {
    const pe = this._ensurePokeEditorState();
    const zk = (typeof this.getActiveZoneKey === "function" ? this.getActiveZoneKey() : "exterior");
    const list = pe.zones[zk] || [];
    const idx = list.findIndex((it) => it.id === id);
    if (idx >= 0) {
      list.splice(idx, 1);
      this._despawnPokeEditorEntity(id);
      this._savePokeEditor();
      return true;
    }
    return false;
  };

  PG1_WORLD_25D.undoPokeEditor = function () {
    const pe = this._ensurePokeEditorState();
    const zk = (typeof this.getActiveZoneKey === "function" ? this.getActiveZoneKey() : "exterior");
    const list = pe.zones[zk] || [];
    if (!list.length) return false;
    const last = list.pop();
    if (last && last.id) this._despawnPokeEditorEntity(last.id);
    this._savePokeEditor();
    return true;
  };

  PG1_WORLD_25D.clearPokeEditorZone = function () {
    const pe = this._ensurePokeEditorState();
    const zk = (typeof this.getActiveZoneKey === "function" ? this.getActiveZoneKey() : "exterior");
    const list = pe.zones[zk] || [];
    list.forEach((it) => { if (it && it.id) this._despawnPokeEditorEntity(it.id); });
    pe.zones[zk] = [];
    this._savePokeEditor();
    return true;
  };

  PG1_WORLD_25D.placePokeEditorScreen = function (clientX, clientY, camera, canvas) {
    const pe = this._ensurePokeEditorState();
    if (!pe.active || !camera || !canvas || typeof THREE === "undefined") return false;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(ground, hit)) return false;

    const zk = (typeof this.getActiveZoneKey === "function" ? this.getActiveZoneKey() : "exterior");
    const maxR = (this._getZoneCircleRadius ? this._getZoneCircleRadius(zk) : 16.0) - 0.8;
    const r = Math.hypot(hit.x, hit.z);
    if (r > maxR && r > 0.001) {
      hit.x = (hit.x / r) * maxR;
      hit.z = (hit.z / r) * maxR;
    }

    if (pe.mode === "erase") {
      const list = pe.zones[zk] || [];
      let bestIdx = -1, bestD = 2.0;
      for (let i = 0; i < list.length; i++) {
        const pk = Array.isArray(this.overworldPokemon) ? this.overworldPokemon.find((p) => p && p._editorId === list[i].id) : null;
        const px = pk ? pk.x : list[i].x;
        const pz = pk ? pk.z : list[i].z;
        const d = Math.hypot(px - hit.x, pz - hit.z);
        if (d < bestD) { bestD = d; bestIdx = i; }
      }
      if (bestIdx >= 0) {
        const rem = list.splice(bestIdx, 1)[0];
        if (rem && rem.id) this._despawnPokeEditorEntity(rem.id);
        this._savePokeEditor();
        return true;
      }
      return false;
    }

    const id = "pked_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    const item = {
      id,
      pokeId: pe.pokeId,
      scale: pe.scale,
      x: Math.round(hit.x * 100) / 100,
      z: Math.round(hit.z * 100) / 100
    };
    pe.zones[zk].push(item);
    this._spawnPokeEditorEntity(zk, item);
    this._savePokeEditor();
    return true;
  };

  global.PG1_WORLD_25D = PG1_WORLD_25D;
})(window);
