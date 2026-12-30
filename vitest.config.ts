import { defineConfig } from 'vitest/config';
// Máy tự đấu hàng nghìn trận: chạy thẳng bằng Node nhanh gấp đôi so với đi qua vite, mà các file này không cần gì của vite.
const CPU = ['test/ai.test.ts', 'test/ai[AEW]*.test.ts', 'test/arenaBalance*.test.ts', 'test/balance*.test.ts'];
export default defineConfig({
  test: {
    projects: [
      'packages/*',
      { test: { name: '@meme/web', root: './apps/web', exclude: CPU } },
      { test: { name: 'cpu', root: './apps/web', include: CPU, experimental: { viteModuleRunner: false } } },
      { test: { name: 'tools', include: ['tools/**/*.test.ts'] } },
    ],
  },
});
