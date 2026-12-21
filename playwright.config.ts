import { defineConfig, devices } from '@playwright/test';

/*
 * Browser journeys against the production build. `npm run build` first; the preview server is started on
 * 127.0.0.1:46321 if it is not already running there. WebKit is not run: it cannot start on the Linux
 * development host this suite was written on.
 */
// PORTFOLIO_PORT lets parallel checkouts each test their own preview server.
const port = Number(process.env.PORTFOLIO_PORT ?? 46321);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
});
