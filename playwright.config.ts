import { defineConfig } from '@playwright/test';

const url = 'http://localhost:5199';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // All of them load the game from one server: more at once only wait for each other
  workers: 5,
  // The only timeout: a bug guard for a promise that never settles, not a way to wait
  timeout: 30_000,
  use: { baseURL: url, viewport: { width: 1280, height: 720 } },
  webServer: {
    // The test mode compiles in the test hook (src/testing)
    // The lock is bypassed so that tests run while the game is open; the cache of its own keeps the two servers apart
    command: 'npx vite --mode test --port 5199 --strictPort --bypass-lock',
    url,
  },
});
