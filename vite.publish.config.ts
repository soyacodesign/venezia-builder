import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    conditions: ['node'],
  },
  build: {
    ssr: 'scripts/publish/entry.ts',
    outDir: '.publish',
    emptyOutDir: true,
    minify: false,
    rollupOptions: {
      output: {
        format: 'es',
      },
    },
  },
});
