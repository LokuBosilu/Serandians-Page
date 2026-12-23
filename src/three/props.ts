import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const INK = 0x1e2b11, PAPER = 0xf9f9f8;
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** Tone mapping takes the grey out of dark colours. Put it in first, so they come out as asked. */
const lift = (hex: number) => { const c = new THREE.Color(hex), m = Math.min(c.r, c.g, c.b), k = Math.sqrt(m / 6.25) - m; return m < .04 ? c.setRGB(c.r + k, c.g + k, c.b + k) : c; };
/** Colours that change between day and night. Calling one with true or false repaints it. */
export const tones: ((night: boolean) => void)[] = [];
export function tone(c: THREE.Color, night: number, lit = false) { const day = c.clone(), dark = lit ? lift(night) : new THREE.Color(night); tones.push((n) => { c.copy(n ? dark : day); }); return c; }
const lineMat = new LineMaterial({ color: INK, linewidth: 1.9 });
const thin = new LineMaterial({ color: INK, linewidth: 1.1 });
tone(lineMat.color, 0xbfd3b0); tone(thin.color, 0x86a074);

const segs = (pts: number[], m = lineMat) => new LineSegments2(new LineSegmentsGeometry().setPositions(pts), m);

/** Paper-filled solid with inked edges. */
function inked(geo: THREE.BufferGeometry, fill = PAPER) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: fill, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); tone(m.color, 0x16240f, true); g.add(new THREE.Mesh(geo, m));
  g.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, 20)), lineMat));
  return g;
}

/** The gambrel-roofed barn drawn on the Kuruluthuda and Kalu Heenati boxes. */
export function barn() {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(-1.5, 0).lineTo(1.5, 0).lineTo(1.5, 1.3).lineTo(1.05, 2.15).lineTo(0, 2.75).lineTo(-1.05, 2.15).lineTo(-1.5, 1.3).closePath();
  g.add(inked(new THREE.ExtrudeGeometry(s, { depth: 4.4, bevelEnabled: false })));
  const l: number[] = [], z = 4.43;
  for (let i = 0; i <= 11; i++) { const x = -1.38 + i * .25; if (Math.abs(x) > .52) l.push(x, .04, z, x, .5 + ((i * 7) % 5) * .16, z); }
  for (let i = 0; i < 17; i++) { const q = .15 + i * .26; l.push(-1.5, 1.3, q, -1.05, 2.15, q); if (i % 2) l.push(1.5, 1.3, q, 1.05, 2.15, q); }
  g.add(segs(l, thin));
  g.add(segs([-.5, 0, z, -.5, 1.05, z, -.5, 1.05, z, .5, 1.05, z, .5, 1.05, z, .5, 0, z, 0, 0, z, 0, 1.05, z, -.38, 1.55, z, .38, 1.55, z, .38, 1.55, z, .38, 2.15, z, .38, 2.15, z, -.38, 2.15, z, -.38, 2.15, z, -.38, 1.55, z]));
  // somebody is still up: a lamp in the loft
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(.76, .6), new THREE.MeshBasicMaterial({ color: 0xffc078 })); lamp.position.set(0, 1.85, z - .01); lamp.visible = false; tones.push((n) => { lamp.visible = n; }); g.add(lamp);
  return g;
}

/** The wind pump from the Royal Grain pouch. */
export function windmill() {
  const g = new THREE.Group(), l: number[] = [], H = 5.2, b = .85, t = .16;
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  c.forEach(([x, z], i) => {
    l.push(x * b, 0, z * b, x * t, H, z * t);
    const [u, w] = c[(i + 1) % 4];
    for (let k = 0; k < 5; k++) { const r = b + (t - b) * (k / 5), q = b + (t - b) * ((k + 1) / 5), y = H * k / 5, Y = H * (k + 1) / 5; l.push(x * r, y, z * r, u * q, Y, w * q, u * r, y, w * r, x * q, Y, z * q, x * q, Y, z * q, u * q, Y, w * q); }
  });
  g.add(segs(l));
  const rotor = new THREE.Group(); rotor.position.set(0, H + .1, .4);
  const blade = new THREE.Shape(); blade.moveTo(-.05, .3).lineTo(.05, .3).lineTo(.2, 1.45).lineTo(-.2, 1.45).closePath();
  for (let i = 0; i < 12; i++) { const m = inked(new THREE.ShapeGeometry(blade)); (m.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.side = THREE.DoubleSide; m.rotation.z = i * Math.PI / 6; rotor.add(m); }
  g.add(rotor);
  return { group: g, rotor };
}

export function fence(n: number) {
  const l: number[] = [], r = seeded(11);
  for (let i = 0; i <= n; i++) { const x = i * 1.5, j = (r() - .5) * .12; l.push(x, 0, 0, x + j, 1, 0, x + .13, 0, 0, x + j + .13, 1, 0, x + j, 1, 0, x + j + .13, 1, 0); if (i < n) for (const y of [.38, .74]) l.push(x, y + r() * .06, .05, x + 1.5, y + r() * .06, .05, x, y + .1, .05, x + 1.5, y + .1, .05); }
  return segs(l);
}

export const nightMaps: THREE.Texture[] = [];
function sketch(w: number, h: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, seed = 5) {
  const [day, dark] = [['#1e2b11', '#f4f8ef'], ['#a9c096', `#${lift(0x1b2c13).getHexString()}`]].map(([ink, fill]) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d')!; c.strokeStyle = ink; c.fillStyle = fill; c.lineCap = 'round'; c.lineJoin = 'round';
    draw(c, seeded(seed));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
  nightMaps.push(dark); const m = new THREE.MeshBasicMaterial({ map: day, transparent: true, alphaTest: .08, depthWrite: false });
  tones.push((n) => { m.map = n ? dark : day; }); return m;
}

/** Coconut palm, pen and ink. */
export function palms(spots: [number, number, number][]) {
  const g = new THREE.Group();
  const mats = [3, 17, 29].map((seed) => sketch(512, 768, (c, r) => {
    const top: [number, number] = [235 + r() * 60, 190], base = 250 + r() * 20, bend = 180 + r() * 150;
    const at = (t: number) => [(1 - t) ** 2 * base + 2 * t * (1 - t) * bend + t * t * top[0], (1 - t) ** 2 * 764 + 2 * t * (1 - t) * 480 + t * t * top[1]];
    c.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y] = at(i / 30); c.lineTo(x - 11 + i * .2, y); } for (let i = 30; i >= 0; i--) { const [x, y] = at(i / 30); c.lineTo(x + 11 - i * .2, y); } c.closePath(); c.fill(); c.lineWidth = 3; c.stroke();
    c.lineWidth = 1.8; for (let i = 1; i < 46; i++) { const [x, y] = at(i / 46); c.beginPath(); c.moveTo(x - 7, y); c.quadraticCurveTo(x, y + 6, x + 8, y - 1); c.stroke(); }
    for (let f = 0; f < 11; f++) {
      const a = -Math.PI * (1.17 - f * .134) + (r() - .5) * .12, L = 165 + r() * 55, ex = top[0] + Math.cos(a) * L, ey = top[1] + Math.sin(a) * L * .62 + 88, mx = top[0] + Math.cos(a) * L * .55, my = top[1] + Math.sin(a) * L * .85 - 14;
      c.lineWidth = 2.6; c.beginPath(); c.moveTo(...top); c.quadraticCurveTo(mx, my, ex, ey); c.stroke(); c.lineWidth = 1.7;
      for (let i = 2; i < 27; i++) { const t = i / 27, x = (1 - t) ** 2 * top[0] + 2 * t * (1 - t) * mx + t * t * ex, y = (1 - t) ** 2 * top[1] + 2 * t * (1 - t) * my + t * t * ey, q = 36 * Math.sin(t * 2.7) + 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * q * .55, y + q * (.8 + r() * .3)); c.stroke(); }
    }
    c.lineWidth = 2.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(top[0] - 16 + i * 11, top[1] + 12 + (i % 2) * 8, 9, 0, 7); c.fill(); c.stroke(); }
  }, seed));
  const geo = new THREE.PlaneGeometry(5.2, 7.8); geo.translate(0, 3.9, 0);
  spots.forEach(([x, z, s], i) => { const m = new THREE.Mesh(geo, mats[i % 3]); m.position.set(x, -.05, z); m.scale.set(i % 2 ? s : -s, s, 1); (m.material as THREE.Material).side = THREE.DoubleSide; g.add(m); });
  return g;
}

/** Arc-line clouds from the Royal Grain pouch. */
export function clouds(spots: [number, number, number, number][]) {
  const mat = sketch(768, 384, (c) => {
    const puff = [[180, 270, 88], [300, 190, 112], [450, 175, 120], [580, 262, 96]];
    puff.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); c.fillRect(120, 262, 520, 90);
    c.globalCompositeOperation = 'destination-out'; c.fillRect(0, 340, 768, 60); c.globalCompositeOperation = 'source-over';
    puff.forEach(([x, y, r], i) => { for (const k of [0, 13, 25]) { c.lineWidth = k ? 2 : 4; c.beginPath(); c.arc(x, y, r - k, Math.PI * (i ? 1.02 : .82) + k * .012, Math.PI * (i === 3 ? 2.18 : 1.86) - k * .016); c.stroke(); } });
    c.lineWidth = 4; for (const [a, b, y] of [[96, 380, 340], [420, 674, 340], [180, 300, 356], [470, 560, 358]]) { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); }
  });
  const geo = new THREE.PlaneGeometry(9, 4.5);
  return spots.map(([x, y, z, s]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.setScalar(s); return m; });
}

/** A full moon, shaded with pen strokes along one side. Radius 2.9. */
export function moon() {
  const g = new THREE.Group(), l: number[] = [], R = 2.9;
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832, b = (i + 1) / 90 * 6.2832; l.push(Math.cos(a) * R, Math.sin(a) * R, .02, Math.cos(b) * R, Math.sin(b) * R, .02); }
  for (let k = 0; k < 7; k++) { const r = R - .22 - k * .2, half = 1.05 - k * .13, n = 18; for (let i = 0; i < n; i++) { if ((i * 7 + k * 5) % 11 === 0) continue; const a = -2.5 - half + i / n * half * 2, b = a + half * 2 / n; l.push(Math.cos(a) * r, Math.sin(a) * r, .02, Math.cos(b) * r, Math.sin(b) * r, .02); } }
  g.add(new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshBasicMaterial({ color: 0xf4e3b4 })), segs(l, new LineMaterial({ color: 0xb8962e, linewidth: 1.6 })));
  return g;
}

/** Four-pointed pen stars that breathe slowly. */
export function stars(n: number) {
  const g = new THREE.BufferGeometry(), r = seeded(41), pos: number[] = [], k: number[] = [];
  for (let i = 0; i < n; i++) { pos.push((r() - .5) * 150, 9 + Math.pow(r(), .8) * 50, 0); k.push(r(), r()); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2));
  const u = { uT: { value: 0 }, uPx: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'attribute vec2 aK;uniform float uT,uPx;varying float vA;void main(){vA=.4+.6*aK.x*(.6+.4*sin(uT*(.5+aK.y)+aK.x*40.));gl_PointSize=uPx*(3.+13.*aK.y*aK.y*aK.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float vA;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=pow(p.x,.55)+pow(p.y,.55);float a=1.-smoothstep(.75,1.,d);if(a<.02)discard;gl_FragColor=vec4(.96,.9,.72,a*vA);\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; return { points: m, u };
}

/** Radiating sun lines from the pouch. */
export function sun() {
  const l: number[] = [], r = seeded(23);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, p = 3.5 + r() * .4, q = p + (i % 2 ? 1.1 : 2.3) + r(); l.push(Math.cos(a) * p, Math.sin(a) * p, 0, Math.cos(a) * q, Math.sin(a) * q, 0); }
  for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832, b = (i + 1) / 72 * 6.2832; l.push(Math.cos(a) * 2.9, Math.sin(a) * 2.9, 0, Math.cos(b) * 2.9, Math.sin(b) * 2.9, 0); }
  const g = new THREE.Group(); g.add(segs(l, new LineMaterial({ color: 0xb8962e, linewidth: 1.8 })));
  g.add(new THREE.Mesh(new THREE.CircleGeometry(2.88, 48), new THREE.MeshBasicMaterial({ color: 0xffd9a3 })));
  return g;
}
