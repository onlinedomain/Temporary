import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Compile src/muscles vers muscles/, un dossier versionné : la page s'affiche telle quelle
// sur GitHub Pages, sans étape de compilation. Le modèle 3D (anatomy.glb) y reste en place.
export default defineConfig(({ command }) => ({
  root: 'src/muscles',
  base: './',
  publicDir: command === 'serve' ? '../../muscles' : false,
  plugins: [react()],
  build: {
    outDir: '../../muscles',
    emptyOutDir: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: { entryFileNames: 'app.js', chunkFileNames: '[name].js', assetFileNames: '[name][extname]' },
    },
  },
}))
