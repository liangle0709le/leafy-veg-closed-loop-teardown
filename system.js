// Complete industrial-grade Three.js 3D model & synchronous animation engine for Patent CN 121587206 A.
// Features:
// - 8 x 7-tier A-frame racks (1), PVC troughs (2) with L-rollers (201), metal-trimmed boards (3/301) & leafy greens
// - Wide "口"-shaped closed-loop conveyor (601/602/603/604) with animated moving boards
// - Industrial Dual-Head Gantry Manipulator Platforms (4) with 1.6m wide travel envelope, 3-rod chrome lifts (404),
//   harmonic 90-deg rotary wrist, 4-bar linkage parallel clamping jaws (4011/4012/405), and telescopic push rod (402)
// - Realistic Planting Zone (7): stainless workbench, transplanter gantry, clear-hood empty board washer, 4-tier seedling rack
// - Realistic Harvest & HMI Zone (5): root-cutting sorting line, stacked lettuce crates, PLC cabinet & glowing HMI touchscreen
import * as THREE from 'three';
import {
  ACTIVE_RACK_IDX,
  ACTIVE_RACK_X,
  ACTIVE_TIER_IDX,
  ACTIVE_TROUGH_X,
  ACTIVE_TROUGH_Y,
  DIMS,
  RACK_XS,
  TIER_XS,
  TIER_YS,
  lerp,
  sampleLoop,
} from './model.js';

function mergeGeoms(geoms) {
  let total = 0;
  const nis = geoms.map((g) => {
    const ni = g.index ? g.toNonIndexed() : g;
    total += ni.attributes.position.count;
    return ni;
  });
  const pos = new Float32Array(total * 3);
  const norm = new Float32Array(total * 3);
  let off = 0;
  for (const g of nis) {
    pos.set(g.attributes.position.array, off);
    norm.set(g.attributes.normal.array, off);
    off += g.attributes.position.array.length;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  return out;
}

function boxGeo(x0, x1, y0, y1, z0, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
  return g;
}

function barGeo(p1, p2, w, h = w) {
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const dir = v2.clone().sub(v1);
  const len = Math.max(dir.length(), 1e-4);
  const g = new THREE.BoxGeometry(w, len, h);
  const mid = v1.clone().add(v2).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  return g;
}

function cylYGeo(cx, y0, y1, cz, r, segs = 12) {
  const g = new THREE.CylinderGeometry(r, r, Math.max(y1 - y0, 1e-4), segs);
  g.translate(cx, (y0 + y1) * 0.5, cz);
  return g;
}

export function createPatentSystem(clipPlane) {
  const root = new THREE.Group();
  const clipMats = [];
  const regMat = (m) => {
    m.clippingPlanes = [];
    m.clipShadows = true;
    clipMats.push(m);
    return m;
  };

  // Materials (light industrial studio palette)
  const matFrame   = regMat(new THREE.MeshStandardMaterial({color: 0x7c8694, roughness: 0.46, metalness: 0.65}));
  const matSS      = regMat(new THREE.MeshStandardMaterial({color: 0xbac4cf, roughness: 0.34, metalness: 0.80}));
  const matChrome  = regMat(new THREE.MeshStandardMaterial({color: 0xdbe2ea, roughness: 0.22, metalness: 0.90}));
  const matDark    = regMat(new THREE.MeshStandardMaterial({color: 0x2a313c, roughness: 0.45, metalness: 0.68}));
  const matTrough  = regMat(new THREE.MeshStandardMaterial({color: 0xeff3f6, roughness: 0.38, metalness: 0.05, side: THREE.DoubleSide}));
  const matRoller  = regMat(new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.42, metalness: 0.45}));
  const matBoard   = regMat(new THREE.MeshStandardMaterial({color: 0xf4f4f0, roughness: 0.65, metalness: 0.0}));
  const matTrim    = regMat(new THREE.MeshStandardMaterial({color: 0x94a3b8, roughness: 0.35, metalness: 0.82}));
  const matLeafMat = regMat(new THREE.MeshStandardMaterial({color: 0x227a34, roughness: 0.72, metalness: 0.0}));
  const matLeafYng = regMat(new THREE.MeshStandardMaterial({color: 0x65b842, roughness: 0.72, metalness: 0.0}));
  const matBelt    = regMat(new THREE.MeshStandardMaterial({color: 0x262f3a, roughness: 0.78, metalness: 0.1}));
  const matRail    = regMat(new THREE.MeshStandardMaterial({color: 0xaeb7c2, roughness: 0.30, metalness: 0.85}));
  const matTurn    = regMat(new THREE.MeshStandardMaterial({color: 0xea580c, roughness: 0.45, metalness: 0.35}));
  const matRobot   = regMat(new THREE.MeshStandardMaterial({color: 0x1d4e89, roughness: 0.45, metalness: 0.60}));
  const matAct     = regMat(new THREE.MeshStandardMaterial({color: 0xea580c, roughness: 0.42, metalness: 0.40}));
  const matHood    = regMat(new THREE.MeshStandardMaterial({color: 0xbae6fd, roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide}));
  const matCrate   = regMat(new THREE.MeshStandardMaterial({color: 0x1e6f50, roughness: 0.55, metalness: 0.05}));
  const matScreen  = new THREE.MeshBasicMaterial({color: 0x0ea5e9});
  const matBeacon  = new THREE.MeshBasicMaterial({color: 0x22c55e});

  const groups = {
    racks: new THREE.Group(),
    troughs: new THREE.Group(),
    boards: new THREE.Group(),
    conveyor: new THREE.Group(),
    robots: new THREE.Group(),
    zones: new THREE.Group(),
  };
  Object.values(groups).forEach((g) => root.add(g));

  const EXPLODE_VEC = {
    racks: [0, 0, 0],
    troughs: [0, 2.2, 0],
    boards: [0, 4.4, 0],
    conveyor: [0, -1.0, 0],
    robots: [0, 3.6, 0],
    zones: [0, 0, 0],
  };

  // Declared before syncAnchors()
  let explodeCur = 0;
  let cutZCur = 12;

  // Helper to build a single reusable Planting Board (3) with Metal Trim (301) + optional leafy greens
  function makeBoardUnit(type = 'mature') {
    const g = new THREE.Group();
    const L = DIMS.boardLen;
    const W = DIMS.boardWidth;
    g.add(new THREE.Mesh(boxGeo(-W * 0.45, W * 0.45, 0.0, 0.028, -L * 0.49, L * 0.49), matBoard));
    // Metal edge trim (301) around all 4 sides
    const trim = new THREE.Mesh(
      mergeGeoms([
        boxGeo(-W * 0.5, -W * 0.45, -0.002, 0.032, -L * 0.5, L * 0.5),
        boxGeo(W * 0.45, W * 0.5, -0.002, 0.032, -L * 0.5, L * 0.5),
        boxGeo(-W * 0.5, W * 0.5, -0.002, 0.032, -L * 0.5, -L * 0.47),
        boxGeo(-W * 0.5, W * 0.5, -0.002, 0.032, L * 0.47, L * 0.5),
      ]),
      matTrim,
    );
    g.add(trim);
    if (type !== 'empty') {
      const matL = type === 'mature' ? matLeafMat : matLeafYng;
      const r = type === 'mature' ? 0.072 : 0.038;
      const h = type === 'mature' ? 0.115 : 0.055;
      const lGeoms = [];
      for (let i = 0; i < 5; i++) {
        const pz = -L * 0.4 + i * (L * 0.2);
        const px = i % 2 === 0 ? 0.03 : -0.03;
        const lf = new THREE.DodecahedronGeometry(r, 0);
        lf.scale(1.0, h / r, 1.0);
        lf.translate(px, 0.03 + h * 0.5, pz);
        lGeoms.push(lf);
      }
      const lm = new THREE.Mesh(mergeGeoms(lGeoms), matL);
      lm.castShadow = true;
      g.add(lm);
    }
    return g;
  }

  // =====================================================================
  // 1. 8 ROWS OF 7-TIER A-FRAME RACKS (1), TROUGHS (2), L-ROLLERS (201) & STATIC BOARDS (3)
  // =====================================================================
  const rackGeoms = [], troughGeoms = [], rollerGeoms = [];
  const boardGeoms = [], trimGeoms = [], matureLeafGeoms = [], youngLeafGeoms = [];

  for (let rIdx = 0; rIdx < DIMS.rackCount; rIdx++) {
    const rx = RACK_XS[rIdx];
    for (const az of [-4.2, -2.1, 0, 2.1, 4.2]) {
      rackGeoms.push(barGeo([rx - 0.80, 0, az], [rx - 0.06, 2.68, az], 0.04));
      rackGeoms.push(barGeo([rx + 0.80, 0, az], [rx + 0.06, 2.68, az], 0.04));
      for (const k of [1, 3, 5]) {
        const hw = TIER_XS[k] + 0.04;
        rackGeoms.push(barGeo([rx - hw, TIER_YS[k] - 0.06, az], [rx + hw, TIER_YS[k] - 0.06, az], 0.028));
      }
    }
    rackGeoms.push(barGeo([rx, 2.68, -4.2], [rx, 2.68, 4.2], 0.04));

    for (let k = 0; k < DIMS.tiers; k++) {
      const ty = TIER_YS[k];
      for (const side of [-1, 1]) {
        const tx = rx + side * TIER_XS[k];
        for (const az of [-4.2, -2.1, 0, 2.1, 4.2]) {
          rackGeoms.push(boxGeo(tx - 0.13, tx + 0.13, ty - 0.075, ty - 0.048, az - 0.02, az + 0.02));
        }
        // PVC trough (2) with open ends (rectangular notch 204)
        troughGeoms.push(boxGeo(tx - 0.12, tx + 0.12, ty - 0.048, ty - 0.02, -4.2, 4.2));
        troughGeoms.push(boxGeo(tx - 0.12, tx - 0.10, ty - 0.02, ty + 0.045, -4.2, 4.2));
        troughGeoms.push(boxGeo(tx + 0.10, tx + 0.12, ty - 0.02, ty + 0.045, -4.2, 4.2));
        // L-shaped roller guide strips (201: side + floor rollers)
        rollerGeoms.push(boxGeo(tx - 0.10, tx - 0.085, ty - 0.015, ty + 0.015, -4.18, 4.18));
        rollerGeoms.push(boxGeo(tx + 0.085, tx + 0.10, ty - 0.015, ty + 0.015, -4.18, 4.18));

        // Skip static boards on the ONE active showcase trough (Row 6, East side, Tier 4) -> animated dynamically!
        const isActiveTrough = rIdx === ACTIVE_RACK_IDX && k === ACTIVE_TIER_IDX && side === 1;
        if (isActiveTrough) continue;

        const isMature = rIdx >= 3;
        const rad = isMature ? 0.068 : 0.036;
        const ht = isMature ? 0.105 : 0.05;
        for (let b = 0; b < 7; b++) {
          const bz0 = -4.16 + b * 1.19;
          const bz1 = bz0 + 1.16;
          boardGeoms.push(boxGeo(tx - 0.084, tx + 0.084, ty + 0.014, ty + 0.038, bz0 + 0.01, bz1 - 0.01));
          trimGeoms.push(boxGeo(tx - 0.094, tx - 0.084, ty + 0.012, ty + 0.040, bz0, bz1));
          trimGeoms.push(boxGeo(tx + 0.084, tx + 0.094, ty + 0.012, ty + 0.040, bz0, bz1));
          for (let p = 0; p < 5; p++) {
            const pz = bz0 + 0.12 + p * 0.23;
            const px = tx + (p % 2 === 0 ? 0.03 : -0.03);
            const g = boxGeo(px - rad, px + rad, ty + 0.038, ty + 0.038 + ht, pz - rad, pz + rad);
            if (isMature) matureLeafGeoms.push(g);
            else youngLeafGeoms.push(g);
          }
        }
      }
    }
  }

  const rackMesh = new THREE.Mesh(mergeGeoms(rackGeoms), matFrame);
  rackMesh.castShadow = true;
  rackMesh.receiveShadow = true;
  groups.racks.add(rackMesh);
  groups.troughs.add(new THREE.Mesh(mergeGeoms(troughGeoms), matTrough));
  groups.troughs.add(new THREE.Mesh(mergeGeoms(rollerGeoms), matRoller));
  groups.boards.add(new THREE.Mesh(mergeGeoms(boardGeoms), matBoard));
  groups.boards.add(new THREE.Mesh(mergeGeoms(trimGeoms), matTrim));
  groups.boards.add(new THREE.Mesh(mergeGeoms(matureLeafGeoms), matLeafMat));
  groups.boards.add(new THREE.Mesh(mergeGeoms(youngLeafGeoms), matLeafYng));

  // Dynamic sliding boards inside the ACTIVE showcase trough (7 mature boards pushed synchronously north!)
  const activeTroughBoards = [];
  for (let b = 0; b < 7; b++) {
    const bu = makeBoardUnit('mature');
    bu.position.set(ACTIVE_TROUGH_X, ACTIVE_TROUGH_Y + 0.014, 3.60 - b * 1.19);
    groups.boards.add(bu);
    activeTroughBoards.push({mesh: bu, baseZ: 3.60 - b * 1.19});
  }
  // Dynamic board 1: New seedling board carried by Robot A & pushed into active trough
  const newSeedlingBoard = makeBoardUnit('seedling');
  // Dynamic board 2: Relay board pulled out by Robot B (mature -> empty after Harvest -> seedling after Planting -> back to Robot A!)
  const relayWrap = new THREE.Group();
  const relayMature = makeBoardUnit('mature');
  const relayEmpty = makeBoardUnit('empty');
  const relaySeedling = makeBoardUnit('seedling');
  relayWrap.add(relayMature, relayEmpty, relaySeedling);
  groups.boards.add(newSeedlingBoard, relayWrap);

  // =====================================================================
  // 2. EXPANDED "口"-SHAPED CLOSED-LOOP CONVEYOR (601/602/603/604) + LOOP BOARDS
  // =====================================================================
  const beltGeoms = [], cfrGeoms = [], railGeoms = [], turnGeoms = [];
  for (const cz of [-5.8, 5.8]) {
    beltGeoms.push(boxGeo(-10.8, 10.8, 0.72, 0.78, cz - 0.26, cz + 0.26));
    cfrGeoms.push(boxGeo(-10.8, 10.8, 0.65, 0.80, cz - 0.30, cz - 0.26));
    cfrGeoms.push(boxGeo(-10.8, 10.8, 0.65, 0.80, cz + 0.26, cz + 0.30));
    for (let lx = -10; lx <= 10; lx += 2) {
      cfrGeoms.push(boxGeo(lx - 0.03, lx + 0.03, 0, 0.65, cz - 0.28, cz - 0.24));
      cfrGeoms.push(boxGeo(lx - 0.03, lx + 0.03, 0, 0.65, cz + 0.24, cz + 0.28));
    }
    // Wide Linear Running Rails (603) spaced +-1.14m around main belt to match expanded gantry
    railGeoms.push(boxGeo(-10.2, 10.2, 0, 0.07, cz - 1.17, cz - 1.11));
    railGeoms.push(boxGeo(-10.2, 10.2, 0, 0.07, cz + 1.11, cz + 1.17));
  }
  for (const cx of [-11.2, 11.2]) {
    beltGeoms.push(boxGeo(cx - 0.26, cx + 0.26, 0.72, 0.78, -5.4, 5.4));
    cfrGeoms.push(boxGeo(cx - 0.30, cx - 0.26, 0.65, 0.80, -5.4, 5.4));
    cfrGeoms.push(boxGeo(cx + 0.26, cx + 0.30, 0.65, 0.80, -5.4, 5.4));
    for (const lz of [-4.5, -2.5, 0, 2.5, 4.5]) {
      cfrGeoms.push(boxGeo(cx - 0.28, cx - 0.24, 0, 0.65, lz - 0.03, lz + 0.03));
      cfrGeoms.push(boxGeo(cx + 0.24, cx + 0.28, 0, 0.65, lz - 0.03, lz + 0.03));
    }
  }
  for (const cx of [-11.2, 11.2]) {
    for (const cz of [-5.8, 5.8]) {
      turnGeoms.push(cylYGeo(cx, 0.66, 0.80, cz, 0.44, 20));
      cfrGeoms.push(boxGeo(cx - 0.26, cx + 0.26, 0, 0.66, cz - 0.26, cz + 0.26));
    }
  }
  groups.conveyor.add(new THREE.Mesh(mergeGeoms(beltGeoms), matBelt));
  groups.conveyor.add(new THREE.Mesh(mergeGeoms(cfrGeoms), matFrame));
  groups.conveyor.add(new THREE.Mesh(mergeGeoms(railGeoms), matRail));
  groups.conveyor.add(new THREE.Mesh(mergeGeoms(turnGeoms), matTurn));

  // =====================================================================
  // 3. INDUSTRIAL DUAL-HEAD GANTRY MANIPULATOR PLATFORMS (4-A South, 4-B North)
  //    with 4-Bar Linkage Parallel Clamping Jaws (4011/4012/405) & Telescopic Push Rod (402)
  // =====================================================================
  function buildIndustrialManipulator(zBase, facingZ) {
    const gantry = new THREE.Group();
    gantry.position.set(ACTIVE_RACK_X, 0, zBase);

    // Wide Industrial Gantry Frame (X: +-1.10, Z: +-1.14, Y: 0.07..3.55) so trolley stays 100% inside rails even at Z=+-4.73/4.79!
    const gGeoms = [], bogieGeoms = [];
    for (const dx of [-1.10, 0, 1.10]) {
      for (const dz of [-1.14, 1.14]) {
        bogieGeoms.push(boxGeo(dx - 0.14, dx + 0.14, 0.07, 0.20, dz - 0.07, dz + 0.07));
        gGeoms.push(boxGeo(dx - 0.045, dx + 0.045, 0.20, 3.55, dz - 0.045, dz + 0.045));
      }
    }
    for (const dz of [-1.14, 1.14]) {
      gGeoms.push(boxGeo(-1.15, 1.15, 3.47, 3.57, dz - 0.05, dz + 0.05));
    }
    for (const dx of [-1.10, 0, 1.10]) {
      gGeoms.push(boxGeo(dx - 0.05, dx + 0.05, 3.47, 3.57, -1.19, 1.19));
    }
    const gMesh = new THREE.Mesh(mergeGeoms(gGeoms), matRobot);
    gMesh.castShadow = true;
    gantry.add(gMesh, new THREE.Mesh(mergeGeoms(bogieGeoms), matDark));

    // Overhead Z-traverse Trolley (travels cleanly inside [-1.05, +1.05] along gantry rails!)
    const trolley = new THREE.Group();
    gantry.add(trolley);
    trolley.add(new THREE.Mesh(boxGeo(-0.22, 0.22, 3.28, 3.47, -0.24, 0.24), matDark));
    trolley.add(new THREE.Mesh(cylYGeo(0, 3.47, 3.72, 0, 0.085, 12), matAct));

    // 3 Precision Chrome Lift Rods (404) extending down from trolley
    const liftRods = new THREE.Mesh(
      mergeGeoms([
        cylYGeo(0, 0, 1, 0, 0.032, 10),
        cylYGeo(-0.10, 0, 1, 0, 0.018, 8),
        cylYGeo(0.10, 0, 1, 0, 0.018, 8),
      ]),
      matChrome,
    );
    trolley.add(liftRods);

    // Rotary Wrist + 4-Bar Linkage Parallel Gripper Head (401 + 403 + 405 + 4011/4012)
    const wrist = new THREE.Group();
    trolley.add(wrist);
    wrist.add(new THREE.Mesh(cylYGeo(0, 0.20, 0.30, 0, 0.11, 14), matDark));
    wrist.add(new THREE.Mesh(boxGeo(-0.24, 0.24, 0.12, 0.20, -0.16, 0.16), matAct));

    // Left & Right 4-Bar Parallel Clamping Jaws (animated open/close!)
    const buildJaw = (side) => {
      const j = new THREE.Group();
      const linkG = mergeGeoms([
        barGeo([0, 0.11, -0.10], [side * 0.07, 0.02, -0.10], 0.018, 0.014),
        barGeo([0, 0.11, 0.10], [side * 0.07, 0.02, 0.10], 0.018, 0.014),
      ]);
      j.add(new THREE.Mesh(linkG, matChrome));
      j.add(new THREE.Mesh(boxGeo(side * 0.07 - 0.018, side * 0.07 + 0.018, -0.04, 0.05, -0.15, 0.15), matDark));
      j.add(new THREE.Mesh(boxGeo(side * 0.045 - 0.025, side * 0.045 + 0.025, -0.055, -0.035, -0.15, 0.15), matAct));
      return j;
    };
    const jawL = buildJaw(-1);
    const jawR = buildJaw(1);
    wrist.add(jawL, jawR);

    // Rear-mounted Overhead Extension Push Rod (402) — pushes the REAR edge of the board cleanly without EVER intersecting it!
    // Mounted on a rear actuator cylinder at Z_local = -facingZ * 0.62, overhead bar at Y = +0.15, drop-down pusher pad at Y = -0.14 (board level when wrist is raised +0.16m)
    const pushMount = new THREE.Group();
    const rearZ = -facingZ * 0.62;
    pushMount.add(new THREE.Mesh(boxGeo(-0.07, 0.07, 0.12, 0.22, Math.min(0, rearZ), Math.max(0, rearZ)), matDark));
    const pushSlide = new THREE.Group();
    pushSlide.position.set(0, 0, rearZ);
    // Drop-down pusher finger + rubber pad that touches the exact rear face of the board!
    const pushHead = new THREE.Mesh(
      mergeGeoms([
        boxGeo(-0.025, 0.025, -0.16, 0.14, -0.025, 0.025),
        boxGeo(-0.085, 0.085, -0.17, -0.10, -0.03, 0.03),
      ]),
      matAct,
    );
    const pushShaft = new THREE.Mesh(boxGeo(-0.018, 0.018, 0.13, 0.17, -0.02, 0.02), matChrome);
    pushSlide.add(pushHead);
    pushMount.add(pushSlide, pushShaft);
    wrist.add(pushMount);

    return {gantry, trolley, liftRods, wrist, jawL, jawR, pushMount, pushSlide, pushShaft, rearZ, facingZ, zBase};
  }

  const robA = buildIndustrialManipulator(5.8, -1);  // South (pushes -Z northward into rack)
  const robB = buildIndustrialManipulator(-5.8, 1);  // North (receives mature boards from rack)
  groups.robots.add(robA.gantry, robB.gantry);

  // =====================================================================
  // 4. REALISTIC PLANTING ZONE (7, West) & HARVEST / CENTRAL HMI ZONE (5, East)
  // =====================================================================
  const pSS = [], pDark = [], pOrange = [], pSeed = [], pHood = [];
  // 4a. Planting Stainless Workbench + Semi-Auto Transplanter Gantry
  pSS.push(boxGeo(-13.4, -11.8, 0.76, 0.82, -2.4, 2.4));
  for (const lx of [-13.3, -11.9]) for (const lz of [-2.3, 0, 2.3]) pSS.push(boxGeo(lx - 0.03, lx + 0.03, 0, 0.76, lz - 0.03, lz + 0.03));
  pDark.push(boxGeo(-13.2, -12.0, 0.82, 1.85, -0.80, -0.72), boxGeo(-13.2, -12.0, 0.82, 1.85, 0.72, 0.80));
  pOrange.push(boxGeo(-12.8, -12.4, 1.78, 1.92, -0.80, 0.80));
  for (const pz of [-0.35, 0, 0.35]) pSS.push(cylYGeo(-12.6, 1.15, 1.78, pz, 0.025, 8));

  // 4b. High-Pressure Empty Board Washing & Sanitization Tunnel (North side of Planting Zone, Z: -4.8..-2.6)
  pSS.push(boxGeo(-13.1, -11.5, 0, 0.75, -4.8, -2.6));
  pHood.push(boxGeo(-13.0, -11.6, 0.75, 1.48, -4.75, -2.65));
  pOrange.push(boxGeo(-13.05, -11.55, 0.75, 1.50, -4.80, -4.65), boxGeo(-13.05, -11.55, 0.75, 1.50, -2.75, -2.60));

  // 4c. 4-Tier Nursery Seedling Tray Rack (X: -15.4..-14.2)
  for (const lx of [-15.35, -14.25]) for (const lz of [-2.35, 0, 2.35]) pDark.push(boxGeo(lx - 0.03, lx + 0.03, 0, 2.15, lz - 0.03, lz + 0.03));
  for (const ty of [0.45, 0.95, 1.45, 1.95]) {
    pSS.push(boxGeo(-15.38, -14.22, ty - 0.02, ty, -2.38, 2.38));
    for (const tz of [-1.8, -0.6, 0.6, 1.8]) {
      pDark.push(boxGeo(-15.28, -14.32, ty, ty + 0.05, tz - 0.48, tz + 0.48));
      pSeed.push(boxGeo(-15.22, -14.38, ty + 0.05, ty + 0.13, tz - 0.42, tz + 0.42));
    }
  }

  // 5a. Harvest Zone (East): Stainless Root-Cutting & Sorting Line + Veggie Crates + PLC/HMI
  const hCrate = [], hLeaf = [];
  pSS.push(boxGeo(11.8, 13.5, 0.76, 0.82, -2.6, 2.6));
  for (const lx of [11.9, 13.4]) for (const lz of [-2.5, 0, 2.5]) pSS.push(boxGeo(lx - 0.03, lx + 0.03, 0, 0.76, lz - 0.03, lz + 0.03));
  pDark.push(boxGeo(12.1, 13.2, 0.82, 1.48, -0.45, 0.45));
  pSS.push(boxGeo(12.3, 13.0, 1.05, 1.12, -0.35, 0.35));

  for (const cx of [14.35, 15.05]) {
    for (const cz of [0.7, 1.45, 2.2]) {
      for (const cy of [0, 0.34, 0.68]) {
        hCrate.push(boxGeo(cx - 0.28, cx + 0.28, cy, cy + 0.30, cz - 0.30, cz + 0.30));
        if (cy > 0.5) hLeaf.push(boxGeo(cx - 0.22, cx + 0.22, cy + 0.28, cy + 0.42, cz - 0.24, cz + 0.24));
      }
    }
  }
  // Industrial PLC Cabinet + Tilted HMI Desk + Status Beacon
  pDark.push(boxGeo(14.3, 15.3, 0, 2.05, -2.7, -1.5));
  pSS.push(boxGeo(14.26, 14.31, 0.12, 1.98, -2.64, -1.56));
  pDark.push(boxGeo(13.9, 14.7, 0, 0.95, -1.3, -0.4), boxGeo(14.1, 14.6, 0.95, 1.45, -1.2, -0.5));
  pSS.push(cylYGeo(14.8, 2.05, 2.38, -2.1, 0.02, 8));

  groups.zones.add(
    new THREE.Mesh(mergeGeoms(pSS), matSS),
    new THREE.Mesh(mergeGeoms(pDark), matDark),
    new THREE.Mesh(mergeGeoms(pOrange), matAct),
    new THREE.Mesh(mergeGeoms(pSeed), matLeafYng),
    new THREE.Mesh(mergeGeoms(pHood), matHood),
    new THREE.Mesh(mergeGeoms(hCrate), matCrate),
    new THREE.Mesh(mergeGeoms(hLeaf), matLeafMat),
    new THREE.Mesh(boxGeo(14.05, 14.12, 1.02, 1.38, -1.14, -0.56), matScreen),
    new THREE.Mesh(cylYGeo(14.8, 2.38, 2.58, -2.1, 0.055, 12), matBeacon),
  );

  // 3D Anchors for Callouts
  const BASE_ANCHORS = {
    planting: {sub: 'zones', pt: [-13.4, 1.75, 0.0]},
    washer: {sub: 'zones', pt: [-12.3, 1.55, -3.7]},
    racks: {sub: 'racks', pt: [-3.3, 2.65, 0.0]},
    robotA: {sub: 'robots', pt: [ACTIVE_RACK_X, 3.55, 5.8]},
    robotB: {sub: 'robots', pt: [ACTIVE_RACK_X, 3.55, -5.8]},
    harvest: {sub: 'zones', pt: [14.2, 2.15, -1.4]},
  };
  const ANCHORS = {};
  const syncAnchors = () => {
    for (const [id, spec] of Object.entries(BASE_ANCHORS)) {
      const g = groups[spec.sub];
      if (!g.visible) ANCHORS[id] = null;
      else ANCHORS[id] = [spec.pt[0] + g.position.x, spec.pt[1] + g.position.y, spec.pt[2] + g.position.z];
    }
  };
  syncAnchors();

  function update({kin, mode, visibleSubs, highlightSub, dt, loopPhase, exactExplode, exactCutZ}) {
    if (exactExplode != null) {
      explodeCur = exactExplode;
    } else {
      const targetEx = mode === 'exploded' ? 1.0 : 0.0;
      explodeCur = lerp(explodeCur, targetEx, Math.min(1, dt * 6.0));
    }

    if (exactCutZ != null) {
      cutZCur = exactCutZ;
    } else {
      const targetCut = mode === 'cutaway' ? 2.6 : 12.0;
      cutZCur = lerp(cutZCur, targetCut, Math.min(1, dt * 6.0));
    }
    const activeCut = cutZCur < 10.0;
    clipPlane.constant = cutZCur;
    for (const m of clipMats) {
      if (activeCut && m.clippingPlanes.length === 0) m.clippingPlanes = [clipPlane];
      else if (!activeCut && m.clippingPlanes.length > 0) m.clippingPlanes = [];
    }

    for (const [id, grp] of Object.entries(groups)) {
      grp.visible = visibleSubs[id] !== false;
      const ev = EXPLODE_VEC[id];
      grp.position.set(ev[0] * explodeCur, ev[1] * explodeCur, ev[2] * explodeCur);
    }

    // ---- Pose Robot A (South) ----
    robA.gantry.position.x = kin.robotA.x;
    robA.trolley.position.z = kin.robotA.z - robA.zBase;
    const rodLenA = Math.max(0.2, 3.30 - (kin.robotA.liftY + 0.28));
    robA.liftRods.scale.y = rodLenA;
    robA.liftRods.position.y = kin.robotA.liftY + 0.28;
    robA.wrist.position.y = kin.robotA.liftY;
    robA.wrist.rotation.y = kin.robotA.rotY;
    const jawSpreadA = lerp(0.115, 0.032, kin.robotA.grip);
    robA.jawL.position.x = -jawSpreadA;
    robA.jawR.position.x = jawSpreadA;
    // Push rod slides forward from rearZ (+0.62) by stroke * 1.19m — contacts exact rear face of board!
    const pushDistA = kin.robotA.pushStroke * 1.19;
    robA.pushMount.visible = kin.robotA.pushStroke > 0.005;
    robA.pushSlide.position.z = robA.rearZ + robA.facingZ * pushDistA;
    robA.pushShaft.scale.z = Math.max(0.05, pushDistA / 0.04);
    robA.pushShaft.position.z = robA.rearZ + robA.facingZ * (pushDistA * 0.5);

    // ---- Pose Robot B (North) ----
    robB.gantry.position.x = kin.robotB.x;
    robB.trolley.position.z = kin.robotB.z - robB.zBase;
    const rodLenB = Math.max(0.2, 3.30 - (kin.robotB.liftY + 0.28));
    robB.liftRods.scale.y = rodLenB;
    robB.liftRods.position.y = kin.robotB.liftY + 0.28;
    robB.wrist.position.y = kin.robotB.liftY;
    robB.wrist.rotation.y = kin.robotB.rotY;
    const jawSpreadB = lerp(0.115, 0.032, kin.robotB.grip);
    robB.jawL.position.x = -jawSpreadB;
    robB.jawR.position.x = jawSpreadB;
    robB.pushMount.visible = false;

    // ---- Pose Active Trough Boards (domino slide along L-rollers 201, exact handoff of slot 6 at p=0.43!) ----
    activeTroughBoards.forEach((tb, idx) => {
      const zNow = tb.baseZ - kin.troughSlide;
      tb.mesh.position.z = zNow;
      tb.mesh.visible = !(idx === 6 && kin.slot6HandedOff);
    });

    // ---- Pose Carried New Seedling Board (Board 1) & Single Relay Board (Board 2) ----
    newSeedlingBoard.visible = kin.newBoard.visible;
    newSeedlingBoard.position.set(kin.newBoard.x, kin.newBoard.y, kin.newBoard.z);
    newSeedlingBoard.rotation.y = kin.newBoard.rotY;

    relayWrap.visible = kin.outBoard.visible;
    relayWrap.position.set(kin.outBoard.x, kin.outBoard.y, kin.outBoard.z);
    relayWrap.rotation.y = kin.outBoard.rotY;
    relayMature.visible = kin.outBoard.stage === 'mature';
    relayEmpty.visible = kin.outBoard.stage === 'empty';
    relaySeedling.visible = kin.outBoard.stage === 'seedling';

    // Hover highlights
    matRoller.emissive.setHex(highlightSub === 'troughs' ? 0x052e45 : 0x000000);
    matRobot.emissive.setHex(highlightSub === 'robots' ? 0x0b2545 : 0x000000);
    matTurn.emissive.setHex(highlightSub === 'conveyor' ? 0x451a03 : 0x000000);

    syncAnchors();
  }

  return {root, groups, ANCHORS, update};
}
