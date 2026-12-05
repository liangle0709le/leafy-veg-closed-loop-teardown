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
