# Backup — Sistema de Impacto y Juice anterior (`pg1-studio-v237`)

Respaldo textual exacto extraído de `engine/world_25d_engine.js` antes de reemplazarlo por el nuevo sistema unificado de 3 fases (`windup` + `squash & stretch` con resorte amortiguado + `hitstop` escalado por peso + interrupción) en **`pg1-studio-v238`**.

## 1. `_eaApplyJuiceImpact` (`L15168–15245`)

```js
15168:     _eaApplyJuiceImpact(d, target, attacker, hitstopSec, kbX, kbZ, vibAmp) {
15169:       if (!d || !target) return;
15170:       const reduced = this._eaReducedMotion();
15171:       const kbLen = Math.hypot(kbX || 0, kbZ || 0);
15172:       const isHeavy = (vibAmp != null && vibAmp >= 0.16) || kbLen >= 1.5 || (Number(hitstopSec) || 0) >= 0.05;
15173:       // Hollow Knight: guarantee crisp 3-5 frame hitstop (0.050-0.083s) on heavy hits
15174:       let hs = Math.max(0, Math.min(0.167, Number(hitstopSec) || 0));
15175:       if (isHeavy && hs < 0.050) hs = 0.055;
15176:       if (hs > 0) d.hitstop = Math.max(d.hitstop || 0, reduced ? hs * 0.45 : hs);
15177: 
15178:       // Compute normalized impact direction (Celeste directional shake + slash arc orientation)
15179:       let dirX = kbX || 0, dirZ = kbZ || 0;
15180:       if (kbLen < 0.05 && attacker) {
15181:         dirX = (target.x || 0) - (attacker.x || 0);
15182:         dirZ = (target.z || 0) - (attacker.z || 0);
15183:       }
15184:       const dLen = Math.hypot(dirX, dirZ) || 1;
15185:       dirX /= dLen; dirZ /= dLen;
15186:       d.shakeDirX = dirX;
15187:       d.shakeDirZ = dirZ;
15188: 
15189:       // Hollow Knight: crisp pure white hit flash on target
15190:       if (isHeavy || hs >= 0.03) {
15191:         target.flashTimer = Math.max(target.flashTimer || 0, isHeavy ? 0.095 : 0.065);
15192:       }
15193:       // Hollow Knight: clean white crescent slash arc larger than sprite on melee/heavy impacts
15194:       if (isHeavy && !reduced && typeof this._eaSpawnSlashArc === "function") {
15195:         this._eaSpawnSlashArc(d, target.x || 0, target.z || 0, dirX, dirZ, 2.35 + Math.min(1.1, kbLen * 0.25));
15196:       }
15197: 
15198:       // Celeste: procedural squash & stretch along impact vector
15199:       if (!reduced) {
15200:         target.squashTimer = 0.16;
15201:         target.squashTotal = 0.16;
15202:         target.squashX = isHeavy ? 1.24 : 1.14;
15203:         target.squashY = isHeavy ? 0.78 : 0.88;
15204:         if (attacker && isHeavy) {
15205:           attacker.squashTimer = 0.13;
15206:           attacker.squashTotal = 0.13;
15207:           attacker.squashX = 1.22;
15208:           attacker.squashY = 0.82;
15209:         }
15210:       }
15211: 
15212:       // Dead Cells: brief hitstun stop on target before knockback
15213:       target.hitstunTimer = Math.max(target.hitstunTimer || 0, Math.min(0.18, isHeavy ? 0.14 : 0.08));
15214: 
15215:       // Dragon Ball FighterZ: quick zoom punch + 1-2 frame B/W high-contrast impact frame on mega hits
15216:       if (!reduced) {
15217:         if (isHeavy && hs >= 0.068 && d.slamZoomShake > 0) {
15218:           d.zoomPunch = Math.max(d.zoomPunch || 0, hs >= 0.075 ? 1.0 : 0.58);
15219:         }
15220:         if (hs >= 0.075 && this._eaHudCache && this._eaHudCache.mangaInvert) {
15221:           d.impactFlashTimer = 0.032; // ~2 frames @ 60fps (WCAG safe)
15222:           this._eaHudCache.mangaInvert.style.display = "block";
15223:         }
15224:       }
15225: 
15226:       // Asymmetric vibration (Sakurai): target vibrates longer/stronger; hurtbox stays fixed
15227:       const vibDur = Math.max(0.06, hs > 0 ? hs * 1.15 : 0.08);
15228:       target.hitVibTotal = vibDur;
15229:       target.hitVibTimer = vibDur;
15230:       target.hitVibAmp = reduced ? 0 : Math.max(target.hitVibAmp || 0, vibAmp != null ? vibAmp : 0.16);
15231:       if (attacker && hs >= 0.03) {
15232:         const aDur = Math.min(0.09, hs * 0.75);
15233:         attacker.hitVibTotal = aDur;
15234:         attacker.hitVibTimer = aDur;
15235:         attacker.hitVibAmp = reduced ? 0 : Math.max(attacker.hitVibAmp || 0, 0.055);
15236:       }
15237:       // Deferred knockback (Hollow Knight): release when hitstop ends
15238:       if (hs > 0.015) {
15239:         target.pendingKbX = (target.pendingKbX || 0) + (kbX || 0);
15240:         target.pendingKbZ = (target.pendingKbZ || 0) + (kbZ || 0);
15241:       } else {
15242:         target.vx += (kbX || 0);
15243:         target.vz += (kbZ || 0);
15244:       }
15245:     },
```

## 2. Aplicación de `squashTimer` y vibración visual (`L15362–15384`)

```js
15362:           const flashFrac = ent.flashTimer > 0 ? Math.min(1, ent.flashTimer / 0.10) : 0;
15363:           const sc = (ent.baseScale || 1.0) * airScale;
15364:           const hitSqX = flashFrac > 0 ? (1.0 + 0.09 * flashFrac) : 1.0;
15365:           const hitSqY = flashFrac > 0 ? (1.0 - 0.08 * flashFrac) : 1.0;
15366:           let procSqX = 1.0, procSqY = 1.0;
15367:           if (ent.squashTimer > 0 && ent.squashTotal > 0) {
15368:             const sqF = ent.squashTimer / ent.squashTotal;
15369:             procSqX = 1.0 + ((ent.squashX || 1.0) - 1.0) * sqF;
15370:             procSqY = 1.0 + ((ent.squashY || 1.0) - 1.0) * sqF;
15371:           }
15372:           const ax = (ent.airScaleX || 1.0) * hitSqX * procSqX, ay = (ent.airScaleY || 1.0) * hitSqY * procSqY;
15373:           ent.mesh.scale.set((info.flipX ? -1 : 1) * 1.45 * sc * info.sx * ax, 1.45 * sc * info.sy * ay, 1);
15374:           // Sakurai #2/#3: visual-only vibration (hurtbox stays fixed); ground=X only, air=X+Y
15375:           let vibX = 0, vibY = 0;
15376:           if (ent.hitVibTimer > 0 && ent.hitVibTotal > 0 && (ent.hitVibAmp || 0) > 0) {
15377:             const vFrac = ent.hitVibTimer / ent.hitVibTotal;
15378:             const vAmp = ent.hitVibAmp * vFrac;
15379:             vibX = Math.sin(now * 0.085) * vAmp;
15380:             if (airLift > 0.08) vibY = Math.cos(now * 0.105) * vAmp * 0.75;
15381:           }
15382:           ent.mesh.position.x = vibX;
15383:           ent.mesh.position.y = 0.72 * sc * info.sy + airLift + vibY;
15384:           // v173: Shrink & soften ground shadow as fighter rises toward camera
```

## 3. Decay de temporizadores en el loop de Arena 2D (`L15576–15599`)

```js
15576:       const ally = d.ally, enemy = d.enemy, R = d.arenaR;
15577:       if (ally.flashTimer > 0) ally.flashTimer = Math.max(0, ally.flashTimer - dt);
15578:       if (enemy.flashTimer > 0) enemy.flashTimer = Math.max(0, enemy.flashTimer - dt);
15579:       if (ally.hitVibTimer > 0) ally.hitVibTimer = Math.max(0, ally.hitVibTimer - dt);
15580:       if (enemy.hitVibTimer > 0) enemy.hitVibTimer = Math.max(0, enemy.hitVibTimer - dt);
15581:       if (ally.squashTimer > 0) ally.squashTimer = Math.max(0, ally.squashTimer - dt);
15582:       if (enemy.squashTimer > 0) enemy.squashTimer = Math.max(0, enemy.squashTimer - dt);
15583:       if (ally.hitstunTimer > 0) ally.hitstunTimer = Math.max(0, ally.hitstunTimer - dt);
15584:       if (enemy.hitstunTimer > 0) enemy.hitstunTimer = Math.max(0, enemy.hitstunTimer - dt);
15585:       if (d.zoomPunch > 0) d.zoomPunch = Math.max(0, d.zoomPunch - dt * 2.25);
15586:       if (d.slamZoomShake > 0) {
15587:         d.slamZoomAge = (d.slamZoomAge || 0) + dt;
15588:         d.slamZoomShake = d.slamZoomShake * Math.exp(-3.4 * dt);
15589:         if (d.slamZoomShake < 0.015) { d.slamZoomShake = 0; d.slamZoomAge = 0; }
15590:       }
15591:       if (d.impactFlashTimer > 0) {
15592:         d.impactFlashTimer = Math.max(0, d.impactFlashTimer - dt);
15593:         if (d.impactFlashTimer === 0 && !(d.mangaTimer > 0) && this._eaHudCache && this._eaHudCache.mangaInvert) {
15594:           this._eaHudCache.mangaInvert.style.display = "none";
15595:         }
15596:       }
15597:       if (d.shake > 0) d.shake = Math.max(0, d.shake - dt * 1.45);
15598:       if (d.shakeKickY > 0) d.shakeKickY = d.shakeKickY * Math.exp(-5.8 * dt);
15599:       if (d.shakeKickY < 0.005) d.shakeKickY = 0;
```
