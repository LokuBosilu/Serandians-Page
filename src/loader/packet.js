// Runs the loading screen: measures real progress, fills the window with rice, then lets the visitor through it.
import { createGrains } from './grains.js';

const el = document.getElementById('packet'), root = document.getElementById('root'), html = document.documentElement;
const $ = (s) => el.querySelector(s);
/** The loading screen stays up at least this long, however fast the connection is. */
const LEAST = 3000, KEY = 'serandians-place';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const files = JSON.parse(el.dataset.files), total = Object.values(files).reduce((a, b) => a + b, 0) || 1;
let rice, timer, world = 0, mounted = false, placed = false, opened = false, seenAt = performance.now(), isFull; const full = new Promise((r) => { isFull = r; });

function tell(m) {
  if ('shown' in m) { $('.p-grams b').textContent = `${Math.round(m.shown * 750)}g`; $('.p-words').setAttribute('aria-valuenow', String(Math.round(m.shown * 100))); }
  if (m.full) isFull();
}
/** Downloads count for 80%, by size, as each file really arrives. Preparing the 3D world is the rest. */
function measure() {
  let got = 0; const seen = new Set();
  for (const e of performance.getEntriesByType('resource')) { const p = new URL(e.name).pathname; if (files[p] && !seen.has(p)) { seen.add(p); got += files[p]; } }
  rice.set(Math.min(1, got / total * .8 + world * .2));
}

// Remember how far down the visitor was. The browser cannot, because the page is still empty when it tries.
history.scrollRestoration = 'manual';
const save = () => { if (placed) try { sessionStorage.setItem(KEY, String(Math.round(scrollY))); } catch { /* private mode: start at the top */ } };
const saved = () => { try { return Number(sessionStorage.getItem(KEY)) || 0; } catch { return 0; } };
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

export const packet = {
  start() {
    root.inert = true; requestAnimationFrame(() => requestAnimationFrame(() => { seenAt = performance.now(); }));
    const box = $('.p-window'), canvas = $('canvas'), opts = { size: box.offsetWidth, dpr: Math.min(devicePixelRatio, 2), still, pour: LEAST / 1000 - .25 };
    try {
      const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), c = canvas.transferControlToOffscreen();
      w.onmessage = (e) => tell(e.data); w.onerror = () => isFull(); w.postMessage({ ...opts, canvas: c }, [c]);
      rice = { set: (want) => w.postMessage({ want }), stir: (...stir) => w.postMessage({ stir }), stop: () => w.postMessage({ stop: true }) };
    } catch { rice = createGrains(canvas, opts, tell); }
    timer = setInterval(measure, 80);
    el.addEventListener('pointermove', (e) => { const b = box.getBoundingClientRect(); rice.stir(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2, e.movementX, e.movementY); }, { passive: true });
    $('a.p-skip').addEventListener('click', (e) => { e.preventDefault(); this.open(); const s = document.getElementById('shop'); s.scrollIntoView({ behavior: 'instant' }); s.setAttribute('tabindex', '-1'); s.focus({ preventScroll: true }); });
    $('.p-retry').addEventListener('click', () => location.reload());
  },
  /** The shop works as soon as React is up, so nobody has to wait for the 3D. */
  mounted() {
    if (mounted) return; mounted = true; $('a.p-skip').hidden = false;
  },
  /** Unlock the page behind the packet and go where the visitor should be: the same spot after a refresh, or the part a link points to. */
  place() {
    if (placed) return; placed = true; html.classList.remove('loading');
    const again = ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type), to = document.getElementById(location.hash.slice(1));
    if (again) scrollTo({ top: saved(), behavior: 'instant' }); else to?.scrollIntoView({ behavior: 'instant' });
  },
  world(k) { world = k; if (!opened) measure(); },
  /** Starting WebGL blocks the page for a moment. Wait until the packet is on screen and the rice is moving first. */
  painted: () => new Promise((r) => { const go = () => setTimeout(r, 60); if (document.hidden) go(); else requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(r, 1500); }),
  async full() { if (opened) return; world = 1; clearInterval(timer); rice.set(1); await Promise.race([full, new Promise((r) => setTimeout(r, LEAST + 1500))]);
    const left = seenAt + LEAST - performance.now(); if (left > 0) await new Promise((r) => setTimeout(r, left)); },
  /** Where the window is on screen, so the 3D grains can start exactly there. Null once the visitor is already through. */
  hole() { if (opened || still) return null; const b = $('.p-window').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 - 2 }; },
  open() {
    if (opened) return; opened = true; clearInterval(timer); root.inert = false; this.place(); el.classList.add('open');
    const away = () => { rice.stop(); el.remove(); };
    if (still) { el.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }).finished.then(away, away); return; }
    const b = $('.p-window').getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, far = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
    $('.p-window').animate({ opacity: [1, 0] }, { duration: 260, fill: 'forwards' });
    $('.p-face').animate([{ transform: 'scale(1)' }, { transform: `scale(${(far / (b.width / 2 - 2) * 1.06).toFixed(2)})` }], { duration: 1500, easing: 'cubic-bezier(.62,0,.3,1)', fill: 'forwards' }).finished.then(away, away);
  },
  fail() { if (opened) return; clearInterval(timer); $('.p-words').hidden = true; $('.p-fail').hidden = false; $('.p-retry').hidden = false; },
};
