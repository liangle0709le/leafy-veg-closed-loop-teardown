// Fixed 1600 x 900 scaled industrial HUD for Patent CN 121587206 A.
// Left: Live 4-Step Load/Push-Pull State Machine + Industrial 4-Bar Gripper & L-Roller Cross-Section SVG.
// Right: Central Control Platform (HMI) Live Dashboard + "口"-Shaped Closed-Loop Flow Map SVG.
import {DIMS, MODES, SUBSYSTEMS, VIEWS, WORKFLOWS, sampleLoop} from './model.js';

export const C = {
  ink: '#16181b',
  mute: '#6b7280',
  faint: '#cbd0d6',
  line: '#dde1e6',
  panel: 'rgba(250, 251, 252, 0.93)',
  accent: '#ea580c',
  green: '#16a34a',
  blue: '#0284c7',
};

const CSS = `
html,body{margin:0;padding:0;background:#ecedef;overflow:hidden;user-select:none}
#app{position:absolute!important;inset:auto!important;left:0;top:0;width:1600px;height:900px;transform-origin:0 0;font-family:Inter,'Microsoft YaHei','PingFang SC',system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
#gl{position:absolute;inset:0;width:1600px;height:900px;touch-action:none;cursor:grab}
#gl.drag{cursor:grabbing}
.ui{position:absolute;inset:0;pointer-events:none}
.ui.hidden{opacity:0;pointer-events:none}
.pn{position:absolute;background:${C.panel};border:1px solid ${C.line};box-shadow:0 2px 8px rgba(20,24,30,.05);backdrop-filter:blur(6px)}
.cp{font-size:10px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;white-space:nowrap}
.mu{color:${C.mute}}
.mono{font-family:'JetBrains Mono',monospace}
.tb{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:26px;padding:0 9px;font-size:10.5px;font-weight:600;border:1px solid ${C.line};background:#fff;color:${C.ink};cursor:pointer;pointer-events:auto;transition:background .15s,border-color .15s,color .15s;white-space:nowrap}
.tb:hover{background:#f3f4f6;border-color:#c2c7ce}
.tb.on{background:${C.accent};color:#fff;border-color:${C.accent}}
.tb.sub-on{background:#fff;color:${C.ink};border-color:${C.ink}}
.tb.sub-off{background:#f1f2f4;color:#9ca3af;border-color:${C.line};text-decoration:line-through}
.tb .dot{width:7px;height:7px;border-radius:50%;display:inline-block}
.tourchip{position:absolute;left:800px;top:22px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;height:28px;padding:0 14px;border:1px solid ${C.line};background:rgba(255,255,255,.96);color:${C.ink};font-size:11px;font-weight:600;white-space:nowrap;cursor:pointer;pointer-events:auto;box-shadow:0 2px 6px rgba(20,24,30,.06)}
.tourchip i{display:block;width:7px;height:7px;border-radius:50%;background:${C.accent}}
.tourchip.on i{animation:blink 1.2s steps(2) infinite}
@keyframes blink{50%{opacity:.2}}
.slider-row{display:flex;align-items:center;gap:8px;pointer-events:auto}
.slider-row input[type=range]{flex:1;accent-color:${C.accent};cursor:pointer;height:4px}
.step-pill{font-size:9.5px;font-weight:700;padding:3px 6px;border:1px solid ${C.line};background:#fff;color:${C.mute};text-align:center}
.step-pill.active{background:${C.accent};color:#fff;border-color:${C.accent}}
.call{position:absolute;pointer-events:none;white-space:nowrap;transition:opacity .2s}
.call b{display:block;font-size:11.5px;font-weight:700;color:${C.ink};background:rgba(255,255,255,.90);padding:1px 6px;border-left:2.5px solid ${C.accent}}
.call span{display:block;font-size:8.8px;font-weight:600;color:${C.mute};padding:1px 6px;background:rgba(255,255,255,.80)}
`;

const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};

export function createConsole(app, callbacks) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  const add = (h) => {
    const n = el(h);
    ui.appendChild(n);
    return n;
  };

  const tourChip = add(`<div class="tourchip on"><i></i><span id="tour-txt">自动导览中</span></div>`);
  tourChip.addEventListener('click', () => callbacks.onToggleTour());

  // TOP-LEFT: Patent Title & Live Step Readout
  add(`<div style="position:absolute;left:28px;top:22px;width:44px;height:3.5px;background:${C.accent}"></div>`);
  add(`<div style="position:absolute;left:28px;top:34px;font-size:21px;font-weight:800;letter-spacing:-.3px">叶菜立体闭环栽培生产系统 <span style="color:${C.accent}">·</span> 专利 3D</div>`);
  add(`<div class="cp mu" style="position:absolute;left:28px;top:65px;font-size:9.3px">CN 121587206 A &nbsp;•&nbsp; 定植-栽培-采收一体 &nbsp;•&nbsp; 8排×7层A字架</div>`);

  // LEFT MIDDLE: 4-Step Gripper & L-Roller Live Mechanism Panel
  add(`<div class="pn" style="left:28px;top:88px;width:308px;height:338px;padding:11px 12px;box-sizing:border-box">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span class="cp">专利核心工艺 · 动作状态机</span>
      <span id="cyc-pct" class="cp mono" style="color:${C.accent}">0%</span>
    </div>
    <div id="step-title" style="font-size:15px;font-weight:800;color:${C.accent};margin-top:6px">① 取板 PICK</div>
    <div id="step-desc" style="font-size:10.5px;color:${C.ink};line-height:1.4;height:30px;margin-top:2px"></div>
    <div id="step-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:6px">
      <div class="step-pill" data-s="0">① A端取板</div>
      <div class="step-pill" data-s="1">② 转板对板</div>
      <div class="step-pill" data-s="2">③ 顶-取推板</div>
      <div class="step-pill" data-s="3">④ B端放带</div>
      <div class="step-pill" data-s="4">⑤ 采收变空</div>
      <div class="step-pill" data-s="5">⑥ 定植返A</div>
    </div>
    <div class="cp mu" style="margin-top:10px;display:flex;justify-content:space-between">
      <span>四连杆抓夹(401) &amp; 滚轮槽(201)</span>
      <span id="grip-state" class="mono" style="color:${C.ink}">OPEN</span>
    </div>
    <svg id="mech-svg" width="282" height="145" viewBox="0 0 282 145" style="margin-top:4px"></svg>
  </div>`);

  const cycPct = ui.querySelector('#cyc-pct');
  const stepTitle = ui.querySelector('#step-title');
  const stepDesc = ui.querySelector('#step-desc');
  const stepPills = Array.from(ui.querySelectorAll('.step-pill'));
  const gripState = ui.querySelector('#grip-state');
  const mechSvg = ui.querySelector('#mech-svg');

  // LEFT BOTTOM: Workflow Switch + Cycle Scrubbing Controls
  add(`<div class="pn" style="left:28px;top:724px;width:308px;height:150px;padding:10px 12px;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;pointer-events:auto">
    <div class="cp mu">专利演示模式 WORKFLOW</div>
    <div id="wf-btns" style="display:flex;gap:5px"></div>
    <div style="display:flex;gap:6px">
      <button id="btn-pause" class="tb on" style="flex:1.4">❚❚ 暂停</button>
      <button id="btn-prev" class="tb" style="flex:1">上一步</button>
      <button id="btn-next" class="tb" style="flex:1">下一步</button>
    </div>
    <div class="slider-row">
      <span class="cp" style="width:56px">工序进度</span>
      <input id="sl-phase" type="range" min="0" max="100" step="0.5" value="0"/>
      <span id="val-phase" class="cp mono" style="width:36px;text-align:right">0%</span>
    </div>
  </div>`);

  const wfBtns = {};
  for (const w of WORKFLOWS) {
    const b = el(`<button class="tb" style="flex:1;padding:0 4px;font-size:10px">${w.label}</button>`);
    b.addEventListener('click', () => callbacks.onSetWorkflow(w.id));
    ui.querySelector('#wf-btns').appendChild(b);
    wfBtns[w.id] = b;
  }
  const btnPause = ui.querySelector('#btn-pause');
  const slPhase = ui.querySelector('#sl-phase');
  const valPhase = ui.querySelector('#val-phase');
  btnPause.addEventListener('click', () => callbacks.onTogglePause());
  ui.querySelector('#btn-prev').addEventListener('click', () => callbacks.onStepCycle(-0.16));
  ui.querySelector('#btn-next').addEventListener('click', () => callbacks.onStepCycle(0.16));
  slPhase.addEventListener('input', (e) => callbacks.onSetPhase(parseFloat(e.target.value) / 100));

  // RIGHT TOP: Central Control Platform (HMI) + Live "口"-Shaped Closed-Loop Map SVG
  add(`<div class="pn" style="right:28px;top:22px;width:308px;height:368px;padding:11px 13px;box-sizing:border-box">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span class="cp">中央管控平台 HMI 看板</span>
      <span class="cp mono" style="color:${C.green}">● ONLINE</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px">
      <div style="background:#fff;border:1px solid ${C.line};padding:6px 8px">
        <div class="cp mu" style="font-size:8.6px">在槽定植板</div>
        <div class="mono" style="font-size:19px;font-weight:800;color:${C.ink}">784 块</div>
      </div>
      <div style="background:#fff;border:1px solid ${C.line};padding:6px 8px">
        <div class="cp mu" style="font-size:8.6px">协同节拍效率</div>
        <div id="rd-rate" class="mono" style="font-size:19px;font-weight:800;color:${C.accent}">540 盘/h</div>
      </div>
      <div style="background:#fff;border:1px solid ${C.line};padding:6px 8px">
        <div class="cp mu" style="font-size:8.6px">A端升降高度</div>
        <div id="rd-lift" class="mono" style="font-size:15px;font-weight:700;color:${C.blue}">1.41 m</div>
      </div>
      <div style="background:#fff;border:1px solid ${C.line};padding:6px 8px">
        <div class="cp mu" style="font-size:8.6px">延伸推杆行程</div>
        <div id="rd-push" class="mono" style="font-size:15px;font-weight:700;color:${C.green}">0 mm</div>
      </div>
    </div>
    <div class="cp" style="margin-top:11px;margin-bottom:4px;display:flex;justify-content:space-between">
      <span>“口”字闭环实时流转图</span>
      <span style="font-weight:500;color:${C.mute}"><span style="color:#65b842">●</span>苗 <span style="color:#16a34a">●</span>菜 <span style="color:#94a3b8">●</span>空</span>
    </div>
    <svg id="loop-svg" width="282" height="148" viewBox="0 0 282 148"></svg>
    <div style="font-size:9.3px;color:${C.mute};display:flex;justify-content:space-between;margin-top:2px">
      <span>西: 定植+清洗槽(7)</span>
      <span>东: 切根采收+HMI(5)</span>
    </div>
  </div>`);

  const rdRate = ui.querySelector('#rd-rate');
  const rdLift = ui.querySelector('#rd-lift');
  const rdPush = ui.querySelector('#rd-push');
  const loopSvg = ui.querySelector('#loop-svg');

  // BOTTOM CENTER: Teardown Mode + 6 Subsystems
  const botCenter = add(`<div class="pn" style="left:348px;top:772px;width:716px;height:102px;padding:10px 12px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between">
    <div style="display:flex;align-items:center;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:6px">
        <span class="cp mu" style="margin-right:4px">拆解模式</span>
        <div id="mode-btns" style="display:flex;gap:5px"></div>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <button id="btn-callouts" class="tb on">标注 CALLOUTS</button>
        <button id="btn-showall" class="tb">全部显示</button>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:5px">
      <span class="cp mu" style="margin-right:2px">子系统</span>
      <div id="sub-btns" style="display:flex;gap:4px;flex-wrap:nowrap"></div>
    </div>
  </div>`);

  const modeBtns = {};
  for (const m of MODES) {
    const b = el(`<button class="tb">${m.label}</button>`);
    b.addEventListener('click', () => callbacks.onSetMode(m.id));
    botCenter.querySelector('#mode-btns').appendChild(b);
    modeBtns[m.id] = b;
  }
  const subBtns = {};
  for (const s of SUBSYSTEMS) {
    const b = el(`<button class="tb sub-on" style="padding:0 7px;font-size:10px" title="${s.en}"><span class="dot" style="background:${s.accent}"></span>${s.name}</button>`);
    b.addEventListener('click', () => callbacks.onToggleSub(s.id));
    b.addEventListener('mouseenter', () => callbacks.onHoverSub(s.id));
    b.addEventListener('mouseleave', () => callbacks.onHoverSub(null));
    botCenter.querySelector('#sub-btns').appendChild(b);
    subBtns[s.id] = b;
  }
  const btnCallouts = botCenter.querySelector('#btn-callouts');
  btnCallouts.addEventListener('click', () => callbacks.onToggleCallouts());
  botCenter.querySelector('#btn-showall').addEventListener('click', () => callbacks.onShowAllSubs());

  // BOTTOM RIGHT: 6 Camera Views
  const camPanel = add(`<div class="pn" style="right:28px;top:772px;width:492px;height:102px;padding:10px 12px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span class="cp mu">相机视角 CAMERA VIEWS</span>
      <span class="cp mu mono" style="font-size:9px">DRAG ORBIT · SCROLL ZOOM · H HIDE</span>
    </div>
    <div id="view-btns" style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px"></div>
  </div>`);
  const viewBtns = {};
  for (const v of VIEWS) {
    const b = el(`<button class="tb" style="font-size:10px">${v.label}</button>`);
    b.addEventListener('click', () => callbacks.onSetView(v.id));
    camPanel.querySelector('#view-btns').appendChild(b);
    viewBtns[v.id] = b;
  }

  // 3D CALLOUTS
  const callSvg = add(`<svg style="position:absolute;inset:0;pointer-events:none" width="1600" height="900"></svg>`);
  const CALL_SPECS = [
    {id: 'planting', title: '定植与育苗区 (7)', sub: '4层育苗架 · 移栽龙门工作台', dx: -115, dy: -46},
    {id: 'washer', title: '空板高压清洗槽', sub: '回流空定植板自动喷淋消毒', dx: -115, dy: -52},
    {id: 'racks', title: '7层“A”字栽培架 (1/2)', sub: 'L型滚轮轨道(201) + 金属封边板(3)', dx: -95, dy: -54},
    {id: 'robotA', title: 'A端四连杆机械手 (4)', sub: '1.6m宽走廊 · 取板/转板/对板/推板', dx: 40, dy: -52},
    {id: 'robotB', title: 'B端接板机械手 (4)', sub: '协同空中接取顶出的成熟叶菜板', dx: 40, dy: -46},
    {id: 'harvest', title: '采收区 & 中央HMI (5)', sub: '切根分拣线 · 生菜周转筐 · PLC主控', dx: 35, dy: -48},
  ];
  const callEls = {};
  for (const c of CALL_SPECS) {
    callEls[c.id] = {spec: c, el: add(`<div class="call"><b>${c.title}</b><span>${c.sub}</span></div>`)};
  }

  function update({kin, mode, view, workflow, visibleSubs, showCallouts, paused, tourOn, tourCaption, loopPhase, stage, anchors}) {
    tourChip.classList.toggle('on', tourOn);
    tourChip.querySelector('#tour-txt').textContent = tourOn ? `自动导览 · ${tourCaption}` : '手动探索模式 · 点击恢复自动导览';

    const pct = Math.round(kin.p * 100);
    cycPct.textContent = `${pct}%`;
    stepTitle.textContent = kin.stepName;
    stepDesc.textContent = kin.stepDesc;
    stepPills.forEach((p) => p.classList.toggle('active', Number(p.dataset.s) === kin.stepIdx));
    gripState.textContent = kin.robotA.grip > 0.5 ? 'CLAMPED' : 'OPEN';
    gripState.style.color = kin.robotA.grip > 0.5 ? C.accent : C.blue;

    btnPause.textContent = paused ? '▶ 继续' : '❚❚ 暂停';
    btnPause.classList.toggle('on', !paused);
    slPhase.value = pct;
    valPhase.textContent = `${pct}%`;

    rdRate.textContent = `${kin.throughput} 盘/h`;
    rdLift.textContent = `${kin.robotA.liftY.toFixed(2)} m`;
    rdPush.textContent = `${Math.round(kin.robotA.pushStroke * 1180)} mm`;

    for (const [id, b] of Object.entries(wfBtns)) b.classList.toggle('on', id === workflow);
    for (const [id, b] of Object.entries(modeBtns)) b.classList.toggle('on', id === mode);
    for (const [id, b] of Object.entries(viewBtns)) b.classList.toggle('on', id === view);
    for (const [id, b] of Object.entries(subBtns)) {
      const vis = visibleSubs[id] !== false;
      b.classList.toggle('sub-on', vis);
      b.classList.toggle('sub-off', !vis);
    }
    btnCallouts.classList.toggle('on', showCallouts);

    // ---- Live 4-Bar Linkage Parallel Gripper & L-Roller Cross-Section SVG ----
    const spread = kin.robotA.grip > 0.5 ? 24 : 42;
    const pushPx = Math.round(kin.robotA.pushStroke * 42);
    mechSvg.innerHTML = `
      <rect x="4" y="4" width="274" height="136" fill="#f8fafc" stroke="${C.line}"/>
      <!-- Left: 4-Bar Parallel Gripper clamping metal-trimmed board (301) -->
      <text x="14" y="19" font-size="8.5" font-weight="700" fill="${C.mute}">四连杆开合机械手(4011/4012)</text>
      <rect x="64" y="26" width="38" height="12" fill="${C.accent}" rx="2"/>
      <line x1="74" y1="38" x2="${83 - spread}" y2="70" stroke="#475569" stroke-width="2.5"/>
      <line x1="92" y1="38" x2="${83 + spread}" y2="70" stroke="#475569" stroke-width="2.5"/>
      <path d="M${83 - spread},70 L${83 - spread},96 L${83 - spread + 10},96" fill="none" stroke="#1e293b" stroke-width="3.5"/>
      <path d="M${83 + spread},70 L${83 + spread},96 L${83 + spread - 10},96" fill="none" stroke="#1e293b" stroke-width="3.5"/>
      <!-- Standardized Planting Board (3) with Metal Trim (301) -->
      <rect x="59" y="83" width="48" height="10" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>
      <rect x="56" y="82" width="5" height="12" fill="#475569"/>
      <rect x="105" y="82" width="5" height="12" fill="#475569"/>
      <circle cx="72" cy="76" r="5" fill="#4ade80"/>
      <circle cx="94" cy="76" r="5" fill="#4ade80"/>
      <text x="48" y="114" font-size="8" fill="${C.mute}">金属封边(301) · L型滚轮(201)</text>
      <!-- Right: Push-Pull Trough Action -->
      <line x1="150" y1="16" x2="150" y2="132" stroke="${C.line}"/>
      <text x="160" y="19" font-size="8.5" font-weight="700" fill="${C.mute}">顶-取接力推杆(402)</text>
      <rect x="160" y="72" width="110" height="18" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.2"/>
      <!-- Sliding boards inside trough -->
      <rect x="${165 + pushPx * 0.45}" y="75" width="22" height="10" fill="#86efac" stroke="#16a34a"/>
      <rect x="${190 + pushPx * 0.45}" y="75" width="22" height="10" fill="#22c55e" stroke="#15803d"/>
      <rect x="${215 + pushPx * 0.45}" y="75" width="22" height="10" fill="#16a34a" stroke="#14532d"/>
      <!-- Extension Push Rod (402) -->
      <line x1="154" y1="80" x2="${164 + pushPx * 0.45}" y2="80" stroke="${C.accent}" stroke-width="3.5"/>
      <text x="160" y="114" font-size="8" fill="${C.ink}">A端推入新苗 → B端顶出成菜</text>
    `;

    // ---- Live "口"-Shaped Closed-Loop Flow Map SVG (tracks ONLY the active relay pair!) ----
    const mx = (x) => 141 + (x / 14.5) * 118;
    const mz = (z) => 74 + (z / 7.5) * 56;
    let dots = '';
    if (kin.newBoard.visible) {
      dots += `<circle cx="${mx(kin.newBoard.x).toFixed(1)}" cy="${mz(kin.newBoard.z).toFixed(1)}" r="4.5" fill="#65b842" stroke="#fff" stroke-width="1.4"/>`;
    }
    if (kin.outBoard.visible) {
      const col = kin.outBoard.stage === 'mature' ? '#16a34a' : kin.outBoard.stage === 'empty' ? '#94a3b8' : '#65b842';
      dots += `<circle cx="${mx(kin.outBoard.x).toFixed(1)}" cy="${mz(kin.outBoard.z).toFixed(1)}" r="5.0" fill="${col}" stroke="${C.accent}" stroke-width="1.8"/>`;
    }
    let rackBars = '';
    for (let i = 0; i < 8; i++) {
      const rx = -7.7 + i * 2.2;
      const isAct = i === 5;
      rackBars += `<rect x="${(mx(rx) - 4).toFixed(1)}" y="${mz(-4.2).toFixed(1)}" width="8" height="${(mz(4.2) - mz(-4.2)).toFixed(1)}" fill="${isAct ? '#fed7aa' : '#e2e8f0'}" stroke="${isAct ? C.accent : '#94a3b8'}" stroke-width="1"/>`;
    }
    loopSvg.innerHTML = `
      <rect x="2" y="2" width="278" height="144" fill="#f8fafc" stroke="${C.line}"/>
      <!-- "口"-shaped conveyor rectangle -->
      <rect x="${mx(-11.2).toFixed(1)}" y="${mz(-5.8).toFixed(1)}" width="${(mx(11.2) - mx(-11.2)).toFixed(1)}" height="${(mz(5.8) - mz(-5.8)).toFixed(1)}" fill="none" stroke="#334155" stroke-width="5"/>
      <!-- 4 corner turntables (604) -->
      <circle cx="${mx(-11.2)}" cy="${mz(-5.8)}" r="4.5" fill="${C.accent}"/>
      <circle cx="${mx(11.2)}" cy="${mz(-5.8)}" r="4.5" fill="${C.accent}"/>
      <circle cx="${mx(-11.2)}" cy="${mz(5.8)}" r="4.5" fill="${C.accent}"/>
      <circle cx="${mx(11.2)}" cy="${mz(5.8)}" r="4.5" fill="${C.accent}"/>
      <!-- 8 A-frame racks -->
      ${rackBars}
      <!-- Planting Zone (7) & Harvest/HMI Zone (5) -->
      <rect x="8" y="48" width="24" height="52" fill="#d1fae5" stroke="#0d9488" rx="2"/>
      <text x="14" y="72" font-size="8.5" font-weight="700" fill="#0f766e">定</text>
      <text x="14" y="84" font-size="8.5" font-weight="700" fill="#0f766e">植</text>
      <rect x="250" y="48" width="24" height="52" fill="#ffedd5" stroke="${C.accent}" rx="2"/>
      <text x="256" y="72" font-size="8.5" font-weight="700" fill="#c2410c">采</text>
      <text x="256" y="84" font-size="8.5" font-weight="700" fill="#c2410c">收</text>
      <!-- Dual Manipulator Positions (4-A, 4-B) -->
      <rect x="${(mx(kin.robotA.x) - 6).toFixed(1)}" y="${(mz(5.8) - 5).toFixed(1)}" width="12" height="10" fill="#1d4e89" stroke="#fff" stroke-width="1"/>
      <rect x="${(mx(kin.robotB.x) - 6).toFixed(1)}" y="${(mz(-5.8) - 5).toFixed(1)}" width="12" height="10" fill="#1d4e89" stroke="#fff" stroke-width="1"/>
      ${dots}
    `;

    // ---- 3D Callouts with collision avoidance ----
    let lines = '';
    const placed = [];
    for (const [id, item] of Object.entries(callEls)) {
      const anchor = anchors[id];
      if (!showCallouts || !anchor) {
        item.el.style.opacity = '0';
        continue;
      }
      const p = stage.project(anchor);
      const inSafe = p.visible && p.x > 345 && p.x < 1240 && p.y > 66 && p.y < 720;
      if (!inSafe) {
        item.el.style.opacity = '0';
        continue;
      }
      let lx = Math.max(352, Math.min(1080, p.x + item.spec.dx));
      let ly = Math.max(66, Math.min(690, p.y + item.spec.dy));
      for (const prev of placed) {
        if (Math.abs(lx - prev.lx) < 185 && Math.abs(ly - prev.ly) < 46) {
          ly = prev.ly + (ly >= prev.ly ? 48 : -48);
          ly = Math.max(66, Math.min(690, ly));
        }
      }
      placed.push({lx, ly});
      item.el.style.opacity = '1';
      item.el.style.left = `${lx.toFixed(0)}px`;
      item.el.style.top = `${ly.toFixed(0)}px`;
      lines += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="${C.accent}" stroke="#fff" stroke-width="1.2"/>`;
      lines += `<polyline points="${p.x.toFixed(1)},${p.y.toFixed(1)} ${(lx + 6).toFixed(1)},${(ly + 14).toFixed(1)}" fill="none" stroke="${C.ink}" stroke-width="1" opacity="0.65"/>`;
    }
    callSvg.innerHTML = lines;
  }

  return {root: ui, setHidden: (h) => ui.classList.toggle('hidden', h), update};
}
