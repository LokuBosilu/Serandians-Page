// Screenshots every scene. node tests/shots.mjs [url]
import { chromium } from 'playwright'; import fs from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:4180/?debug', only = process.argv[3]; fs.mkdirSync('research/shots', { recursive: true });
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const run = async (name, vp, mobile) => {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile }), p = await c.newPage(), errs = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForSelector('.page.ready', { timeout: 20000 }).catch(() => errs.push('NOT READY')); await p.waitForTimeout(1300); await p.screenshot({ path: `research/shots/${name}-top.jpg`, type: 'jpeg' });
  for (const id of ['rice', 'kitchen', 'origin', 'shop', 'stays', 'contact']) {
    await p.evaluate((i) => { const e = document.getElementById(i); scrollTo({ top: e.offsetTop + (e.classList.contains('scene') ? innerHeight * .35 : 0), behavior: 'instant' }); }, id);
    await p.waitForTimeout(1900); await p.screenshot({ path: `research/shots/${name}-${id}.jpg`, type: 'jpeg' });
  }
  const o = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, s: window.world?.stats })); console.log(name, JSON.stringify(o), [...new Set(errs)].join('\n')); await c.close();
};
const jobs = { desk: () => run('desk', { width: 1440, height: 860 }, false), phone: () => run('phone', { width: 390, height: 844 }, true) };
if (only) await jobs[only](); else await Promise.all([jobs.desk(), jobs.phone()]);
await b.close();
