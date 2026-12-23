import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as S from './shaders';
import { barn, clouds, fence, moon, nightMaps, palms, stars, sun, tone, tones, windmill, INK, PAPER } from './props';
import { jar, riceBox, shadow } from './products';

export type Rice = 'suwandel' | 'kuruluthuda' | 'kaluheenati';
export type Jar = 'jam' | 'cashew';
export type Town = 'kurunegala' | 'matale' | 'nuwaraeliya' | 'matara' | 'mirigama' | 'colombo';
const col = (h: number) => new THREE.Color(h);
const RICE: Record<Rice, [number, number]> = { suwandel: [0xfbf0d4, 0xecd9ae], kuruluthuda: [0xb04a2a, 0x8c3520], kaluheenati: [0x8a3524, 0x5b2016] };
const damp = THREE.MathUtils.damp, clamp = THREE.MathUtils.clamp;

// What the camera looks at in each scene; `dist` is for a wide window and grows on narrow ones.
const SHOTS = [
  { at: [0, 3.9, -6], dist: 13, up: -.9, need: 7.2, tall: 6.3 },
  { at: [15, 1.75, -5], dist: 8, up: .55, need: 5, tall: 4.4 },
  { at: [38, 1.55, -5], dist: 7.6, up: .5, need: 5, tall: 3.7 },
  { at: [66, 4.05, -6], dist: 12.4, up: -.6, need: 5, tall: 6.9 },
] as const;

export class World {
  renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(38, 1, .1, 240);
  private timer = new THREE.Timer();
  private t = 0; private pos = 0; private target = 0; private gust = 0; private burst = 0;
  private grains!: THREE.ShaderMaterial; private stalks!: THREE.ShaderMaterial;
  private rotor!: THREE.Group; private clouds: THREE.Mesh[] = [];
  private packs = new Map<Rice, THREE.Group>(); private packStage = new THREE.Group(); private rice: Rice = 'suwandel';
  private jars = new Map<Jar, THREE.Group>(); private jar: Jar = 'jam';
  private spin = { rice: -.42, jar: 0, vRice: 0, vJar: 0, flip: 0 };
  private ndc = new THREE.Vector2(9, 9); private seen = false; private ray = new THREE.Raycaster(); private hit = new THREE.Vector3(); private mouse = new THREE.Vector3(0, -50, 0);
  private push = 0; private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 6); private floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.4);
  private pinPos = new Map<Town, THREE.Vector3>(); private pin: Town | null = null; private pinV = new THREE.Vector3(); private pinOn = 0;
  private stalkMouse = new THREE.Vector3(0, 0, -99);
  private w = 1; private h = 1; private slow = 0; private frames = 0; private dpr = 1; private alive = true;
  visible = true; still: boolean; ready: Promise<void>;
  onPins?: (p: { id: Town; x: number; y: number }[], on: number) => void;

  constructor(private canvas: HTMLCanvasElement, still: boolean, private onLoad: (k: number) => void = () => {}) {
    this.still = still;
    const small = Math.min(innerWidth, innerHeight) < 620;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.dpr = Math.min(devicePixelRatio, small ? 1.6 : 1.75);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    this.scene.environmentIntensity = .58;
    const key = new THREE.DirectionalLight(0xfff3dd, 1.15); key.position.set(-4, 7, 8); this.scene.add(key);
    this.land(); this.field(small);
    this.ready = Promise.all([this.makeGrains(small), this.makeProducts()]).then(() => this.warm()).then(() => { this.resize(); if (this.alive) this.renderer.setAnimationLoop(this.frame); });
    addEventListener('resize', this.resize); addEventListener('pointermove', this.move, { passive: true }); addEventListener('pointerdown', this.move, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.leave);
    this.timer.connect(document); this.resize();
  }

  /** Compile, upload and draw everything once while still hidden, so nothing stalls mid-scroll. */
  private async warm() {
    const hidden: THREE.Object3D[] = [], culled: THREE.Object3D[] = [];
    this.scene.traverse((o) => { if (!o.visible) { o.visible = true; hidden.push(o); } if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    this.onLoad(.15); await this.renderer.compileAsync(this.scene, this.cam); if (!this.alive) return; this.onLoad(.35);
    const maps = new Set<THREE.Texture>();
    this.scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material].flat()) { const t = (m as THREE.MeshStandardMaterial | undefined)?.map; if (t) maps.add(t); } });
    nightMaps.forEach((t) => maps.add(t)); let done = 0; for (const t of maps) { this.renderer.initTexture(t); this.onLoad(.35 + .25 * ++done / maps.size); await new Promise((r) => setTimeout(r)); }
    if (!this.alive) return;
    this.renderer.render(this.scene, this.cam); hidden.forEach((o) => { o.visible = false; }); culled.forEach((o) => { o.frustumCulled = true; });
  }

  private land() {
    const u = { uInk: { value: tone(col(INK), 0x9db68b) }, uPaper: { value: tone(col(PAPER), 0x1f3316) } };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(230, 90), new THREE.ShaderMaterial({ vertexShader: S.groundVert, fragmentShader: S.groundFrag, uniforms: { ...u, uA: { value: tone(col(0xdbead3), 0x182810) }, uB: { value: tone(col(0xc3dcae), 0x203517) } } }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(36, 0, -30); this.scene.add(ground);
    ([[-66, 13, 9, 23, 0, .52, 0xeef4ea, 0x243a1a], [-54, 4, 5.2, 17, .5, .3, 0xe3efdb, 0x1e3115], [-43, 9, 2.6, 7.5, 1, .1, 0xcfe3bf, 0x182810]] as const).forEach(([z, seed, f, m, tr, fade, fill, dark], i) => {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(260, 46), new THREE.ShaderMaterial({ vertexShader: S.ridgeVert, fragmentShader: S.ridgeFrag, transparent: true, uniforms: { ...u, uSeed: { value: seed }, uField: { value: f }, uMount: { value: m }, uTrees: { value: tr }, uFade: { value: fade }, uFill: { value: tone(col(fill), dark) } } }));
      r.position.set(36, 22, z); r.renderOrder = -5 + i; this.scene.add(r);
    });
    const s = sun(); s.position.set(26, 17.5, -72); s.scale.setScalar(1.15); s.renderOrder = -9; s.traverse((o) => { o.renderOrder = -9; }); this.scene.add(s); this.sun = s;
    this.moon = moon(); this.moon.traverse((o) => { o.renderOrder = -9; }); this.stars = stars(170); this.stars.points.renderOrder = -10; this.stars.points.position.set(0, 0, -84); this.moon.visible = this.stars.points.visible = false; this.scene.add(this.moon, this.stars.points);
    this.clouds = clouds([[-13, 14.5, -60, 1.3], [5, 17, -64, 1], [24, 15, -62, 1.15], [30, 21, -64, .8], [55, 19, -62, 1.4], [79, 15.5, -62, 1.2], [90, 19, -64, .9]]);
    this.clouds.forEach((c) => { c.renderOrder = -8; this.scene.add(c); });
    const b = barn(); b.position.set(-7.6, 0, -33); b.rotation.y = .62; b.scale.setScalar(1.25); this.scene.add(b);
    const b2 = barn(); b2.position.set(78, 0, -34); b2.rotation.y = -.5; b2.scale.setScalar(1.2); this.scene.add(b2);
    const m = windmill(); m.group.position.set(25, 0, -25); m.group.scale.setScalar(1.12); m.group.rotation.y = -.25; this.rotor = m.rotor; this.scene.add(m.group);
    const f = fence(18); f.position.set(-1, 0, -27.5); this.scene.add(f);
    const f2 = fence(12); f2.position.set(58, 0, -26); this.scene.add(f2);
    this.scene.add(palms([[-13, -30, 1.15], [-10.7, -32, .92], [10.5, -31, 1.1], [12.7, -33, .86], [27.5, -30, .9], [51, -30, 1.05], [53.5, -33, .85], [83, -29, 1.1], [73, -34, .8]]));
  }

  private field(small: boolean) {
    // one tuft: leaf blades plus two bending ears heavy with grain
    const pos: number[] = [], ear: number[] = []; let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const tri = (a: number[], b: number[], c: number[], e: number) => { pos.push(...a, ...b, ...c); ear.push(e, e, e); };
    const strip = (a: number, lean: number, H: number, w: number, e: number, N = 4) => {
      const P = (t: number, s: number) => { const o = lean * t * t, x = Math.cos(a) * o, z = Math.sin(a) * o, k = w * (1 - t * .93) * s; return [x - Math.sin(a) * k, H * (t - lean * .22 * t * t), z + Math.cos(a) * k]; };
      for (let i = 0; i < N; i++) { const t = i / N, q = (i + 1) / N; tri(P(t, -1), P(t, 1), P(q, 1), e); tri(P(t, -1), P(q, 1), P(q, -1), e); }
    };
    for (let i = 0; i < 6; i++) strip(i * 1.1 + r(), .28 + r() * .5, .85 + r() * .45, .021, 0);
    for (let k = 0; k < 2; k++) {
      const a = k * 2.7 + .5, lean = .45, H = 1.32; strip(a, lean, H, .009, 0, 5);
      for (let i = 0; i < 9; i++) {
        const t = .74 + i * .033, o = lean * t * t + i * .012, y = H * (t - lean * .22 * t * t) - i * i * .0042, x = Math.cos(a) * o, z = Math.sin(a) * o, s = i % 2 ? 1 : -1;
        const c = [x - Math.sin(a) * .026 * s, y - .012, z + Math.cos(a) * .026 * s], L = .044, W = .017;
        const T = [c[0], c[1] + L, c[2]], B = [c[0] + .012, c[1] - L, c[2]], l = [c[0] - W, c[1], c[2] - W * .5], R = [c[0] + W, c[1], c[2] + W * .5]; tri(T, l, B, 1); tri(T, B, R, 1);
      }
    }
    const g = new THREE.InstancedBufferGeometry(), n = small ? 3600 : 8200, span = small ? 30 : 46;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aEar', new THREE.Float32BufferAttribute(ear, 1));
    const off = new Float32Array(n * 2), rr = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { off[i * 2] = r() * span; off[i * 2 + 1] = 3.2 - Math.pow(r(), 1.25) * 25; for (let k = 0; k < 4; k++) rr[i * 4 + k] = r(); }
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(rr, 4)); g.instanceCount = n;
    this.stalks = new THREE.ShaderMaterial({
      vertexShader: S.stalkVert, fragmentShader: S.stalkFrag, side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uGrow: { value: 1 }, uCam: { value: 0 }, uGust: { value: 0 }, uSpan: { value: span }, uPush: { value: 0 }, uMouse: { value: this.stalkMouse }, uClear: { value: [new THREE.Vector3(15, -3, 5.2), new THREE.Vector3(38, -3, 5.4), new THREE.Vector3(66, 0, 3)] }, uDark: { value: tone(col(0x3d5a23), 0x0e1909) }, uLight: { value: tone(col(0x9cbf6c), 0x55763b) }, uEar: { value: tone(col(0xd3ab42), 0xd9b04a) }, uPaper: { value: tone(col(0xe6f0de), 0x1b2c13) } },
    });
    this.tuft = g; const m = new THREE.Mesh(g, this.stalks); m.frustumCulled = false; this.scene.add(m);
  }

  private async makeGrains(small: boolean) {
    const d = await fetch('/tex/grains.json').then((r) => { if (!r.ok) throw new Error('grain map missing'); return r.json(); }) as { elephant: number[]; map: number[]; pins: Record<Town, [number, number]> };
    const n = small ? 4600 : 7000, g = new THREE.InstancedBufferGeometry(), base = new THREE.SphereGeometry(1, 7, 5); base.rotateZ(Math.PI / 2); base.scale(2.7, 1, 1);
    g.index = base.index; g.setAttribute('position', base.attributes.position);
    const r = new Float32Array(n * 4); let s = 9; for (let i = 0; i < r.length; i++) r[i] = (s = (s * 16807) % 2147483647) / 2147483647;
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(d.elephant.slice(0, n * 3)), 3));
    g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(d.map.slice(0, n * 2)), 2));
    g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = n;
    const v = (i: number, y = 0) => new THREE.Vector3(SHOTS[i].at[0], SHOTS[i].at[1] + y, SHOTS[i].at[2]);
    const cC = v(3), scC = 6.1; (Object.entries(d.pins) as [Town, [number, number]][]).forEach(([k, p]) => this.pinPos.set(k, new THREE.Vector3(cC.x + p[0] * scC, cC.y + p[1] * scC, cC.z + .3)));
    this.grains = new THREE.ShaderMaterial({
      vertexShader: S.grainVert, fragmentShader: S.grainFrag,
      uniforms: { uT: { value: 0 }, uIn: { value: 1 }, uWin: { value: new THREE.Vector3() }, uWinR: { value: 1 }, uP: { value: 0 }, uPush: { value: 0 }, uBurst: { value: 0 }, uScaleA: { value: 5.5 }, uScaleC: { value: scC }, uSize: { value: small ? .026 : .0215 }, uCA: { value: v(0) }, uCB: { value: new THREE.Vector3(15, 0, -5) }, uCC: { value: cC }, uMouse: { value: this.mouse }, uPin: { value: this.pinV }, uPinOn: { value: 0 }, uGold: { value: col(0xb8962e) }, uRice: { value: col(RICE.suwandel[0]) }, uRiceB: { value: col(RICE.suwandel[1]) }, uLeaf: { value: col(0x4c6e2c) }, uPinC: { value: col(0xff9a3d) } },
    });
    const m = new THREE.Mesh(g, this.grains); m.frustumCulled = false; this.scene.add(m); this.rices = m; this.elephant = g.attributes.aA as THREE.InstancedBufferAttribute;
    const gu = this.grains.uniforms; tone(gu.uGold.value, 0xe0b850); this.dayGrain = { scale: gu.uScaleA.value, size: gu.uSize.value, at: gu.uCA.value.clone() };
  }

  private async makeProducts() {
    this.packStage.position.set(15, .12, -5); this.scene.add(this.packStage); const s = shadow(4); s.position.set(15, .05, -5); this.scene.add(s); this.goods.push(this.packStage, s);
    const ids: Rice[] = ['suwandel', 'kuruluthuda', 'kaluheenati'];
    await Promise.all([
      ...ids.map(async (id) => { const b = await riceBox(id); b.scale.setScalar(1.12); b.visible = id === this.rice; this.packs.set(id, b); this.packStage.add(b); }),
      ...(['jam', 'cashew'] as Jar[]).map(async (id) => { const j = await jar(id); j.scale.setScalar(1.12); j.position.set(38, .02, -5); j.add(shadow(3.2)); this.jars.set(id, j); this.goods.push(j); this.scene.add(j); }),
    ]);
  }

  /** Be at the current scroll position straight away, without travelling there. */
  arrive() { this.pos = this.target; this.gust = 0; this.kick(); }
  private intro = 1;
  /** Start every grain inside the packet window at (x, y) on screen, then let them fly out and build the elephant. */
  enter(hole: { x: number; y: number; r: number } | null) {
    if (!hole || this.still || this.target > .01) return;
    this.intro = 0; this.frame(); const at = (x: number, y: number) => { this.ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam); return this.ray.ray.intersectPlane(this.plane, new THREE.Vector3())!; };
    const c = at(hole.x, hole.y), u = this.grains.uniforms; u.uWin.value.copy(c); u.uWinR.value = c.distanceTo(at(hole.x + hole.r, hole.y)); this.frame();
  }

  private night = false; private sun!: THREE.Group; private moon!: THREE.Group; private stars!: ReturnType<typeof stars>; private goods: THREE.Object3D[] = [];
  private rices!: THREE.Mesh<THREE.InstancedBufferGeometry>; private elephant!: THREE.InstancedBufferAttribute; private word?: THREE.InstancedBufferAttribute; private dayGrain!: { scale: number; size: number; at: THREE.Vector3 }; private written = 0; private endRoom = 120; private spot = new THREE.Vector2();
  private dayClear?: THREE.Vector3[]; private noClear = [0, 1, 2].map(() => new THREE.Vector3(999, 0, 1));

  /** The name in grains, fetched once the page is open. False if it cannot be had, so the page can show the plain logo. */
  async loadWord() {
    try { const r = await fetch('/tex/wordmark.json'); if (!r.ok) return false; this.word = new THREE.InstancedBufferAttribute(new Float32Array((await r.json() as number[]).slice(0, this.elephant.count * 3)), 3); if (this.night) this.setNight(true, true); return true; } catch { return false; }
  }

  /** Turn the farm to night for the end of the page, or back to day. Drawn at once, so the wrong one is never seen. */
  setNight(on: boolean, again = false) {
    if (on === this.night && !again) return; this.night = on; tones.forEach((f) => f(on));
    this.sun.visible = !on; this.moon.visible = this.stars.points.visible = on; [...this.goods, ...this.clouds].forEach((o) => { o.visible = !on; });
    const g = this.grains.uniforms, s = this.stalks.uniforms; this.dayClear ??= s.uClear.value; s.uClear.value = on ? this.noClear : this.dayClear;
    this.rices.visible = !on || !!this.word; this.rices.geometry.setAttribute('aA', on && this.word ? this.word : this.elephant); this.written = 0; this.push = 0;
    if (on) { g.uRice.value.set(0xf4e3b4); g.uRiceB.value.set(0xe9d293); } else { g.uCA.value.copy(this.dayGrain.at); g.uScaleA.value = this.dayGrain.scale; g.uSize.value = this.dayGrain.size; g.uRice.value.set(RICE[this.rice][0]); g.uRiceB.value.set(RICE[this.rice][1]); }
    this.kick(); const v = this.visible; this.visible = true; this.frame(); this.visible = v;
  }

  private nightFrame(dt: number, t: number) {
    const box = this.canvas.getBoundingClientRect(), { w, h } = this, wide = w > h, dist = 13, z = -6, eye = 2.3, x = wide ? 1.5 : -4.6, high = 2 * dist * Math.tan(THREE.MathUtils.degToRad(19)), px = high / h;
    this.sway.x = damp(this.sway.x, this.seen && !this.still ? (this.px / w * 2 - 1) * .45 : 0, 2.5, dt);
    // the camera looks level, and the picture slides so the field starts just above the links at the bottom
    const line = h - this.endRoom - (wide ? 96 : 84); this.cam.position.set(x + this.sway.x, eye, z + dist); this.cam.lookAt(x, eye, z); this.cam.setViewOffset(w, h, 0, h / 2 - line, w, h); this.cam.updateMatrixWorld();
    // the name fills the sky between the top bar and the field; the moon stands off its right shoulder, or above it on a phone
    const W = Math.min(wide ? 9.1 : 8, w * px * .9, wide ? (line - 94) * px * 2.1 : 99), at = 94 + (line - 94) * (wide ? .4 : .52), y = eye + (line - at) * px, mr = Math.min(.8, w * px * .11), g = this.grains.uniforms;
    const m = this.hit.set(x + (wide ? Math.min(w * px * .5 - mr * 1.5, W * .5 + mr * 1.9) : w * px * .26), y + (wide ? W * .11 : W * .15 + mr * 1.9), z);
    g.uCA.value.set(x, y, z); g.uScaleA.value = W; g.uSize.value = W * (this.elephant.count < 7000 ? .00175 : .00142); g.uWin.value.copy(m); g.uWinR.value = mr * .94;
    const far = (z + dist + 72) / dist; this.moon.position.set(x + (m.x - x) * far, eye + (m.y - eye) * far, -72); this.moon.scale.setScalar(mr * far / 2.9);
    this.push = damp(this.push, 0, 1.5, dt); const push = this.still ? 0 : this.push;
    if (this.seen) { this.ray.setFromCamera(this.spot.set(this.px / w * 2 - 1, 1 - (this.py - box.top) / h * 2), this.cam); const f = 1 - Math.exp(-9 * dt); if (this.ray.ray.intersectPlane(this.plane, this.hit)) this.mouse.distanceTo(this.hit) > 6 ? this.mouse.copy(this.hit) : this.mouse.lerp(this.hit, f); if (this.ray.ray.intersectPlane(this.floor, this.hit)) this.stalkMouse.lerp(this.hit, f); }
    // the grains wait in the moon until the sky is in view, then pour out and write the name
    if (!this.word) this.written = 0; else if (this.still) this.written = 1; else if (this.written > 0 || box.top < innerHeight * .42) this.written = Math.min(1, this.written + dt / 3.2);
    g.uIn.value = this.written; g.uT.value = t; g.uP.value = 0; g.uPush.value = push; g.uBurst.value = 0; g.uPinOn.value = 0;
    const s = this.stalks.uniforms; s.uT.value = t; s.uGrow.value = 1; s.uCam.value = x; s.uGust.value = this.gust; s.uPush.value = push;
    this.stars.u.uT.value = t; this.stars.u.uPx.value = this.dpr * (wide ? 1 : .85); 
    this.renderer.render(this.scene, this.cam);
  }

  setRice(id: Rice) {
    if (id === this.rice) return; this.rice = id; this.burst = this.still ? 0 : 1; this.spin.flip = this.still ? 0 : 1; this.spin.vRice = 0; this.spin.rice = -.42;
    if (this.still) this.packs.forEach((p, k) => { p.visible = k === id; });
    this.kick();
  }
  setJar(id: Jar) { this.jar = id; this.spin.jar = 0; this.spin.vJar = 0; this.kick(); }
  setPin(id: Town | null) { this.pin = id; const p = id && this.pinPos.get(id); if (p) this.pinV.copy(p); this.kick(); }
  rotate(which: 'rice' | 'jar', dx: number) { if (which === 'rice') { this.spin.rice += dx; this.spin.vRice = dx * 40; } else { this.spin.jar += dx; this.spin.vJar = dx * 40; } this.kick(); }
  setScroll(p: number, speed: number) { this.target = p; this.gust = Math.max(this.gust, Math.min(.5, Math.abs(speed) * .012)); if (this.still) this.pos = p; this.kick(); }
  setStill(v: boolean) { this.still = v; this.kick(); }
  private kickN = 4; private kick() { this.kickN = 60; }

  private px = 0; private py = 0;
  private move = (e: PointerEvent) => { this.px = e.clientX; this.py = e.clientY; this.ndc.set(e.clientX / this.w * 2 - 1, -(e.clientY / this.h) * 2 + 1); this.seen = true; this.push = Math.min(1, this.push + .16); };
  private leave = () => { this.seen = false; };
  resize = () => {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; if (w === this.w && h === this.h && this.frames) return;
    this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.cam.aspect = w / h;
    // Keep copy and subject apart: subject right on wide windows. On tall ones, measure the copy and use what is left above it.
    const bar = 80, copies = [...document.querySelectorAll<HTMLElement>('.scene .copy')];
    this.frames0 = SHOTS.map((_, i) => { const room = Math.max(120, h - (copies[i]?.offsetHeight ?? h * .45) - 26 - bar); return { room: room / h, shift: .5 - (bar + room / 2) / h }; });
    const end = document.querySelector<HTMLElement>('.night-end'); if (end) this.endRoom = end.offsetHeight - parseFloat(getComputedStyle(end).paddingTop);
    this.kick();
  };

  private frame = () => {
    this.timer.update(); const dt = clamp(this.timer.getDelta(), 0, .05); if (!this.visible) return;
    if (this.still && this.kickN-- <= 0) return; this.frames++;
    // drop resolution if the device cannot keep up; done before drawing, because resizing clears the picture
    if (this.frames > 40 && !this.still) { this.slow = this.slow * .96 + dt * .04; if (this.slow > .0215 && this.frames % 60 === 0 && this.dpr > .85) { this.dpr = Math.max(.85, this.dpr * .8); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.w, this.h, false); this.thin(); } }
    if (!this.still) this.t += dt; const t = this.t;
    this.pos = damp(this.pos, this.target, 5, dt); this.gust = damp(this.gust, 0, 1.6, dt); this.burst = damp(this.burst, 0, 2.4, dt);
    if (this.night) { this.nightFrame(dt, t); return; }
    // camera
    const p = clamp(this.pos, 0, 3), i = Math.min(2, Math.floor(p)), k = THREE.MathUtils.smootherstep(p - i, 0, 1), a = SHOTS[i], b = SHOTS[i + 1], L = THREE.MathUtils.lerp;
    const asp = this.w / this.h, wide = asp > 1, tan = Math.tan(THREE.MathUtils.degToRad(19)), fit = (n: number) => { const s = SHOTS[n]; return wide ? Math.max(s.dist, s.need / (2 * tan * asp * .56)) : Math.max(s.need / (2 * tan * asp * .96), s.tall / (2 * tan * this.frames0[n].room)); };
    const x = L(a.at[0], b.at[0], k), y = L(a.at[1], b.at[1], k), z = L(a.at[2], b.at[2], k), dist = L(fit(i), fit(i + 1), k) + Math.sin(k * Math.PI) * 1.8, up = L(a.up, b.up, k);
    const mx = this.seen && !this.still ? this.ndc.x : 0, my = this.seen && !this.still ? this.ndc.y : 0;
    this.sway.x = damp(this.sway.x, mx * .45, 2.5, dt); this.sway.y = damp(this.sway.y, my * .2, 2.5, dt);
    this.cam.position.set(x + this.sway.x, Math.max(.9, y + up + this.sway.y), z + dist); this.cam.lookAt(x, y, z); this.cam.setViewOffset(this.w, this.h, wide ? -this.w * .2 : 0, wide ? 0 : this.h * L(this.frames0[i].shift, this.frames0[i + 1].shift, k), this.w, this.h); this.cam.updateMatrixWorld();
    // pointer in the world
    this.push = damp(this.push, 0, 1.5, dt);
    if (this.seen) { this.ray.setFromCamera(this.ndc, this.cam); if (this.ray.ray.intersectPlane(this.plane, this.hit)) { const f = 1 - Math.exp(-9 * dt); this.mouse.y < -40 ? this.mouse.copy(this.hit) : this.mouse.lerp(this.hit, f); } if (this.ray.ray.intersectPlane(this.floor, this.hit)) this.stalkMouse.lerp(this.hit, 1 - Math.exp(-7 * dt)); }
    const push = this.still ? 0 : this.push;
    const g = this.grains.uniforms; this.intro = Math.min(1, this.intro + dt / 2.6); g.uIn.value = this.intro; g.uT.value = t; g.uPush.value = push; g.uBurst.value = this.burst * (1 - this.burst) * 3.2;
    g.uP.value = p <= 1 ? p : p < 1.55 ? 1 : 1 + (p - 1.55) / 1.45;
    const c = RICE[this.rice], q = 1 - Math.exp(-3.5 * dt); (g.uRice.value as THREE.Color).lerp(this.tmp.set(c[0]), this.still ? 1 : q); (g.uRiceB.value as THREE.Color).lerp(this.tmp.set(c[1]), this.still ? 1 : q);
    this.pinOn = damp(this.pinOn, this.pin ? 1 : 0, 6, dt); g.uPinOn.value = this.pinOn;
    const s = this.stalks.uniforms; s.uT.value = t; s.uGrow.value = THREE.MathUtils.smootherstep(this.intro, .08, .72); s.uCam.value = this.cam.position.x; s.uGust.value = this.gust; s.uPush.value = push;
    // products
    this.spin.flip = damp(this.spin.flip, 0, 4, dt); if (this.spin.flip < .5) this.packs.forEach((o, id) => { o.visible = id === this.rice; });
    this.spin.rice += this.spin.vRice * dt; this.spin.vRice = damp(this.spin.vRice, 0, 3, dt); this.spin.jar += this.spin.vJar * dt; this.spin.vJar = damp(this.spin.vJar, 0, 3, dt);
    const idle = this.still ? 0 : Math.sin(t * .5) * .1;
    this.packStage.rotation.y = this.spin.rice + idle + this.spin.flip * Math.PI * 2; this.packStage.position.y = .5 + Math.sin(Math.min(1, this.spin.flip) * Math.PI) * .7;
    const near = asp > 1 ? 1 : .86;
    this.jars.forEach((o, id) => { const on = id === this.jar, f = this.still ? 1 : 1 - Math.exp(-4.5 * dt), left = id === 'jam' ? -1 : 1; o.position.x += (38 + left * (on ? .82 : 1.3) * near - o.position.x) * f; o.position.z += ((on ? -3.9 : -6.3) - o.position.z) * f; o.rotation.y += ((on ? this.spin.jar + idle : -left * .25) - o.rotation.y) * (this.still ? 1 : Math.min(1, dt * 12)); });
    this.rotor.rotation.z -= this.still ? 0 : dt * (.5 + this.gust * 14); this.clouds.forEach((o, n) => { o.position.x += this.still ? 0 : dt * (.08 + n * .012); if (o.position.x > 112) o.position.x = -28; });
    this.renderer.render(this.scene, this.cam);
    if (this.onPins) { const on = THREE.MathUtils.smoothstep(p, 2.72, 2.93); if (on > 0 || this.pinsShown) this.onPins([...this.pinPos].map(([id, v]) => { this.hit.copy(v).project(this.cam); return { id, x: (this.hit.x + 1) / 2 * this.w, y: (1 - this.hit.y) / 2 * this.h }; }), on); this.pinsShown = on > 0; }
  };
  private tuft!: THREE.InstancedBufferGeometry; private thin() { if (this.dpr <= .9) this.tuft.instanceCount = Math.round(this.tuft.instanceCount * .7); }
  private frames0 = SHOTS.map(() => ({ room: .5, shift: .2 }));
  private sway = new THREE.Vector2(); private tmp = new THREE.Color(); private pinsShown = false;
  get stats() { return { pos: this.pos, night: this.night, written: this.written, frames: this.frames, dpr: this.dpr, frameMs: this.slow * 1000, calls: this.renderer.info.render.calls, tris: this.renderer.info.render.triangles }; }

  dispose() { this.alive = false; this.renderer.setAnimationLoop(null); this.timer.dispose(); removeEventListener('resize', this.resize); removeEventListener('pointermove', this.move); removeEventListener('pointerdown', this.move); document.documentElement.removeEventListener('pointerleave', this.leave); this.renderer.dispose(); }
}
