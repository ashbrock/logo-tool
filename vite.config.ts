import { defineConfig } from 'vite';

// Preact JSX through Vite's built-in transform (no extra plugin dependency).
// File names carry a content hash, so a new deploy is never served from a stale browser cache
// (GitHub Pages lets browsers reuse files for 10 minutes). Fonts never change, so they keep their names.
export default defineConfig({
  // Relative asset paths: the same build works on GitHub Pages (/logo-tool/) and as a standalone page.
  base: './',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        entryFileNames: 'app-[hash].js',
        chunkFileNames: 'app-[name]-[hash].js',
        assetFileNames: (a) => (a.names?.some((n) => n.endsWith('.css')) ? 'app-[hash].[ext]' : 'fonts/[name].[ext]'),
      },
    },
  },
});
