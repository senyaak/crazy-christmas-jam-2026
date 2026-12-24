import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, test } from './game';

const KEYS = ['Escape', 'Escape', 'Enter', 'Enter', 'Space', 'Space', 'ArrowDown', 'ArrowUp', 'd', 'a', '1', '0'];
const PRESSES = 40;

/** The pit is a picture behind a screen. */
function screens(state: GameSnapshot): string[] {
  return state.scenes.filter((scene) => scene !== 'Pit');
}

/** The same numbers in every run. */
function numbers(seed: number): (below: number) => number {
  let last = seed;
  return (below) => {
    last = (last * 48271) % 2147483647;
    return last % below;
  };
}

/** Escape closes the pause that it has opened. */
async function leave(game: Game): Promise<void> {
  if (screens(await game.advance())[0] === 'Pause') await game.click('Quit to the menu');
  else await game.press('Escape');
}

for (const checkpoint of ['landing', 'door', 'river'] as const) {
  for (const seed of [11, 47, 1951]) {
    test(`screens:r1s1#k22gz any keys in any order leave one screen, from ${checkpoint}, ${seed}`, async ({ game }) => {
      await game.continueAt(checkpoint);
      const next = numbers(seed);
      const seen = new Set<string>();
      for (let i = 0; i < PRESSES; i++) {
        const key = KEYS[next(KEYS.length)];
        await game.page.keyboard.press(key);
        const open = screens(await game.advance([17, 50, 200, 600][next(4)]));
        expect(open, `after press ${i}, ${key}`).toHaveLength(1);
        seen.add(open[0]);
      }
      expect(seen.size).toBeGreaterThan(1);
      // Wherever that has led, there is a way back
      for (let i = 0; i < 9 && screens(await game.advance(2500))[0] !== 'Menu'; i++) await leave(game);
      expect(screens(await game.advance())).toEqual(['Menu']);
    });
  }
}

test('screens:r2s1#a3m34 Escape does nothing while Elfos falls into a stage', async ({ game }) => {
  await game.continueAt('landing');
  await game.toMenu();
  await game.click('Stages');
  await game.click('3. The river');
  await game.advance(300);
  expect((await game.press('Escape')).scenes).toEqual(['Pit', 'Stages']);
  expect((await game.advance(3000)).scenes).toEqual(['Landing']);
});

test('screens:r3s1#ty5er Escape pauses the story while it is still fading in', async ({ game }) => {
  await game.open();
  await game.click('New game');
  let state = await game.advance();
  for (let i = 0; i < 40 && screens(state)[0] !== 'Story'; i++) state = await game.advance();
  await game.press('Escape');
  expect((await game.advance(1000)).scenes).toEqual(['Pause']);
});

test('screens/screens:r4s1#bcvp5 the right button does nothing', async ({ game, page }) => {
  await game.open();
  const menu = await game.advance(1000);
  await page.evaluate(() => {
    window.addEventListener('contextmenu', (event) => {
      document.title = event.defaultPrevented ? 'no menu' : 'a menu';
    });
  });
  const { x, y } = await game.locate('Collection');
  await page.mouse.click(x, y, { button: 'right' });
  expect((await game.advance(2500)).scenes).toEqual(menu.scenes);
  expect(await page.title()).toBe('no menu');
});
