import { expect, hasText, items, test } from './game';

test('menu/items:r1s1#xsp3f without a save there is no "Continue"', async ({ game }) => {
  await game.open();
  expect(items(await game.advance())).toEqual(['New game', 'Collection', 'Credits', 'Exit']);
});

test('menu/items:r1s2#w647j with a save there is "Continue"', async ({ game }) => {
  await game.open();
  await game.click('New game');
  await game.reload();
  expect(items(await game.advance())).toEqual(['New game', 'Continue', 'Collection', 'Credits', 'Reset all saves', 'Exit']);
});

test('menu/items:r2s1#yhz5q a click presses the item', async ({ game }) => {
  await game.open();
  expect((await game.click('Credits')).scenes).toContain('Credits');
});

test('menu/items:r2s2#p76dq menu/items:r2s3#xc9g5 the arrows move the selection and go round', async ({ game }) => {
  await game.open();
  expect((await game.advance()).selected).toBe('newGame');
  expect((await game.press('ArrowDown')).selected).toBe('collection');
  expect((await game.press('ArrowDown')).selected).toBe('credits');
  expect((await game.press('ArrowDown')).selected).toBe('exit');
  expect((await game.press('ArrowDown')).selected).toBe('newGame');
  expect((await game.press('ArrowUp')).selected).toBe('exit');
});

test('menu/items:r2s4#zg37j Enter presses the selected item', async ({ game }) => {
  await game.open();
  await game.press('ArrowDown');
  await game.press('ArrowDown');
  expect((await game.press('Enter')).scenes).toContain('Credits');
});

test('menu/items:r3s1#k4zzp menu/items:r3s2#yy9dh "Exit" asks the window to close, and says so when refused', async ({ game, page }) => {
  // The stub is a browser that refuses, and counts how often it was asked
  await page.addInitScript(() => {
    window.close = () => {
      document.documentElement.dataset.closeAsked = 'yes';
    };
  });
  await game.open();
  const state = await game.click('Exit');
  await expect(page.locator('html')).toHaveAttribute('data-close-asked', 'yes');
  expect(hasText(state, 'Close this tab yourself')).toBe(true);
});

test('menu/items:r4s1#xkpy8 "Technical Info" opens the rickroll in a new tab', async ({ game, page, context }) => {
  await context.route('https://www.youtube.com/**', (route) => route.fulfill({ body: 'never gonna give you up' }));
  await game.open();
  const opened = context.waitForEvent('page');
  const state = await game.click('Technical Info');
  const tab = await opened;
  await tab.waitForURL('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  expect(state.scenes).toContain('Menu');
  expect(page.url()).toContain('localhost');
});

test('menu/items:r5s1#x2q7c the mark of GitHub opens the code in a new tab', async ({ game, context }) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'the code' }));
  await game.open();
  const opened = context.waitForEvent('page');
  await game.clickAt(621, 341);
  await (await opened).waitForURL('https://github.com/senyaak/crazy-christmas-jam-2026');
  expect((await game.advance()).scenes).toContain('Menu');
});

test('menu/items:r6s1#ry79w menu/items:r6s2#hrh2k "New game" asks when there is something to lose', async ({ game }) => {
  const saved = async (): Promise<string | null> => game.page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'));
  await game.continueAt('river', 2500, { found: ['shoe'] });
  await game.toMenu();
  const before = await saved();
  expect(hasText(await game.click('New game'), 'will be lost')).toBe(true);
  expect(items(await game.press('Escape'))).toContain('Continue');
  await game.click('New game');
  // "No" is selected first
  expect(items(await game.press('Enter'))).toContain('Continue');
  expect(await saved()).toBe(before);
  await game.startOver();
  expect((await game.advance(2500)).scenes).toEqual(['Story']);
  expect(await saved()).toContain('"found":[]');
});

test('menu/items:r7s1#e3xqw menu/items:r7s2#jd7ey "Reset all saves" asks, and then forgets everything', async ({ game, page }) => {
  await game.continueAt('oak', 2500, { found: ['shoe'], achievements: ['lock-respect'] });
  await game.toMenu();
  const before = items(await game.advance());
  expect(hasText(await game.click('Reset all saves'), 'lost for good')).toBe(true);
  const { SHOT } = process.env;
  if (SHOT !== undefined) await page.screenshot({ path: SHOT });
  // "No" is selected
  await game.press('Enter');
  const menu = await game.advance();
  expect(items(menu)).toEqual(before);
  if (SHOT !== undefined) await page.screenshot({ path: `${SHOT}.menu.png` });
  await game.click('Reset all saves');
  await game.click('Yes, erase everything');
  expect((await game.advance(700)).scenes).toEqual(['Disclosure']);
  await game.press('Enter');
  await game.press('Enter');
  await game.advance(1200);
  expect(items(await game.advance())).toEqual(['New game', 'Collection', 'Credits', 'Exit']);
  await game.reload();
  expect(items(await game.advance())).toEqual(['New game', 'Collection', 'Credits', 'Exit']);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => /save|session/.test(key)))).toEqual([]);
});
