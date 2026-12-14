import { defineConfig } from 'vite';

// Vite sozlamasi
export default defineConfig({
  // GitHub Pages pastki papkada ochiladi, shuning uchun nisbiy yo'l
  base: './',
  build: {
    outDir: 'dist',
    // Phaser katta kutubxona, ogohlantirish chegarasini oshiramiz
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'node',
    // Testlar hali yo'q paytda ham `npm test` o'tsin
    passWithNoTests: true,
  },
});
