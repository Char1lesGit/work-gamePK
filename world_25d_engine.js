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
    _dawnWalkTex: null,
    _dawnRunTex: null,
    _bushStrips: {},
    dirLight: null,
    hemiLight: null,
    exteriorGroup: null,
    interiorGroup: null,
    obstacles: [],
    polyColliders: [],
    envProps: [],
    lanternLights: [],
    sunShadows: [],
    sunAzimuthDeg: 38,
    sunAutoOrbit: false,
    parallaxHorizon: null,
    houseState: null,
    battleState: null,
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
      if (!this._dawnWalkTex && assets.dawn_walk) {
        this._dawnWalkTex = this._loadB64Tex("dawn_walk_hd", assets.dawn_walk);
        this._dawnWalkTex.repeat.set(1 / 3, 1 / 4);
        this._dawnWalkTex.offset.set(0, 3 / 4);
      }
      if (!this._dawnRunTex && assets.dawn_run) {
        this._dawnRunTex = this._loadB64Tex("dawn_run_hd", assets.dawn_run);
        this._dawnRunTex.repeat.set(1 / 6, 1 / 4);
        this._dawnRunTex.offset.set(0, 3 / 4);
      }
      return this._dawnWalkTex;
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

      const baseGreen = zone.isDistortion ? "#2e1065" : (zone.id === "mtmoon" ? "#4b5563" : "#6ab547");
      const darkGreen = zone.isDistortion ? "#1e0845" : (zone.id === "mtmoon" ? "#374151" : "#599e39");
      const lightGreen = zone.isDistortion ? "#4c1d95" : (zone.id === "mtmoon" ? "#64748b" : "#7dc657");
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
          const trim = 6;
          ctx.fillStyle = darkGreen;
          if (nG) ctx.fillRect(ox, oy, ts, 4);
          if (sG) ctx.fillRect(ox, oy + ts - 4, ts, 4);
          if (wG) ctx.fillRect(ox, oy, 4, ts);
          if (eG) ctx.fillRect(ox + ts - 4, oy, 4, ts);
          ctx.fillStyle = baseGreen;
          if (nG) ctx.fillRect(ox, oy, ts, 2);
          if (sG) ctx.fillRect(ox, oy + ts - 2, ts, 2);
          if (wG) ctx.fillRect(ox, oy, 2, ts);
          if (eG) ctx.fillRect(ox + ts - 2, oy, 2, ts);

          ctx.fillStyle = darkGreen;
          for (let p = 4; p < ts - 4; p += 12) {
            if (nG) ctx.fillRect(ox + p, oy + 4, 4, 2);
            if (sG) ctx.fillRect(ox + p, oy + ts - trim, 4, 2);
            if (wG) ctx.fillRect(ox + 4, oy + p, 2, 4);
            if (eG) ctx.fillRect(ox + ts - trim, oy + p, 2, 4);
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
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.needsUpdate = true;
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
      const b64 = shadows[key];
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
        this.dirLight.position.set(tx + sx * 18, 16.5, tz + sz * 18);
        if (this.dirLight.target && this.dirLight.target.position) {
          this.dirLight.target.position.set(tx, 0, tz);
        }
        if (!isDist && this._baseSunPal) {
          const bp = this._baseSunPal;
          if (phase.nightFactor > 0.05) {
            this.dirLight.color.setHex(0x7aa8ff);
            this.dirLight.intensity = 0.34 + (1.0 - phase.nightFactor) * 0.28;
            if (this.hemiLight) {
              this.hemiLight.color.setHex(0x2b509e);
              this.hemiLight.groundColor.setHex(0x091022);
              this.hemiLight.intensity = 0.30;
            }
          } else if (phase.sunsetFactor > 0.05) {
            this.dirLight.color.setHex(0xfdba74);
            this.dirLight.intensity = bp.sunInt * (0.95 - phase.sunsetFactor * 0.12);
            if (this.hemiLight) {
              this.hemiLight.color.setHex(0xfde68a);
              this.hemiLight.groundColor.setHex(0x3f2e1e);
              this.hemiLight.intensity = bp.hemiInt;
            }
          } else {
            this.dirLight.color.setHex(bp.sunColor);
            this.dirLight.intensity = bp.sunInt;
            if (this.hemiLight) {
              this.hemiLight.color.setHex(bp.skyHemi);
              this.hemiLight.groundColor.setHex(bp.groundHemi);
              this.hemiLight.intensity = bp.hemiInt;
            }
          }
        }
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
          : new THREE.Vector3(-1.5, 1.5, -4.4);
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
          "backdrop-filter:blur(2.0px)", "-webkit-backdrop-filter:blur(2.0px)",
          "mask-image:linear-gradient(to bottom, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 80%, rgba(0,0,0,0.85) 100%)",
          "-webkit-mask-image:linear-gradient(to bottom, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 80%, rgba(0,0,0,0.85) 100%)",
          "background:radial-gradient(ellipse at center, rgba(255,220,160,0) 58%, rgba(12,18,32,0.20) 100%)"
        ].join(";");
        host.appendChild(ov);
      }
    },

    _addLanternGlow(targetGroup, scene, x, z, colorHex = 0xffaa44, intensity = 1.25, radius = 8.5) {
      if (THREE.PointLight && scene) {
        const pt = new THREE.PointLight(colorHex, intensity, radius, 1.8);
        pt.position.set(x, 2.2, z);
        scene.add(pt);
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
      const tex = this._loadB64Tex("prop_house", assets.house);
      const manifest = (typeof global.PG1_COLLISION_25D !== "undefined")
        ? global.PG1_COLLISION_25D.buildPropManifestEntry("house", x, z, w, h, 2.8)
        : null;

      // Exterior house stays intact & normal size (never stretched!)
      const houseMat = new THREE.MeshStandardMaterial({
        map: tex, transparent: true, alphaTest: 0.35, roughness: 0.86, metalness: 0.04, side: THREE.DoubleSide
      });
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
      const houseMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), houseMat);
      houseMesh.position.set(x, h * 0.48, z);
      houseMesh.rotation.x = -0.18;
      this.exteriorGroup.add(houseMesh);

      const shadowMesh = this._addSilhouetteShadow(this.exteriorGroup, "house", x, z, w, h);
      this.envProps.push({ mesh: houseMesh, mat: houseMat, x, z, w, h, shMesh: shadowMesh, isHouse: true });
      if (manifest) this.polyColliders.push(manifest);

      // Spacious RPG Interior Group (14 x 10 on Floor 1, 12 x 8.5 on Floor 2)
      const intGroup = new THREE.Group();
      intGroup.visible = false;
      worldGroup.add(intGroup);
      this.interiorGroup = intGroup;

      const woodTex = this._createWoodPlankTexture("#9c6b43");
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9, side: THREE.DoubleSide });
      const beamMat = new THREE.MeshStandardMaterial({ color: 0x3f2614, roughness: 0.92, side: THREE.DoubleSide });

      // --- FLOOR 1 (Spacious 14x10: Sala central + Cuarto Izquierdo + Cuarto Derecho + Escaleras) ---
      const f1Group = new THREE.Group();
      intGroup.add(f1Group);

      const f1Floor = new THREE.Mesh(
        new THREE.PlaneGeometry(14.0, 10.0),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88, side: THREE.DoubleSide })
      );
      f1Floor.rotation.x = -Math.PI / 2;
      f1Floor.position.set(0, 0.02, -5.0);
      f1Group.add(f1Floor);

      // Upright 3D back wall & side walls
      const f1BackWall = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 3.2), wallMat);
      f1BackWall.position.set(0, 1.6, -10.0);
      f1Group.add(f1BackWall);

      const f1LeftWall = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 3.2), wallMat);
      f1LeftWall.rotation.y = Math.PI / 2;
      f1LeftWall.position.set(-7.0, 1.6, -5.0);
      f1Group.add(f1LeftWall);

      const f1RightWall = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 3.2), wallMat);
      f1RightWall.rotation.y = -Math.PI / 2;
      f1RightWall.position.set(7.0, 1.6, -5.0);
      f1Group.add(f1RightWall);

      // Room dividers separating Left Bedroom & Right Bedroom from Central Living Room (with doorways!)
      [[-2.8, -8.5, 3.0], [-2.8, -1.7, 3.4], [2.8, -8.5, 3.0], [2.8, -1.7, 3.4]].forEach(([wx, wz, len]) => {
        const div = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.7), beamMat);
        div.rotation.y = Math.PI / 2;
        div.position.set(wx, 1.35, wz);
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
      addFlatProp(f1Group, "rug", 0, 0.04, -4.6, 3.6, 2.8);
      addFlatProp(f1Group, "tv", 0, 0.05, -7.2, 1.8, 1.2);
      addFlatProp(f1Group, "sofa", -1.4, 0.05, -4.6, 1.3, 2.2);
      addInteriorSprite(f1Group, "bed", -5.2, 0.06, -7.6, 2.1, 2.7, 0, true);
      addFlatProp(f1Group, "desk", -5.4, 0.05, -2.5, 1.8, 1.3);
      addInteriorSprite(f1Group, "bed", 5.2, 0.06, -7.6, 2.1, 2.7, 0, true);
      addFlatProp(f1Group, "desk", 5.4, 0.05, -2.5, 1.8, 1.3);
      addInteriorSprite(f1Group, "stairs", 1.3, 0.02, -8.9, 2.0, 2.6);
      addFlatProp(f1Group, "rug", 0, 0.04, -0.5, 2.0, 1.0); // Exit doormat

      // --- FLOOR 2 (Cuarto Superior + Balcón al Mundo 2.5D con barandal pixel-art) ---
      const f2Group = new THREE.Group();
      f2Group.visible = false;
      intGroup.add(f2Group);

      const f2Floor = new THREE.Mesh(
        new THREE.PlaneGeometry(12.0, 8.2),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.86, side: THREE.DoubleSide })
      );
      f2Floor.rotation.x = -Math.PI / 2;
      f2Floor.position.set(-1.5, 2.8, -8.5);
      f2Group.add(f2Floor);

      const f2BackWall = new THREE.Mesh(new THREE.PlaneGeometry(12.0, 2.8), wallMat);
      f2BackWall.position.set(-1.5, 4.2, -12.6);
      f2Group.add(f2BackWall);

      const f2LeftWall = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 2.8), wallMat);
      f2LeftWall.rotation.y = Math.PI / 2;
      f2LeftWall.position.set(-7.5, 4.2, -8.5);
      f2Group.add(f2LeftWall);

      const f2RightWall = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 2.8), wallMat);
      f2RightWall.rotation.y = -Math.PI / 2;
      f2RightWall.position.set(4.5, 4.2, -8.5);
      f2Group.add(f2RightWall);

      // Divider wall between Floor 2 Bedroom (left) and Stair Landing (right), open toward front balcony
      const f2Div = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), beamMat);
      f2Div.rotation.y = Math.PI / 2;
      f2Div.position.set(-1.1, 4.1, -10.8);
      f2Group.add(f2Div);

      // Solid front walls on left & right; ONLY a small centered balcony entrance in the middle (x: -3.3..0.3)!
      const f2FrontLeft = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8), wallMat);
      f2FrontLeft.position.set(-5.4, 4.2, -5.6);
      f2Group.add(f2FrontLeft);

      const f2FrontRight = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8), wallMat);
      f2FrontRight.position.set(2.4, 4.2, -5.6);
      f2Group.add(f2FrontRight);

      // Small centered balcony railing (x = -1.5, width = 3.6, strictly non-exitable!)
      addInteriorSprite(f2Group, "balcony_rail", -1.5, 2.8, -4.4, 3.6, 1.35, -0.10);

      // Floor 2 Bedroom furniture (bed flat on floor!) + Stairs back down
      addInteriorSprite(f2Group, "bed", -5.2, 2.85, -10.2, 2.1, 2.7, 0, true);
      addFlatProp(f2Group, "desk", -2.6, 2.84, -11.4, 2.0, 1.3);
      addFlatProp(f2Group, "rug", -4.2, 2.83, -8.4, 3.0, 2.2);
      addInteriorSprite(f2Group, "stairs", 2.8, 2.82, -10.8, 2.0, 2.6);

      let interiorLight = null;
      if (THREE.PointLight && scene) {
        interiorLight = new THREE.PointLight(0xffd28a, 0, 18, 1.4);
        interiorLight.position.set(0, 4.2, -5.5);
        scene.add(interiorLight);
        this.lanternLights.push({ light: interiorLight, baseInt: 0, phase: 0, isInterior: true });
      }

      this.houseState = {
        x, z,
        doorX: x - 0.35, // Aligned directly with the wooden door on the house sprite!
        doorZ: z + 1.05,
        floor: 0, // 0=outside, 1=Floor 1, 2=Floor 2
        stairCooldown: 0,
        houseMesh, houseMat,
        intGroup, f1Group, f2Group,
        interiorLight, shadowMesh
      };
    },

    _clampHouseInterior(floor, nx, nz) {
      if (floor === 1) {
        // Spacious 14x10 Floor 1 with walls separating the 2 bedrooms (doorway gaps at z in [-6.8, -3.5])
        const regions = [
          { x0: -2.55, x1: 2.55, z0: -9.4, z1: -0.4 },  // Sala central + entrada + escaleras
          { x0: -6.45, x1: -3.05, z0: -9.4, z1: -0.6 }, // Cuarto izquierdo
          { x0: -3.15, x1: -2.45, z0: -6.7, z1: -3.5 }, // Puerta cuarto izquierdo
          { x0: 3.05, x1: 6.45, z0: -9.4, z1: -0.6 },   // Cuarto derecho
          { x0: 2.45, x1: 3.15, z0: -6.7, z1: -3.5 }    // Puerta cuarto derecho
        ];
        const inAny = (x, z) => regions.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
        if (inAny(nx, nz)) return { x: nx, z: nz };
        if (inAny(nx, this.playerPos.z)) return { x: nx, z: this.playerPos.z };
        if (inAny(this.playerPos.x, nz)) return { x: this.playerPos.x, z: nz };
        return { x: this.playerPos.x, z: this.playerPos.z };
      }
      // Floor 2: Bedroom + Landing (z <= -6.0) + Small Centered Balcony Alcove ONLY in the middle (x in [-3.1, 0.1], z <= -4.95)
      const regions2 = [
        { x0: -6.9, x1: -1.1, z0: -11.9, z1: -6.05 }, // Cuarto del 2° piso
        { x0: -1.2, x1:  3.9, z0: -11.9, z1: -6.05 }, // Descanso / escaleras
        { x0: -3.1, x1:  0.1, z0: -6.2,  z1: -4.95 }  // Pequeño balcón central (solo al medio, bloqueado por barandal)
      ];
      const inR2 = (x, z) => regions2.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
      if (inR2(nx, nz)) return { x: nx, z: nz };
      if (inR2(nx, this.playerPos.z)) return { x: nx, z: this.playerPos.z };
      if (inR2(this.playerPos.x, nz)) return { x: this.playerPos.x, z: nz };
      return { x: this.playerPos.x, z: this.playerPos.z };
    },

    _addProp(targetGroup, key, x, z, w, h, opts = {}) {
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const b64 = assets[key];
      if (!b64) return null;
      const tex = this._loadB64Tex(`prop_${key}`, b64);
      const manifest = (typeof global.PG1_COLLISION_25D !== "undefined")
        ? global.PG1_COLLISION_25D.buildPropManifestEntry(key, x, z, w, h, opts.radius || 0.8)
        : null;

      const tilt = opts.tilt !== undefined ? opts.tilt : -0.22;
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.35,
        roughness: 0.86,
        metalness: 0.04,
        side: THREE.DoubleSide
      });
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
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, h * 0.48, z);
      mesh.rotation.x = tilt;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      targetGroup.add(mesh);

      const shMesh = this._addSilhouetteShadow(targetGroup, key, x, z, w, h);
      this.envProps.push({ mesh, mat, x, z, w, h, shMesh });

      if (manifest && !opts.noCollide) this.polyColliders.push(manifest);
      if (opts.radius && opts.radius > 0 && !opts.noCollide) this.obstacles.push({ x, z, r: opts.radius });
      return mesh;
    },

    // 3, 4 & 6. Pixel-Perfect Lake + Zero-Camera Foot-Anchored Reflections + Dirty Flags + Selective Lantern Glow
    _buildLakeAndReflections(targetGroup, cx, cz, w, d) {
      if (typeof THREE === "undefined" || !THREE.ShaderMaterial) return;
      const minX = cx - w * 0.5, maxX = cx + w * 0.5;
      const minZ = cz - d * 0.5, maxZ = cz + d * 0.5;

      // Split lake water collider into North & South basins so the wooden bridge across the middle is walkable!
      const bridgeHalfZ = 1.12;
      this.polyColliders.push({
        kind: "lake_n", x: cx, z: (minZ + cz - bridgeHalfZ) * 0.5, r: 2.0,
        box: { minX: minX - 0.35, maxX: maxX + 0.35, minZ: minZ - 0.35, maxZ: cz - bridgeHalfZ }
      });
      this.polyColliders.push({
        kind: "lake_s", x: cx, z: (cz + bridgeHalfZ + maxZ) * 0.5, r: 2.0,
        box: { minX: minX - 0.35, maxX: maxX + 0.35, minZ: cz + bridgeHalfZ, maxZ: maxZ + 0.35 }
      });
      this._lakeBridgeBounds = { minX: minX - 0.35, maxX: maxX + 0.35, minZ: cz - bridgeHalfZ, maxZ: cz + bridgeHalfZ };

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
        if (typeof THREE.Vector2 !== "undefined") bMat.normalScale = new THREE.Vector2(1.2, 1.2);
        this._ensureSpriteNormalAndEmissive("bridge", assets.bridge, (nTex) => { bMat.normalMap = nTex; bMat.needsUpdate = true; });
        const bridgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.9, 2.75), bMat);
        bridgeMesh.rotation.x = -Math.PI / 2 + 0.14;
        bridgeMesh.position.set(cx, 0.15, cz);
        lakeGroup.add(bridgeMesh);
      }
    },

    _addInteractiveChests(targetGroup) {
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      this.interactiveChests = [];
      const specs = [
        { x: 15.1, z: -6.8, reward: { poke: 3 }, label: "+3 Poké Balls" },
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
            if (e.code === "KeyE" && this._latestCtx) this.openNearestChest(this._latestCtx.state);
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
        this.companion = { group, mesh, mat, pos: group.position, pokeId: -1, anim: { tex: null, frames: 1, lastFrame: -1 } };
      }

      const comp = this.companion;
      const hideComp = (this.battleState && this.battleState.active) || (this.houseState && this.houseState.floor === 1);
      comp.group.visible = !hideComp;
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
      this.sunShadows = [];
      this.parallaxHorizon = null;
      this.houseState = null;

      this.worldGroupRef = worldGroup;
      this.companion = null;
      this.exteriorGroup = new THREE.Group();
      worldGroup.add(this.exteriorGroup);

      if (Array.isArray(this.lanternLights)) {
        this.lanternLights.forEach(l => { if (l.light && l.light.parent) l.light.parent.remove(l.light); });
      }
      this.lanternLights = [];
      this.battleState = null;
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
      const outerMeadowCol = zone.isDistortion ? 0x2e1065 : (zone.id === "mtmoon" ? 0x4b5563 : 0x6ab547);
      const outerFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(110, 110),
        new THREE.MeshStandardMaterial({ color: outerMeadowCol, roughness: 0.98, metalness: 0.0 })
      );
      outerFloor.rotation.x = -Math.PI / 2;
      outerFloor.position.y = -0.02;
      this.exteriorGroup.add(outerFloor);

      const groundTex = this.createFarmGroundTexture(zone, pal, rand);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(54, 54),
        new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96, metalness: 0.0 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.exteriorGroup.add(floor);

      // Interactive 2-Story House (spacious interior, normal exterior)
      this._buildInteractiveHouse(worldGroup, scene, -1.5, -7.2, 7.6, 8.6);
      this._addProp(this.exteriorGroup, "well", 4.6, -5.8, 2.4, 2.4, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "barrel", -5.8, -5.2, 1.35, 1.65, { radius: 0.65 });
      this._addProp(this.exteriorGroup, "barrel", -4.7, -5.6, 1.25, 1.55, { radius: 0.6 });
      this._addProp(this.exteriorGroup, "bench", 2.8, -3.5, 2.4, 1.4, { radius: 0.8 });
      this._addProp(this.exteriorGroup, "sign", -3.4, -2.5, 1.5, 1.8, { radius: 0.55 });
      // Nano Banana pixel-art street lanterns + warm point lights
      [
        [-3.8, -4.5, 1.35, 9.5],
        [ 3.2, -4.5, 1.25, 9.0],
        [ 6.3, -3.5, 1.35, 9.5],
        [14.6, -4.8, 1.20, 8.5],
        [-2.5,  6.8, 1.15, 8.5]
      ].forEach(([lx, lz, lint, ldist]) => {
        this._addProp(this.exteriorGroup, "lantern", lx, lz, 1.55, 3.45, { radius: 0.45, tilt: -0.2 });
        this._addLanternGlow(this.exteriorGroup, scene, lx, lz, 0xffaa44, lint, ldist);
      });
      this._addLanternGlow(this.exteriorGroup, scene, -1.5, -4.4, 0xffaa44, 1.15, 8.5);

      [-12, -8, -4, 4, 8, 12].forEach(fx => {
        this._addProp(this.exteriorGroup, "fence_h", fx, -14.5, 3.8, 1.35, { radius: 1.1 });
        if (Math.abs(fx) >= 4) this._addProp(this.exteriorGroup, "fence_h", fx, 14.5, 3.8, 1.35, { radius: 1.1 });
      });
      this._addProp(this.exteriorGroup, "fence_h", 7.8, -1.8, 3.6, 1.3, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "fence_h", 11.4, -1.8, 3.6, 1.3, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "fence_turn", 13.8, -1.2, 2.8, 2.8, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "fence_h", -9.5, 3.8, 3.6, 1.3, { radius: 1.0 });
      this._addProp(this.exteriorGroup, "fence_h", -13.1, 3.8, 3.6, 1.3, { radius: 1.0 });

      // Two complete horizontal rows of trees behind the north fences (z=-16.8 & z=-19.8)
      for (let tx = -24; tx <= 24; tx += 3.5) {
        this._addProp(this.exteriorGroup, "tree", tx, -16.8, 5.2, 6.4, { radius: 1.4, tilt: -0.2 });
        this._addProp(this.exteriorGroup, "tree", tx + 1.7, -19.8, 5.4, 6.6, { radius: 1.4, tilt: -0.2, noCollide: true });
      }

      // Perimeter trees along left (x=-16.8), right (x=+16.8), and bottom (z=+15.8) walkable borders
      for (let tz = -13.5; tz <= 15.5; tz += 3.6) {
        this._addProp(this.exteriorGroup, "tree", -16.8, tz, 5.2, 6.4, { radius: 1.4, tilt: -0.2 });
        this._addProp(this.exteriorGroup, "tree", 16.8, tz, 5.2, 6.4, { radius: 1.4, tilt: -0.2 });
      }
      for (let tx = -13.5; tx <= 13.5; tx += 3.6) {
        this._addProp(this.exteriorGroup, "tree", tx, 16.0, 5.2, 6.4, { radius: 1.4, tilt: -0.2 });
      }
      [[-11, -10], [9.2, -10.6], [12.8, -10.6]].forEach(([tx, tz]) => {
        this._addProp(this.exteriorGroup, "tree", tx, tz, 5.2, 6.4, { radius: 1.4, tilt: -0.2 });
      });
      // Small Lake on the right side of the house with zero-camera pixel-perfect reflections
      this._buildLakeAndReflections(this.exteriorGroup, 10.6, -6.8, 7.6, 5.4);
      this._addInteractiveChests(this.exteriorGroup);

      const rockKeys = ["rock1", "rock2", "rock3"];
      for (let i = 0; i < 8; i++) {
        const rx = (rand() - 0.5) * 24;
        const rz = (rand() - 0.5) * 22;
        if (Math.hypot(rx, rz - 2.5) < 4.5 || Math.abs(rx) < 2.8 || Math.abs(rz) < 2.2) continue;
        if (rx >= 6.0 && rx <= 15.0 && rz >= -10.4 && rz <= -3.0) continue;
        if (this.obstacles.some(o => Math.hypot(o.x - rx, o.z - rz) < 2.6)) continue;
        this._addProp(this.exteriorGroup, rockKeys[i % rockKeys.length], rx, rz, 2.3, 2.0, { radius: 0.9 });
      }

      const bushKeys = ["bush_red", "bush_pink", "bush_yel", "bush_group"];
      const bushCoords = [
        [-7, -1], [-11, -1], [-10, 8], [-6, 10],
        [7, 3], [11, 4], [10, 10], [6, 11],
        [-12, -6], [12.8, -10.3], [0, 11], [-4, 6]
      ];
      const leafTexGreen = this._createLeafTexture("#4ade80");
      const leafTexGold  = this._createLeafTexture("#fde047");

      bushCoords.forEach(([gx, gz], idx) => {
        const jx = gx + (rand() - 0.5) * 1.2;
        const jz = gz + (rand() - 0.5) * 1.2;
        if (this.obstacles.some(o => Math.hypot(o.x - jx, o.z - jz) < 2.0)) return;
        const bk = bushKeys[idx % bushKeys.length];

        const bMat = new THREE.MeshStandardMaterial({
          transparent: true, alphaTest: 0.35, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
        });
        const gGroup = new THREE.Group();
        const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.2), bMat);
        bMesh.rotation.x = -0.22;
        bMesh.castShadow = false;
        gGroup.add(bMesh);
        gGroup.position.set(jx, 1.0, jz);
        this.exteriorGroup.add(gGroup);
        this._addSilhouetteShadow(this.exteriorGroup, bk, jx, jz, 2.55, 2.0, { opacity: 0.74 });

        const patch = {
          x: jx, z: jz, mesh: gGroup, mat: bMat, w: 2.65, h: 2.2, baseY: 1.0, hasPokemon: false,
          bushTex: null, lastFrame: -1, leaves: []
        };

        for (let l = 0; l < 6; l++) {
          const lMat = new THREE.MeshBasicMaterial({
            map: l % 2 === 0 ? leafTexGreen : leafTexGold,
            transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false
          });
          const lMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), lMat);
          lMesh.visible = false;
          this.exteriorGroup.add(lMesh);
          const side = l % 2 === 0 ? -1 : 1;
          patch.leaves.push({
            mesh: lMesh, mat: lMat, side,
            age: l * 0.32, life: 1.6 + (l % 3) * 0.25,
            startX: jx + side * (0.9 + (l % 3) * 0.22),
            startY: 1.25 + (l % 2) * 0.35,
            startZ: jz + ((l % 3) - 1) * 0.28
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

        ctx.grassPatches.push(patch);
      });

      const walkTex = this._ensureDawnTextures();
      const pMat = new THREE.MeshStandardMaterial({
        map: walkTex,
        transparent: true,
        alphaTest: 0.35,
        roughness: 0.78,
        metalness: 0.06,
        side: THREE.DoubleSide
      });
      if (typeof THREE.Vector2 !== "undefined") pMat.normalScale = new THREE.Vector2(1.35, 1.35);
      if (assets.dawn_walk) {
        this._ensureSpriteNormalAndEmissive("dawn_walk", assets.dawn_walk, (nTex) => {
          pMat.normalMap = nTex;
          pMat.needsUpdate = true;
        });
      }
      this.playerMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 2.38), pMat);
      this.playerMesh.position.set(this.playerPos.x, 1.15, this.playerPos.z);
      this.playerMesh.rotation.x = -0.18;
      this.playerMesh.castShadow = false;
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

      this._applySunLighting();

      this._camCurPos = new THREE.Vector3(this.playerPos.x, 12.2, this.playerPos.z + 11.2);
      this._camCurLook = new THREE.Vector3(this.playerPos.x, 0.6, this.playerPos.z - 0.5);
      if (camera) {
        camera.position.copy(this._camCurPos);
        camera.lookAt(this._camCurLook);
      }

      const descEl = document.getElementById("hudZoneDesc");
      if (descEl) descEl.textContent = `Semilla: ${state.seed} · Mundo 2.5D · Acércate a la puerta de la casa para entrar`;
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
        transparent: true, alphaTest: 0.25, roughness: 0.72, metalness: 0.0,
        emissive: 0x000000, emissiveIntensity: 0, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), mat);
      mesh.position.y = 1.3;
      mesh.rotation.x = -0.28; // Tilted slightly upward to catch directional sun light!
      mesh.castShadow = false;
      group.add(mesh);

      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 24),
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
          ctx.drawImage(img, 0, 0, fw, fh, 0, 0, fw, fh);
          const idata = ctx.getImageData(0, 0, fw, fh).data;
          let maxY = fh - 1, found = false;
          for (let y = fh - 1; y >= 0 && !found; y--) {
            for (let x = 0; x < fw; x++) {
              if (idata[(y * fw + x) * 4 + 3] > 20) { maxY = y; found = true; break; }
            }
          }
          const emptyBottom = (fh - 1 - maxY) / fh;
          mesh.position.y = 1.3 - emptyBottom * 2.6 + 0.05;
        } catch (_) {}

        const tex = new THREE.Texture(img);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.repeat.set(1 / frames, 1);
        tex.offset.set(0, 0);
        tex.needsUpdate = true;
        anim.tex = tex;
        anim.frames = frames;
        mat.map = tex;
        mat.needsUpdate = true;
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
        ally: proj(aWorld, 1.15),
        enemy: proj(eWorld, 1.15)
      };
    },

    _makeBiomeCircle(biomeInfo) {
      const zoneId = biomeInfo && biomeInfo.zoneId ? biomeInfo.zoneId : "pallet";
      const circleMat = new THREE.MeshStandardMaterial({
        map: this._createBiomeCircleFallbackTex(zoneId),
        transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.94, side: THREE.DoubleSide
      });
      const circleMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.85), circleMat);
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
      allyCircle.position.set(-1.45, 0.018, 0.35);
      stageGroup.add(allyCircle);

      const enemyCircle = this._makeBiomeCircle(biomeInfo);
      enemyCircle.position.set(2.95, 0.018, -1.65);
      stageGroup.add(enemyCircle);

      const allyId = allyMember ? allyMember.id : 1;
      const allyObj = this._makePokemonPlane(allyId, true, biomeInfo);
      allyObj.group.position.set(-1.45, 0, 0.35);
      stageGroup.add(allyObj.group);

      const enemyObj = this._makePokemonPlane(enemyPoke ? enemyPoke.id : 16, false, biomeInfo);
      enemyObj.group.position.set(2.95, 0, -1.65);
      stageGroup.add(enemyObj.group);

      worldGroup.add(stageGroup);

      if (this.playerMesh) {
        this.playerMesh.position.set(cx - 3.4, 1.12, cz + 1.4);
        this.playerShadow.position.set(cx - 3.4, 0.03, cz + 1.4);
        if (this._dawnWalkTex) {
          this.playerMesh.material.map = this._dawnWalkTex;
          this._dawnWalkTex.offset.set(0, 1 - (3 + 1) / 4);
          this.playerMesh.material.needsUpdate = true;
        }
      }

      // Hide any bushes/props blocking the ally/enemy Pokémon or camera corridor during battle
      const hiddenItems = [];
      const axW = cx - 1.45, azW = cz + 0.35;
      const exW = cx + 2.95, ezW = cz - 1.65;
      const isBlocking = (px, pz, r = 0) => {
        if (Math.hypot(px - axW, pz - azW) < 2.8 + r) return true;
        if (Math.hypot(px - exW, pz - ezW) < 3.2 + r) return true;
        // Corridor between camera (cx - 2.6, cz + 9.2) and enemy (exW, ezW)
        if (px > cx - 3.2 && px < exW + 2.2 && pz > ezW - 1.2 && pz < cz + 4.8) return true;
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

      this.battleState = {
        active: true, stageGroup, cx, cz, allyObj, enemyObj, allyAnim: null, enemyAnim: null, hiddenItems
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

      if (this.playerMesh && this.playerPos) {
        this.playerMesh.position.set(this.playerPos.x, (this.playerPos.y || 0) + 1.12, this.playerPos.z);
        if (this.playerShadow) this.playerShadow.position.set(this.playerPos.x, (this.playerPos.y || 0) + 0.03, this.playerPos.z);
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
        const tsEl = document.getElementById("pg1Hd2dTiltShift");
        if (tsEl) tsEl.style.opacity = inBattle ? "0" : "1";
      }
      const tx = inBattle ? (this.battleState.cx + 0.4) : (this.playerPos ? this.playerPos.x : 0);
      const tz = inBattle ? (this.battleState.cz - 0.3) : (this.playerPos ? this.playerPos.z : 0);
      const cx = camera.position.x;
      const cz = camera.position.z;
      const dzTotal = (cz - tz) || 0.001;
      const lerpK = 1 - Math.exp(-10 * dt);

      const applyFade = (obj, objX, objZ, objW, objH, isBush) => {
        if (!obj || !obj.mat) return;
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
        applyFade(p, p.x, p.z, p.w, p.h, false);
      }
      if (Array.isArray(grassPatches)) {
        for (let i = 0; i < grassPatches.length; i++) {
          const gp = grassPatches[i];
          if (gp && gp.mat) applyFade(gp, gp.x, gp.z, gp.w || 2.65, gp.h || 2.2, true);
        }
      }
    },

    _syncHouseInteriorState(dt) {
      const hs = this.houseState;
      if (!hs) return;
      if (hs.stairCooldown > 0) hs.stairCooldown = Math.max(0, hs.stairCooldown - dt);

      const inHouse = hs.floor > 0;
      if (hs.intGroup) hs.intGroup.visible = inHouse;
      if (hs.f1Group) hs.f1Group.visible = hs.floor === 1;
      if (hs.f2Group) hs.f2Group.visible = hs.floor === 2;
      // Floor 1 immerses inside the spacious 14x10 interior; Floor 2 shows the exterior village through the open front windows!
      if (this.exteriorGroup) this.exteriorGroup.visible = hs.floor !== 1;
      if (hs.houseMesh) hs.houseMesh.visible = hs.floor === 0;
      if (hs.shadowMesh) hs.shadowMesh.visible = hs.floor === 0;
      if (hs.interiorLight) hs.interiorLight.intensity = inHouse ? 1.35 : 0;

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
      if (!activeBattle && state.started && state.starterChosen) {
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
        const speed = (this.isRunning ? 10.0 : 6.2) * dt;

        if (len > 0.05) {
          dx /= len; dz /= len;
          const nx = Math.max(-15.5, Math.min(15.5, this.playerPos.x + dx * speed));
          const nz = Math.max(-13.8, Math.min(14.5, this.playerPos.z + dz * speed));

          if (this.houseState && this.houseState.floor > 0) {
            const clamped = this._clampHouseInterior(this.houseState.floor, nx, nz);
            this.playerPos.x = clamped.x;
            this.playerPos.z = clamped.z;
          } else if (typeof global.PG1_COLLISION_25D !== "undefined" && Array.isArray(this.polyColliders) && this.polyColliders.length) {
            const hbR = (this.playerHitbox && this.playerHitbox.radius) || 0.45;
            const resolved = global.PG1_COLLISION_25D.resolveCircleConvexPolys(nx, nz, hbR, this.polyColliders);
            this.playerPos.x = Math.max(-15.5, Math.min(15.5, resolved.x));
            this.playerPos.z = Math.max(-13.8, Math.min(14.5, resolved.z));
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
        const hs = this.houseState;
        if (hs && hs.stairCooldown <= 0) {
          const descEl = typeof document !== "undefined" ? document.getElementById("hudZoneDesc") : null;
          if (hs.floor === 0) {
            const dDoor = Math.hypot(this.playerPos.x - hs.doorX, this.playerPos.z - hs.doorZ);
            if (dDoor < 1.05 && (dz < -0.2 || this.playerPos.z < hs.doorZ - 0.15)) {
              hs.floor = 1;
              hs.stairCooldown = 0.65;
              this.playerPos.set(0, 0, -1.3);
              if (descEl) descEl.textContent = "Casa (1° Piso): Sala y 2 Cuartos · Sube por las escaleras al fondo a la derecha";
            }
          } else if (hs.floor === 1) {
            if (this.playerPos.x >= 0.3 && this.playerPos.x <= 2.4 && this.playerPos.z <= -7.9) {
              hs.floor = 2;
              hs.stairCooldown = 0.75;
              this.playerPos.set(1.5, 2.8, -10.5);
              if (descEl) descEl.textContent = "Casa (2° Piso): Cuarto y Balcón al Mundo 2.5D · Vuelve por las escaleras";
            } else if (Math.abs(this.playerPos.x) < 1.3 && this.playerPos.z > -0.85 && dz > 0.15) {
              hs.floor = 0;
              hs.stairCooldown = 0.65;
              this.playerPos.set(hs.doorX, 0, hs.doorZ + 0.55);
              if (descEl) descEl.textContent = `Semilla: ${state.seed} · Mundo 2.5D · Acércate a la puerta de la casa para entrar`;
            }
          } else if (hs.floor === 2) {
            if (this.playerPos.x >= 1.9 && this.playerPos.z <= -9.8 && this.playerPos.z >= -11.8 && dx > 0.15) {
              hs.floor = 1;
              hs.stairCooldown = 0.75;
              this.playerPos.set(1.2, 0, -7.2);
              if (descEl) descEl.textContent = "Casa (1° Piso): Sala y 2 Cuartos · Sube por las escaleras al fondo a la derecha";
            }
          }
        }

        const activeTex = (moved && this.isRunning && this._dawnRunTex) ? this._dawnRunTex : this._dawnWalkTex;
        if (activeTex && this.playerMesh.material.map !== activeTex) {
          this.playerMesh.material.map = activeTex;
          this.playerMesh.material.needsUpdate = true;
          this._lastKey = "";
        }

        const walkSeq = [0, 1, 0, 2];
        const runSeq = [0, 1, 2, 3, 4, 5];
        const isRunFrame = moved && this.isRunning && this._dawnRunTex;
        const totalCols = isRunFrame ? 6 : 3;
        const col = moved ? (isRunFrame ? runSeq[Math.floor(this.walkTime) % 6] : walkSeq[Math.floor(this.walkTime) % 4]) : 0;
        const row = this.playerDir;
        const fKey = `${this.isRunning ? "R" : "W"}:${row}:${col}`;
        if (activeTex && fKey !== this._lastKey) {
          this._lastKey = fKey;
          activeTex.offset.set(col / totalCols, 1 - (row + 1) / 4);
        }

        const bob = moved ? Math.abs(Math.sin(this.walkTime * Math.PI * 0.5)) * 0.07 : Math.sin(now * 0.0028) * 0.015;
        const sway = moved ? Math.sin(this.walkTime * Math.PI * 0.5) * (isRunFrame ? 0.055 : 0.035) : 0;
        const sqY = moved ? (1.0 - Math.abs(Math.sin(this.walkTime * Math.PI * 0.5)) * 0.04) : (1.0 + Math.sin(now * 0.0028) * 0.012);
        this.playerMesh.scale.set(isRunFrame ? 1.05 : 0.95, sqY, 1.0);
        this.playerMesh.rotation.z = sway;
        this.playerMesh.position.set(this.playerPos.x, (this.playerPos.y || 0) + 1.15 + bob, this.playerPos.z);

        // Environmental shadow & lantern light reflection on the character
        if (this.playerMesh.material && this.playerMesh.material.color) {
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

        if (typeof PG1_PMD_COLLAB !== "undefined") {
          PG1_PMD_COLLAB.updateFollower3D(now, dt, this.playerPos, 0, moved);
        }

        if (moved && (!this.houseState || this.houseState.floor === 0)) {
          for (const gp of grassPatches) {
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

      this._applySunLighting();
      this._syncHouseInteriorState(dt);
      if ((!this.houseState || this.houseState.floor === 0) && this._lakeBridgeBounds && this.playerPos) {
        const b = this._lakeBridgeBounds;
        const onBr = this.playerPos.x >= b.minX && this.playerPos.x <= b.maxX && this.playerPos.z >= b.minZ && this.playerPos.z <= b.maxZ;
        const targetBy = onBr ? 0.22 : 0;
        this.playerPos.y += (targetBy - (this.playerPos.y || 0)) * Math.min(1, dt * 12);
      }
      this._syncCompanionFollower(now, dt, moved, state);
      if (typeof document !== "undefined") {
        const cBtn = document.getElementById("pg1ChestPrompt");
        if (cBtn) {
          const nearC = (!this.houseState || this.houseState.floor === 0) && (!this.battleState || !this.battleState.active)
            && Array.isArray(this.interactiveChests)
            && this.interactiveChests.some(c => !c.opened && Math.hypot(c.x - this.playerPos.x, c.z - this.playerPos.z) < 2.15);
          cBtn.classList.toggle("hidden", !nearC);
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
            const nightBoost = (this._webgpu && this._webgpu.zoneMode === 1) ? 1.45 : 1.0;
            ll.light.intensity = ll.baseInt * nightBoost + Math.sin(now * 0.0045 + ll.phase) * 0.12;
          }
        }
      }

      grassPatches.forEach((gp, i) => {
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

      if (this.battleState && this.battleState.active) {
        const bs = this.battleState;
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

        let ax = -1.45 + (bs.aUx || 0) * 0.025, az = 0.35, ay = -(bs.aUy || 0) * 0.015;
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
              bs.allyObj.group.scale.set(1, 1, 1);
            }
            bs.allyAnim = null;
          } else if (bs.allyAnim.kind === "attack") {
            const k = Math.sin(p * Math.PI);
            ax += k * 1.15; az -= k * 0.65; ay += k * 0.35;
          } else if (bs.allyAnim.kind === "faint") {
            ay -= p * 1.35;
            bs.allyObj.group.scale.set(1 + p * 0.12, Math.max(0.15, 1 - p * 0.85), 1);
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

        let ex = 2.95 + (bs.eUx || 0) * 0.025, ez = -1.65, ey = -(bs.eUy || 0) * 0.015;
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
              bs.enemyObj.group.scale.set(1, 1, 1);
            }
            bs.enemyAnim = null;
          } else if (bs.enemyAnim.kind === "attack") {
            const k = Math.sin(p * Math.PI);
            ex -= k * 1.15; ez += k * 0.65; ey += k * 0.35;
          } else if (bs.enemyAnim.kind === "faint") {
            ey -= p * 1.35;
            bs.enemyObj.group.scale.set(1 + p * 0.12, Math.max(0.15, 1 - p * 0.85), 1);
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
        let wantPos, wantLook;
        if (this.battleState && this.battleState.active) {
          const bs = this.battleState;
          wantPos = new THREE.Vector3(bs.cx - 2.6, 5.4, bs.cz + 9.2);
          wantLook = new THREE.Vector3(bs.cx + 0.45, 0.35, bs.cz - 0.55);
        } else if (this.houseState && this.houseState.floor === 2) {
          const onBalcony = this.playerPos.z > -6.6;
          wantPos = new THREE.Vector3(this.playerPos.x, onBalcony ? 9.6 : 9.2, this.playerPos.z + (onBalcony ? 6.2 : 7.6));
          wantLook = new THREE.Vector3(this.playerPos.x, onBalcony ? 0.3 : 2.6, this.playerPos.z + (onBalcony ? 4.8 : -0.6));
        } else if (this.houseState && this.houseState.floor === 1) {
          wantPos = new THREE.Vector3(this.playerPos.x, 10.8, this.playerPos.z + 9.2);
          wantLook = new THREE.Vector3(this.playerPos.x, 0.7, this.playerPos.z - 0.8);
        } else {
          wantPos = new THREE.Vector3(this.playerPos.x, 12.2, this.playerPos.z + 11.2);
          wantLook = new THREE.Vector3(this.playerPos.x, 0.6, this.playerPos.z - 0.5);
        }
        if (!this._camCurPos) this._camCurPos = wantPos.clone();
        if (!this._camCurLook) this._camCurLook = wantLook.clone();
        const k = 1 - Math.exp(-7.5 * dt);
        this._camCurPos.lerp(wantPos, k);
        this._camCurLook.lerp(wantLook, k);
        camera.position.copy(this._camCurPos);
        camera.lookAt(this._camCurLook);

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
          compEl.textContent = `MUNDO 2.5D · ${dirLabels[this.playerDir] || "SUR"}`;
        }
      }
    }
  };

  global.PG1_WORLD_25D = PG1_WORLD_25D;
})(window);
