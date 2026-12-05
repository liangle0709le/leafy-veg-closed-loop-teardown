// Main entry point for Patent CN 121587206 A Interactive 3D Teardown & Workflow Simulator.
import * as THREE from 'three';
import {createConsole} from './console.js';
import {SUBSYSTEMS, VIEWS, clamp, evaluatePatentCycle} from './model.js';
import {TIERS, createStage} from './stage.js';
import {createPatentSystem} from './system.js';
import {tourStepAt} from './tour.js';

const W = 1600;
const H = 900;
const IDLE_RESUME_SEC = 25;

async function boot() {
  document.title = '叶菜立体闭环栽培生产系统 (CN121587206A) · 3D 交互式拆解';
  const app = document.getElementById('app') || (() => {
    const d = document.createElement('div');
    d.id = 'app';
    document.body.appendChild(d);
    return d;
  })();

  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);

  const stage = createStage({canvas, width: W, height: H});
  const sys = createPatentSystem(stage.clipPlane);
  stage.scene.add(sys.root);

  const isCoarse = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
  let tierIdx = isCoarse ? 2 : 0;
  let scale = 1;
  const fit = () => {
    scale = Math.min(innerWidth / W, innerHeight / H);
    app.style.transform = `translate(${(innerWidth - W * scale) * 0.5}px, ${(innerHeight - H * scale) * 0.5}px) scale(${scale})`;
    stage.resize(W, H, clamp((devicePixelRatio || 1) * scale, 0.85, TIERS[tierIdx].pr));
  };
  stage.setQuality(TIERS[tierIdx]);
  fit();
  addEventListener('resize', fit);

  let phase = 0.0;
  let loopPhase = 0.0;
  let paused = false;
  let mode = 'solid';
  let workflow = 'loop';
  let view = 'hero';
  let showCallouts = true;
  let hudHidden = false;
  let tourOn = true;
  let tourTime = 0;
  let tourCaption = '';
  let idleSec = 0;
  let hoverSub = null;
  const visibleSubs = Object.fromEntries(SUBSYSTEMS.map((s) => [s.id, true]));

  let camTransition = null;
  const flyToView = (viewId) => {
    const v = VIEWS.find((x) => x.id === viewId);
    if (!v) return;
    view = viewId;
    camTransition = {
      p0: stage.camera.position.clone(),
      t0: stage.controls.target.clone(),
      p1: new THREE.Vector3(...v.pos),
      t1: new THREE.Vector3(...v.target),
      u: 0,
    };
  };

  const handControlToUser = () => {
    if (tourOn) {
      tourOn = false;
      camTransition = null;
    }
    idleSec = 0;
  };

  canvas.addEventListener('pointerdown', () => {
    canvas.classList.add('drag');
    handControlToUser();
  });
  addEventListener('pointerup', () => canvas.classList.remove('drag'));
  canvas.addEventListener('wheel', handControlToUser, {passive: true});

  const ui = createConsole(app, {
    onToggleTour() {
      tourOn = !tourOn;
      if (tourOn) SUBSYSTEMS.forEach((s) => (visibleSubs[s.id] = true));
      idleSec = 0;
    },
    onTogglePause() {
      handControlToUser();
      paused = !paused;
    },
    onStepCycle(delta) {
      handControlToUser();
      phase = ((phase + delta) % 1 + 1) % 1;
    },
    onSetPhase(p) {
      handControlToUser();
      phase = p;
    },
    onSetWorkflow(wf) {
      handControlToUser();
      workflow = wf;
      if (wf === 'load') {
        phase = 0.02;
        flyToView('robotA');
      } else if (wf === 'pushpull') {
        phase = 0.48;
        flyToView('pushpull');
      } else {
        flyToView('hero');
      }
    },
    onSetMode(m) {
      handControlToUser();
      mode = m;
    },
    onToggleSub(id) {
      handControlToUser();
      visibleSubs[id] = !visibleSubs[id];
    },
    onHoverSub(id) {
      hoverSub = id;
    },
    onShowAllSubs() {
      handControlToUser();
      SUBSYSTEMS.forEach((s) => (visibleSubs[s.id] = true));
    },
    onToggleCallouts() {
      handControlToUser();
      showCallouts = !showCallouts;
    },
    onSetView(id) {
      handControlToUser();
      flyToView(id);
    },
  });

  addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      handControlToUser();
      paused = !paused;
    } else if (e.key === 'h' || e.key === 'H') {
      hudHidden = !hudHidden;
      ui.setHidden(hudHidden);
    } else if (e.key === 'e' || e.key === 'E') {
      handControlToUser();
      mode = mode === 'exploded' ? 'solid' : 'exploded';
    } else if (e.key === 'c' || e.key === 'C') {
      handControlToUser();
      mode = mode === 'cutaway' ? 'solid' : 'cutaway';
    } else if (e.key >= '1' && e.key <= '6') {
      handControlToUser();
      flyToView(VIEWS[Number(e.key) - 1].id);
    }
  });

  stage.renderer.compile(stage.scene, stage.camera);

  // Deterministic 22-second film capture mode when opened with ?render
  const isRenderMode = new URLSearchParams(location.search).has('render') || !!window.__CAPTURE;
  if (isRenderMode) {
    const ss = (a, b, x) => {
      const u = clamp((x - a) / (b - a), 0, 1);
      return u * u * (3 - 2 * u);
    };
    const vLerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

    const CAM_KEYS = [
      {t: 0.0, pos: [21, 15.5, 22], target: [0, 1.4, 0]},
      {t: 3.0, pos: [10.5, 4.2, 10.8], target: [3.5, 1.5, 4.5]},
      {t: 5.5, pos: [12.5, 5.4, 1.0], target: [3.5, 1.4, 0.0]},
      {t: 7.5, pos: [11.0, 5.8, -9.5], target: [3.8, 1.4, -3.5]},
      {t: 9.2, pos: [18.5, 6.2, 5.5], target: [12.5, 1.2, -0.4]},
      {t: 11.4, pos: [-17.5, 6.4, 5.8], target: [-12.5, 1.1, -0.5]},
      {t: 12.8, pos: [8.5, 4.8, 11.2], target: [0.5, 1.5, 2.0]},
      {t: 16.0, pos: [12.0, 5.5, 10.5], target: [0.5, 1.6, 1.5]},
      {t: 17.4, pos: [24, 18, 25], target: [0, 3.0, 0]},
      {t: 20.2, pos: [-20, 17, 24], target: [0, 2.8, 0]},
      {t: 22.0, pos: [20, 15, 22], target: [0, 1.4, 0]},
    ];
    const camAt = (t) => {
      let i = 0;
      while (i < CAM_KEYS.length - 2 && CAM_KEYS[i + 1].t < t) i++;
      const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
      const u = ss(a.t, b.t, t);
      return {pos: vLerp(a.pos, b.pos, u), target: vLerp(a.target, b.target, u)};
    };

    window.DURATION = 22;
    window.seek = (t) => {
      const c = camAt(t);
      stage.camera.position.set(...c.pos);
      stage.controls.target.set(...c.target);
      stage.controls.update();

      // Cycle 1 runs 0..12.5s (complete single-board relay around the entire "口"-loop!)
      // Cycle 2 continues smoothly 12.5..22.0s during cutaway & exploded showcase
      const p = t < 12.5 ? t / 12.5 : ((t - 12.5) / 11.5) % 1;

      const cutAmt = ss(12.6, 13.3, t) * (1 - ss(15.6, 16.3, t));
      const cutZ = 12.0 - cutAmt * 9.4;
      const ex = ss(16.4, 17.3, t) * (1 - ss(20.0, 21.0, t));

      let curMode = 'solid';
      let curView = 'hero';
      let curWf = 'loop';
      let cap = '01 · 专利 CN121587206A — “口”字形叶菜立体闭环栽培生产系统全貌';

      if (t >= 2.5 && t < 5.0) {
        curView = 'robotA';
        curWf = 'load';
        cap = '02 · A端四连杆机械手(4) — ①取板 → ②转板90° → ③对板对齐L型滚轮';
      } else if (t >= 5.0 && t < 7.8) {
        curView = 'pushpull';
        curWf = 'pushpull';
        cap = '03 · 双机械手“顶-取”协同(图9) — A端推入新苗板，B端空中接取顶出的成熟叶菜板';
      } else if (t >= 7.8 && t < 10.2) {
        curView = 'harvest';
        cap = '04 · 东侧采收区 & 中央HMI(5) — 切根采收变为空定植板，准备回流清洗';
      } else if (t >= 10.2 && t < 12.6) {
        curView = 'planting';
        cap = '05 · 西侧高压清洗槽 & 定植区(7) — 洗净定植嫩绿新幼苗，流回A端无缝循环';
      } else if (t >= 12.6 && t < 16.4) {
        curMode = 'cutaway';
        cap = '06 · 剖切透视 — 7层“A”字栽培架(1)、L型滚轮导向结构(201)与金属封边定植板(301)';
      } else if (t >= 16.4 && t < 20.6) {
        curMode = 'exploded';
        cap = '07 · 3D 垂直分层爆炸拆解 — 6大模块化子系统清晰呈现';
      } else if (t >= 20.6) {
        cap = '08 · 模块化·标准化·少人化 — 定植-栽培-采收一体闭环生产系统';
      }

      const kin = evaluatePatentCycle(p, curWf);
      sys.update({
        kin,
        mode: curMode,
        visibleSubs,
        highlightSub: null,
        dt: 1 / 30,
        loopPhase: p,
        exactExplode: ex,
        exactCutZ: cutZ,
      });
      stage.render();
      ui.update({
        kin,
        mode: curMode,
        view: curView,
        workflow: curWf,
        visibleSubs,
        showCallouts: true,
        paused: false,
        tourOn: true,
        tourCaption: cap,
        loopPhase: p,
        stage,
        anchors: sys.ANCHORS,
      });
    };
    window.seek(0);
    return;
  }

  let lastTs = performance.now();
  let lastTourStepT = -1;

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (tourOn) {
      tourTime += dt;
      const step = tourStepAt(tourTime);
      tourCaption = step.caption;
      mode = step.mode;
      workflow = step.workflow;
      if (step.t !== lastTourStepT) {
        lastTourStepT = step.t;
        flyToView(step.view);
      }
      phase = (phase + dt * 0.115) % 1;
      loopPhase = (loopPhase + dt * 0.04) % 1;
    } else {
      idleSec += dt;
      if (!paused) {
        phase = (phase + dt * 0.115) % 1;
        loopPhase = (loopPhase + dt * 0.04) % 1;
      }
      if (idleSec > IDLE_RESUME_SEC && !paused) {
        tourOn = true;
        lastTourStepT = -1;
      }
    }

    if (camTransition) {
      camTransition.u = Math.min(1, camTransition.u + dt * 1.15);
      const ease = 1 - Math.pow(1 - camTransition.u, 3);
      stage.camera.position.lerpVectors(camTransition.p0, camTransition.p1, ease);
      stage.controls.target.lerpVectors(camTransition.t0, camTransition.t1, ease);
      if (camTransition.u >= 1) camTransition = null;
    }
    stage.controls.update();

    const kin = evaluatePatentCycle(phase, workflow);
    sys.update({kin, mode, visibleSubs, highlightSub: hoverSub, dt, loopPhase});
    stage.render();

    ui.update({
      kin,
      mode,
      view,
      workflow,
      visibleSubs,
      showCallouts,
      paused,
      tourOn,
      tourCaption,
      loopPhase,
      stage,
      anchors: sys.ANCHORS,
    });
  }

  requestAnimationFrame(tick);
}

boot();
