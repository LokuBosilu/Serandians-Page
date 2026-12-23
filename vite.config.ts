import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: (id: string) => (/node_modules.three/.test(id) ? 'three' : /node_modules.(react|scheduler)/.test(id) ? 'react' : undefined) } } },
  server: { port: 4181, proxy: { '/api': 'http://localhost:4180' } },
});
