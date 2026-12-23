import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  cacheDir: `node_modules/.vite-${mode}`,
  // itch.io serves the game from a subfolder, so asset URLs must be relative
  base: './',
  // A test must not depend on the connection for live reloading
  server: mode === 'test' ? { hmr: false } : {},
  // Phaser alone is over the default warning limit
  build: { chunkSizeWarningLimit: 2000 },
}));
