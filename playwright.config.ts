import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  timeout: 20_000,
  use: { baseURL: 'http://localhost:4321' },
  // Tests run against the built site: `npm run build` first.
  webServer: { command: 'npm run preview -- --port 4321 --ignore-lock', url: 'http://localhost:4321', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'tablet', use: { viewport: { width: 720, height: 800 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
});
