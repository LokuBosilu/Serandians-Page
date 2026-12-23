import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import catalog from '../shared/catalog.json' with { type: 'json' };
import { buildOrder } from '../shared/order.js';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
export const app = express();
app.disable('x-powered-by');
app.use(compression());
app.use((_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'",
  });
  next();
});
app.use(express.json({ limit: '20kb' }));

app.get('/api/products', (_req, res) => res.json(catalog));
// Nothing is stored: the order is checked, priced and handed back as a WhatsApp message.
app.post('/api/order', (req, res) => {
  const order = buildOrder(req.body);
  res.status(order.ok ? 200 : 400).json(order);
});
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
// The page itself is always checked for a newer copy, so buyers never see old prices after an update.
app.use(express.static(dist, { maxAge: '1h', setHeaders: (res, file) => { if (file.endsWith('.html')) res.set('Cache-Control', 'no-cache'); } }));
app.use((err, _req, res, _next) => res.status(err.status ?? 500).json({ error: err.status === 400 ? 'That request could not be read.' : 'Something failed on the server.' }));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4180;
  app.listen(port, () => console.log(`Serandians Origins on http://localhost:${port}`));
}
