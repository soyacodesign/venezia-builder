import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'examples/sveltekit-demo/e2e',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  webServer: {
    command:
      'node scripts/demo.mjs build && node scripts/demo.mjs preview --port 4173 --strictPort',
    port: 4173,
    reuseExistingServer: false,
    timeout: 180000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
