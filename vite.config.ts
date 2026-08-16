import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/Strength-Quest/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Health Quest',
        short_name: 'Health Quest',
        description: 'Flexible, offline strength and weekly fitness tracker.',
        theme_color: '#67447f',
        background_color: '#f4eef8',
        display: 'standalone',
        start_url: '/Strength-Quest/',
        scope: '/Strength-Quest/',
        icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,json}'] }
    })
  ]
});
