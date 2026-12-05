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
 * Evaluate exact single-board closed-loop relay kinematics as a pure function of cycle phase p in [0, 1).
 * Zero distractor boards on the conveyor! Only the active relay pair exists:
 *   0.00 - 0.12: [① 取板 PICK]       Robot A lowers & clamps the seedling board waiting on South conveyor
 *   0.12 - 0.24: [② 转板·对板 ALIGN]  Robot A lifts to Tier 4, rotates 90 deg, aligns with trough notch (204)
 *   0.24 - 0.42: [③ 推板·顶出 PUSH]   Robot A push rod pushes seedling board into trough; 7 mature boards domino-slide
 *                                     north along L-rollers (201) -> mature board #7 is pushed into Robot B's grippers!
 *   0.42 - 0.52: [④ B端拉出下架]      Robot B clamps mature board, pulls out, rotates 90 deg, lowers onto North conveyor
 *   0.52 - 0.65: [⑤ 送往采收区(5)]    Mature board travels East on North belt -> NE turntable -> South into Harvest Zone (5)
 *   0.65 - 0.84: [⑥ 采收变空板回流]    Lettuce harvested -> becomes Empty Board -> returns via SE/South or North return to West
 *                                     high-pressure washer -> arrives at Planting Zone (7)
 *   0.84 - 1.00: [⑦ 定植新苗返A端]    Empty board transplanted with seedlings at Planting Zone (7) -> SW turntable ->
 *                                     travels East on South conveyor back underneath Robot A for the next cycle!
 */
export function evaluatePatentCycle(pRaw, workflow = 'loop') {
  const p = ((pRaw % 1) + 1) % 1;

  // ---- Exact rigid-body zero-clipping kinematics ----
  // Trough spans Z in [-4.20, +4.20]. 7 mature boards sit at Z = 3.60, 2.41, 1.22, 0.03, -1.16, -2.35, -3.54 (pitch 1.19m, len 1.16m).
  // South staging position right outside south notch (+4.20): Z_STAGE_S = 3.60 + 1.19 = +4.79 (front edge at +4.21, 1cm outside notch!)
  // North exit position right outside north notch (-4.20):    Z_STAGE_N = -3.54 - 1.19 = -4.73 (rear edge at -4.15)
  const Z_STAGE_S = 4.79;
  const Z_STAGE_N = -4.73;

  // Phase schedule:
  //   0.00 - 0.11: Robot A lowers to South belt (Z=5.80, Y=0.80), closes 4-bar grippers on seedling board
  //   0.11 - 0.23: Robot A lifts to Tier 4 (Y=1.424), rotates 90 deg, aligns X to ACTIVE_TROUGH_X & advances trolley to Z=4.79
  //   0.23 - 0.27: Robot A opens grippers (releases board onto south rollers) & lifts wrist +0.16m clear of seedlings!
  //   0.27 - 0.43: Rear extension push rod (402) pushes board tail from Z=5.37 -> Z=4.18 (stroke 1.19m);
  //                Seedling board moves 4.79 -> 3.60 AND all 7 trough boards domino-slide synchronously by 1.19m!
  //                Mature board #7 emerges cleanly out north notch to Z=-4.73 inside Robot B's open grippers!
  //   0.43 - 0.54: Robot B closes grippers on mature board #7 at Z=-4.73, retracts to Z=-5.80, rotates 90 deg, lowers onto North belt
  //   0.54 - 1.00: Single relay board travels North belt -> Harvest(5) [becomes empty] -> Washer/Planting(7) [becomes seedling] -> South belt back under Robot A!

  let stepIdx = 0;
  let stepName = '① A端取板 PICK';
  let stepDesc = 'A端机械手下降至南主传送带，四连杆抓夹(4011/4012)夹紧载苗板金属封边';
  if (p < 0.11) {
    stepIdx = 0;
    stepName = '① A端取板 PICK';
    stepDesc = 'A端机械手下降至南主传送带，四连杆抓夹(4011/4012)夹紧载苗板金属封边';
  } else if (p < 0.27) {
    stepIdx = 1;
    stepName = '② 转板90°·对板松爪';
    stepDesc = 'A端抬升至第4层、旋转90°对准槽口(204)，松爪抬高避让幼苗准备推板';
  } else if (p < 0.43) {
    stepIdx = 2;
    stepName = '③ 顶-取协同推板';
    stepDesc = '延伸推杆(402)顶推板尾入槽1.19m，槽内7块板沿L型滚轮同步顶出至B端';
  } else if (p < 0.54) {
    stepIdx = 3;
    stepName = '④ B端夹紧拉出放带';
    stepDesc = 'B端四连杆抓夹精准夹住顶出的成熟叶菜板，拉出转90°放到北主传送带';
  } else if (p < 0.74) {
    stepIdx = 4;
    stepName = '⑤ 采收区切根采收';
    stepDesc = '成熟叶菜板经转向机构(604)进入采收区(5)切根采收，变为空定植板';
  } else {
    stepIdx = 5;
    stepName = '⑥ 清洗定植·返回A端';
    stepDesc = '空板经回程带进入高压清洗槽与定植区(7)重新定植幼苗，流回A端循环';
  }

  // ---- Robot A (South) ----
  const baseBoardY = ACTIVE_TROUGH_Y + 0.014;
  const clearanceLift = smoothstep(0.23, 0.27, p) * (1 - smoothstep(0.45, 0.54, p)); // +0.16m clear above seedlings during push!

  const liftA =
    p < 0.11
      ? lerp(1.30, DIMS.beltY + 0.02, smoothstep(0.0, 0.07, p))
      : p < 0.23
      ? lerp(DIMS.beltY + 0.02, baseBoardY, smoothstep(0.11, 0.20, p))
      : p < 0.45
      ? baseBoardY + clearanceLift * 0.16
      : lerp(baseBoardY, 1.30, smoothstep(0.45, 0.55, p));

  // Grippers close at 0.07, release cleanly at 0.23 BEFORE push rod engages!
  const gripA = p >= 0.07 && p < 0.23 ? 1.0 : 0.0;

  const rotA =
    p < 0.12
      ? Math.PI / 2
      : p < 0.22
      ? lerp(Math.PI / 2, 0.0, smoothstep(0.12, 0.21, p))
      : p < 0.46
      ? 0.0
      : lerp(0.0, Math.PI / 2, smoothstep(0.46, 0.55, p));

  const alignOffsetX =
    p < 0.14
      ? 0.0
      : p < 0.23
      ? lerp(0.0, TIER_XS[ACTIVE_TIER_IDX], smoothstep(0.14, 0.22, p))
      : p < 0.46
      ? TIER_XS[ACTIVE_TIER_IDX]
      : lerp(TIER_XS[ACTIVE_TIER_IDX], 0.0, smoothstep(0.46, 0.55, p));

  // Wrist/board staging Z moves smoothly from conveyor Z=5.80 to staging Z=4.79
  const trolleyZ_A =
    p < 0.14
      ? 5.80
      : p < 0.23
      ? lerp(5.80, Z_STAGE_S, smoothstep(0.14, 0.22, p))
      : p < 0.46
      ? Z_STAGE_S
      : lerp(Z_STAGE_S, 5.80, smoothstep(0.46, 0.55, p));

  // Exact synchronous push stroke [0 -> 1] over p in [0.27, 0.43] (distance = 1.19m)
  const pushS = p < 0.27 ? 0.0 : p < 0.43 ? smoothstep(0.27, 0.43, p) : 1.0;
  const pushRodStroke =
    p < 0.27
      ? 0.0
      : p < 0.43
      ? pushS
      : p < 0.50
      ? 1.0 - smoothstep(0.43, 0.50, p)
      : 0.0;

  // Active trough 7 boards slide by EXACTLY pushS * 1.19m (zero gap change, zero clipping!)
  const troughSlide = pushS * 1.19;

  // ---- Robot B (North) ----
  const liftB =
    p < 0.43
      ? baseBoardY
      : p < 0.54
      ? lerp(baseBoardY, DIMS.beltY + 0.02, smoothstep(0.47, 0.53, p))
      : p < 0.62
      ? lerp(DIMS.beltY + 0.02, baseBoardY, smoothstep(0.56, 0.62, p))
      : baseBoardY;

  // Robot B stays OPEN while mature board slides into Z=-4.73, then CLAMPS cleanly at p=0.43!
  const gripB = p >= 0.43 && p < 0.53 ? 1.0 : 0.0;

  const rotB =
    p < 0.45
      ? 0.0
      : p < 0.53
      ? lerp(0.0, Math.PI / 2, smoothstep(0.45, 0.51, p))
      : p < 0.62
      ? lerp(Math.PI / 2, 0.0, smoothstep(0.56, 0.62, p))
      : 0.0;

  const trolleyZ_B =
    p < 0.44
      ? Z_STAGE_N
      : p < 0.53
      ? lerp(Z_STAGE_N, -5.80, smoothstep(0.44, 0.50, p))
      : p < 0.62
      ? lerp(-5.80, Z_STAGE_N, smoothstep(0.56, 0.62, p))
      : Z_STAGE_N;

  // ---- Board 1: Seedling board carried by Robot A, released at Z=4.79, then pushed smoothly 4.79 -> 3.60 ----
  const newBoardVisible = p >= 0.0 && p < 0.999;
  const newBoardX = p < 0.23 ? ACTIVE_RACK_X + alignOffsetX : ACTIVE_TROUGH_X;
  const newBoardY = p < 0.23 ? liftA : baseBoardY;
  const newBoardZ = p < 0.23 ? trolleyZ_A : Z_STAGE_S - troughSlide;
  const newBoardRotY = p < 0.23 ? rotA : 0.0;

  // ---- Board 2: Handed off from slot 6 at EXACT p=0.43 (Z=-4.73, zero ghosting/overlap!) ----
  let outVisible = false;
  let outX = ACTIVE_TROUGH_X;
  let outY = baseBoardY;
  let outZ = Z_STAGE_N;
  let outRotY = 0.0;
  let outStage = 'mature';

  if (p >= 0.43 && p < 0.54) {
    outVisible = true;
    outX = ACTIVE_TROUGH_X;
    outY = liftB;
    outZ = trolleyZ_B;
    outRotY = rotB;
    outStage = 'mature';
  } else if (p >= 0.54) {
    outVisible = true;
    outY = DIMS.beltY + 0.01;
    const path = [
      [0.54, 0.62, ACTIVE_TROUGH_X, -5.8, 11.2, -5.8, Math.PI / 2, 'mature'],
      [0.62, 0.68, 11.2, -5.8, 11.2, 0.0, 0.0, 'mature'],
      [0.68, 0.74, 11.2, 0.0, 11.2, -5.8, 0.0, 'empty'],
      [0.74, 0.85, 11.2, -5.8, -11.2, -5.8, Math.PI / 2, 'empty'],
      [0.85, 0.90, -11.2, -5.8, -11.2, 0.0, 0.0, 'empty'],
      [0.90, 0.94, -11.2, 0.0, -11.2, 5.8, 0.0, 'seedling'],
      [0.94, 1.00, -11.2, 5.8, ACTIVE_RACK_X, 5.8, Math.PI / 2, 'seedling'],
    ];
    for (const [pa, pb, x0, z0, x1, z1, rY, st] of path) {
      if (p >= pa && p <= pb + 1e-6) {
        const f = clamp((p - pa) / Math.max(1e-5, pb - pa), 0, 1);
        outX = lerp(x0, x1, f);
        outZ = lerp(z0, z1, f);
        outRotY = rY;
        outStage = st;
        break;
      }
    }
  }

  return {
    p,
    workflow,
    stepIdx,
    stepName,
    stepDesc,
    slot6HandedOff: p >= 0.43,
    robotA: {
      x: ACTIVE_RACK_X + alignOffsetX,
      z: trolleyZ_A,
      liftY: liftA,
      grip: gripA,
      rotY: rotA,
      pushStroke: pushRodStroke,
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
    outBoard: {visible: outVisible, x: outX, y: outY, z: outZ, rotY: outRotY, stage: outStage},
    throughput: workflow === 'pushpull' ? 540 : 480,
    totalBoardsInSystem: DIMS.rackCount * DIMS.tiers * 2 * DIMS.boardsPerTrough,
  };
}
