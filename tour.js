// Auto-tour script demonstrating all core innovations of Patent CN 121587206 A.
export const TOUR_DURATION = 42;

export const TOUR_SCRIPT = [
  {
    t: 0,
    view: 'hero',
    mode: 'solid',
    workflow: 'loop',
    caption: '01 · “口”字形闭环生产线全貌 — 定植区(7) → 立体栽培区(8) → 采收区(5) → 空板回收',
  },
  {
    t: 8,
    view: 'robotA',
    mode: 'solid',
    workflow: 'load',
    caption: '02 · 机械手作业平台(4) 四步上架 — ①取板 → ②转板90° → ③对板 → ④延伸推杆推板',
  },
  {
    t: 17,
    view: 'pushpull',
    mode: 'solid',
    workflow: 'pushpull',
    caption: '03 · 双机械手“顶-取”接力采收(图9) — A端推入新苗板，B端同步空中接取顶出的成熟叶菜板',
  },
  {
    t: 26,
    view: 'planting',
    mode: 'solid',
    workflow: 'loop',
    caption: '04 · 真实定植与清洗区(7) — 4层育苗架、半自动移栽台与空板高压喷淋清洗槽',
  },
  {
    t: 34,
    view: 'hero',
    mode: 'exploded',
    workflow: 'loop',
    caption: '05 · 3D 爆炸拆解 — 模块化栽培架、水培槽滚轮、定植板、双机械手与闭环传送带分层展示',
  },
];

export function tourStepAt(tSec) {
  const t = ((tSec % TOUR_DURATION) + TOUR_DURATION) % TOUR_DURATION;
  let cur = TOUR_SCRIPT[0];
  for (let i = 0; i < TOUR_SCRIPT.length; i++) {
    if (t >= TOUR_SCRIPT[i].t) cur = TOUR_SCRIPT[i];
  }
  return cur;
}
