import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run build:local` собирает автономную версию без сервера (относительные пути, отдельная папка).
const local = process.env.VITE_LOCAL === '1';

export default defineConfig({
  plugins: [react()],
  base: local ? './' : '/',
  build: { outDir: local ? 'dist-local' : 'dist' },
  server: {
    host: true,
    proxy: { '/api': 'http://localhost:3000' },
  },
});
