import { defineConfig, devices } from '@playwright/test';
import { BUILD_PORT, DEV_PORT } from './tests/e2e-strict/ports.ts';

// Compares what a visualization shows in development, where StrictMode runs
// state updaters twice, with the production build. Kept apart from the main
// suite because it also starts the development server.
export default defineConfig({
  testDir: 'tests/e2e-strict',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  expect: { timeout: 20_000 },
  // The development server compiles each page on its first visit.
  timeout: 120_000,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${BUILD_PORT}`,
    // With reduced motion the animations start paused, so both servers
    // advance exactly the steps the test asks for.
    reducedMotion: 'reduce',
  },
  projects: [{ name: 'escritorio', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: `npm run preview -- --port ${BUILD_PORT} --strictPort`,
      port: BUILD_PORT,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run dev -- --port ${DEV_PORT} --strictPort`,
      port: DEV_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
  ],
});
