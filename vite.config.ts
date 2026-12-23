import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages liefert das Spiel unter /Totentrumpf/ aus
  base: '/Totentrumpf/',
  test: { include: ['src/**/*.test.ts'] },
});
