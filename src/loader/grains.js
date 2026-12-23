// Rice falling into the packet window. Runs in a worker where it can, so it keeps moving while the 3D world is being prepared.
const TAU = Math.PI * 2;

/** One lit grain with a soft shadow under it, in a few shades. */
function sprites(make, L, W) {
  return [['#fffaf0', '#f0dfb8', '#c9ab72'], ['#fff6e2', '#ead4a4', '#bd9c62'], ['#fffdf6', '#f5e8c9', '#d2b880'], ['#fbeed0', '#e2c891', '#b08d54']].map(([hi, mid, low]) => {
    const c = make(Math.ceil(L * 1.7), Math.ceil(W * 2.6)), x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2);
    x.fillStyle = 'rgba(110,82,36,.26)'; x.beginPath(); x.ellipse(0, W * .22, L * .56, W * .72, 0, 0, TAU); x.fill();
    const g = x.createLinearGradient(0, -W / 2, 0, W / 2); g.addColorStop(0, mid); g.addColorStop(.34, hi); g.addColorStop(.62, mid); g.addColorStop(1, low);
    x.fillStyle = g; x.beginPath(); x.moveTo(-L / 2, 0); x.bezierCurveTo(-L * .34, -W * .66, L * .34, -W * .66, L / 2, 0); x.bezierCurveTo(L * .34, W * .66, -L * .34, W * .66, -L / 2, 0); x.fill();
    return c;
  });
}

export function createGrains(canvas, { size, dpr, still, pour }, tell) {
  const make = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  canvas.width = canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d'), R = size / 2, L = Math.min(13, Math.max(8, R * .078)), W = L * .39, art = sprites(make, L * dpr, W * dpr);
  // darker rice underneath, so the pile looks deep and the window does not show through it
  const bed = make(Math.ceil(L * 1.9 * dpr), Math.ceil(L * 1.9 * dpr)); { const x = bed.getContext('2d'), h = bed.width / 2, f = x.createRadialGradient(h, h, h * .5, h, h, h); f.addColorStop(0, '#d8bf8b'); f.addColorStop(1, 'rgba(216,191,139,0)'); x.fillStyle = f; x.fillRect(0, 0, bed.width, bed.width); }
  const n = Math.min(3600, Math.round(R * R * 3.6 / (L * W) * 1.15)), g = [];
  // spread grains evenly over the circle, then order them the way a heap grows: from the bottom, middle first
  for (let i = 0; i < n; i++) { const q = Math.sqrt((i + .5) / n) * (R + 2), a = i * 2.39996 + Math.random() * .5; const x = Math.cos(a) * q, y = Math.sin(a) * q; g.push({ x, y, key: -y + x * x / R * .42 + Math.random() * L * 1.6, a: Math.random() * TAU, sp: (Math.random() - .5) * 9, x0: x * .18 + (Math.random() - .5) * R * .3, T: .27 + Math.random() * .16, s: .84 + Math.random() * .34, k: Math.random() * art.length | 0, at: -1, ox: 0, oy: 0, vx: 0, vy: 0 }); }
  g.sort((p, q) => p.key - q.key);
  let want = 0, shown = 0, last = 0, began = 0, out = 0, told = -1, full = false, alive = true, mx = 1e4, my = 1e4, px = 0, py = 0;
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(() => f(performance.now()), 16);

  const draw = (ms) => {
    if (!alive) return; const now = ms / 1000, dt = Math.min(.05, last ? now - last : .016); last = now; began ||= now;
    // follows the real progress, but never fills in less than `pour` seconds
    const goal = Math.min(want, (now - began) / pour);
    shown = still ? goal : Math.min(goal, shown + Math.min(1.7, .4 + (goal - shown) * 5) * dt); if (goal - shown < .002) shown = goal;
    while (out < n && out < shown * n) g[out++].at = still ? -9 : now + Math.random() * .05;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    let falling = 0; const reach = R * .3;
    for (let i = 0; i < out; i++) { const p = g[i]; if (now - p.at > p.T) ctx.drawImage(bed, (R + p.x + p.ox) * dpr - bed.width / 2, (R + p.y + p.oy + L * .3) * dpr - bed.width / 2); }
    for (let i = 0; i < out; i++) {
      const p = g[i], u = Math.min(1, Math.max(0, (now - p.at) / p.T)); if (u < 1) falling++;
      const x = p.x0 + (p.x - p.x0) * u, y = -R - L + (p.y + R + L) * u * u;
      if (u === 1 && !still) { // a finger or pointer stirs the rice, and it slides back
        const dx = p.x + p.ox - mx, dy = p.y + p.oy - my, d = Math.hypot(dx, dy);
        if (d < reach) { const f = (1 - d / reach) * 26; p.vx += dx / (d + .1) * f + px * .5; p.vy += dy / (d + .1) * f + py * .5; }
        if (p.vx || p.vy || p.ox || p.oy) { p.vx = (p.vx - p.ox * 60 * dt) * .86; p.vy = (p.vy - p.oy * 60 * dt) * .86; p.ox += p.vx * dt * 3; p.oy += p.vy * dt * 3; if (Math.abs(p.ox) + Math.abs(p.oy) + Math.abs(p.vx) + Math.abs(p.vy) < .02) p.ox = p.oy = p.vx = p.vy = 0; }
      }
      const a = p.a + p.sp * (1 - u) + p.ox * .05, c = Math.cos(a) * p.s, s = Math.sin(a) * p.s, m = art[p.k];
      ctx.setTransform(c, s, -s, c, (R + x + p.ox) * dpr, (R + y + p.oy) * dpr); ctx.drawImage(m, -m.width / 2, -m.height / 2);
    }
    mx = my = 1e4; px = py = 0;
    if (Math.round(shown * 750) !== told) { told = Math.round(shown * 750); tell({ shown }); }
    if (!full && shown >= 1 && falling < n * .3) { full = true; tell({ full: true }); }
    raf(draw);
  };
  raf(draw);
  return { set(v) { want = Math.max(want, v); }, stir(x, y, dx, dy) { mx = x; my = y; px = dx; py = dy; }, stop() { alive = false; } };
}
