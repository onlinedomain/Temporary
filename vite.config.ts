import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/** La PWA (manifeste et service worker) ne concerne que le coach d'échecs, à la racine. */
const sansPwaPourLesMuscles: Plugin = {
  name: 'sans-pwa-pour-les-muscles',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { path }) =>
      path.includes('/muscles/')
        ? html.replace(/<link rel="manifest"[^>]*>|<script id="vite-plugin-pwa[^>]*><\/script>/g, '')
        : html,
  },
}

export default defineConfig({
  // Chemins relatifs : l'app fonctionne quel que soit le sous-dossier (GitHub Pages).
  base: './',
  build: { rollupOptions: { input: { index: 'index.html', muscles: 'muscles/index.html' } } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Coach d’échecs',
        short_name: 'Échecs',
        description: 'Apprends les échecs avec un coach virtuel, même hors ligne.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f3f1ea',
        theme_color: '#1f4d3f',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Le site des muscles (muscles/) est une page à part, hors du cache des échecs.
        navigateFallbackDenylist: [/\/muscles(\/|$)/],
        globIgnores: ['muscles/**', 'assets/muscles*', 'assets/familjen*'],
        globPatterns: ['**/*.{js,css,html,svg,png,wasm,txt}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
    sansPwaPourLesMuscles,
  ],
})
