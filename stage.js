// Light studio stage for Patent CN 121587206 A closed-loop leafy vegetable production system.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

export const TIERS = [
  {shadow: 2048, pr: 2.0},
  {shadow: 1024, pr: 1.5},
  {shadow: 1024, pr: 1.0},
];

export function createStage({canvas, width = 1600, height = 900}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ecedef');
  scene.fog = new THREE.Fog('#ecedef', 65, 150);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.15, 300);
  camera.position.set(17, 13.5, 19);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 2.8;
  controls.maxDistance = 65;
  controls.target.set(0, 1.3, 0);
  controls.update();

  const hemi = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 1.15);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff9f0, 1.95);
  sun.position.set(18, 28, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xdbeafe, 0.65);
  fill.position.set(-20, 14, -18);
  scene.add(fill);

  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xe2e5ea,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 120), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(64, 64, 0xc6ccd4, 0xd7dce3);
  grid.position.y = -0.01;
  grid.material.transparent = true;
  grid.material.opacity = 0.48;
  scene.add(grid);

  // Cutaway clipping plane along Z (slices open the south end of A-frame racks to expose L-rollers & metal trim)
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);

  let size = {w: width, h: height};
  const resize = (w, h, pr = 1.5) => {
    size = {w, h};
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const setQuality = (q) => {
    sun.shadow.mapSize.set(q.shadow, q.shadow);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  };

  const vTmp = new THREE.Vector3();
  const project = (p) => {
    vTmp.set(p[0], p[1], p[2]).project(camera);
    return {
      x: (vTmp.x * 0.5 + 0.5) * size.w,
      y: (-vTmp.y * 0.5 + 0.5) * size.h,
      visible: vTmp.z > -1 && vTmp.z < 1,
    };
  };

  return {
    renderer,
    scene,
    camera,
    controls,
    clipPlane,
    resize,
    setQuality,
    project,
    render: () => renderer.render(scene, camera),
  };
}
