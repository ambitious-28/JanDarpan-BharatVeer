import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      // Token server (LiveKit + avatar preview) — see package.json `server` script
      '/api/livekit': { target: 'http://localhost:3005', changeOrigin: true },
      '/api/avatar': { target: 'http://localhost:3005', changeOrigin: true },
      // Main API (news, sentiment, etc.) — see `npm run api`
      '/api': { target: 'http://localhost:3002', changeOrigin: true },
    },
  },
});
