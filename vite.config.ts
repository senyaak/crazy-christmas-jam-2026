import { defineConfig } from 'vite';

export default defineConfig({
  // itch.io serves the game from a subfolder, so asset URLs must be relative
  base: './',
  // Phaser alone is over the default warning limit
  build: { chunkSizeWarningLimit: 2000 },
});
