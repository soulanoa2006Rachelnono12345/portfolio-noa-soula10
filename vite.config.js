import { defineConfig } from 'vite';

// base './' : le site fonctionne aussi bien à la racine d'un domaine
// que dans un sous-dossier (GitHub Pages).
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
  },
});
