import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          templates: ['./src/pages/templates.js'],
          subpages: ['./src/pages/customPages.js']
        }
      }
    },
    sourcemap: false
  },
  server: {
    port: 5173,
    strictPort: false
  }
});
