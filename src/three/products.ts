import * as THREE from 'three';

export type ModelId = 'suwandel' | 'kuruluthuda' | 'kaluheenati' | 'jam' | 'cashew';
const loader = new THREE.TextureLoader();
const cache = new Map<string, Promise<THREE.Texture>>();
export function tex(name: string) {
  let p = cache.get(name);
  if (!p) { p = loader.loadAsync(`/tex/${name}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }); cache.set(name, p); }
  return p;
}

const W = 1.56, D = .66, LOW = 1.86, SLANT = 1.02, TOP = LOW + Math.sqrt(SLANT ** 2 - (D / 2) ** 2);
/** Gable-top carton with the photographed front and side wrapped on. Fold sits at 36% like the real box. */
function boxGeometry() {
  const pos: number[] = [], uv: number[] = [], groups: [number, number, number][] = [];
  let start = 0;
  const quad = (a: number[], b: number[], c: number[], d: number[], u: number[][], mat: number) => {
    for (const [p, q] of [[a, u[0]], [b, u[1]], [c, u[2]], [a, u[0]], [c, u[2]], [d, u[3]]]) { pos.push(...p); uv.push(...q); }
    groups.push([start, 6, mat]); start += 6;
  };
  const w = W / 2, d = D / 2, f = .64, e = .035;
  for (const s of [1, -1]) {
    quad([-w * s, 0, d * s], [w * s, 0, d * s], [w * s, LOW, d * s], [-w * s, LOW, d * s], [[0, 0], [1, 0], [1, f], [0, f]], 0);
    quad([-w * s, LOW, d * s], [w * s, LOW, d * s], [w * s, TOP, e * s], [-w * s, TOP, e * s], [[0, f], [1, f], [1, 1], [0, 1]], 0);
    quad([w * s, 0, d * s], [w * s, 0, -d * s], [w * s, LOW, -d * s], [w * s, LOW, d * s], [[0, 0], [1, 0], [1, 1], [0, 1]], 1);
    // the gusset folds inwards under the top seam
    const ix = (w - .14) * s;
    quad([w * s, LOW, d * s], [w * s, LOW, -d * s], [ix, LOW + .5, 0], [ix, LOW + .5, 0], [[0, 0], [1, 0], [.5, .5], [.5, .5]], 2);
    quad([w * s, LOW, d * s], [ix, LOW + .5, 0], [w * s, TOP, 0], [w * s, TOP, e * s], [[0, 0], [1, 0], [1, 1], [0, 1]], 2);
    quad([ix, LOW + .5, 0], [w * s, LOW, -d * s], [w * s, TOP, -e * s], [w * s, TOP, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], 2);
  }
  quad([-w, TOP, e], [w, TOP, e], [w, TOP, -e], [-w, TOP, -e], [[0, 0], [1, 0], [1, 1], [0, 1]], 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  groups.forEach((q) => g.addGroup(...q)); g.computeVertexNormals();
  return g;
}

export async function riceBox(id: 'suwandel' | 'kuruluthuda' | 'kaluheenati') {
  const [front, side] = await Promise.all([tex(`${id}-front`), tex(`${id}-side`)]);
  const mk = (map: THREE.Texture | null) => new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : 0xeeeef0, roughness: .55, side: THREE.DoubleSide });
  const g = new THREE.Group(); g.add(new THREE.Mesh(boxGeometry(), [mk(front), mk(side), mk(null)]));
  return g;
}

const lathe = (p: [number, number][]) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 64);
export async function jar(id: 'jam' | 'cashew') {
  const jam = id === 'jam', g = new THREE.Group();
  const [label, mix] = await Promise.all([tex(`${id}-label`), jam ? null : tex('mixture')]);
  const R = .86;
  const body: [number, number][] = [[0, .03], [.5, .03], [.68, .08], [.82, .24], [R, .46], [R, 1.62], [.83, 1.76], [.74, 1.88], [.7, 1.96]];
  let fill: THREE.Texture | null = null;
  if (mix) { fill = mix.clone(); fill.wrapS = fill.wrapT = THREE.MirroredRepeatWrapping; fill.repeat.set(7, 2.8); fill.needsUpdate = true; }
  g.add(new THREE.Mesh(lathe(body.map(([x, y]) => [x * .955, y + .03])), new THREE.MeshPhysicalMaterial({ map: fill, color: jam ? 0xcf8a12 : 0xffffff, emissive: jam ? 0x6e3a00 : 0x000000, emissiveIntensity: .2, vertexColors: jam, roughness: .32, clearcoat: 1, clearcoatRoughness: .12 })));
  if (jam) { // light collects low in the jar, as it does in the photo
    const inner = (g.children[0] as THREE.Mesh).geometry, p = inner.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.smoothstep(p.getY(i), 0, 1.9), n = Math.sin(p.getX(i) * 9 + p.getY(i) * 5) * .04; c.set([1.05 - k * .2 + n, 1.0 - k * .32 + n, .9 - k * .5], i * 3); }
    inner.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  const glass = new THREE.Mesh(lathe([...body, [.7, 2.02], [.77, 2.05], [.77, 2.1], [.71, 2.14], [.71, 2.3]]), new THREE.MeshPhysicalMaterial({ color: jam ? 0xffe9bd : 0xe9f5e4, transparent: true, opacity: jam ? .14 : .2, roughness: .04, clearcoat: 1, envMapIntensity: 1.7, side: THREE.DoubleSide, depthWrite: false }));
  glass.renderOrder = 2; g.add(glass);
  const arc = jam ? 2.4 : 2.12, h = jam ? 1.02 : 1.16, y = jam ? .96 : .98;
  const paper = (a0: number, a: number, m: THREE.Material) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(R + .008, R + .008, h, 64, 1, true, a0, a), m); s.position.y = y; s.renderOrder = 3; return s; };
  g.add(paper(-arc / 2, arc, new THREE.MeshStandardMaterial({ map: label, roughness: .7 })));
  g.add(paper(arc / 2, Math.PI * 2 - arc, new THREE.MeshStandardMaterial({ color: jam ? 0xd8d3d0 : 0xdedad3, roughness: .7 })));
  const lid = new THREE.Mesh(lathe([[0, 2.44], [.7, 2.44], [.79, 2.425], [.83, 2.38], [.835, 2.13], [.82, 2.1], [.77, 2.1]]), new THREE.MeshStandardMaterial(jam ? { color: 0xe9ecee, roughness: .62, envMapIntensity: .8 } : { color: 0xd9b757, metalness: .85, roughness: .26 }));
  g.add(lid);
  return g;
}
export const model = (id: ModelId) => (id === 'jam' || id === 'cashew' ? jar(id) : riceBox(id));

/** Soft contact shadow so products sit on the ground. */
export function shadow(size: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(30,43,17,.55)'); g.addColorStop(.5, 'rgba(30,43,17,.22)'); g.addColorStop(1, 'rgba(30,43,17,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * .6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .02; return m;
}
