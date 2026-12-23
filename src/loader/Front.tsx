// The front of the packet. Node renders this to plain HTML at build time (see vite.config.ts), so it shows before any script runs.
let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f = (n: number) => n.toFixed(1);
const ridge = (x: number, base: number, tall: number, k: number) => base - tall * (.5 + .5 * Math.sin(x * .0052 * k + k * 4)) - tall * .32 * Math.sin(x * .017 * k + 1) - Math.sin(x * .09) * 1.6;
const line = (fn: (x: number) => number, step = 10) => Array.from({ length: 1600 / step + 1 }, (_, i) => `${i ? 'L' : 'M'}${i * step} ${f(fn(i * step))}`).join('');
/** Short pen strokes falling away from the ridge, the way the hills on the box are shaded. */
const hatch = (fn: (x: number) => number, n: number, len: number) => Array.from({ length: n }, () => { const x = r() * 1600, y = fn(x) + 3 + r() * len * .7, l = len * (.25 + r() * .5); return `M${f(x)} ${f(y)}l${f(-l * .32)} ${f(l)}`; }).join('');
const far = (x: number) => ridge(x, 150, 92, 1), near = (x: number) => ridge(x, 196, 34, 1.7);
const palm = (x: number, y: number, h: number) => `M${x} ${y}q${f(h * .1)} ${f(-h * .5)} ${f(h * .04)} ${-h}` + [-1.25, -.8, -.3, .3, .8, 1.25].map((a) => `M${f(x + h * .04)} ${y - h}q${f(Math.sin(a) * h * .3)} ${f(-Math.cos(a) * h * .28)} ${f(Math.sin(a) * h * .52)} ${f(h * .1 * Math.abs(a))}`).join('');

const Farm = () => (
  <svg className="p-farm" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path className="p-fill far" d={`${line(far)}V420H0Z`} /><path className="p-thin" d={hatch(far, 330, 58)} /><path pathLength={1} className="p-line soft" d={line(far)} />
    <path className="p-fill near" d={`${line(near)}V420H0Z`} /><path className="p-thin" d={hatch(near, 260, 26)} /><path pathLength={1} className="p-line" d={line(near)} />
    <path className="p-fill field" d="M0 226Q800 208 1600 228V420H0Z" />
    <path pathLength={1} className="p-line" d="M0 226Q800 208 1600 228" />
    <path className="p-thin furrow" d={Array.from({ length: 34 }, (_, i) => { const u = (i - 16.5) / 16.5; return `M${f(800 + u * 780)} ${f(218 + Math.abs(u) * 8)}Q${f(800 + u * 1250)} 300 ${f(800 + u * 2700)} 420`; }).join('')} />
    <g className="p-barn"><path className="p-fill far" d="M300 236v-54l26-26 34-10 72-8 40 14 24 24v52l-78 8Z" /><path pathLength={1} className="p-line" d="M300 236v-54l26-26 34-10 34 10 24 26v54ZM418 236l78-8v-52l-24-24-40-14-72 8M394 156l78-4M418 182l78-6M340 236v-36h38v36M340 200l38 36M378 200l-38 36M350 166h18v16h-18z" /></g>
    <path pathLength={1} className="p-line" d={palm(1180, 236, 128) + palm(1236, 240, 98) + palm(232, 238, 104)} />
  </svg>
);

/** A pen circle never closes perfectly, so neither does this one. */
const ring = (rad: number, wob: number) => Array.from({ length: 73 }, (_, i) => { const a = i / 72 * Math.PI * 2.02 - 1.7, q = rad + Math.sin(a * 3 + wob) * .32 + Math.sin(a * 7 + wob * 2) * .16; return `${i ? 'L' : 'M'}${f(50 + Math.cos(a) * q * .5)} ${f(50 + Math.sin(a) * q * .5)}`; }).join('');

export const Packet = ({ files, logo }: { files: Record<string, number>; logo: string }) => (
  <div id="packet" data-files={JSON.stringify(files)}>
    <div className="p-window" aria-hidden="true"><canvas /></div>
    <div className="p-face">
      <div className="p-paper"><Farm /></div>
      <svg className="p-ring" viewBox="-2 -2 104 104" aria-hidden="true"><path d={ring(100.6, 1)} /><path d={ring(105.5, 2.4)} /></svg>
      <img className="p-logo" src={logo} alt="Serandians Origins" width="190" height="122" />
      <div className="p-band">
        <div className="p-words" role="progressbar" aria-label="Loading the page" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}><span>Filling the packet</span><span className="p-grams"><b>0g</b> of 750g</span></div>
        <p className="p-fail" role="alert" hidden>The page did not finish loading. Check your connection.</p>
      </div>
      <a className="p-skip" href="#shop" hidden>Go straight to the shop</a>
      <button className="p-skip p-retry" type="button" hidden>Try again</button>
      <noscript><p className="p-noscript">This shop needs JavaScript. You can also order on WhatsApp: <a href="https://wa.me/94702377184">+94 70 237 7184</a>.</p></noscript>
    </div>
  </div>
);
