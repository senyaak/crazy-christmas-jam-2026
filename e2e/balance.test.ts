import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('balance:r1s1#gnk6p the numbers in the spec are those of the game', () => {
  const tables = readFileSync('docs/spec/balance/balance.md', 'utf8').split('\nFile: `').slice(1);
  expect(tables.length).toBeGreaterThan(0);
  for (const table of tables) {
    const file = table.slice(0, table.indexOf('`'));
    const code = readFileSync(file, 'utf8').split('\n');
    const rows = [...table.split('\n## ')[0].matchAll(/^\| `(\w+)` \| `(.+?)` \|/gm)];
    expect(rows.length, file).toBeGreaterThan(0);
    for (const [, name, value] of rows) {
      const line = code.find((text) => new RegExp(`^(export )?const ${name}\\b`).test(text)) ?? '';
      expect(line.endsWith(` = ${value};`), `${name} in ${file}: the spec says ${value}, the code says ${line}`).toBe(true);
    }
  }
});
