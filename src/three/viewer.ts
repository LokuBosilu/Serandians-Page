import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { model, shadow, type ModelId } from './products';

/** Small turntable used in the product window. Renders only while something is moving. */
export function createViewer(canvas: HTMLCanvasElement, id: ModelId, still: boolean) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); scene.environmentIntensity = .58;
  const key = new THREE.DirectionalLight(0xfff3dd, 1.15); key.position.set(-4, 6, 7); scene.add(key);
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 50), pivot = new THREE.Group(); scene.add(pivot, shadow(3.6));
  let rot = -1.5, goal = -.42, dirty = 90, alive = true; if (still) rot = goal;
  model(id).then((m) => { if (alive) { pivot.add(m); dirty = 120; } });
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; const d = Math.max(7.1, 4.4 / cam.aspect * 1.25); cam.position.set(0, 2.1, d); cam.lookAt(0, 1.32, 0); cam.updateProjectionMatrix(); dirty = 10; };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  let last = performance.now();
  r.setAnimationLoop(() => { const n = performance.now(), dt = Math.min(.05, (n - last) / 1000); last = n; if (Math.abs(goal - rot) > .0005) dirty = 3; if (dirty-- <= 0) return; rot = THREE.MathUtils.damp(rot, goal, 5, dt); pivot.rotation.y = rot; r.render(scene, cam); });
  return { rotate(d: number) { goal += d; dirty = 3; }, dispose() { alive = false; r.setAnimationLoop(null); ro.disconnect(); r.dispose(); r.forceContextLoss(); } };
}
