import { useEffect, useRef, useState, type FormEvent } from 'react';
import { buildOrder, money } from '../../shared/order.js';
import { clear, count, find, setQty, subtotal, useBasket } from '../store';
import { Dialog, Qty } from './Dialog';

type Done = { ok: true; url: string; message: string };
type Errors = Record<string, string>;
const fields = [
  { k: 'name', label: 'Your name', auto: 'name', type: 'text' },
  { k: 'phone', label: 'Phone number', auto: 'tel', type: 'tel' },
  { k: 'address', label: 'Delivery address, or "pickup"', auto: 'street-address', type: 'text' },
  { k: 'note', label: 'Note (optional)', auto: 'off', type: 'text' },
] as const;

export function Basket({ open, onClose }: { open: boolean; onClose: () => void }) {
  const b = useBasket(), ids = Object.keys(b), total = subtotal(b);
  const [step, setStep] = useState<'list' | 'details' | 'send'>('list');
  const [form, setForm] = useState<Record<string, string>>({ name: '', phone: '', address: '', note: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<Done | null>(null);
  const [busy, setBusy] = useState(false);
  const head = useRef<HTMLHeadingElement>(null), formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { if (open) setStep('list'); }, [open]);
  useEffect(() => { if (open) head.current?.focus(); }, [step, open]);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    const body = { items: ids.map((id) => ({ id, qty: b[id] })), customer: form };
    let r: { ok: boolean; errors?: Errors; url?: string; message?: string };
    try {
      const res = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(6000) });
      r = await res.json(); if (typeof r.ok !== 'boolean') throw new Error('no answer');
    } catch { r = buildOrder(body) as typeof r; } // same rules, so an order still works if the server is down
    setBusy(false);
    if (r.ok) { setErrors({}); setDone(r as Done); setStep('send'); }
    else { setErrors(r.errors ?? {}); requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()); }
  }

  return (
    <Dialog open={open} onClose={onClose} label="Your basket" className="basket">
      <h2 ref={head} tabIndex={-1}>{step === 'list' ? 'Your basket' : step === 'details' ? 'Where should it go?' : 'Ready to send'}</h2>
      {step === 'list' && (ids.length === 0
        ? <div className="empty"><p>Nothing here yet. Suwandel rice is a good place to start.</p><button className="btn" onClick={() => { onClose(); document.getElementById('shop')?.scrollIntoView(); }}>Shop the range</button></div>
        : <>
          <ul className="lines">
            {ids.map((id) => { const p = find(id); return (
              <li key={id}>
                <img src={p.image} alt="" />
                <div><h3>{p.name}</h3><p>{p.size}{p.badge && `. ${p.badge}`}</p><Qty value={b[id]} onChange={(n) => setQty(id, n)} name={p.name} /></div>
                <div className="end"><strong>{p.price === null ? 'On request' : money(p.price * b[id])}</strong><button className="link" onClick={() => setQty(id, 0)} aria-label={`Remove ${p.name}, ${p.size}`}>Remove</button></div>
              </li>); })}
          </ul>
          <div className="foot">
            <p className="total"><span>Subtotal, {count(b)} {count(b) === 1 ? 'item' : 'items'}</span><strong>{money(total)}</strong></p>
            <p className="hint">Delivery cost and payment are confirmed with you on WhatsApp.</p>
            <button className="btn wide" onClick={() => setStep('details')}>Continue to delivery</button>
          </div>
        </>)}
      {step === 'details' && (
        <form ref={formRef} onSubmit={submit} noValidate>
          {fields.map((f) => (
            <label key={f.k} className="field">{f.label}
              <input type={f.type} name={f.k} autoComplete={f.auto} value={form[f.k]} maxLength={f.k === 'note' ? 400 : 240} aria-invalid={!!errors[f.k]} aria-describedby={errors[f.k] ? `e-${f.k}` : undefined}
                onChange={(e) => { setForm({ ...form, [f.k]: e.target.value }); if (errors[f.k]) setErrors({ ...errors, [f.k]: '' }); }} />
              {errors[f.k] && <span className="err" id={`e-${f.k}`}>{errors[f.k]}</span>}
            </label>))}
          {errors.items && <p className="err" role="alert">{errors.items}</p>}
          <div className="foot"><button className="btn wide" disabled={busy}>{busy ? 'Checking' : 'Review order'}</button><button type="button" className="link" onClick={() => setStep('list')}>Back to basket</button></div>
        </form>)}
      {step === 'send' && done && <>
        <p>This is the message Serandians will receive. Nothing is sent until you press send in WhatsApp.</p>
        <pre className="msg">{done.message}</pre>
        <div className="foot"><a className="btn wide" href={done.url} target="_blank" rel="noreferrer">Open in WhatsApp</a><button className="link" onClick={() => setStep('details')}>Change details</button><button className="link" onClick={() => { clear(); onClose(); }}>I have sent it, empty my basket</button></div>
      </>}
    </Dialog>
  );
}
