import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { buildOrder } from '../shared/order.js';
import catalog from '../shared/catalog.json';
import { app } from '../server/index.js';

const customer = { name: 'Test Buyer', phone: '077 000 0000', address: '1 Test Lane, Kandy' };
const text = (o) => new URL(o.url).searchParams.get('text');

describe('catalogue', () => {
  it('has unique ids and an image on disk for every product', () => {
    expect(new Set(catalog.products.map((p) => p.id)).size).toBe(catalog.products.length);
    for (const p of catalog.products) expect(existsSync(`public${p.image}`), p.id).toBe(true);
  });
});
describe('orders', () => {
  it('adds up the total and writes it into the WhatsApp message', () => {
    const o = buildOrder({ items: [{ id: 'suwandel-750', qty: 3 }, { id: 'pineapple-jam', qty: 1 }], customer });
    expect(o.subtotal).toBe(3 * 470 + 870);
    expect(o.url).toMatch(/^https:\/\/wa\.me\/94702377184\?text=/);
    expect(text(o)).toContain('3 x Traditional Suwandel rice, 750g box: Rs. 1,410');
    expect(text(o)).toContain('Subtotal: Rs. 2,280');
  });
  it('asks for a price when there is not one', () => {
    const o = buildOrder({ items: [{ id: 'basmati-1kg', qty: 1 }], customer });
    expect(o.askPrice).toBe(true); expect(text(o)).toContain('please confirm price');
  });
  it('ignores prices sent by the browser', () => expect(buildOrder({ items: [{ id: 'suwandel-750', qty: 1, price: 1 }], customer }).subtotal).toBe(470));
  it.each([[0], [-2], [1.5], [51], ['2'], [NaN]])('refuses a quantity of %s', (qty) => expect(buildOrder({ items: [{ id: 'suwandel-750', qty }], customer }).ok).toBe(false));
  it('refuses closed, unknown and empty orders', () => {
    for (const items of [[{ id: 'gift-box', qty: 1 }], [{ id: 'nope', qty: 1 }], [null], [], undefined, 'x']) expect(buildOrder({ items, customer }).ok).toBe(false);
    expect(buildOrder(undefined).ok).toBe(false);
  });
  it('explains what is missing from the form', () => expect(Object.keys(buildOrder({ items: [{ id: 'suwandel-750', qty: 1 }], customer: { phone: 'abc' } }).errors)).toEqual(['name', 'phone', 'address']));
  it('keeps odd characters intact in the link', () => expect(text(buildOrder({ items: [{ id: 'suwandel-750', qty: 1 }], customer: { ...customer, name: 'නිමල් & Co #1' } }))).toContain('නිමල් & Co #1'));
});
describe('server', () => {
  let s, base; beforeAll(async () => { s = app.listen(0); await new Promise((r) => s.once('listening', r)); base = `http://localhost:${s.address().port}`; }); afterAll(() => s.close());
  const post = (body) => fetch(`${base}/api/order`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  it('serves products and prices orders', async () => {
    expect((await (await fetch(`${base}/api/products`)).json()).products.length).toBe(catalog.products.length);
    const r = await post(JSON.stringify({ items: [{ id: 'kuruluthuda-750', qty: 2 }], customer })); expect(r.status).toBe(200); expect((await r.json()).subtotal).toBe(980);
  });
  it('never lets a browser hold on to an old page', async () => expect((await fetch(`${base}/`)).headers.get('cache-control')).toBe('no-cache'));
  it('answers bad input calmly', async () => {
    expect((await post('{oops')).status).toBe(400); expect((await post('{}')).status).toBe(400);
    expect((await post(JSON.stringify({ a: 'x'.repeat(30000) }))).status).toBe(413); expect((await fetch(`${base}/api/none`)).status).toBe(404);
  });
});
