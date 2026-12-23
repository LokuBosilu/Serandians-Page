// Shops the site the way a customer would. Needs `npm start` running. Never opens WhatsApp or sends anything.
import { chromium } from 'playwright'; import fs from 'node:fs'; import assert from 'node:assert/strict';
const base = process.argv[2] ?? 'http://localhost:4180', url = `${base}/?debug`; fs.mkdirSync('research/shots', { recursive: true });
const launch = (args) => chromium.launch({ channel: 'msedge', args }).catch(() => chromium.launch({ channel: 'chrome', args }));
const b = await launch(['--use-angle=d3d11', '--ignore-gpu-blocklist']);
const tests = {}; const shot = (p, n) => p.screenshot({ path: `research/shots/t-${n}.jpg`, type: 'jpeg' });
const open = async (o = {}) => { const c = await (o.browser ?? b).newContext({ viewport: { width: 1366, height: 768 }, ...o.ctx }), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text()); }); p.on('response', (r) => { if (r.status() >= 400 && !o.allow?.includes(r.status())) p.errs.push(`${r.status()} ${r.url()}`); }); await p.goto(url); await p.waitForSelector(o.wait ?? '.page.ready', { timeout: 20000 }); return p; };
const to = (p, id, k = .35) => p.evaluate(([i, q]) => { const e = document.getElementById(i); scrollTo({ top: e.offsetTop + (e.classList.contains('scene') ? innerHeight * q : 0), behavior: 'instant' }); }, [id, k]);
const settle = (p, n) => p.waitForFunction((v) => Math.abs(window.world.stats.pos - v) < .02, n, { timeout: 15000 });
const N = (p) => p.locator('.bag b').innerText();

tests['buys rice, jam and a sack'] = async () => {
  const p = await open(); await to(p, 'rice'); await settle(p, 1);
  await p.click('[data-id=kuruluthuda]'); await p.waitForTimeout(900); await shot(p, 'rice-green');
  assert.match(await p.locator('#rice .price').innerText(), /490/); await p.click('#rice .buy .btn'); assert.equal(await N(p), '1');
  const s = await p.locator('#rice .stage').boundingBox(); await p.mouse.move(s.x + s.width / 2, 380); await p.mouse.down(); await p.mouse.move(s.x + s.width / 2 + 170, 380, { steps: 8 }); await shot(p, 'rice-turned'); await p.mouse.up();
  await to(p, 'kitchen'); await settle(p, 2); await p.click('[data-id=cashew]'); await p.waitForTimeout(900); await shot(p, 'cashew'); await p.click('#kitchen .buy .btn');
  await to(p, 'shop'); await p.click('text=Look closer >> nth=0').catch(() => {}); if (!await p.locator('dialog.product[open]').count()) await p.click('.look[aria-label*="5kg"]');
  await p.keyboard.press('Escape'); assert.equal(await p.locator('dialog[open]').count(), 0);
  await p.click('.look[aria-label*="pineapple"]'); await p.waitForTimeout(1700); await shot(p, 'jam-dialog'); await p.click('.product [aria-label="One more"]'); await p.click('.product .row .btn'); assert.equal(await N(p), '4');
  await p.click('.bag'); await shot(p, 'basket'); assert.match(await p.locator('.total strong').innerText(), new RegExp((490 + 1299 + 1740).toLocaleString('en-US')));
  await p.click('.lines li:nth-child(1) .link'); assert.equal(await p.locator('.lines li').count(), 2);
  await p.click('text=Continue to delivery'); await p.click('text=Review order'); await p.waitForSelector('.err'); assert.equal(await p.locator('.err').count(), 3); await shot(p, 'errors');
  assert.equal(await p.evaluate(() => document.activeElement.name), 'name');
  await p.fill('[name=name]', 'Test Buyer'); await p.fill('[name=phone]', '077 000 0000'); await p.fill('[name=address]', 'pickup'); await p.click('text=Review order'); await p.waitForSelector('text=Open in WhatsApp');
  const h = await p.locator('a:has-text("Open in WhatsApp")').getAttribute('href'); assert.ok(new URL(h).searchParams.get('text').includes('2 x Hanthana pineapple jam, 300g jar: Rs. 1,740')); await shot(p, 'send');
  await p.reload(); await p.waitForSelector('.page.ready'); assert.equal(await N(p), '3', 'basket survives a reload');
  // one 400 is the deliberate empty form
  assert.deepEqual(p.errs.filter((e) => !/400/.test(e)), []);
};
tests['filters, sorts and respects closed items'] = async () => {
  const p = await open(); await to(p, 'shop'); await p.click('.chips >> text=From the kitchen'); assert.equal(await p.locator('.item').count(), 4);
  assert.equal(await p.locator('.item.photo button:has-text("Add")').count(), 0); await p.click('.chips >> text=Everything'); await p.selectOption('.sort select', 'low');
  assert.match(await p.locator('.item .price').first().innerText(), /470/); assert.match(await p.locator('.item .price').last().innerText(), /request/);
  await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } }); assert.deepEqual(await p.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src)), []);
  await p.locator('.item').last().scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await shot(p, 'shelf-end'); assert.deepEqual(p.errs, []);
};
tests['map towns and grains answer the pointer'] = async () => {
  const p = await open(); await p.waitForTimeout(600); for (let i = 0; i < 12; i++) await p.mouse.move(860 + i * 14, 230 + i * 9); await p.waitForTimeout(250); await shot(p, 'push');
  await to(p, 'origin'); await settle(p, 3); await p.waitForTimeout(500); await p.click('.towns button:has-text("Matara")'); await p.waitForTimeout(700);
  assert.ok(await p.locator('.pins .sel').count()); await shot(p, 'map-pin'); const d = await p.locator('.pins [data-t=kurunegala]').boundingBox(); await p.mouse.move(d.x, d.y); await p.waitForTimeout(200); assert.equal(await p.locator('.pins .sel').getAttribute('data-t'), 'kurunegala');
  await to(p, 'contact'); await p.waitForTimeout(300); const f = await p.evaluate(() => window.world.stats.frames); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => window.world.stats.frames), f, '3D rests when out of sight'); assert.deepEqual(p.errs, []);
};
for (const [w, h] of [[390, 844], [360, 640], [820, 1180]]) tests[`works on a phone or tablet, ${w} x ${h}`] = async () => {
  {
    const p = await open({ ctx: { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at ${w}`);
    for (const [i, id] of ['top', 'rice', 'kitchen', 'origin'].entries()) { await to(p, id); await p.waitForTimeout(200); const r = await p.evaluate((q) => { const c = document.querySelector(`#${q} .copy`).getBoundingClientRect(); return [c.top, c.bottom, innerHeight]; }, id); assert.ok(r[0] > 66 && r[1] <= r[2] + 1, `${id} fits ${w}x${h}: ${r}`); await settle(p, i); await p.waitForTimeout(250); await shot(p, `${w}-${id}`); }
    if (w === 390) { await p.tap('.menu'); await shot(p, 'menu'); await p.tap('#nav >> text=Shop'); await p.waitForTimeout(1500); await p.tap('.item .btn >> nth=0'); assert.equal(await N(p), '1'); await p.tap('.look >> nth=0'); await p.waitForTimeout(1500); await shot(p, 'phone-dialog'); await p.tap('.close'); await p.tap('.bag'); await p.waitForTimeout(300); await shot(p, 'phone-basket'); }
    assert.deepEqual(p.errs, []); await p.context().close();
  }
};
tests['fits a small laptop window'] = async () => {
  const p = await open({ ctx: { viewport: { width: 1024, height: 768 } } }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const [i, id] of ['top', 'rice', 'kitchen', 'origin'].entries()) { await to(p, id); await settle(p, i); await p.waitForTimeout(300); const r = await p.evaluate((q) => { const c = document.querySelector(`#${q} .copy`).getBoundingClientRect(); return [c.top, c.bottom, innerHeight]; }, id); assert.ok(r[0] > 66 && r[1] <= r[2] + 1, `${id} fits: ${r}`); await shot(p, `1024-${id}`); }
  assert.deepEqual(p.errs, []);
};
tests['keyboard, reduced motion and accessibility'] = async () => {
  const p = await open({ ctx: { reducedMotion: 'reduce' } }); await p.keyboard.press('Tab'); assert.equal(await p.evaluate(() => document.activeElement.className), 'skip'); let f = -1, rest = false; for (let i = 0; i < 16 && !rest; i++) { await p.waitForTimeout(500); const n = await p.evaluate(() => window.world.stats.frames); rest = n === f; f = n; } assert.ok(rest, 'still when motion is reduced');
  await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' }).catch(() => {}); if (!await p.evaluate(() => !!window.axe)) await p.evaluate(fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const run = () => p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`)); assert.deepEqual(await run(), []); await p.click('.item .btn >> nth=0'); await p.click('.bag'); await p.waitForTimeout(300); assert.deepEqual(await run(), []);
};
tests['survives losing the graphics card, the server and WebGL'] = async () => {
  const p = await open(); await p.evaluate(async () => { const r = window.world.renderer; r.forceContextLoss(); await new Promise((q) => setTimeout(q, 200)); r.forceContextRestore(); }); await p.waitForTimeout(900); await shot(p, 'restored');
  await p.route('**/api/order', (r) => r.abort()); await to(p, 'shop'); await p.click('.item .btn >> nth=0'); await p.click('.bag'); await p.click('text=Continue to delivery'); await p.fill('[name=name]', 'Test Buyer'); await p.fill('[name=phone]', '0770000000'); await p.fill('[name=address]', 'pickup'); await p.click('text=Review order'); await p.waitForSelector('text=Open in WhatsApp');
  const c = await b.newContext({ viewport: { width: 1366, height: 768 } }), q = await c.newPage(); await q.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }); await q.goto(url); await q.waitForSelector('.page.flat'); await to(q, 'rice'); await q.waitForTimeout(300); await shot(q, 'no-webgl'); await q.click('#rice .buy .btn'); assert.equal(await N(q), '1');
};
const only = process.argv[3]; let bad = 0;
await Promise.all(Object.entries(tests).filter(([n]) => !only || n.includes(only)).map(async ([n, f]) => { const t = Date.now(); try { await f(); console.log(`PASS ${n} (${((Date.now() - t) / 1000).toFixed(1)}s)`); } catch (e) { bad++; console.log(`FAIL ${n}\n   ${String(e.message).slice(0, 900)}`); } }));
await b.close(); process.exit(bad ? 1 : 0);
