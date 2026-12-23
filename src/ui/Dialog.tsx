import { useEffect, useRef, type ReactNode } from 'react';

export function Dialog({ open, onClose, label, className, children }: { open: boolean; onClose: () => void; label: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.classList.toggle('locked', !!document.querySelector('dialog[open]'));
    return () => { document.documentElement.classList.remove('locked'); };
  }, [open]);
  return (
    <dialog ref={ref} className={className} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && <div className="dialog-body"><button className="close" onClick={onClose} aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M17 3L3 17" /></svg></button>{children}</div>}
    </dialog>
  );
}

export function Qty({ value, onChange, name }: { value: number; onChange: (n: number) => void; name: string }) {
  return (
    <div className="qty" role="group" aria-label={`Quantity of ${name}`}>
      <button onClick={() => onChange(value - 1)} aria-label="One fewer">−</button>
      <output aria-live="polite">{value}</output>
      <button onClick={() => onChange(value + 1)} aria-label="One more" disabled={value >= 50}>+</button>
    </div>
  );
}
