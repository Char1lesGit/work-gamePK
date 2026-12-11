// Unified Essentials Layer Renderer (Battle + Inspector 2)
    function renderEssentialsLayerPass(ctx, w, h, anim, f, sx, sy, tx, ty, opts = {}) {
      const {
        atkEl = null,
        defEl = null,
        firedSkinSet = null,
        hostEl = null,
        offsetSign = 1,
        maxBox = 96,
        onImpactScreen = null
      } = opts;
      const screenKey = anim && (anim.screenBg || (anim._id && MOVE_SCREEN_BG[anim._id]) || (anim.label && MOVE_SCREEN_BG[anim.label.replace(/[^a-z0-9]/gi, "").toUpperCase()]));
      if (screenKey) {
        const bgIm = getRemoteScreenEffectImg(screenKey);
        if (bgIm && bgIm.complete && bgIm.naturalWidth > 0) {
          const totalF = anim.frames || 24;
          const fade = Math.sin(Math.min(1, Math.max(0, f / totalF)) * Math.PI);
          ctx.save();
          ctx.globalAlpha = 0.45 * fade;
          ctx.drawImage(bgIm, 0, 0, w, h);
          ctx.restore();
        }
      }
      (anim.l || []).forEach((ly, lyIdx) => {
        if (f < ly.start || f > ly.end) return;
        const prog = (f - ly.start) / Math.max(1, ly.end - ly.start);
        const foc = ly.focus || "Target";
        const g = (ly.graphic || "").toLowerCase();
        if (g === "screens/auraspheredp" || g === "mist 1") {
          ctx.save();
          ctx.globalAlpha = 0.24 * Math.sin(Math.min(1, prog) * Math.PI);
          ctx.fillStyle = g === "mist 1" ? (ly.color || "#e0f4ff") : "#1e3a8a";
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
          return;
        }
        if (g === "screens/moonlight") {
          const baM = typeof ESSENTIALS_BA_SPRITES !== "undefined" ? ESSENTIALS_BA_SPRITES[g] : null;
          const imM = baM ? getInsp3Img(baM.b64) : null;
          const cleanM = getCleanMoonCanvas(imM);
          if (cleanM) {
            const alphaM = Math.max(0, 1 - Math.max(0, (prog - 0.72) / 0.28));
            const my = h * (0.14 + Math.min(1, prog * 1.4) * 0.16);
            const sz = 140;
            ctx.save();
            ctx.globalAlpha = alphaM;
            ctx.globalCompositeOperation = "lighter";
            ctx.drawImage(cleanM, sx - sz / 2, my - sz / 2, sz, sz);
            ctx.restore();
          }
          return;
        }
        if (SKIN_FLASH_SPRITES.has(g)) {
          const isUser = (foc === "User" || foc === "UserPosition" || foc === "UserSideForeground");
          const rig = isUser ? atkEl : defEl;
          if (rig && firedSkinSet) {
            const flashKey = `${lyIdx}_0`;
            if (!firedSkinSet.has(flashKey)) {
              firedSkinSet.add(flashKey);
              triggerRigSkinFlash(rig, ly.color || "#ffffff", isUser);
            }
          }
          let slx = tx, sly = ty;
          if (isUser) { slx = sx; sly = sy; }
          else if (foc === "UserAndTarget" || foc === "UserAndOtherSide") { slx = sx + (tx - sx) * prog; sly = sy + (ty - sy) * prog; }
          const sz = ((ly.zoomStart || 100) + ((ly.zoomEnd || 100) - (ly.zoomStart || 100)) * prog) / 100;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (prog - 0.65) / 0.35));
          drawCleanSkinSparkle(ctx, g, slx, sly, Math.max(0.5, sz), prog, ly.color || "#ffffff");
          ctx.restore();
          return;
        }
        const zs = ly.zoomStart !== undefined ? ly.zoomStart : 100;
        const ze = ly.zoomEnd !== undefined ? ly.zoomEnd : zs;
        const z = (zs + (ze - zs) * prog) / 100;
        const alpha = Math.max(0, 1 - Math.max(0, (prog - 0.65) / 0.35));
        if (g === "screens/black" || g === "screens/white") {
          ctx.save();
          ctx.globalAlpha = (g === "screens/white" ? 0.58 : 0.45) * Math.sin(Math.min(1, prog) * Math.PI);
          ctx.fillStyle = g === "screens/white" ? "#ffffff" : "#000000";
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
          return;
        }
        if (ly.fullScreenAlpha) {
          ctx.save();
          ctx.globalAlpha = ly.fullScreenAlpha * Math.sin(Math.min(1, prog) * Math.PI);
          ctx.fillStyle = ly.color || "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
          return;
        }
        if (ly.impactScreen && prog < 0.22) {
          ctx.save();
          ctx.globalAlpha = 0.22 * (1 - prog / 0.22);
          ctx.fillStyle = ly.impactColor || "#40E040";
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
          if (firedSkinSet && !firedSkinSet.has(`imp_${lyIdx}`)) {
            firedSkinSet.add(`imp_${lyIdx}`);
            triggerArenaImpactEffect(ly.impactColor, hostEl || (ctx.canvas && ctx.canvas.parentElement));
            if (onImpactScreen) onImpactScreen(ly, lyIdx);
          }
        }
        let lx = tx, lyPos = ty;
        if (foc === "User" || foc === "UserPosition" || foc === "UserSideForeground") { lx = sx; lyPos = sy; }
        else if (foc === "UserAndTarget" || foc === "UserAndOtherSide") { const pT = ly.fastEase ? Math.pow(prog, 0.55) : prog; lx = sx + (tx - sx) * pT; lyPos = sy + (ty - sy) * pT; }
        else if (Array.isArray(ly.arenaPos)) {
          lx = w * ly.arenaPos[0];
          lyPos = h * ly.arenaPos[1];
        } else if (ly.anchorTop) {
          lx = w * (ly.anchorX !== undefined ? ly.anchorX : 0.54);
          lyPos = h * (ly.anchorY !== undefined ? ly.anchorY : 0.02);
        } else if (foc === "Foreground" || foc === "Midground" || foc === "Background") {
          lx = w * (0.25 + ((lyIdx * 0.23) % 0.6));
          lyPos = h * (0.15 + prog * 0.65);
        }
        if (ly.offsetX !== undefined || ly.endOffsetX !== undefined) {
          const ox = (ly.offsetX || 0) + ((ly.endOffsetX !== undefined ? ly.endOffsetX : (ly.offsetX || 0)) - (ly.offsetX || 0)) * prog;
          lx += ox * offsetSign;
        }
        if (ly.offsetY !== undefined || ly.endOffsetY !== undefined) {
          const oy = (ly.offsetY || 0) + ((ly.endOffsetY !== undefined ? ly.endOffsetY : (ly.offsetY || 0)) - (ly.offsetY || 0)) * prog;
          lyPos += oy;
        }
        if (ly.arcY) lyPos += Math.sin(prog * Math.PI) * ly.arcY;
        if (ly.bounceY) lyPos += Math.abs(Math.sin(prog * Math.PI * 3)) * ly.bounceY;
        if (ly.waveY) lyPos += Math.sin(prog * Math.PI * (ly.waveCycles || 4) + (ly.wavePhase || 0)) * ly.waveY;
        if (ly.bounceAmp) lyPos -= Math.abs(Math.sin(prog * Math.PI * (ly.bounceLoops || 4) + (ly.wavePhase || 0))) * ly.bounceAmp;
        if (ly.orbitRx || ly.orbitRy) {
          const oAng = (ly.orbitPhase || 0) - (ly.globalOrbit ? (f / 28) : prog) * Math.PI * 2 * (ly.orbitSpeed || 1.0);
          lx += Math.cos(oAng) * (ly.orbitRx || 0);
          lyPos += Math.sin(oAng) * (ly.orbitRy || 0);
        }
        ctx.save();
        const _baseA = ly.noFade ? 1 : (ly.fadeInOut ? Math.sin(Math.min(1, Math.max(0, prog)) * Math.PI) : (ly.fadeFast ? (prog < 0.55 ? 1 : Math.max(0, 1 - (prog - 0.55) / 0.22)) : (ly.fadeOut ? Math.max(0, 1 - prog) : alpha)));
        ctx.globalAlpha = _baseA * (ly.alpha !== undefined ? ly.alpha : 1);
        if (ADDITIVE_GLOW_SPRITES.has(g)) ctx.globalCompositeOperation = "lighter";
        if (ly.bloomStart !== undefined) {
          const bl = ly.bloomStart + ((ly.bloomEnd !== undefined ? ly.bloomEnd : 0) - ly.bloomStart) * prog;
          ctx.shadowColor = ly.bloomColor || ly.color || "#ffffff";
          ctx.shadowBlur = Math.max(0, bl);
        }
        ctx.strokeStyle = ly.color || "#ffffff";
        ctx.fillStyle = ly.color || "#ffffff";
        const ba = typeof ESSENTIALS_BA_SPRITES !== "undefined" ? ESSENTIALS_BA_SPRITES[g] : null;
        const im = ba ? getInsp3Img(ba.b64) : null;
        if (im && im.complete && im.naturalWidth > 0) {
          const fw = (g === "soundwave 1" || g === "soundwave 2 [bottom]" || g === "surf" || ba.w < ba.h * 2) ? ba.w : ba.h;
          const fh = ba.h;
          const rawTotalFr = Math.max(1, Math.floor(ba.w / fw));
          const totalFr = ly.maxFrame ? Math.min(rawTotalFr, ly.maxFrame) : rawTotalFr;
          const fi = ly.fixedFrame !== undefined ? (ly.fixedFrame % totalFr) : (Math.floor(prog * totalFr) % totalFr);
          const dw = ly.beamW ? (ly.beamW * Math.max(0.35, z)) : (Math.min(maxBox, fw) * Math.max(0.35, z));
          const dh = ly.beamHRatio ? (h * ly.beamHRatio * Math.max(0.35, z)) : (ly.beamH ? (ly.beamH * Math.max(0.35, z)) : (Math.min(maxBox, fh) * Math.max(0.35, z)));
          let rotRad = 0;
          if ((ly.aimTarget || foc === "UserAndTarget" || foc === "UserAndOtherSide") && DIRECTIONAL_UP_SPRITES.has(g)) {
            rotRad += Math.atan2(ty - sy, tx - sx) + Math.PI / 2;
          }
          if (ly.rotPeak !== undefined) {
            const rs = ly.rotStart || 0;
            rotRad += ((rs + Math.sin(prog * Math.PI) * ly.rotPeak) * Math.PI) / 180;
          } else if (ly.rotStart !== undefined || ly.rotEnd !== undefined) {
            const rs = ly.rotStart || 0;
            const re = ly.rotEnd !== undefined ? ly.rotEnd : rs;
            rotRad += ((rs + (re - rs) * prog) * Math.PI) / 180;
          }
          const col = (ly.color || "").toLowerCase();
          if (ly.anchorTop) {
            ctx.translate(lx, lyPos);
            if (rotRad) ctx.rotate(rotRad);
            if (ly.flipTipTop) ctx.scale(1, -1);
            const drawY = ly.flipTipTop ? -dh : 0;
            if (col && col !== "#ffffff" && col !== "#fff") {
              const tintedC = getTintedEssFrameCanvas(g, fi, fw, fh, im, ly.color);
              ctx.drawImage(tintedC, 0, 0, fw, fh, -dw / 2, drawY, dw, dh);
            } else {
              ctx.drawImage(im, fi * fw, 0, fw, fh, -dw / 2, drawY, dw, dh);
            }
          } else {
            if (rotRad) {
              ctx.translate(lx, lyPos);
              ctx.rotate(rotRad);
              ctx.translate(-lx, -lyPos);
            }
            if (col && col !== "#ffffff" && col !== "#fff") {
              const tintedC = getTintedEssFrameCanvas(g, fi, fw, fh, im, ly.color);
              ctx.drawImage(tintedC, 0, 0, fw, fh, lx - dw / 2, lyPos - dh / 2, dw, dh);
            } else {
              if (ly.motionBlur) {
                const blurDx = ((ly.endOffsetX !== undefined ? ly.endOffsetX : (ly.offsetX || 0)) - (ly.offsetX || 0)) || (foc === "UserAndTarget" ? (tx - sx) * 0.25 : 0);
                const blurDy = ((ly.endOffsetY !== undefined ? ly.endOffsetY : (ly.offsetY || 0)) - (ly.offsetY || 0)) || (foc === "UserAndTarget" ? (ty - sy) * 0.25 : 0);
                for (let b = 3; b >= 1; b--) {
                  ctx.save();
                  ctx.globalAlpha *= (0.18 * (4 - b) * 0.45);
                  ctx.drawImage(im, fi * fw, 0, fw, fh, lx - blurDx * 0.14 * b - dw / 2, lyPos - blurDy * 0.14 * b - dh / 2, dw, dh);
                  ctx.restore();
                }
              }
              ctx.drawImage(im, fi * fw, 0, fw, fh, lx - dw / 2, lyPos - dh / 2, dw, dh);
            }
          }
        } else if (g.includes("slash") || g.includes("claw")) {
          ctx.lineWidth = 3.5 * z;
          ctx.beginPath();
          ctx.moveTo(lx - 22 * z, lyPos - 20 * z);
          ctx.lineTo(lx + 22 * z, lyPos + 20 * z);
          ctx.stroke();
        } else if (g) {
          ctx.beginPath();
          ctx.arc(lx, lyPos, Math.max(4, 14 * z), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    function drawGen1EssentialsCanvasFrame(ctx, w, h, anim, f, sx, sy, tx, ty, particles, atkRig = null, defRig = null, firedSkinSet = null, offsetSign = 1) {
      ctx.clearRect(0, 0, w, h);
      renderEssentialsLayerPass(ctx, w, h, anim, f, sx, sy, tx, ty, {
        atkEl: atkRig,
        defEl: defRig,
        firedSkinSet,
        hostEl: ctx.canvas && ctx.canvas.parentElement,
        offsetSign,
        maxBox: 96
      });
    }

