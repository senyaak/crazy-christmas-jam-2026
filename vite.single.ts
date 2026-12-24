import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import type { Plugin } from 'vite';

const TYPES: Readonly<Record<string, string>> = { '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json', '.ttf': 'font/ttf' };
const PAGE = 'index.html';
const FILE = 'elfos-in-wonderland.html';

/** Puts the whole game, with its pictures and sounds, into one page, which opens in a browser without a server. */
export function singlePage(assets: string): Plugin {
  return {
    name: 'single-page',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const page = bundle[PAGE];
      const scripts = Object.values(bundle).filter((part) => part.type === 'chunk');
      if (page === undefined || page.type !== 'asset' || scripts.length !== 1) throw new Error('A single page is made of one page and one script');
      const [script] = scripts;
      const files: Record<string, string> = {};
      for (const entry of readdirSync(assets, { recursive: true, withFileTypes: true })) {
        const path = join(entry.parentPath, entry.name);
        const type = TYPES[extname(entry.name)];
        if (entry.isFile() && type !== undefined) files[relative(assets, path).replaceAll('\\', '/')] = `data:${type};base64,${readFileSync(path, 'base64')}`;
      }
      const code = script.code.replaceAll('</script', '<\\/script');
      const licence = readFileSync(join(assets, 'fonts/OFL.txt'), 'utf8').replaceAll('--', '- -');
      const html = String(page.source)
        .replace(/\s*<script type="module"[^>]*><\/script>/, '')
        .replace('</body>', () => `<script>window.embeddedFiles = ${JSON.stringify(files)};</script>\n<script type="module">${code}</script>\n<!-- The font Press Start 2P:\n${licence}-->\n</body>`);
      for (const name of Object.keys(bundle)) delete bundle[name];
      this.emitFile({ type: 'asset', fileName: FILE, source: html });
    },
  };
}
