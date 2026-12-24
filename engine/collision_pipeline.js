// HD-2D / 2.5D Geometric Collision, TLS+RDP, Scanline Convex Decomposition & 32-Dir Self-Check
(function (global) {
  "use strict";

  const AFFINE_BASIS = Object.freeze({
    ex: { x: 1, y: 0 },
    sy: 0.411,
    sz: 0.871,
    project2D(x, y, z, p0 = { x: 0, y: 0 }) {
      return {
        x: p0.x + x,
        y: p0.y + y * this.sy - z * this.sz
      };
    }
  });

  // Total Least Squares (TLS) orthogonal line fit for a cluster of 2D points
  function fitLineTLS(points) {
    if (!points || points.length < 2) return null;
    let mx = 0, my = 0;
    for (let i = 0; i < points.length; i++) { mx += points[i][0]; my += points[i][1]; }
    mx /= points.length; my /= points.length;
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < points.length; i++) {
      const dx = points[i][0] - mx;
      const dy = points[i][1] - my;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const ux = Math.cos(theta), uy = Math.sin(theta);
    return { mx, my, ux, uy, nx: -uy, ny: ux };
  }

  function _perpDist(pt, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-8) return Math.hypot(pt[0] - a[0], pt[1] - a[1]);
    return Math.abs(dy * pt[0] - dx * pt[1] + b[0] * a[1] - b[1] * a[0]) / Math.sqrt(lenSq);
  }

  // Ramer-Douglas-Peucker (RDP) polyline simplification
  function simplifyRDP(points, epsilon = 1.4) {
    if (!points || points.length <= 2) return points ? points.slice() : [];
    let maxD = 0, idx = 0;
    const end = points.length - 1;
    for (let i = 1; i < end; i++) {
      const d = _perpDist(points[i], points[0], points[end]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > epsilon) {
      const left = simplifyRDP(points.slice(0, idx + 1), epsilon);
      const right = simplifyRDP(points.slice(idx), epsilon);
      return left.slice(0, -1).concat(right);
    }
    return [points[0], points[end]];
  }

  // Scanline width-jump concave decomposition (handles L / U / T / C footprints)
  function decomposeConcaveScanline(rectsOrBands, jumpTol = 0.25) {
    if (!Array.isArray(rectsOrBands) || !rectsOrBands.length) return [];
    const out = [];
    let cur = null;
    for (let i = 0; i < rectsOrBands.length; i++) {
      const b = rectsOrBands[i];
      const w = Math.max(0.01, b.xMax - b.xMin);
      if (!cur) {
        cur = { xMin: b.xMin, xMax: b.xMax, zMin: b.zMin, zMax: b.zMax };
      } else {
        const curW = Math.max(0.01, cur.xMax - cur.xMin);
        const relJump = Math.abs(w - curW) / Math.max(w, curW);
        const shift = Math.abs((b.xMin + b.xMax) * 0.5 - (cur.xMin + cur.xMax) * 0.5);
        if (relJump > jumpTol || shift > Math.min(w, curW) * 0.45) {
          out.push(_rectToPoly(cur));
          cur = { xMin: b.xMin, xMax: b.xMax, zMin: b.zMin, zMax: b.zMax };
        } else {
          cur.xMin = Math.min(cur.xMin, b.xMin);
          cur.xMax = Math.max(cur.xMax, b.xMax);
          cur.zMin = Math.min(cur.zMin, b.zMin);
          cur.zMax = Math.max(cur.zMax, b.zMax);
        }
      }
    }
    if (cur) out.push(_rectToPoly(cur));
    return out;
  }

  function _rectToPoly(r) {
    return [
      [r.xMin, r.zMin],
      [r.xMax, r.zMin],
      [r.xMax, r.zMax],
      [r.xMin, r.zMax]
    ];
  }

  function _boxToPoly(cx, cz, hw, hd) {
    return [
      [cx - hw, cz - hd],
      [cx + hw, cz - hd],
      [cx + hw, cz + hd],
      [cx - hw, cz + hd]
    ];
  }

  // Exact closest point on convex polygon + SAT push-out for smooth sliding
  function _closestPointOnPoly(px, pz, poly) {
    let inside = true;
    let bestDistSq = Infinity;
    let bestX = px, bestZ = pz;
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const ex = b[0] - a[0], ez = b[1] - a[1];
      const cross = ex * (pz - a[1]) - ez * (px - a[0]);
      if (cross < 0) inside = false;
      const lenSq = ex * ex + ez * ez || 1e-8;
      const t = Math.max(0, Math.min(1, ((px - a[0]) * ex + (pz - a[1]) * ez) / lenSq));
      const qx = a[0] + ex * t;
      const qz = a[1] + ez * t;
      const dSq = (px - qx) * (px - qx) + (pz - qz) * (pz - qz);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestX = qx;
        bestZ = qz;
      }
    }
    return { inside, x: bestX, z: bestZ, distSq: bestDistSq };
  }

  function _ensureCCW(poly) {
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      area += (a[0] * b[1] - b[0] * a[1]);
    }
    return area < 0 ? poly.slice().reverse() : poly;
  }

  function _computeEntryAABB(col) {
    const polys = col && col.omegaMove;
    if (!polys || !polys.length) return null;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let j = 0; j < polys.length; j++) {
      const poly = _ensureCCW(polys[j]);
      if (poly !== polys[j]) polys[j] = poly;
      for (let k = 0; k < poly.length; k++) {
        const px = poly[k][0], pz = poly[k][1];
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
    }
    col._aabb = { minX, maxX, minZ, maxZ };
    col._ccwReady = true;
    return col._aabb;
  }

  function buildSpatialGrid(polyColliders, cellSize = 4.0) {
    const cells = new Map();
    const inv = 1 / cellSize;
    for (let i = 0; i < polyColliders.length; i++) {
      const col = polyColliders[i];
      if (!col || !col.omegaMove || !col.omegaMove.length) continue;
      const bb = col._aabb || _computeEntryAABB(col);
      if (!bb) continue;
      const gx0 = Math.floor(bb.minX * inv), gx1 = Math.floor(bb.maxX * inv);
      const gz0 = Math.floor(bb.minZ * inv), gz1 = Math.floor(bb.maxZ * inv);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const key = (gx * 73856093) ^ (gz * 19349663);
          let arr = cells.get(key);
          if (!arr) { arr = []; cells.set(key, arr); }
          arr.push(col);
        }
      }
    }
    return { cells, cellSize, inv };
  }

  // v236: reusable scratch buffers to avoid per-iteration GC in resolveCircleConvexPolys
  const _scratchSeen = new Set();
  const _scratchCandidates = [];

  function resolveCircleConvexPolys(cx, cz, radius, polyColliders, grid) {
    let x = cx, z = cz;
    let collided = false;
    const rSq = radius * radius;
    const pad = radius + 0.05;
    for (let iter = 0; iter < 4; iter++) {
      let candidates = polyColliders;
      if (grid && grid.cells) {
        const inv = grid.inv;
        const gx0 = Math.floor((x - pad) * inv), gx1 = Math.floor((x + pad) * inv);
        const gz0 = Math.floor((z - pad) * inv), gz1 = Math.floor((z + pad) * inv);
        _scratchSeen.clear();
        _scratchCandidates.length = 0;
        candidates = _scratchCandidates;
        for (let gx = gx0; gx <= gx1; gx++) {
          for (let gz = gz0; gz <= gz1; gz++) {
            const bucket = grid.cells.get((gx * 73856093) ^ (gz * 19349663));
            if (!bucket) continue;
            for (let b = 0; b < bucket.length; b++) {
              const e = bucket[b];
              if (!_scratchSeen.has(e)) { _scratchSeen.add(e); candidates.push(e); }
            }
          }
        }
      }
      for (let i = 0; i < candidates.length; i++) {
        const col = candidates[i];
        const polys = col && col.omegaMove;
        if (!polys || !polys.length) continue;
        const bb = col._aabb || _computeEntryAABB(col);
        if (bb && (x + pad < bb.minX || x - pad > bb.maxX || z + pad < bb.minZ || z - pad > bb.maxZ)) continue;
        for (let j = 0; j < polys.length; j++) {
          const poly = col._ccwReady ? polys[j] : _ensureCCW(polys[j]);
          const cp = _closestPointOnPoly(x, z, poly);
          if (cp.inside) {
            const dx = x - cp.x, dz = z - cp.z;
            const rawD = Math.hypot(dx, dz);
            const nx = rawD < 1e-6 ? 0 : -(dx / rawD);
            const nz = rawD < 1e-6 ? 1 : -(dz / rawD);
            x = cp.x + nx * (radius + 0.01);
            z = cp.z + nz * (radius + 0.01);
            collided = true;
          } else if (cp.distSq < rSq) {
            const d = Math.sqrt(cp.distSq) || 1e-4;
            const push = radius - d;
            x += ((x - cp.x) / d) * push;
            z += ((z - cp.z) / d) * push;
            collided = true;
          }
        }
      }
    }
    return { x, z, collided };
  }

  // Generate spec-compliant Ω_move convex polygons per prop type
  // Note: Exterior house keeps 1 seamless intact mesh (no Z-split uvSlices) so sprites never tear.
  function buildPropManifestEntry(key, x, z, w, h, radius = 0.8) {
    if (key === "house") {
      // Twin-side pillars + recessed doorway alcove (allows walking up to the door threshold!)
      const leftWall = _boxToPoly(x - w * 0.28, z - 0.15, w * 0.16, 1.35);
      const rightWall = _boxToPoly(x + w * 0.28, z - 0.15, w * 0.16, 1.35);
      const backCore = _boxToPoly(x, z - 0.95, w * 0.43, 0.72);
      return {
        assetId: key,
        template: "ARCH_PORTAL",
        omegaMove: [leftWall, rightWall, backCore],
        omegaTop: { minZPx: 44 }
      };
    }
    if (key === "fence_turn") {
      const omegaMove = decomposeConcaveScanline([
        { xMin: x - w * 0.44, xMax: x + w * 0.18, zMin: z - 0.42, zMax: z + 0.05 },
        { xMin: x - w * 0.05, xMax: x + w * 0.34, zMin: z + 0.05, zMax: z + 0.78 }
      ]);
      return { assetId: key, template: "CONCAVE_L", omegaMove };
    }
    if (key === "fence_h") {
      return {
        assetId: key,
        template: "PRISM",
        omegaMove: [_boxToPoly(x, z, w * 0.46, 0.32)]
      };
    }
    if (key === "bench") {
      return {
        assetId: key,
        template: "PRISM",
        omegaMove: [_boxToPoly(x, z, w * 0.42, 0.40)]
      };
    }
    if (key === "well" || key === "barrel" || key === "tree" || key.startsWith("rock")) {
      const rx = key.startsWith("rock") ? Math.max(radius, w * 0.36) : radius;
      const rz = key.startsWith("rock") ? Math.max(0.52, radius * 0.72) : radius * 0.85;
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        pts.push([x + Math.cos(a) * rx, z + Math.sin(a) * rz]);
      }
      return { assetId: key, template: "ELLIPSE", omegaMove: [pts] };
    }
    if (key === "lantern") {
      return { assetId: key, template: "PRISM", omegaMove: [_boxToPoly(x, z, 0.34, 0.28)] };
    }
    if (key === "sign") {
      return { assetId: key, template: "PRISM", omegaMove: [_boxToPoly(x, z, 0.42, 0.30)] };
    }
    if (key === "chest") {
      return { assetId: key, template: "PRISM", omegaMove: [_boxToPoly(x, z, Math.max(0.45, w * 0.35), 0.36)] };
    }
    return {
      assetId: key,
      template: "PRISM",
      omegaMove: [_boxToPoly(x, z, Math.max(0.45, radius * 0.95), Math.max(0.4, radius * 0.78))]
    };
  }

  // Headless 32-direction collision & portal-clearance self-check
  function verify32Directions(entry, playerRadius = 0.52) {
    const polys = (entry && entry.omegaMove) || [];
    if (!polys.length) return { directionsTested: 32, passed: true, blockedCount: 0 };
    let sx = 0, sz = 0, cnt = 0;
    polys.forEach(p => p.forEach(pt => { sx += pt[0]; sz += pt[1]; cnt++; }));
    const cx = sx / Math.max(1, cnt), cz = sz / Math.max(1, cnt);
    let maxR = 2.0;
    polys.forEach(p => p.forEach(pt => { maxR = Math.max(maxR, Math.hypot(pt[0] - cx, pt[1] - cz)); }));
    const probeDist = maxR + playerRadius + 0.8;

    let blockedFromOutside = 0;
    let clippedInside = 0;
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2;
      const startX = cx + Math.cos(ang) * probeDist;
      const startZ = cz + Math.sin(ang) * probeDist;
      const res = resolveCircleConvexPolys(startX, startZ, playerRadius, [entry]);
      if (Math.hypot(res.x - startX, res.z - startZ) > 0.01) blockedFromOutside++;
    }
    if (entry.template === "ARCH_PORTAL") {
      const doorProbe = resolveCircleConvexPolys(cx, cz + 1.05, playerRadius * 0.8, [entry]);
      if (doorProbe.collided) clippedInside++;
    }
    return {
      directionsTested: 32,
      blockedFromOutside,
      clippedInside,
      passed: blockedFromOutside === 0 && clippedInside === 0
    };
  }

  global.PG1_COLLISION_25D = {
    AFFINE_BASIS,
    fitLineTLS,
    simplifyRDP,
    decomposeConcaveScanline,
    resolveCircleConvexPolys,
    buildPropManifestEntry,
    buildSpatialGrid,
    verify32Directions
  };
})(typeof window !== "undefined" ? window : globalThis);
