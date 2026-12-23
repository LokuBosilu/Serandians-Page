import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { Packet } from './src/loader/Front.tsx';

/** Puts the loading screen straight into index.html, along with the true size of every file it waits for. */
const packet = (): Plugin => ({
  name: 'packet',
  transformIndexHtml: {
    order: 'post',
    async handler(html, { bundle }) {
      // the logo travels inside the page, so it is there from the first moment
      const logo = `data:image/webp;base64,${(await sharp('public/img/logo.svg', { density: 200 }).resize({ width: 460 }).webp({ quality: 82 }).toBuffer()).toString('base64')}`;
      const files: Record<string, number> = {}, tags: HtmlTagDescriptor[] = [];
      for (const f of readdirSync('public/tex')) files[`/tex/${f}`] = f.endsWith('.json') ? gzipSync(readFileSync(`public/tex/${f}`)).length : statSync(`public/tex/${f}`).size;
      for (const c of Object.values(bundle ?? {})) {
        if (c.type !== 'chunk' || !/^(main|react|three|world)$/.test(c.name)) continue;
        files[`/${c.fileName}`] = gzipSync(c.code).length;
        tags.push({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${c.fileName}`, ...(/three|world/.test(c.name) ? { fetchpriority: 'low' } : {}) }, injectTo: 'head' });
      }
      for (const f of Object.keys(bundle ?? {})) if (/(syne-latin-wght|poppins-latin-500).*woff2$/.test(f)) tags.push({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true, href: `/${f}` }, injectTo: 'head' });
      tags.push({ tag: 'style', children: readFileSync('src/loader/packet.css', 'utf8').replace(/\n/g, ''), injectTo: 'head-prepend' });
      return { html: html.replace('<!--packet-->', () => renderToStaticMarkup(createElement(Packet, { files, logo }))), tags };
    },
  },
});

export default defineConfig({
  plugins: [react(), packet()],
  build: { chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: (id: string) => (/node_modules.three/.test(id) ? 'three' : /node_modules.(react|scheduler)/.test(id) ? 'react' : undefined) } } },
  server: { port: 4181, proxy: { '/api': 'http://localhost:4180' } },
});
