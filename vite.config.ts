import { defineConfig } from 'vite';

// Chemins relatifs : le jeu fonctionne dans le sous-chemin /happy-jump/ de GitHub Pages.
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 60_000, chunkSizeWarningLimit: 2000, modulePreload: false },
  test: { include: ['tests/**/*.test.ts'] },
} as never);
