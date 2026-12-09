import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Site instalável (caderno 050, seção 7). O manifest é o mesmo do caderno.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['fontes/*.woff2', 'icones/*'],
      manifest: {
        name: 'miolo.',
        short_name: 'miolo',
        description: 'Uma edição matinal de atividades curtas.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFFBF2',
        theme_color: '#1F3FA8',
        icons: [
          { src: '/icones/miolo_icone_192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icones/miolo_icone_512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icones/miolo_icone_maskable_512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/icones/miolo_icone_app.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // O app inteiro fica no aparelho: abre de manhã mesmo sem internet (caderno 034).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
});
