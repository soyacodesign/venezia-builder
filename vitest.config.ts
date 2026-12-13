import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';

export default defineConfig({
  plugins: [
    ...svelte().filter((p) => p.name !== 'vite-plugin-svelte:setup-optimizer'),
    svelteTesting(),
  ],
  optimizeDeps: {
    noDiscovery: true,
    include: [],
  },
  resolve: {
    conditions: ['browser'],
  },
  test: {
    environment: 'node',
    css: true,
    deps: {
      optimizer: {
        ssr: {
          enabled: false,
        },
        client: {
          enabled: false,
        },
      },
    },
    include: [
      'core/**/*.test.ts',
      'adapters/**/*.test.ts',
      'svelte/**/*.test.ts',
      'scripts/**/*.test.ts',
    ],
    coverage: {
      provider: 'v8',
      reportsDirectory: 'coverage',
      include: ['core/**/*.ts', 'adapters/**/*.ts', 'svelte/**/*.ts'],
      exclude: ['**/*.test.ts', '**/types/**'],
      thresholds: {
        statements: 80,
        branches: 68,
        functions: 84,
        lines: 82,
      },
    },
  },
});
