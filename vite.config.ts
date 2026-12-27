import { defineConfig } from 'vite';

// Adresse du site, fournie par Netlify pendant la construction. L'image des partages exige une adresse complète.
const site = ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.URL ?? '').replace(/^http:/, 'https:').replace(/\/$/, '');

// Chemins relatifs : le jeu fonctionne à la racine d'un site comme dans un sous-dossier.
export default defineConfig({
  base: './',
  define: { __COMPTER__: JSON.stringify(!!site) },
  plugins: [{ name: 'adresse-du-site', transformIndexHtml: (html: string) => html.replaceAll('%SITE%', site || '.') }],
  build: { assetsInlineLimit: 60_000, chunkSizeWarningLimit: 2000, modulePreload: false },
  test: { include: ['tests/**/*.test.ts'] },
} as never);
