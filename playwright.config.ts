import { defineConfig } from '@playwright/test';

const url = 'http://localhost:5199';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // The only timeout: a bug guard for a promise that never settles, not a way to wait
  timeout: 30_000,
  use: { baseURL: url, viewport: { width: 1280, height: 720 } },
  webServer: {
    // The test mode compiles in the test hook (src/testing)
    command: 'npx vite --mode test --port 5199 --strictPort',
    url,
  },
});
