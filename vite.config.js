import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'node:path'

// VITE_BASE_PATH: subpasta onde o site é publicado.
//   GitHub Pages (projeto):  /sos-entregador-v2/
//   Domínio próprio ou app Android (Capacitor): /
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@shared': path.resolve(__dirname, './supabase/functions/_shared'),
    },
  },
  server: {
    fs: { allow: ['.'] },
  },
});
