// Mundo Granja 2.5D Top-Down: Iluminación Calibrada, Dawn Animada por UV, Joystick Táctil Propio, Arbustos 16-Frame Strip (0 lag) + Hojas Cayendo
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
    _bushStrips: {}, // key -> THREE.CanvasTexture (16 frames horizontal strip)
    dirLight: null,
    hemiLight: null,
    obstacles: [],
    envProps: [],
    battleState: null,
    _camCurPos: null,
    _camCurLook: null,
    _lastKey: "",
    _texCache: {},

    _loadB64Tex(key, b64) {
      if (this._texCache[key]) return this._texCache[key];
      const tex = new THREE.Texture();
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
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

    // Build ONE 16-frame horizontal CanvasTexture strip per bush type (zero GPU uploads during gameplay!)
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
      window.addEventListener("blur", () => resetJoy());
    },

    createFarmGroundTexture(zone, pal, rand) {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 1024;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      // 1. Clean organic pixel-art meadow base (zero mirror-tile artifacts)
      const baseGreen = zone.isDistortion ? "#2e1065" : (zone.id === "mtmoon" ? "#4b5563" : "#6ab547");
      const darkGreen = zone.isDistortion ? "#1e0845" : (zone.id === "mtmoon" ? "#374151" : "#599e39");
      const lightGreen = zone.isDistortion ? "#4c1d95" : (zone.id === "mtmoon" ? "#64748b" : "#7dc657");
      ctx.fillStyle = baseGreen;
      ctx.fillRect(0, 0, 1024, 1024);

      const pxRng = (n) => {
        const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
        return s - Math.floor(s);
      };

      // Subtle grass blades & wildflowers scattered organically on 4px pixel grid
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

      // 2. Logical 16x16 layout: 0 = grass, 1 = dirt path/bed, 2 = cobblestone plaza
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

      // 3. Draw connected paths & plaza with clean rounded pixel-art grass borders
      for (let gy = 0; gy < 16; gy++) {
        for (let gx = 0; gx < 16; gx++) {
          const t = grid[gy][gx];
          if (t === 0) continue;
          const ox = gx * ts;
          const oy = gy * ts;

          if (t === 1) {
            // Warm sandy dirt road
            ctx.fillStyle = "#d5af6e";
            ctx.fillRect(ox, oy, ts, ts);
            for (let k = 0; k < 22; k++) {
              const rx = Math.floor(pxRng((gx * 31 + gy * 17 + k) * 5) * 15) * 4;
              const ry = Math.floor(pxRng((gx * 19 + gy * 43 + k) * 7) * 15) * 4;
              ctx.fillStyle = k % 3 === 0 ? "#e2c082" : (k % 3 === 1 ? "#c49b57" : "#b88c48");
              ctx.fillRect(ox + rx, oy + ry, 4, 4);
            }
          } else {
            // Clean interlocking cobblestone pavers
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

          // Smooth organic grass-to-path border ONLY where touching grass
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

          // Soft pixel tufts along border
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
        return { sunColor: 0xe879f9, sunInt: 0.7, skyHemi: 0x7e22ce, groundHemi: 0x0f0728, hemiInt: 0.45 };
      }
      if (isNight) {
        return { sunColor: 0x93c5fd, sunInt: 0.52, skyHemi: 0x3b82f6, groundHemi: 0x0f172a, hemiInt: 0.42 };
      }
      if (isEve || season === "autumn") {
        return { sunColor: 0xfdba74, sunInt: 0.72, skyHemi: 0xfde68a, groundHemi: 0x3f2e1e, hemiInt: 0.46 };
      }
      if (season === "winter") {
        return { sunColor: 0xe0f2fe, sunInt: 0.65, skyHemi: 0xf8fafc, groundHemi: 0x334155, hemiInt: 0.48 };
      }
      return { sunColor: 0xfff5e6, sunInt: 0.68, skyHemi: 0xdbeafe, groundHemi: 0x1e3a1e, hemiInt: 0.48 };
    },

    _addSilhouetteShadow(worldGroup, key, x, z, w, h, opts = {}) {
      const shadows = global.PG1_FARM_SHADOWS || {};
      const b64 = shadows[key];
      if (!b64) return null;
      const tex = this._loadB64Tex(`sh_${key}`, b64);
      const isCompact = key.startsWith("rock") || key.startsWith("bush") || key === "barrel" || key === "bench" || key === "well" || key === "sign" || key === "dawn";
      const sx = opts.scaleX || (isCompact ? 0.90 : 0.96);
      const sy = opts.scaleY || (isCompact ? 0.24 : 0.34);
      const sw = w * sx;
      const sh = h * sy;
      const mat = new THREE.MeshBasicMaterial({
        map: tex, transparent: true, opacity: opts.opacity || (isCompact ? 0.72 : 0.76),
        depthWrite: false, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = opts.angle !== undefined ? opts.angle : (isCompact ? -0.04 : -0.08);
      // With rotation.x = -PI/2, bottom of sprite (v=0) is at +sh/2 in Z; placing center at z - sh*0.38 anchors bottom directly under object base!
      mesh.position.set(x + sw * 0.04, opts.y || 0.025, z - sh * (isCompact ? 0.30 : 0.42));
      worldGroup.add(mesh);
      return mesh;
    },

    _addProp(worldGroup, key, x, z, w, h, opts = {}) {
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const b64 = assets[key];
      if (!b64) return null;
      const tex = this._loadB64Tex(`prop_${key}`, b64);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.35,
        roughness: 0.92,
        metalness: 0.0,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, h * 0.48, z);
      mesh.rotation.x = opts.tilt !== undefined ? opts.tilt : -0.22;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      worldGroup.add(mesh);
      const shMesh = this._addSilhouetteShadow(worldGroup, key, x, z, w, h);
      this.envProps.push({ mesh, mat, x, z, w, h, shMesh });
      if (opts.radius && opts.radius > 0) this.obstacles.push({ x, z, r: opts.radius });
      return mesh;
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

      // CRITICAL: Dial down the legacy 0.95 AmbientLight so the scene isn't overexposed/washed out
      scene.children.forEach(ch => {
        if (ch && ch.isAmbientLight) ch.intensity = 0.16;
      });

      this.mountAnalogJoystick();
      this.obstacles = [];
      this.envProps = [];
      this.battleState = null;
      if (!this.playerPos) this.playerPos = new THREE.Vector3(0, 0, 2.5);
      else this.playerPos.set(0, 0, 2.5);
      this.playerDir = 0;

      if (this.dirLight && this.dirLight.parent) this.dirLight.parent.remove(this.dirLight);
      if (this.dirLight && this.dirLight.target && this.dirLight.target.parent) this.dirLight.target.parent.remove(this.dirLight.target);
      if (this.hemiLight && this.hemiLight.parent) this.hemiLight.parent.remove(this.hemiLight);

      const lp = this.getLightingPalette(zone, (typeof state !== "undefined" ? state.season : "spring"));
      this.hemiLight = new THREE.HemisphereLight(lp.skyHemi, lp.groundHemi, lp.hemiInt);
      scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(lp.sunColor, lp.sunInt);
      this.dirLight.position.set(12, 22, 10);
      this.dirLight.castShadow = false;
      this.dirLight.shadow.mapSize.width = 1024;
      this.dirLight.shadow.mapSize.height = 1024;
      this.dirLight.shadow.camera.near = 2;
      this.dirLight.shadow.camera.far = 60;
      this.dirLight.shadow.camera.left = -24;
      this.dirLight.shadow.camera.right = 24;
      this.dirLight.shadow.camera.top = 24;
      this.dirLight.shadow.camera.bottom = -24;
      this.dirLight.shadow.bias = -0.0007;
      scene.add(this.dirLight);
      scene.add(this.dirLight.target);

      const skyCol = zone.isDistortion ? 0x0f0728 : pal.sky;
      scene.background = new THREE.Color(skyCol);
      scene.fog = new THREE.FogExp2(skyCol, 0.008);

      const groundTex = this.createFarmGroundTexture(zone, pal, rand);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(54, 54),
        new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96, metalness: 0.0 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      worldGroup.add(floor);

      // Farm landmarks
      this._addProp(worldGroup, "house", -1.5, -7.2, 7.6, 8.6, { radius: 2.8, tilt: -0.18 });
      this._addProp(worldGroup, "well", 4.6, -5.8, 2.4, 2.4, { radius: 1.0 });
      this._addProp(worldGroup, "barrel", -5.8, -5.2, 1.35, 1.65, { radius: 0.65 });
      this._addProp(worldGroup, "barrel", -4.7, -5.6, 1.25, 1.55, { radius: 0.6 });
      this._addProp(worldGroup, "bench", 2.8, -3.5, 2.4, 1.4, { radius: 0.8 });
      this._addProp(worldGroup, "sign", -3.4, -2.5, 1.5, 1.8, { radius: 0.55 });

      [-12, -8, -4, 4, 8, 12].forEach(fx => {
        this._addProp(worldGroup, "fence_h", fx, -14.5, 3.8, 1.35, { radius: 1.1 });
        if (Math.abs(fx) >= 4) this._addProp(worldGroup, "fence_h", fx, 14.5, 3.8, 1.35, { radius: 1.1 });
      });
      this._addProp(worldGroup, "fence_h", 7.8, -1.8, 3.6, 1.3, { radius: 1.0 });
      this._addProp(worldGroup, "fence_h", 11.4, -1.8, 3.6, 1.3, { radius: 1.0 });
      this._addProp(worldGroup, "fence_turn", 13.8, -1.2, 2.8, 2.8, { radius: 1.0 });
      this._addProp(worldGroup, "fence_h", -9.5, 3.8, 3.6, 1.3, { radius: 1.0 });
      this._addProp(worldGroup, "fence_h", -13.1, 3.8, 3.6, 1.3, { radius: 1.0 });

      [
        [-16, -15], [-10, -16], [10, -16], [16, -15],
        [-17, -9], [-17, -2], [-17, 6], [-17, 13],
        [17, -9], [17, -2], [17, 6], [17, 13],
        [-12, 16], [12, 16], [-11, -10], [11, -10]
      ].forEach(([tx, tz]) => {
        this._addProp(worldGroup, "tree", tx + (rand() - 0.5) * 1.2, tz + (rand() - 0.5) * 1.2, 5.2, 6.4, { radius: 1.4, tilt: -0.2 });
      });

      const rockKeys = ["rock1", "rock2", "rock3"];
      for (let i = 0; i < 8; i++) {
        const rx = (rand() - 0.5) * 26;
        const rz = (rand() - 0.5) * 24;
        if (Math.hypot(rx, rz - 2.5) < 4.5 || Math.abs(rx) < 2.8 || Math.abs(rz) < 2.2) continue;
        if (this.obstacles.some(o => Math.hypot(o.x - rx, o.z - rz) < 2.6)) continue;
        this._addProp(worldGroup, rockKeys[i % rockKeys.length], rx, rz, 2.3, 2.0, { radius: 0.9 });
      }

      // 16-Frame Looping Bushes (GPU offset.x only, zero lag!) + Side Falling Leaves
      const bushKeys = ["bush_red", "bush_pink", "bush_yel", "bush_group"];
      const assets = global.PG1_FARM_DAWN_ASSETS || {};
      const bushCoords = [
        [-7, -1], [-11, -1], [-10, 8], [-6, 10],
        [7, 3], [11, 4], [10, 10], [6, 11],
        [-12, -6], [12, -6], [0, 11], [-4, 6]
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
        worldGroup.add(gGroup);
        this._addSilhouetteShadow(worldGroup, bk, jx, jz, 2.55, 2.0, { opacity: 0.78 });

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
          worldGroup.add(lMesh);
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

      // Playable Dawn 2.5D Sprite (UV offset animation on GPU texture)
      const walkTex = this._ensureDawnTextures();
      const pMat = new THREE.MeshStandardMaterial({
        map: walkTex,
        transparent: true,
        alphaTest: 0.4,
        roughness: 0.9,
        metalness: 0.0,
        side: THREE.DoubleSide
      });
      this.playerMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.3), pMat);
      this.playerMesh.position.set(this.playerPos.x, 1.12, this.playerPos.z);
      this.playerMesh.rotation.x = -0.18;
      this.playerMesh.castShadow = false;
      worldGroup.add(this.playerMesh);

      this.playerShadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.62, 20),
        new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.36 })
      );
      this.playerShadow.rotation.x = -Math.PI / 2;
      this.playerShadow.position.set(this.playerPos.x, 0.03, this.playerPos.z);
      worldGroup.add(this.playerShadow);

      this._camCurPos = new THREE.Vector3(this.playerPos.x, 12.2, this.playerPos.z + 11.2);
      this._camCurLook = new THREE.Vector3(this.playerPos.x, 0.6, this.playerPos.z - 0.5);
      if (camera) {
        camera.position.copy(this._camCurPos);
        camera.lookAt(this._camCurLook);
      }

      const descEl = document.getElementById("hudZoneDesc");
      if (descEl) descEl.textContent = `Semilla: ${state.seed} · Granja 2.5D (Dawn) · Sigue los arbustos con hojas cayendo`;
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

    _makePokemonPlane(pokeId, isAlly) {
      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: this._getPlaceholderTex(),
        transparent: true, alphaTest: 0.25, roughness: 0.9, metalness: 0.0, emissive: 0x000000, emissiveIntensity: 0, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), mat);
      mesh.position.y = 1.3;
      mesh.rotation.x = -0.14;
      mesh.castShadow = false;
      group.add(mesh);

      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 24),
        new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.38 })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.03;
      group.add(shadow);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.0, 1.18, 28),
        new THREE.MeshBasicMaterial({ color: isAlly ? 0x38bdf8 : 0xf43f5e, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.035;
      group.add(ring);

      let srcUri = null;
      try {
        if (typeof getCompleteDataUri === "function") {
          srcUri = getCompleteDataUri(pokeId, isAlly ? "back" : "front");
        } else if (typeof _gBundle === "function") {
          const b = _gBundle(isAlly ? "GEN1_BUNDLE" : "GEN1_FRONT_BUNDLE");
          const entry = b && b[String(pokeId)];
          if (typeof entry === "string") srcUri = entry;
          else if (entry && typeof entry.comp === "string") srcUri = entry.comp;
        }
      } catch (e) { console.warn("Pokemon sprite lookup error:", e); }

      if (typeof srcUri === "string" && srcUri.length > 0) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const fh = img.height || 96;
          const fw = (img.width > fh * 1.5) ? fh : (img.width || 96);
          const c = document.createElement("canvas");
          c.width = fw;
          c.height = fh;
          const ctx = c.getContext("2d");
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, 0, 0, fw, fh, 0, 0, fw, fh);
          // Ground Pokemon feet directly onto the ring (trim transparent bottom margin)
          try {
            const idata = ctx.getImageData(0, 0, fw, fh).data;
            let maxY = fh - 1;
            let found = false;
            for (let y = fh - 1; y >= 0 && !found; y--) {
              for (let x = 0; x < fw; x++) {
                if (idata[(y * fw + x) * 4 + 3] > 20) { maxY = y; found = true; break; }
              }
            }
            const emptyBottom = (fh - 1 - maxY) / fh;
            mesh.position.y = 1.3 - emptyBottom * 2.6 + 0.04;
          } catch (_) {}
          const tex = new THREE.CanvasTexture(c);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          mat.map = tex;
          mat.needsUpdate = true;
        };
        img.src = srcUri.startsWith("data:") || srcUri.startsWith("http") ? srcUri : `data:image/png;base64,${srcUri}`;
      }

      return { group, mesh, mat };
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
      const aWorld = new THREE.Vector3();
      const eWorld = new THREE.Vector3();
      bs.allyObj.group.getWorldPosition(aWorld);
      bs.enemyObj.group.getWorldPosition(eWorld);
      return {
        ally: proj(aWorld, 1.15),
        enemy: proj(eWorld, 1.15)
      };
    },

    enterBattle(enemyPoke, allyMember, worldGroup) {
      if (!worldGroup || !this.playerPos) return;
      this.exitBattle(worldGroup);

      const stageGroup = new THREE.Group();
      const cx = Math.max(-10, Math.min(10, this.playerPos.x));
      const cz = Math.max(-10, Math.min(10, this.playerPos.z));
      stageGroup.position.set(cx, 0, cz);

      const allyId = allyMember ? allyMember.id : 1;
      const allyObj = this._makePokemonPlane(allyId, true);
      allyObj.group.position.set(-2.8, 0, 1.4);
      stageGroup.add(allyObj.group);

      const enemyObj = this._makePokemonPlane(enemyPoke ? enemyPoke.id : 16, false);
      enemyObj.group.position.set(2.8, 0, -1.6);
      stageGroup.add(enemyObj.group);

      worldGroup.add(stageGroup);

      if (this.playerMesh) {
        this.playerMesh.position.set(cx - 4.3, 1.12, cz + 2.2);
        this.playerShadow.position.set(cx - 4.24, 0.03, cz + 2.08);
        if (this._dawnWalkTex) {
          this.playerMesh.material.map = this._dawnWalkTex;
          this._dawnWalkTex.offset.set(0, 1 - (3 + 1) / 4); // Face right idle
          this.playerMesh.material.needsUpdate = true;
        }
      }

      this.battleState = {
        active: true, stageGroup, cx, cz, allyObj, enemyObj, allyAnim: null, enemyAnim: null
      };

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
        if (el) el.style.opacity = "0";
      });
      const hz = document.getElementById("hudZoneName");
      if (hz && hz.parentElement && hz.parentElement.parentElement) hz.parentElement.parentElement.style.opacity = "0";
      const mc = document.getElementById("mobileControls");
      if (mc) mc.style.opacity = "0";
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
      if (this.battleState && this.battleState.stageGroup) {
        const sg = this.battleState.stageGroup;
        if (sg.parent) sg.parent.remove(sg);
      }
      this.battleState = null;

      if (this.playerMesh && this.playerPos) {
        this.playerMesh.position.set(this.playerPos.x, 1.12, this.playerPos.z);
        if (this.playerShadow) this.playerShadow.position.set(this.playerPos.x + 0.06, 0.03, this.playerPos.z - 0.12);
      }

      const ov = document.getElementById("battleOverlay");
      if (ov) {
        ov.classList.remove("bg-transparent");
        ov.classList.add("bg-slate-950/95", "backdrop-blur-sm");
      }
      ["batPlayerRig", "batEnemyRig"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.opacity = "";
      });
      const hz = document.getElementById("hudZoneName");
      if (hz && hz.parentElement && hz.parentElement.parentElement) hz.parentElement.parentElement.style.opacity = "";
      const mc = document.getElementById("mobileControls");
      if (mc) mc.style.opacity = "";
    },

    _updateOcclusionFade(dt, camera, grassPatches) {
      if (!camera) return;
      const inBattle = !!(this.battleState && this.battleState.active);
      const tx = inBattle ? (this.battleState.cx + 0.4) : (this.playerPos ? this.playerPos.x : 0);
      const tz = inBattle ? (this.battleState.cz - 0.3) : (this.playerPos ? this.playerPos.z : 0);
      const cx = camera.position.x;
      const cz = camera.position.z;
      const dzTotal = (cz - tz) || 0.001;
      const lerpK = 1 - Math.exp(-10 * dt);

      const applyFade = (obj, objX, objZ, objW, objH, isBush) => {
        if (!obj || !obj.mat) return;
        if (!inBattle && (isBush || objH < 3.2)) {
          obj.mat.opacity = 1.0;
          return;
        }
        let occluded = false;
        // Check if object lies between target Z and camera Z
        if (objZ > tz - 0.6 && objZ < cz + 1.2) {
          const t = Math.max(0, Math.min(1, (objZ - tz) / dzTotal));
          const rayX = tx + (cx - tx) * t;
          const halfCorridor = (objW * 0.52) + (inBattle ? 2.6 : 0.85);
          if (Math.abs(objX - rayX) < halfCorridor) occluded = true;
        }
        // In battle, also fade tall props/bushes very close to camera or covering arena foreground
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

    update(now, dt, ctx) {
      this.mountAnalogJoystick();
      if (!this.playerPos || !this.playerMesh) return;
      const { keys, activeBattle, state, grassPatches, camera } = ctx;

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
          const nz = Math.max(-13.8, Math.min(15.0, this.playerPos.z + dz * speed));

          const hitObs = (cx, cz) => this.obstacles.some(o => Math.hypot(cx - o.x, cz - o.z) < (o.r + 0.55));
          if (!hitObs(nx, this.playerPos.z)) this.playerPos.x = nx;
          if (!hitObs(this.playerPos.x, nz)) this.playerPos.z = nz;

          moved = true;
          this.walkTime += dt * (this.isRunning ? 11.5 : 6.5);
          if (Math.abs(dx) > Math.abs(dz)) this.playerDir = dx < 0 ? 1 : 3;
          else this.playerDir = dz < 0 ? 2 : 0;
        } else {
          this.walkTime = 0;
          this.isRunning = false;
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

        const bob = moved ? Math.abs(Math.sin(this.walkTime * Math.PI * 0.5)) * 0.06 : 0;
        this.playerMesh.scale.set(isRunFrame ? 1.06 : 0.92, 1.0, 1.0);
        this.playerMesh.position.set(this.playerPos.x, 1.12 + bob, this.playerPos.z);
        if (this.playerShadow) this.playerShadow.position.set(this.playerPos.x + 0.06, 0.03, this.playerPos.z - 0.12);

        if (this.dirLight) {
          this.dirLight.position.set(this.playerPos.x + 12, 22, this.playerPos.z + 10);
          this.dirLight.target.position.copy(this.playerPos);
        }

        if (typeof PG1_PMD_COLLAB !== "undefined") {
          PG1_PMD_COLLAB.updateFollower3D(now, dt, this.playerPos, 0, moved);
        }

        if (moved) {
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

      // 16-frame seamless loop bush animation via GPU offset.x ONLY (zero lag!) + falling side leaves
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
        const bobA = Math.sin(now * 0.005) * 0.06;
        const bobE = Math.cos(now * 0.005) * 0.06;

        let ax = -2.8 + (bs.aUx || 0) * 0.025, az = 1.4, ay = bobA - (bs.aUy || 0) * 0.015;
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

        let ex = 2.8 + (bs.eUx || 0) * 0.025, ez = -1.6, ey = bobE - (bs.eUy || 0) * 0.015;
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
          wantPos = new THREE.Vector3(bs.cx - 3.8, 5.2, bs.cz + 9.0);
          wantLook = new THREE.Vector3(bs.cx + 0.2, 0.85, bs.cz - 0.3);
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
        this._updateOcclusionFade(dt, camera, grassPatches);
      }

      const compEl = document.getElementById("hudCompass");
      if (compEl) {
        const dirLabels = ["SUR", "OESTE", "NORTE", "ESTE"];
        compEl.textContent = this.battleState && this.battleState.active ? "BATALLA 2.5D" : `GRANJA · ${dirLabels[this.playerDir] || "SUR"}`;
      }
    }
  };

  global.PG1_WORLD_25D = PG1_WORLD_25D;
})(window);
