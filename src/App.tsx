import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import Lenis from 'lenis';
import { money } from '../shared/order.js';
import type { Jar, Rice, Town, World } from './three/world';
import { packet } from './loader/packet.js';
import { add, chat, count, find, useBasket, type Product } from './store';
import { ProductDialog, Shop } from './ui/Shop';
import { Basket } from './ui/Basket';

const rices: { id: Rice; product: string; line: string }[] = [
  { id: 'suwandel', product: 'suwandel-750', line: 'Fragrance rice. Small, pale and soft, for everyday rice and curry.' },
  { id: 'kuruluthuda', product: 'kuruluthuda-750', line: 'A traditional red rice. Look for the green box.' },
  { id: 'kaluheenati', product: 'kaluheenati-750', line: 'The darkest red of the three. Look for the blue box.' },
];
const jars: { id: Jar; product: string; line: string }[] = [
  { id: 'jam', product: 'pineapple-jam', line: 'A family recipe found in the Hanthana mountains, made with real pineapple chunks.' },
  { id: 'cashew', product: 'cashew-mixture', line: 'Cashew, mushroom and onion, made to wake up a plain plate of rice.' },
];
const towns: { id: Town; name: string; what: string }[] = [
  { id: 'kurunegala', name: 'Kurunegala', what: 'Traditional rice and turmeric' },
  { id: 'matale', name: 'Matale', what: 'Cloves and coffee' },
  { id: 'nuwaraeliya', name: 'Nuwara Eliya', what: 'Tea' },
  { id: 'matara', name: 'Matara', what: 'Cinnamon' },
  { id: 'mirigama', name: 'Mirigama', what: 'Our factory' },
  { id: 'colombo', name: 'Colombo', what: 'Our head office' },
];

const nav = [['rice', 'Rice'], ['kitchen', 'Kitchen'], ['origin', 'Origin'], ['shop', 'Shop'], ['stays', 'Homestays'], ['contact', 'Contact']] as const;

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null), world = useRef<World | null>(null), lenis = useRef<Lenis | null>(null), pins = useRef<HTMLDivElement>(null), dark = useRef<HTMLDivElement>(null);
  const [rice, setRice] = useState<Rice>('suwandel'), [jar, setJar] = useState<Jar>('jam'), [town, setTown] = useState<Town | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'flat'>('loading');
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [look, setLook] = useState<Product | null>(null), [basketOpen, setBasketOpen] = useState(false), [menu, setMenu] = useState(false), [toast, setToast] = useState<{ n: number; text: string } | null>(null);
  const [past, setPast] = useState(false), [here, setHere] = useState(''), [aim, setAim] = useState(''), [named, setNamed] = useState(false), navEl = useRef<HTMLElement>(null), grain = useRef<SVGSVGElement>(null);
  const now = useRef({ rice, jar, town, still }); now.current = { rice, jar, town, still };
  const basket = useBasket(), items = count(basket);

  useEffect(() => {
    packet.mounted();
    let w: World | undefined, gone = false;
    // the 3D arrives on its own, so the shop already works while it downloads
    const build = async () => {
      const { World } = await import('./three/world'); await packet.painted(); if (gone) return;
      const v = new World(canvas.current!, now.current.still, (k) => packet.world(k)); w = world.current = v; if (import.meta.env.DEV || location.search.includes('debug')) Object.assign(window, { world: v });
      wire(v); v.setRice(now.current.rice); v.setJar(now.current.jar); v.setPin(now.current.town); read();
      await v.ready; rehearse = false; read(); await packet.full(); if (gone) return; packet.place(); read(); v.arrive(); v.enter(packet.hole()); setState('ready'); packet.open(); setTimeout(() => { if (!gone) v.loadWord().then((ok) => { if (!gone) setNamed(ok); }); }, 1800);
    };
    const wire = (v: World) => { v.onPins = (list, on) => { const el = pins.current; if (!el) return; el.style.opacity = String(on); el.classList.toggle('on', on > .5); list.forEach((p) => { const b = el.querySelector<HTMLElement>(`[data-t=${p.id}]`); if (b) b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; }); }; };
    const scenes = [...document.querySelectorAll<HTMLElement>('.scene')], end = document.getElementById('shop')!, sky = canvas.current!.parentElement!;
    let last = scrollY, raf = 0, rehearse = true; // the floating bar is shown once behind the loading screen, so its glass effect is ready before anyone scrolls
    const read = () => {
      raf = 0; rehearse &&= document.documentElement.classList.contains('loading'); const y = scrollY, vh = innerHeight; let p = 0;
      scenes.forEach((s, i) => { const leave = s.offsetTop + s.offsetHeight - vh; if (y >= s.offsetTop) p = i; if (y > leave && i < scenes.length - 1) p = i + Math.min(1, (y - leave) / vh); });
      w?.setScroll(p, y - last); last = y;
      // One farm, two places: day behind the walk, night behind the end of the page. It moves between them while both are out of sight.
      const day = end.offsetTop, dusk = dark.current!.offsetTop + dark.current!.parentElement!.offsetTop - vh, home = y > (day + dusk) / 2 ? dark.current! : sky;
      if (w) { if (canvas.current!.parentElement !== home) { home.prepend(canvas.current!); w.setNight(home !== sky); } w.visible = (y < day || y > dusk) && !document.hidden; }
      setPast(rehearse || y > scenes[0].offsetHeight - vh - 24); setHere(rehearse ? 'rice' : nav.reduce((at, [id]) => (document.getElementById(id)!.offsetTop <= y + vh * .45 ? id : at), ''));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); document.addEventListener('visibilitychange', on); read();
    build().catch(async () => { if (gone) return; rehearse = false; read(); await packet.full(); setState('flat'); packet.open(); });
    return () => { gone = true; removeEventListener('scroll', on); removeEventListener('resize', on); document.removeEventListener('visibilitychange', on); w?.dispose(); };
    // the world lives for the whole page
  }, []);
  useEffect(() => { world.current?.setStill(still); document.documentElement.classList.toggle('still', still);
    if (still || matchMedia('(pointer: coarse)').matches) return;
    const l = new Lenis({ autoRaf: true, lerp: .11, prevent: (n) => !!n.closest?.('dialog') }); lenis.current = l; return () => { l.destroy(); lenis.current = null; };
  }, [still]);
  // the grain of rice lies under the part you are in, and rolls to whatever you point at
  useEffect(() => {
    const lay = () => { const a = navEl.current?.querySelector<HTMLElement>(`[href="#${aim || here}"]`), g = grain.current; if (!g) return; g.style.opacity = a ? '1' : '0'; if (a) g.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2 - 13}px)`; };
    lay(); document.fonts.ready.then(lay); addEventListener('resize', lay); return () => removeEventListener('resize', lay);
  }, [here, aim, past]);
  const modal = !!look || basketOpen;
  useEffect(() => { if (modal) lenis.current?.stop(); else lenis.current?.start(); }, [modal]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4200); return () => clearTimeout(t); }, [toast]);

  const added = useCallback((p: Product, n = 1) => { add(p.id, n); setToast((t) => ({ n: (t?.n ?? 0) + 1, text: `${n > 1 ? `${n} x ` : ''}${p.name}, ${p.size}` })); }, []);
  const go = (id: string) => (e: { preventDefault(): void }) => { e.preventDefault(); setMenu(false); const el = document.getElementById(id)!; if (lenis.current) lenis.current.scrollTo(Math.round(el.getBoundingClientRect().top + scrollY), { force: true }); // a number, because Lenis measures elements from its own, sometimes older, position
    else el.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); history.replaceState(null, '', `#${id}`); };
  const pickRice = (id: Rice) => { setRice(id); world.current?.setRice(id); };
  const pickJar = (id: Jar) => { setJar(id); world.current?.setJar(id); };
  const pickTown = (id: Town | null) => { setTown(id); world.current?.setPin(id); };
  const turn = (which: 'rice' | 'jar', name: string) => ({
    tabIndex: 0, role: 'img', 'aria-label': `${name}. Drag, or use the left and right arrow keys, to turn it.`,
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => e.currentTarget.setPointerCapture(e.pointerId),
    onPointerMove: (e: PointerEvent) => { if (e.buttons) world.current?.rotate(which, e.movementX * .009); },
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); world.current?.rotate(which, e.key === 'ArrowLeft' ? -.25 : .25); } },
  });
  const r = rices.find((x) => x.id === rice)!, rp = find(r.product), j = jars.find((x) => x.id === jar)!, jp = find(j.product);

  return (
    <div className={`page ${state}`}>
      <a className="skip" href="#shop" onClick={go('shop')}>Skip to the shop</a>
      <header className={`bar${past ? ' past' : ''}${here === 'contact' ? ' dusk' : ''}`}>
        <a href="#top" onClick={go('top')} className="logo"><img src="/img/logo.svg#svgView(viewBox(80,68,1760,1136))" width="1760" height="1136" alt="Serandians Origins, back to the start" /></a>
        <nav id="nav" ref={navEl} className={menu ? 'open' : ''} aria-label="Main" onPointerLeave={() => setAim('')}>
          {nav.map(([id, l]) => <a key={id} href={`#${id}`} aria-current={here === id ? 'location' : undefined} onClick={go(id)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setAim(id); }}>{l}</a>)}
          <svg className="grain" ref={grain} viewBox="0 0 26 10" aria-hidden="true"><path d="M0 5.4C4 .4 20-1.4 26 4.4 22 10 5 11 0 5.4Z" /><path className="shine" d="M6 4.3C10 2.4 16 2.1 20 3.4" /></svg>
        </nav>
        <button className="menu" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
        <button className="bag" onClick={() => { setMenu(false); setToast(null); setBasketOpen(true); }} aria-label={`Open basket, ${items} ${items === 1 ? 'item' : 'items'}`}>Basket <b key={items}>{items}</b></button>
      </header>

      <main>
        <div className="walk">
          <div className="sky" aria-hidden="true"><canvas ref={canvas} />
            <div className="pins" ref={pins}>{towns.map((x) => <i key={x.id} data-t={x.id} className={town === x.id ? 'sel' : ''} onPointerEnter={() => pickTown(x.id)}><span>{x.name}</span></i>)}</div></div>
          <section className="scene hero" id="top"><div className="hold"><div className="copy">
            <h1>Step into the packet</h1>
            <p>The hills, the barn and the furrows drawn on our rice boxes, grown into a place you can walk through. Traditional rice, jam and homemade snacks from Sri Lanka, with no artificial colours, flavours or preservatives.</p>
            <div className="row"><a className="btn" href="#shop" onClick={go('shop')}>Shop the range</a><a className="btn quiet" href="#rice" onClick={go('rice')}>Walk the field</a></div>
          </div>{state === 'flat' && <img className="flat-img" src="/img/kuruluthuda-750.webp" alt="Serandians Kuruluthuda rice box" />}</div></section>

          <section className="scene" id="rice" aria-labelledby="rice-h"><div className="hold">
            <div className="stage" {...turn('rice', `${rp.name} box`)}>{state === 'flat' && <img src={rp.image} alt="" />}</div>
            <div className="copy">
              <h2 id="rice-h">Three rices. Pick one up.</h2>
              <div className="picker" role="group" aria-label="Choose a rice">
                {rices.map((x) => <button key={x.id} data-id={x.id} aria-pressed={x.id === rice} onClick={() => pickRice(x.id)}><span lang="si">{find(x.product).sinhala}</span>{x.id === 'suwandel' ? 'Suwandel' : x.id === 'kuruluthuda' ? 'Kuruluthuda' : 'Kalu Heenati'}</button>)}
              </div>
              <p aria-live="polite">{r.line}</p>
              <div className="row buy"><p className="price">{money(rp.price!)} <span>{rp.size}</span></p><button className="btn" onClick={() => added(rp)}>Add to basket</button></div>
            </div></div></section>

          <section className="scene" id="kitchen" aria-labelledby="kit-h"><div className="hold">
            <div className="stage" {...turn('jar', `${jp.name} jar`)}>{state === 'flat' && <img src={jp.image} alt="" />}</div>
            <div className="copy">
              <h2 id="kit-h">Up in Hanthana, the kitchen is busy.</h2>
              <div className="picker two" role="group" aria-label="Choose a jar">
                {jars.map((x) => <button key={x.id} data-id={x.id} aria-pressed={x.id === jar} onClick={() => pickJar(x.id)}>{x.id === 'jam' ? 'Pineapple jam' : 'Cashew and mushroom'}</button>)}
              </div>
              <p aria-live="polite">{j.line}</p>
              <div className="row buy"><p className="price">{money(jp.price!)} <span>{jp.size}</span></p><button className="btn" onClick={() => added(jp)}>Add to basket</button></div>
            </div></div></section>

          <section className="scene" id="origin" aria-labelledby="or-h"><div className="hold">
            <div className="copy">
              <h2 id="or-h">One island, grain by grain.</h2>
              <p>Since 2021 we have worked with rice and spices grown across Ceylon. Choose a town to see what comes from it.</p>
              <ul className="towns">{towns.map((x) => <li key={x.id}><button aria-pressed={town === x.id} onClick={() => pickTown(town === x.id ? null : x.id)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') pickTown(x.id); }}><strong>{x.name}</strong><span>{x.what}</span></button></li>)}</ul>
            </div></div></section>
        </div>

        <Shop open={setLook} added={added} />

        <section id="stays" className="stays" aria-labelledby="st-h">
          <img className="p1" src="/img/stream.webp" alt="Shallow stream running under trees" loading="lazy" />
          <img className="p2" src="/img/balcony.webp" alt="Cane chair on a balcony facing green hills" loading="lazy" />
          <img className="p3" src="/img/mudhouse.webp" alt="Clay-walled house with a shaded veranda" loading="lazy" />
          <div className="copy">
            <h2 id="st-h">Stay the night with Serandians Life</h2>
            <p>Our homestays put you beside a stream in the Hanthana hills near Kandy, or close to the sacred city of Anuradhapura. We also look after holiday homes for their owners.</p>
            <div className="row"><a className="btn" href={chat('Hello Serandians Life, I would like to ask about a homestay.')} target="_blank" rel="noreferrer">Ask about a stay</a><a className="btn quiet" href="https://www.instagram.com/serandians_life/" target="_blank" rel="noreferrer">See more photos</a></div>
          </div>
        </section>
      </main>
      <footer id="contact" className={named ? 'night named' : 'night'}>
        <div className="night-sky" ref={dark} aria-hidden="true" />
        <section className="contact" aria-labelledby="ct-h">
          <div>
            <h2 id="ct-h">Talk to us</h2>
            <p>WhatsApp is the quickest way to reach us about orders, bulk rice or gifts.</p>
            <a className="btn light" href={chat('Hello Serandians Origins, I have a question.')} target="_blank" rel="noreferrer">Message on WhatsApp</a>
          </div>
          <dl>
            <dt>Phone</dt><dd><a href="tel:+94702377184">+94 70 237 7184</a><a href="tel:+94776460785">+94 77 646 0785</a></dd>
            <dt>Email</dt><dd><a href="mailto:serendians.ceylon@gmail.com">serendians.ceylon@gmail.com</a></dd>
            <dt>Office</dt><dd>57 Koswatta Road, Nawala, Rajagiriya</dd>
            <dt>Elsewhere</dt><dd><a href="https://www.instagram.com/serandians.origins/" target="_blank" rel="noreferrer">Instagram</a><a href="https://www.daraz.lk/shop/serandians-origins/" target="_blank" rel="noreferrer">Daraz store</a></dd>
          </dl>
        </section>
        <div className="night-name"><img src="/img/logo.svg#svgView(viewBox(80,68,1760,1136))" width="1760" height="1136" alt="Serandians Origins" /></div>
        <div className="night-end">
          <ul>{nav.slice(0, -1).map(([id, l]) => <li key={id}><a href={`#${id}`} onClick={go(id)}>{l}</a></li>)}</ul>
          <p>© {new Date().getFullYear()} Serandians Origins (Pvt) Ltd, product of Ceylon</p>
          <a className="link" href="#top" onClick={go('top')}>Back to top</a>
          <button className="link" aria-pressed={still} onClick={() => setStill(!still)}>{still ? 'Play motion' : 'Pause motion'}</button>
        </div>
      </footer>

      <div className="toast" role="status">{toast && <div key={toast.n}><span>Added {toast.text}</span><button className="link" onClick={() => { setToast(null); setBasketOpen(true); }}>View basket</button></div>}</div>
      <ProductDialog p={look} onClose={() => setLook(null)} added={added} />
      <Basket open={basketOpen} onClose={() => setBasketOpen(false)} />
    </div>
  );
}
