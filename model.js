// Pure kinematics & closed-loop production line model for Patent CN 121587206 A:
// "定植-栽培-采收一体的叶菜立体闭环栽培生产系统" (Nanjing Agricultural University)
// Three.js coordinates: X = East-West (Planting -10.6 .. Harvest +10.6), Y = Height Up, Z = South-North (South +5.2, North -5.2).

export const DIMS = {
  loopLengthX: 22.4,   // West side belt X=-11.2 to East side belt X=+11.2
  loopWidthZ: 11.6,    // South main belt Z=+5.8 to North main belt Z=-5.8 (generous 1.6m robot corridor!)
  rackCount: 8,
  rackSpacingX: 2.2,
  rackLengthZ: 8.4,    // Z in [-4.2, +4.2]
  tiers: 7,            // 7 tiers per side (Fig 2)
  boardsPerTrough: 7,  // 7 standardized planting boards (1.16m each) per 8.4m trough
  boardLen: 1.16,
  boardWidth: 0.19,
  beltY: 0.78,
  gantryHeight: 3.55,
};

export const RACK_XS = Array.from({length: DIMS.rackCount}, (_, i) => -7.7 + i * DIMS.rackSpacingX);
export const TIER_YS = Array.from({length: DIMS.tiers}, (_, k) => 0.36 + k * 0.35); // Y = 0.36 .. 2.46
export const TIER_XS = Array.from({length: DIMS.tiers}, (_, k) => 0.72 - k * (0.56 / (DIMS.tiers - 1)));

// Active showcase rack (Row 6, X = +3.3) & tier 4 (index 3, Y = 1.41m) for clear live push-pull demo
export const ACTIVE_RACK_IDX = 5;
export const ACTIVE_TIER_IDX = 3;
export const ACTIVE_RACK_X = RACK_XS[ACTIVE_RACK_IDX]; // +3.3
export const ACTIVE_TROUGH_X = ACTIVE_RACK_X + TIER_XS[ACTIVE_TIER_IDX]; // East side of A-frame #6
export const ACTIVE_TROUGH_Y = TIER_YS[ACTIVE_TIER_IDX]; // 1.41m

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

export const SUBSYSTEMS = [
  {id: 'racks', name: 'A字栽培架(1)', en: 'A-FRAME RACKS', accent: '#64748b'},
  {id: 'troughs', name: '水培槽滚轮(2)', en: 'TROUGHS & L-ROLLERS', accent: '#0284c7'},
  {id: 'boards', name: '定植板叶菜(3)', en: 'METAL-TRIM BOARDS', accent: '#16a34a'},
  {id: 'robots', name: '双机械手(4)', en: 'DUAL MANIPULATORS', accent: '#ea580c'},
  {id: 'conveyor', name: '口字传送带(6)', en: 'CLOSED-LOOP BELT', accent: '#334155'},
  {id: 'zones', name: '定植/采收(5/7)', en: 'PLANTING & HMI', accent: '#0d9488'},
];

export const MODES = [
  {id: 'solid', label: '实景 SOLID'},
  {id: 'cutaway', label: '剖切 CUTAWAY'},
  {id: 'exploded', label: '拆解 EXPLODED'},
];

export const WORKFLOWS = [
  {id: 'loop', label: '全线闭环流转'},
  {id: 'load', label: '四步上架(图7)'},
  {id: 'pushpull', label: '顶-取采收(图9)'},
];

export const VIEWS = [
  {id: 'hero', label: '总览 HERO', pos: [20, 15, 22], target: [0, 1.4, 0]},
  {id: 'top', label: '口字俯视(图1)', pos: [0, 29, 5.0], target: [0, 0.5, 0]},
  {id: 'robotA', label: '四连杆机械手(图7)', pos: [7.6, 2.8, 9.6], target: [ACTIVE_RACK_X + 0.3, 1.5, 5.2]},
  {id: 'pushpull', label: '顶-取协同(图9)', pos: [12.5, 5.5, 0.5], target: [ACTIVE_RACK_X, 1.4, 0]},
  {id: 'planting', label: '定植与清洗区(7)', pos: [-18.5, 5.2, 6.8], target: [-13.0, 1.1, 0.8]},
  {id: 'harvest', label: '采收与HMI(5)', pos: [19.0, 5.2, 6.8], target: [13.2, 1.1, 0.2]},
];

/**
 * Sample a point along the "口"-shaped closed-loop conveyor perimeter at u in [0, 1).
 * Path direction (clockwise when viewed from above, +X East, +Z South):
 *   0.00 -> 0.12: West side belt (602) from Planting Zone (X=-10.6, Z=0) south to SW corner (-10.6, +5.2)
 *   0.12 -> 0.45: South main belt (601) east from (-10.6, +5.2) to SE corner (+10.6, +5.2)
 *   0.45 -> 0.62: East side belt (602) north through Harvest Zone (+10.6, 0) to NE corner (+10.6, -5.2)
 *   0.62 -> 0.90: North main belt (601) west from (+10.6, -5.2) to NW corner (-10.6, -5.2)
 *   0.90 -> 1.00: West side belt (602) south from (-10.6, -5.2) back to Planting Zone (-10.6, 0)
 * Returns {x, z, rotY, boardType: 'seedling' | 'mature' | 'empty'}
 */
export function sampleLoop(uRaw) {
  const u = ((uRaw % 1) + 1) % 1;
  // Segments: [len, x0, z0, x1, z1, rotY, type]
  const segs = [
    [5.8, -11.2, 0.0, -11.2, 5.8, 0, 'seedling'],          // West south-bound (loaded seedlings)
    [22.4, -11.2, 5.8, 11.2, 5.8, Math.PI / 2, 'seedling'], // South main belt (east-bound)
    [5.8, 11.2, 5.8, 11.2, 0.0, 0, 'mature'],              // East into harvest
    [5.8, 11.2, 0.0, 11.2, -5.8, 0, 'empty'],              // East leaving harvest (empty boards)
    [22.4, 11.2, -5.8, -11.2, -5.8, Math.PI / 2, 'empty'], // North main belt (west-bound return)
    [5.8, -11.2, -5.8, -11.2, 0.0, 0, 'empty'],            // West returning to planting zone
  ];
  const total = segs.reduce((s, v) => s + v[0], 0);
  let dist = u * total;
  for (const [len, x0, z0, x1, z1, rotY, type] of segs) {
    if (dist <= len) {
      const f = dist / len;
      return {x: lerp(x0, x1, f), z: lerp(z0, z1, f), rotY, type};
    }
    dist -= len;
  }
  return {x: -10.6, z: 0, rotY: 0, type: 'seedling'};
}

/**
 * Evaluate exact synchronous kinematics of the Dual Manipulator Platforms (4-A South, 4-B North),
 * active trough boards (7 boards pushed synchronously along L-rollers 201), and closed-loop conveyor boards
 * as a pure function of normalized cycle phase p in [0, 1).
 *
 * Phase breakdown of one complete Push-Pull Load/Harvest cycle:
 *   0.00 - 0.16: [Step 1 · 取板 PICK]   Robot A lowers to South belt (Y=0.78), grippers 4011/4012 clamp seedling board metal trim (301)
 *   0.16 - 0.34: [Step 2 · 转板 ROTATE] Robot A lifts board to Tier 4 (Y=1.41) and rotates 90 deg to align lengthwise with trough
 *   0.34 - 0.48: [Step 3 · 对板 ALIGN]  Robot A fine-aligns on linear rails (603) with trough notch (204); Robot B positions at North exit
 *   0.48 - 0.72: [Step 4 · 推板+顶出 PUSH-PULL] Robot A push rod (402) extends 1.2m -> pushes new seedling board into trough ->
 *                all 7 mature boards slide synchronously north along L-rollers (201) -> mature #7 is pushed out into Robot B's waiting grippers!
 *   0.72 - 0.88: [Step 5 · 下架转运 UNLOAD] Robot B clamps mature board, lifts clear, rotates 90 deg, lowers onto North belt -> sent to Harvest Zone (5)
 *   0.88 - 1.00: [Step 6 · 复位回收 RESET]  Push rod retracts, both robots reset ready for next tier / empty board returns to Planting Zone (7)
 */
export function evaluatePatentCycle(pRaw, workflow = 'loop') {
  const p = ((pRaw % 1) + 1) % 1;

  // Determine active step index (0..5)
  let stepIdx = 0;
  let stepName = '① 取板 PICK';
  let stepDesc = '垂直升降杆下降至主传送带，开合抓夹闭合夹紧金属封边(301)';
  if (p < 0.16) {
    stepIdx = 0;
    stepName = '① 取板 PICK';
    stepDesc = '垂直升降杆(404)下降，开合抓夹(4011/4012)夹紧载苗板金属封边';
  } else if (p < 0.34) {
    stepIdx = 1;
    stepName = '② 转板 ROTATE 90°';
    stepDesc = '升降杆提升至第4层(1.41m)，机械手旋转90°对准水培槽方向';
  } else if (p < 0.48) {
    stepIdx = 2;
    stepName = '③ 对板 ALIGN';
    stepDesc = '平台沿直线导轨(603)微调对准矩形槽口(204)与L型滚轮轨道(201)';
  } else if (p < 0.72) {
    stepIdx = 3;
    stepName = '④ 推板·顶出 PUSH-PULL';
    stepDesc = '延伸推杆(402)推入新苗板，槽内成熟叶菜板沿滚轮同步向北顶出';
  } else if (p < 0.88) {
    stepIdx = 4;
    stepName = '⑤ 空中接板·下架 UNLOAD';
    stepDesc = 'B端机械手抓取被顶出的成熟叶菜板，转90°放回主传送带送往采收区';
  } else {
    stepIdx = 5;
    stepName = '⑥ 闭环流转·空板回收';
    stepDesc = '采收后空定植板经转向机构(604)与回程传送带自动返回定植区(7)';
  }

  // ---- Robot A (South, Z=+5.2, pushes towards -Z) ----
  const liftA =
    p < 0.16
      ? lerp(1.25, DIMS.beltY + 0.04, smoothstep(0.0, 0.10, p))
      : p < 0.34
      ? lerp(DIMS.beltY + 0.04, ACTIVE_TROUGH_Y + 0.02, smoothstep(0.16, 0.30, p))
      : p < 0.88
      ? ACTIVE_TROUGH_Y + 0.02
      : lerp(ACTIVE_TROUGH_Y + 0.02, 1.25, smoothstep(0.88, 1.0, p));

  const gripA = p >= 0.09 && p < 0.68 ? 1.0 : 0.0; // 1 = clamped closed, 0 = open
  const rotA =
    p < 0.18
      ? Math.PI / 2 // parallel to South main conveyor (X-axis)
      : p < 0.34
      ? lerp(Math.PI / 2, 0.0, smoothstep(0.18, 0.32, p)) // rotated 90 deg parallel to trough (Z-axis)
      : p < 0.88
      ? 0.0
      : lerp(0.0, Math.PI / 2, smoothstep(0.88, 0.98, p));

  const alignOffsetX =
    p < 0.34
      ? 0.0
      : p < 0.48
      ? lerp(0.0, TIER_XS[ACTIVE_TIER_IDX], smoothstep(0.34, 0.46, p))
      : p < 0.88
      ? TIER_XS[ACTIVE_TIER_IDX]
      : lerp(TIER_XS[ACTIVE_TIER_IDX], 0.0, smoothstep(0.88, 0.98, p));

  const pushStrokeA =
    p < 0.48
      ? 0.0
      : p < 0.72
      ? smoothstep(0.48, 0.70, p) // 0 -> 1 (1.18m push stroke!)
      : p < 0.86
      ? 1.0 - smoothstep(0.74, 0.86, p)
      : 0.0;

  // ---- Active Trough Synchronous Slide (0 -> 1.19m northward along L-rollers 201) ----
  const troughSlide = p < 0.50 ? 0.0 : p < 0.72 ? smoothstep(0.50, 0.70, p) * 1.19 : 1.19;

  // ---- Robot B (North, Z=-5.2, receives mature board pushed out at -Z) ----
  const liftB =
    p < 0.72
      ? ACTIVE_TROUGH_Y + 0.02
      : p < 0.88
      ? lerp(ACTIVE_TROUGH_Y + 0.02, DIMS.beltY + 0.04, smoothstep(0.76, 0.86, p))
      : lerp(DIMS.beltY + 0.04, ACTIVE_TROUGH_Y + 0.02, smoothstep(0.90, 0.98, p));

  const gripB = p >= 0.67 && p < 0.87 ? 1.0 : 0.0;
  const rotB =
    p < 0.72
      ? 0.0
      : p < 0.86
      ? lerp(0.0, Math.PI / 2, smoothstep(0.73, 0.83, p))
      : lerp(Math.PI / 2, 0.0, smoothstep(0.90, 0.98, p));

  // Overhead Y/Z trolley travel inside wide 1.6m gantry envelope (moves smoothly from conveyor Z=+5.8 toward trough mouth Z=+4.8)
  const trolleyZ_A =
    p < 0.34
      ? 5.8
      : p < 0.48
      ? lerp(5.8, 5.15, smoothstep(0.34, 0.46, p))
      : p < 0.88
      ? 5.15
      : lerp(5.15, 5.8, smoothstep(0.88, 0.98, p));

  const trolleyZ_B =
    p < 0.72
      ? -5.15
      : p < 0.86
      ? lerp(-5.15, -5.8, smoothstep(0.72, 0.82, p))
      : lerp(-5.8, -5.15, smoothstep(0.90, 0.98, p));

  // New seedling board carried by Robot A until pushed into slot 0 of active trough
  const newBoardVisible = p >= 0.06 && p < 0.99;
  const newBoardX = ACTIVE_RACK_X + alignOffsetX;
  const newBoardY = liftA;
  const newBoardZ = lerp(trolleyZ_A, 3.60, pushStrokeA);
  const newBoardRotY = rotA;

  // Mature board pushed out of slot 6 -> captured by Robot B -> placed on North conveyor
  const outBoardVisible = p >= 0.66 && p < 0.96;
  const outBoardX = p < 0.88 ? ACTIVE_TROUGH_X : lerp(ACTIVE_TROUGH_X, ACTIVE_TROUGH_X + 2.6, smoothstep(0.88, 0.96, p));
  const outBoardY = p < 0.88 ? liftB : DIMS.beltY + 0.02;
  const outBoardZ = p < 0.72 ? lerp(-4.30, trolleyZ_B, smoothstep(0.66, 0.72, p)) : trolleyZ_B;
  const outBoardRotY = p < 0.88 ? rotB : Math.PI / 2;

  return {
    p,
    workflow,
    stepIdx,
    stepName,
    stepDesc,
    robotA: {
      x: ACTIVE_RACK_X + alignOffsetX,
      z: trolleyZ_A,
      liftY: liftA,
      grip: gripA,
      rotY: rotA,
      pushStroke: pushStrokeA,
    },
    robotB: {
      x: ACTIVE_TROUGH_X,
      z: trolleyZ_B,
      liftY: liftB,
      grip: gripB,
      rotY: rotB,
    },
    troughSlide,
    newBoard: {visible: newBoardVisible, x: newBoardX, y: newBoardY, z: newBoardZ, rotY: newBoardRotY},
    outBoard: {visible: outBoardVisible, x: outBoardX, y: outBoardY, z: outBoardZ, rotY: outBoardRotY},
    throughput: workflow === 'pushpull' ? 540 : 480, // boards/hour
    totalBoardsInSystem: DIMS.rackCount * DIMS.tiers * 2 * DIMS.boardsPerTrough, // 784 boards
  };
}
