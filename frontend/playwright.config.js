import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: 'http://localhost:15174',
    headless: true,
    viewport: { width: 1366, height: 900 },
    channel:
      process.env.PLAYWRIGHT_CHANNEL ||
      (process.platform === 'win32' ? 'msedge' : undefined),
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node e2e/start-backend.cjs',
      url: 'http://127.0.0.1:18080/actuator/health',
      reuseExistingServer: !process.env.CI,
      timeout: 180000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 15174 --strictPort',
      url: 'http://localhost:15174',
      reuseExistingServer: !process.env.CI,
      env: { API_PROXY_TARGET: 'http://127.0.0.1:18080' },
      timeout: 60000,
    },
  ],
});
