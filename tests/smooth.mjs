// Scrolls the walk and reports real frame times. Run alone.
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const [n, o] of [['laptop 1366x768', { viewport: { width: 1366, height: 768 } }], ['full HD', { viewport: { width: 1920, height: 1080 } }]]) {
  const p = await (await b.newContext(o)).newPage(); let bytes = 0; p.on('response', async (r) => { bytes += Number(r.headers()['content-length'] ?? 0) || (await r.body().catch(() => '')).length; });
  const t = Date.now(); await p.goto('http://localhost:4180/?debug'); await p.waitForSelector('.page.ready'); const ready = Date.now() - t; await p.waitForTimeout(2500);
  const r = await p.evaluate(() => new Promise((done) => { const end = document.getElementById('shop').offsetTop - innerHeight, d = [], s = performance.now(); let l = s; const f = (n) => { d.push(n - l); l = n; const k = (n - s) / 11000; scrollTo({ top: end * k, behavior: 'instant' }); if (k < 1) requestAnimationFrame(f); else { d.sort((a, b) => a - b); done({ median: +d[d.length >> 1].toFixed(1), p95: +d[(d.length * .95) | 0].toFixed(1), worst: +d.at(-1).toFixed(1), fps: Math.round(d.length / 11) }); } }; requestAnimationFrame(f); }));
  console.log(n, 'ready in', ready, 'ms', JSON.stringify(r), 'dpr', await p.evaluate(() => window.world.stats.dpr), Math.round(bytes / 1024), 'KB first load'); await p.close();
}
await b.close();
