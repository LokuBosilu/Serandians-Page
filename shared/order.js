// Order rules used by both the Node server and the browser, so totals can never disagree.
import catalog from './catalog.json' with { type: 'json' };

export const MAX_QTY = 50;
const byId = new Map(catalog.products.map((p) => [p.id, p]));
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
export const money = (n) => `Rs. ${n.toLocaleString('en-LK')}`;

/** @param {{items?: {id:string, qty:number}[], customer?: Record<string, unknown>}} input */
export function buildOrder(input) {
  const errors = {};
  const items = Array.isArray(input?.items) ? input.items : [];
  const lines = [];
  for (const it of items) {
    const p = byId.get(it?.id);
    if (!p || p.closed) { errors.items = 'One of these items can no longer be ordered. Remove it and try again.'; continue; }
    if (!Number.isInteger(it.qty) || it.qty < 1 || it.qty > MAX_QTY) { errors.items = `Choose between 1 and ${MAX_QTY} of each item.`; continue; }
    lines.push({ id: p.id, label: `${p.name}, ${p.size}`, qty: it.qty, total: p.price === null ? null : p.price * it.qty });
  }
  if (!items.length) errors.items = 'Your basket is empty. Add something from the shop first.';
  const c = input?.customer ?? {};
  const name = clean(c.name, 80), phone = clean(c.phone, 24), address = clean(c.address, 240), note = clean(c.note, 400);
  if (name.length < 2) errors.name = 'Enter your name.';
  if (!/^\+?[\d\s()-]+$/.test(phone) || phone.replace(/\D/g, '').length < 9 || phone.replace(/\D/g, '').length > 15) errors.phone = 'Enter a phone number with at least 9 digits.';
  if (address.length < 5) errors.address = 'Enter a delivery address, or write "pickup".';
  if (Object.keys(errors).length) return { ok: false, errors };

  const subtotal = lines.reduce((s, l) => s + (l.total ?? 0), 0);
  const askPrice = lines.some((l) => l.total === null);
  const message = [
    'Hello Serandians Origins, I would like to order:', '',
    ...lines.map((l) => `${l.qty} x ${l.label}: ${l.total === null ? 'please confirm price' : money(l.total)}`), '',
    `Subtotal: ${money(subtotal)}${askPrice ? ' plus items to be priced' : ''}`, '',
    `Name: ${name}`, `Phone: ${phone}`, `Deliver to: ${address}`, ...(note ? [`Note: ${note}`] : []), '',
    'Please confirm the delivery cost and how to pay.',
  ].join('\n');
  return { ok: true, lines, subtotal, askPrice, message, url: `https://wa.me/${catalog.whatsapp}?text=${encodeURIComponent(message)}` };
}
