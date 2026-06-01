import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// The signer runs in a Web Worker spawned with `new Worker(new URL(...))`,
// which Vite bundles automatically. The wasm (Argon2id from hash-wasm) loads
// inside that worker. No special worker config is required.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['prak-icon.svg'],
      manifest: {
        name: 'PRAK Wallet',
        short_name: 'PRAK',
        description: 'A self-custody crypto wallet for Base, built for Cambodia.',
        theme_color: '#0c1a14',
        background_color: '#0c1a14',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'prak-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'prak-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Cache the app shell for offline launch. The wallet itself works
        // offline for unlock/sign; only chain reads/broadcasts need network.
        globPatterns: ['**/*.{js,css,html,svg,wasm}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
});
