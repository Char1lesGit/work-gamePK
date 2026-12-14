(function (global) {
  "use strict";

  const DEG2RAD = Math.PI / 180;
  const ISO_PITCH_DEG = -Math.atan(1 / Math.SQRT2) * (180 / Math.PI); // -35.264389682754654

  const BUILDING_PERSPECTIVES = {
    front_ortho: {
      id: "front_ortho",
      nameEs: "Vista Frontal Plana",
      nameZh: "正面平视角",
      projection: "orthographic",
      yawDeg: 0,
      pitchDeg: 0,
      fovDeg: 28,
      orthoHalfHeight: 4.5,
      verticalEdgesParallel: true,
      showsSides: false,
      showsRoofTop: false,
      promptZh: "建筑正面平视，正交投影，镜头正对建筑正面，不显示左右侧面和屋顶上表面",
      promptEs: "Vista frontal plana del edificio, proyección ortográfica, cámara exactamente frente a la fachada frontal, sin mostrar los lados izquierdo/derecho ni la superficie superior del techo."
    },
    low_angle_up: {
      id: "low_angle_up",
      nameEs: "Vista Contrapicada",
      nameZh: "仰视视角",
      projection: "perspective",
      yawDeg: 0,
      pitchDeg: 15, // cámara baja mirando +15° hacia arriba
      fovDeg: 54,
      orthoHalfHeight: 5.0,
      verticalEdgesParallel: false,
      showsSides: false,
      showsRoofTop: false,
      promptZh: "建筑极低位仰视视角，从建筑下方向上观察，突出建筑的高大和宏伟感，具有明显的仰视透视关系。",
      promptEs: "Vista contrapicada desde posición muy baja mirando hacia arriba, resaltando la altura e imponencia del edificio con perspectiva ascendente marcada."
    },
    front_top_30: {
      id: "front_top_30",
      nameEs: "Vista Frontal Inclinada 30°",
      nameZh: "正面斜俯视角",
      projection: "orthographic",
      yawDeg: 0,
      pitchDeg: -30,
      fovDeg: 32,
      orthoHalfHeight: 5.0,
      verticalEdgesParallel: true,
      showsSides: false,
      showsRoofTop: true,
      promptZh: "建筑正面斜俯视，水平旋转角度为0度，镜头向下俯视30度，同时展示正面和屋顶上表面，不显示左右侧面。",
      promptEs: "Vista frontal inclinada hacia abajo, rotación horizontal de 0 grados, cámara inclinada 30 grados hacia abajo mostrando fachada frontal y techo superior sin mostrar los laterales."
    },
    isometric_std: {
      id: "isometric_std",
      nameEs: "Vista Isométrica Estándar",
      nameZh: "标准等距视角",
      projection: "orthographic",
      yawDeg: 45,
      pitchDeg: ISO_PITCH_DEG,
      fovDeg: 30,
      orthoHalfHeight: 5.5,
      axisAngleDeg: 30,
      verticalEdgesParallel: true,
      showsSides: true,
      showsRoofTop: true,
      promptZh: "正交投影，建筑右前方45度，向下俯视约35.3度，竖直边保持垂直，地面两组轴线分别与水平线呈30度夹角，无透视收缩",
      promptEs: "Proyección ortográfica, ángulo frontal derecho de 45 grados, inclinación hacia abajo de ~35.3 grados, aristas verticales paralelas, ejes del suelo a 30 grados respecto a la horizontal, sin contracción por perspectiva."
    },
    iso45_low_20: {
      id: "iso45_low_20",
      nameEs: "Oblicua 45° Picado Bajo 20°",
      nameZh: "斜45°低俯视角",
      projection: "orthographic",
      yawDeg: 45,
      pitchDeg: -20,
      fovDeg: 32,
      orthoHalfHeight: 5.2,
      verticalEdgesParallel: true,
      showsSides: true,
      showsRoofTop: true,
      promptZh: "建筑右前方45度视角，向下俯视20度，正面和右侧面展示充分，少量展示屋顶上表面，正交投影。",
      promptEs: "Vista oblicua frontal derecha a 45 grados, inclinación hacia abajo de 20 grados, mostrando ampliamente fachada frontal y lateral derecho con poca superficie del techo, proyección ortográfica."
    },
    iso45_high_60: {
      id: "iso45_high_60",
      nameEs: "Oblicua 45° Picado Alto 60°",
      nameZh: "斜45°高俯视角",
      projection: "orthographic",
      yawDeg: 45,
      pitchDeg: -60,
      fovDeg: 32,
      orthoHalfHeight: 5.6,
      verticalEdgesParallel: true,
      showsSides: true,
      showsRoofTop: true,
      promptZh: "建筑右前方45度视角，向下俯视60度，正交投影，屋顶上表面占主要视觉面积，正面和侧面墙体可见面积较小。",
      promptEs: "Vista oblicua frontal derecha a 45 grados, inclinación hacia abajo de 60 grados, proyección ortográfica, superficie superior del techo dominante y paredes frontal/lateral con menor área visible."
    }
  };

  function getPreset(presetId) {
    if (presetId && BUILDING_PERSPECTIVES[presetId]) return BUILDING_PERSPECTIVES[presetId];
    return BUILDING_PERSPECTIVES.front_top_30;
  }

  function listPerspectives() {
    return Object.keys(BUILDING_PERSPECTIVES).map((k) => BUILDING_PERSPECTIVES[k]);
  }

  /**
   * Computes exact 3D camera position & target for any of the 6 architectural perspectives.
   * Convention:
   * - yawDeg = 0° looks from +Z toward -Z (front facade).
   * - yawDeg = 45° orbits toward +X/+Z (front-right 45°).
   * - pitchDeg < 0 places the camera ABOVE target looking down (top-down / isometric).
   * - pitchDeg > 0 places the camera BELOW target looking up (low-angle / contrapicada).
   */
  function computeCameraPose(presetId, target, radius) {
    const preset = getPreset(presetId);
    const tx = target && Number.isFinite(target.x) ? target.x : 0;
    const ty = target && Number.isFinite(target.y) ? target.y : 1.5;
    const tz = target && Number.isFinite(target.z) ? target.z : 0;
    const dist = Number.isFinite(radius) && radius > 0.5 ? radius : 12.0;

    const yaw = preset.yawDeg * DEG2RAD;
    // Elevation angle above target: -pitchDeg (negative pitch = camera higher than target)
    const elevRad = Math.max(-85 * DEG2RAD, Math.min(85 * DEG2RAD, -preset.pitchDeg * DEG2RAD));
    const horiz = Math.cos(elevRad) * dist;
    const dy = Math.sin(elevRad) * dist;
    const dx = Math.sin(yaw) * horiz;
    const dz = Math.cos(yaw) * horiz;

    const camY = preset.id === "low_angle_up" ? Math.max(0.25, ty + dy) : (ty + dy);

    return {
      presetId: preset.id,
      nameEs: preset.nameEs,
      nameZh: preset.nameZh,
      projection: preset.projection,
      fovDeg: preset.fovDeg,
      orthoHalfHeight: preset.orthoHalfHeight,
      yawDeg: preset.yawDeg,
      pitchDeg: preset.pitchDeg,
      position: { x: tx + dx, y: camY, z: tz + dz },
      lookAt: { x: tx, y: ty, z: tz },
      up: { x: 0, y: 1, z: 0 }
    };
  }

  function applyCameraPerspective(camera, presetId, target, radius) {
    if (!camera) return null;
    const pose = computeCameraPose(presetId, target, radius);
    if (camera.position && typeof camera.position.set === "function") {
      camera.position.set(pose.position.x, pose.position.y, pose.position.z);
    }
    if (typeof camera.fov === "number") {
      camera.fov = pose.fovDeg;
      if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
    }
    if (typeof camera.lookAt === "function") {
      camera.lookAt(pose.lookAt.x, pose.lookAt.y, pose.lookAt.z);
    }
    return pose;
  }

  /**
   * Builds a clean 3D White-Box (白模参考图) architectural block with walls,
   * pitched roof, doorway, windows, front stairs, and a ground grid plinth.
   */
  function makeWhiteboxBuildingGroup(THREE, opts) {
    if (!THREE) return null;
    const o = opts || {};
    const w = Number.isFinite(o.width) && o.width > 0.5 ? o.width : 4.4;
    const h = Number.isFinite(o.height) && o.height > 0.5 ? o.height : 2.8;
    const d = Number.isFinite(o.depth) && o.depth > 0.5 ? o.depth : 3.6;
    const roofH = Number.isFinite(o.roofHeight) && o.roofHeight > 0.2 ? o.roofHeight : 1.35;

    const group = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78, metalness: 0.04 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.70, metalness: 0.06 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.05 });

    // Base plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.22, d + 1.4), trimMat);
    base.position.set(0, 0.11, 0.2);
    group.add(base);

    // Main white-box building body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.set(0, 0.22 + h * 0.5, 0);
    group.add(body);

    // Stepped pitched roof (approximated cleanly with 3 tiered white-box slabs for full compatibility)
    const tiers = 3;
    for (let t = 0; t < tiers; t++) {
      const frac = t / tiers;
      const tw = w + 0.45 - frac * 0.7;
      const td = d + 0.45 - frac * (d * 0.55);
      const th = roofH / tiers;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), roofMat);
      slab.position.set(0, 0.22 + h + th * (t + 0.5), 0);
      group.add(slab);
    }

    // Front doorway + stairs
    const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, h * 0.48, 0.16), trimMat);
    door.position.set(0, 0.22 + h * 0.24, d * 0.5 + 0.04);
    group.add(door);

    const stair = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.18, 0.55), trimMat);
    stair.position.set(0, 0.22 + 0.09, d * 0.5 + 0.32);
    group.add(stair);

    // Front & side windows
    const winGeo = new THREE.BoxGeometry(w * 0.16, h * 0.24, 0.12);
    [-w * 0.30, w * 0.30].forEach((wx) => {
      const win = new THREE.Mesh(winGeo, trimMat);
      win.position.set(wx, 0.22 + h * 0.58, d * 0.5 + 0.03);
      group.add(win);
    });

    const sideWinGeo = new THREE.BoxGeometry(0.12, h * 0.24, d * 0.24);
    [-w * 0.5 - 0.03, w * 0.5 + 0.03].forEach((sx) => {
      const swin = new THREE.Mesh(sideWinGeo, trimMat);
      swin.position.set(sx, 0.22 + h * 0.58, 0);
      group.add(swin);
    });

    if (o.position) {
      group.position.set(o.position.x || 0, o.position.y || 0, o.position.z || 0);
    }

    return {
      group,
      dimensions: { width: w, height: h, depth: d, roofHeight: roofH },
      center: {
        x: (o.position && o.position.x) || 0,
        y: ((o.position && o.position.y) || 0) + 0.22 + (h + roofH) * 0.5,
        z: (o.position && o.position.z) || 0
      }
    };
  }

  function getAllCameraPoses(target, radius) {
    const out = {};
    Object.keys(BUILDING_PERSPECTIVES).forEach((id) => {
      out[id] = computeCameraPose(id, target, radius);
    });
    return out;
  }

  global.PG1_BUILDING_PERSPECTIVES = {
    PRESETS: BUILDING_PERSPECTIVES,
    getPreset,
    listPerspectives,
    computeCameraPose,
    getAllCameraPoses,
    applyCameraPerspective,
    makeWhiteboxBuildingGroup
  };
})(typeof window !== "undefined" ? window : globalThis);
