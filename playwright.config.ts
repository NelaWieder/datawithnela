import { defineConfig, devices } from '@playwright/test';

const port = 4321;
const executablePath = process.env.CHROMIUM_PATH;
// Set SITE_URL to run a spec against a deployed site instead of the local build.
const siteUrl = process.env.SITE_URL;

/**
 * End-to-end checks against the built site (run `npm run build` first).
 * CHROMIUM_PATH can point to an existing Chromium instead of Playwright's own.
 * With SITE_URL, only tests/privacy.spec.ts is meant to run: it never gives
 * consent, so it sends nothing to analytics (docs/release-checklist.md).
 */
export default defineConfig({
  testDir: './tests',
  // tests/*.test.ts are Node unit tests (npm test), not browser tests.
  testMatch: '**/*.spec.ts',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: siteUrl ?? `http://localhost:${String(port)}`,
    trace: 'off',
    // Sections fade in on scroll; reduced motion shows them in their final
    // state, which is what the checks judge. One test turns motion back on.
    reducedMotion: 'reduce',
  },
  // `npm run test:e2e` runs Chromium; `npm run test:browsers` runs the other two.
  // WebKit is the engine of Safari, but not Safari itself: an iPhone still
  // needs a look by hand (docs/release-checklist.md).
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(executablePath ? { launchOptions: { executablePath } } : {}),
      },
    },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  ...(siteUrl
    ? {}
    : {
        webServer: {
          command: `npx astro preview --port ${String(port)}`,
          url: `http://localhost:${String(port)}/en/`,
          reuseExistingServer: !process.env.CI,
        },
      }),
});
