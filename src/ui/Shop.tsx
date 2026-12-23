import { useEffect, useMemo, useRef, useState } from 'react';
import { money } from '../../shared/order.js';
import type { ModelId } from '../three/products';
import { add, chat, products, type Product } from '../store';
import { Dialog, Qty } from './Dialog';

const kinds = [['all', 'Everything'], ['rice', 'Rice'], ['kitchen', 'From the kitchen']] as const;
export const price = (p: Product) => (p.price === null ? 'Price on request' : money(p.price));

export function Shop({ open, added }: { open: (p: Product) => void; added: (p: Product, n?: number) => void }) {
  const [kind, setKind] = useState<string>('all');
  const [sort, setSort] = useState('ours');
  const list = useMemo(() => {
    const l = products.filter((p) => kind === 'all' || p.kind === kind);
    const v = (p: Product) => p.price ?? Infinity;
    if (sort === 'low') l.sort((a, b) => v(a) - v(b));
    if (sort === 'high') l.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    return l;
  }, [kind, sort]);
  return (
    <section id="shop" className="shop" aria-labelledby="shop-h">
      <div className="shop-head">
        <h2 id="shop-h">The whole shelf</h2>
        <div className="tools">
          <div className="chips" role="group" aria-label="Show">
            {kinds.map(([k, l]) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}
          </div>
          <label className="sort">Sort by <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="ours">Our order</option><option value="low">Lowest price</option><option value="high">Highest price</option></select></label>
        </div>
      </div>
      <ul className="shelf">
        {list.map((p) => (
          <li key={p.id} className={`item ${p.fit}`}>
            <button className="look" onClick={() => open(p)} aria-label={`Look closer at ${p.name}, ${p.size}`}>
              <img src={p.image} alt="" loading="lazy" />
              {p.badge && <span className="badge">{p.badge}</span>}
            </button>
            <div className="tag">
              <h3>{p.name}</h3>
              <p>{p.size}</p>
              <p className="price">{price(p)}</p>
              {p.closed
                ? <a className="btn quiet" href={chat('Hello Serandians Origins, are any gift boxes available?')} target="_blank" rel="noreferrer">Ask about gift boxes</a>
                : <button className="btn" onClick={() => added(p)} aria-label={`Add ${p.name}, ${p.size} to basket`}>Add to basket</button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Turntable({ id, name }: { id: ModelId; name: string }) {
  const cv = useRef<HTMLCanvasElement>(null), api = useRef<{ rotate(d: number): void; dispose(): void } | null>(null);
  useEffect(() => {
    let off = false;
    import('../three/viewer').then(({ createViewer }) => { if (!off && cv.current) try { api.current = createViewer(cv.current, id, matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { cv.current.hidden = true; } });
    return () => { off = true; api.current?.dispose(); };
  }, [id]);
  return (
    <div className="turntable">
      <canvas ref={cv} onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={(e) => { if (e.buttons) api.current?.rotate(e.movementX * .011); }} aria-hidden="true" />
      <div className="turn"><button onClick={() => api.current?.rotate(-.8)} aria-label={`Turn ${name} left`}>‹</button><span>Drag to turn it round</span><button onClick={() => api.current?.rotate(.8)} aria-label={`Turn ${name} right`}>›</button></div>
    </div>
  );
}

export function ProductDialog({ p, onClose, added }: { p: Product | null; onClose: () => void; added: (p: Product, n?: number) => void }) {
  const [n, setN] = useState(1);
  useEffect(() => setN(1), [p]);
  return (
    <Dialog open={!!p} onClose={onClose} label={p?.name ?? 'Product'} className="product">
      {p && <>
        <div className={`view ${p.fit}`}>{p.model ? <Turntable id={p.model as ModelId} name={p.name} /> : <img src={p.image} alt={`${p.name}, ${p.size}`} />}</div>
        <div className="info">
          {p.sinhala && <p className="si" lang="si">{p.sinhala}</p>}
          <h2>{p.name}</h2>
          <p>{p.note}</p>
          <p className="price">{price(p)} <span>{p.size}</span></p>
          {p.price === null && <p className="hint">Add it to your basket and we will confirm the price when you order.</p>}
          {p.badge && <p className="hint">{p.badge}</p>}
          {p.closed ? <a className="btn" href={chat('Hello Serandians Origins, are any gift boxes available?')} target="_blank" rel="noreferrer">Ask about gift boxes</a>
            : <div className="row"><Qty value={n} onChange={(v) => setN(Math.max(1, v))} name={p.name} /><button className="btn" onClick={() => { added(p, n); onClose(); }}>Add to basket</button></div>}
        </div>
      </>}
    </Dialog>
  );
}
export { add };
