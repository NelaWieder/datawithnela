import { defineConfig, devices } from '@playwright/test';

const port = 4321;
const executablePath = process.env.CHROMIUM_PATH;

/**
 * End-to-end checks against the built site (run `npm run build` first).
 * CHROMIUM_PATH can point to an existing Chromium instead of Playwright's own.
 */
export default defineConfig({
  testDir: './tests',
  // tests/*.test.ts are Node unit tests (npm test), not browser tests.
  testMatch: '**/*.spec.ts',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${String(port)}`,
    trace: 'off',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx astro preview --port ${String(port)}`,
    url: `http://localhost:${String(port)}/en/`,
    reuseExistingServer: !process.env.CI,
  },
});
