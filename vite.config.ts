import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Pictures, sounds and fonts are in a private repository of their own, the submodule `assets`. */
const ASSETS = 'assets/public';
if (!existsSync(`${ASSETS}/gen`)) throw new Error('The assets are missing: run "npm run assets"');

export default defineConfig(({ mode }) => ({
  cacheDir: `node_modules/.vite-${mode}`,
  publicDir: ASSETS,
  // itch.io serves the game from a subfolder, so asset URLs must be relative
  base: './',
  // A test must not depend on the connection for live reloading
  server: mode === 'test' ? { hmr: false } : {},
  // Phaser alone is over the default warning limit
  build: { chunkSizeWarningLimit: 2000 },
}));
