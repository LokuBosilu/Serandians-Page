import { useSyncExternalStore } from 'react';
import catalog from '../shared/catalog.json';
import { MAX_QTY } from '../shared/order.js';

export type Product = { id: string; name: string; sinhala?: string; size: string; price: number | null; kind: string; image: string; fit: string; model?: string; note: string; badge?: string; closed?: boolean };
export const products = catalog.products as Product[];
export const find = (id: string) => products.find((p) => p.id === id)!;
type Basket = Record<string, number>;
const KEY = 'serandians-basket';

function load(): Basket {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Basket, out: Basket = {};
    for (const p of products) { const q = raw?.[p.id]; if (Number.isInteger(q) && q > 0 && !p.closed) out[p.id] = Math.min(q, MAX_QTY); }
    return out;
  } catch { return {}; }
}
let basket = load();
const subs = new Set<() => void>();
const set = (b: Basket) => { basket = b; try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* private mode: keep it in memory */ } subs.forEach((f) => f()); };
export const add = (id: string, n = 1) => setQty(id, (basket[id] ?? 0) + n);
export const setQty = (id: string, n: number) => { const b = { ...basket }; if (n < 1) delete b[id]; else b[id] = Math.min(n, MAX_QTY); set(b); };
export const clear = () => set({});
export const useBasket = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => basket);
export const count = (b: Basket) => Object.values(b).reduce((a, n) => a + n, 0);
export const subtotal = (b: Basket) => Object.entries(b).reduce((a, [id, n]) => a + (find(id).price ?? 0) * n, 0);
export const chat = (text: string) => `https://wa.me/${catalog.whatsapp}?text=${encodeURIComponent(text)}`;
