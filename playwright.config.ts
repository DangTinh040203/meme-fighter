import { defineConfig } from '@playwright/test';
const PORT = Number(process.env['E2E_PORT'] ?? 4573);
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 30_000,
  reporter: 'list',
  outputDir: './test-results/artifacts',
  use: { channel: 'chrome', headless: true, baseURL: `http://localhost:${PORT}`, viewport: { width: 1280, height: 800 } },
  webServer: {
    command: `npm run build -w @meme/web && npm run preview -w @meme/web -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
