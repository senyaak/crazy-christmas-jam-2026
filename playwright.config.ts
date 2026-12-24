import { defineConfig } from '@playwright/test';

/** Another one lets two working copies be tested at once. */
const port = process.env.TEST_PORT ?? '5199';
const url = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // The PC is in use while they run: more browsers take the whole processor
  workers: 2,
  // The only timeout: a bug guard for a promise that never settles, not a way to wait
  timeout: 30_000,
  use: { baseURL: url, viewport: { width: 1280, height: 720 } },
  webServer: {
    // The test mode compiles in the test hook (src/testing)
    // The lock is bypassed so that tests run while the game is open; the cache of its own keeps the two servers apart
    command: `npx vite --mode test --port ${port} --strictPort --bypass-lock`,
    url,
  },
});
