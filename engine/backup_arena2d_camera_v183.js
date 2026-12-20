// BACKUP ORIGINAL ARENA 2D CAMERA (world_25d_engine.js lines 18705-18825, v183)
            const edgeX = this.northLakeActive ? (curCamR + 2.0) : (curCamR + 2.2);
            const edgeZ = this.northLakeActive ? curCamR : (curCamR + 1.6);
            const clampX = Math.max(0, edgeX - halfVisW);
            camTargetX = Math.max(-clampX, Math.min(clampX, camTargetX));
            const maxZ = Math.max(-6, edgeZ - halfVisH);
            camTargetZ = Math.min(maxZ, camTargetZ);
          }
          const pyOff = (this.playerPos.y || 0);
          const minCamH = tzBlend > 0.1 ? 2.4 : 4.5;
          // v171: Aerial top-down angle ~61.8° (was 39.1°) so sprites & VFX read cleanly from above
          const _eaDuel = this._eastArenaDuel;
          const _eaRmMul = this._eaReducedMotion() ? 0.38 : 1.0;
          const _eaZoom = (_eaUseDuelCam && _eaDuel && _eaDuel.zoomPunch > 0) ? Math.min(1, _eaDuel.zoomPunch) * _eaRmMul : 0;
          const _eaDist = _eaUseDuelCam ? (10.6 - _eaZoom * 1.65) : ox;
          const _eaOz = _eaUseDuelCam ? (10.6 - _eaZoom * 1.65) : oz;
          const _eaH = _eaUseDuelCam ? (19.8 - _eaZoom * 2.85) : Math.max(minCamH, baseH);
          this._eaCamShakeOff = null;
          const _eaShkMultCam = (this._eaFxOpts && typeof this._eaFxOpts.screenShakeMult === "number") ? this._eaFxOpts.screenShakeMult : 1.0;
          const _eaTrauma = (_eaUseDuelCam && _eaDuel && _eaDuel.shake > 0) ? Math.min(1, _eaDuel.shake) : 0;
          const _eaShk = Math.min(2.4, Math.pow(_eaTrauma, 1.35) * 2.15 * _eaShkMultCam * _eaRmMul);
          if (_eaShk > 0 || (_eaDuel && _eaDuel.shakeKickY > 0)) {
            this._eaShkPhase = (this._eaShkPhase || 0) + Math.min(0.05, dt || 0.016);
          } else {
            this._eaShkPhase = 0;
          }
          const _eaPh = this._eaShkPhase || 0;
          let _eaSx = 0, _eaSz = 0, _eaRoll = 0, _eaVertOsc = 0;
          if (_eaShk > 0) {
            const dx = (_eaDuel && _eaDuel.shakeDirX) || 1;
            const dz = (_eaDuel && _eaDuel.shakeDirZ) || 0;
            const kick = (Math.sin(_eaPh * 58.0) * 0.72 + Math.cos(_eaPh * 97.0) * 0.28) * _eaShk;
            const perp = Math.sin(_eaPh * 73.0 + 1.1) * _eaShk * 0.42;
            _eaSx = dx * kick - dz * perp;
            _eaSz = dz * kick + dx * perp;
            _eaVertOsc = (Math.sin(_eaPh * 64.0) * 0.70 + Math.cos(_eaPh * 109.0) * 0.30) * Math.pow(_eaTrauma, 1.35) * 0.95 * _eaShkMultCam * _eaRmMul;
            _eaRoll = Math.sin(_eaPh * 52.0) * Math.pow(_eaTrauma, 1.35) * 0.032 * _eaShkMultCam * _eaRmMul;
          }
          const _eaKickY = (_eaUseDuelCam && _eaDuel && _eaDuel.shakeKickY > 0) ? Math.min(1.0, _eaDuel.shakeKickY) * _eaRmMul : 0;
          const _eaSy = _eaVertOsc - _eaKickY * 1.15 * _eaShkMultCam;
          const _eaFovPunch = (_eaKickY * 2.6 - _eaZoom * 1.4) * _eaShkMultCam;
          this._eaCamShakeOff = { x: _eaSx, y: _eaSy, z: _eaSz, roll: _eaRoll, fov: _eaFovPunch };
          wantPos = new THREE.Vector3(camTargetX + (_eaUseDuelCam ? 0 : _eaDist), _eaH + pyOff, camTargetZ + _eaOz);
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
        // v145: Auto-hide vista buttons during battles / other zones / indoors + proximity auto-zoom at the pond bridge!
        const inCombatNow = !!(this.battleState && this.battleState.active);
        const inPalletFree = !inCombatNow && !this.northLakeActive && !this.southForestActive && !this.eastArenaActive && !(this.insideHouse) && !(this._teleTrans && this._teleTrans.active);
        const vistaBarEl = (typeof document !== "undefined") ? document.getElementById("pg1VistaBar") : null;
        if (vistaBarEl) {
          const wantDisp = inPalletFree ? "flex" : "none";
          if (vistaBarEl.style.display !== wantDisp) vistaBarEl.style.display = wantDisp;
        }
        const nearPondBridge = inPalletFree && this.playerPos
          && this.playerPos.x >= 4.9 && this.playerPos.x <= 12.8
          && this.playerPos.z >= -8.4 && this.playerPos.z <= -4.0;
        if (inPalletFree && nearPondBridge && (!this._camPreset || this._camPreset === "normal")) {
          // Automatic sweeping diagonal overlook when reaching the wooden pond bridge!
          wantPos.set(3.8, 6.2, 2.2);
          wantLook.set(9.8, 1.5, -6.5);
        } else if (inPalletFree && this._camPreset === "santuario") {
          // Dramatic low HD-2D angle looking straight through the centered vine archways & sakura trees!
          wantPos.set(2.0, 4.4, 13.8);
          wantLook.set(2.0, 1.8, -1.5);
        }
        if (!this._camCurPos) this._camCurPos = wantPos.clone();
        if (!this._camCurLook) this._camCurLook = wantLook.clone();
        if (this._camReturnTimer > 0) this._camReturnTimer = Math.max(0, this._camReturnTimer - dt);
        const vistaActive = inPalletFree && (nearPondBridge || this._camPreset === "santuario");
        const camRate = vistaActive
          ? 1.75
          : ((this._teleTrans && this._teleTrans.active)
            ? 12.0
            : (this._camReturnTimer > 0 ? 2.6 : ((this.houseState && this.houseState.paperTrans) ? 16.0 : 7.5)));
        const k = 1 - Math.exp(-camRate * dt);
        this._camCurPos.lerp(wantPos, k);
        if (inPalletFree && this._camCurPos.y < 2.6) this._camCurPos.y = 2.6;
        this._camCurLook.lerp(wantLook, k);
        const _eaSo = this._eaCamShakeOff;
        if (_eaUseDuelCam && _eaSo && (_eaSo.x !== 0 || _eaSo.y !== 0 || _eaSo.z !== 0 || _eaSo.roll || _eaSo.fov)) {
          camera.position.set(this._camCurPos.x + _eaSo.x, this._camCurPos.y + _eaSo.y, this._camCurPos.z + _eaSo.z);
          camera.lookAt(this._camCurLook.x + _eaSo.x * 0.18, this._camCurLook.y + _eaSo.y * 0.22, this._camCurLook.z + _eaSo.z * 0.12);
          if (_eaSo.roll) camera.rotation.z += _eaSo.roll;
          if (typeof camera.fov === "number" && !(this._teleTrans && this._teleTrans.active) && !(this._zoneSnapShake && this._zoneSnapShake.active)) {
            if (this._eaBaseFov == null) this._eaBaseFov = camera.fov || 44;
            const _targetEaFov = Math.max(36, Math.min(54, this._eaBaseFov + (_eaSo.fov || 0)));
            if (Math.abs(camera.fov - _targetEaFov) > 0.04) {
              camera.fov = _targetEaFov;
              if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
            }
          }
        } else {
          camera.position.copy(this._camCurPos);
          camera.lookAt(this._camCurLook);
          if (_eaUseDuelCam && typeof camera.fov === "number" && this._eaBaseFov != null && !(this._teleTrans && this._teleTrans.active) && !(this._zoneSnapShake && this._zoneSnapShake.active)) {
            if (Math.abs(camera.fov - this._eaBaseFov) > 0.04) {
              camera.fov = this._eaBaseFov;
              if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
            }
          }
        }
        this._activeCamRef = camera;
        if (((this._teleTrans && this._teleTrans.active) || this._camReturnTimer > 0) && typeof camera.fov === "number" && !(this._zoneSnapShake && this._zoneSnapShake.active)) {
          const targetFov = wantTransFov !== null ? wantTransFov : (this._teleTransBaseFov || 44);
          if (Math.abs(camera.fov - targetFov) > 0.03) {
            const fovRate = (this._camReturnTimer > 0 && !(this._teleTrans && this._teleTrans.active)) ? 3.2 : 10.0;
            camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-fovRate * dt));
            if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
          }
        }
