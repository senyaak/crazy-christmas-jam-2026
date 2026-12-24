import { expect, type Game, test } from './game';

const WORD = ['e', 'l', 'f', 'o', 's'];

async function cheat(game: Game): Promise<string[]> {
  for (const letter of WORD) await game.press(letter);
  return (await game.advance()).scenes;
}

test('menu/levels:r1s1#mbnx4 menu/levels:r1s2#f7p4p the word leads from the menu to a level, and what was found stays', async ({ game }) => {
  await game.continueAt('door', 2500, { found: ['antlers', 'shoe'] });
  await game.toMenu();
  expect(await cheat(game)).toEqual(['Levels']);
  await game.click('The tea party');
  expect((await game.advance(1500)).scenes).toEqual(['Tea']);
  expect(await game.page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"found":["antlers","shoe"]');
});

test('menu/levels:r1s1#mbnx4 the word works in a game and in the pause', async ({ game }) => {
  await game.continueAt('landing');
  expect(await cheat(game)).toEqual(['Levels']);
  await game.click('The river');
  expect((await game.advance(1500)).scenes).toEqual(['River']);
  await game.press('Escape');
  expect(await cheat(game)).toEqual(['Levels']);
  expect((await game.press('Escape')).scenes).toEqual(['Pit', 'Menu']);
});
