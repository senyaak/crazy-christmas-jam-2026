import { BRANCH } from '../src/clouds/sky';
import { expect, hasText, type Game, languages, test } from './game';

const OPENS: readonly { stage: string; open: (game: Game) => Promise<unknown>; words: string }[] = [
  { stage: 'the booth', open: async (game) => { await game.open(); await game.toBooth(-1); }, words: 'STAGE 1' },
  { stage: 'the cellar', open: (game) => game.toCellar(-1), words: 'STAGE 2' },
  { stage: 'the river', open: (game) => game.continueAt('river', -1), words: 'STAGE 3' },
  { stage: 'the tea party', open: (game) => game.continueAt('tea', -1), words: 'STAGE 4' },
  { stage: 'the climb', open: (game) => game.continueAt('clouds', -1), words: 'STAGE 5' },
  { stage: 'the cards', open: (game) => game.continueAt('cards', -1), words: 'STAGE 7' },
];

for (const { stage, open, words } of OPENS) {
  test(`screens/stages:r1s1#r63tb ${stage} announces itself`, async ({ game }) => {
    await open(game);
    let state = await game.advance();
    for (let i = 0; i < 80 && !hasText(state, 'STAGE'); i++) state = await game.advance();
    expect(hasText(state, words)).toBe(true);
    expect(hasText(state, 'ACT')).toBe(false);
    expect(hasText(await game.advance(3000), 'STAGE')).toBe(false);
  });
}

test('screens/stages:r1s3#s5xp2 the oak announces itself on its branch', async ({ game }) => {
  let state = await game.continueAt('oak', -1);
  for (let i = 0; i < 80 && !hasText(state, 'STAGE'); i++) state = await game.advance();
  expect(hasText(state, 'STAGE 6')).toBe(true);
});

test('menu/stages:r2s4#shj9e the stage of the oak begins on its branch', async ({ game }) => {
  await game.continueAt('hollow');
  await game.press('Escape');
  await game.advance(1500);
  await game.open();
  await game.click('Stages');
  await game.click('6. The oak');
  expect((await game.advance(6000)).clouds).toMatchObject({ phase: 'climbing', y: BRANCH.y });
});

for (const { place, checkpoint, ms } of [{ place: 'the bottom of the pit', checkpoint: 'landing', ms: 3000 }, { place: 'the beach', checkpoint: 'beach', ms: 3000 }, { place: 'the fight', checkpoint: 'host', ms: 9500 }, { place: 'the caterpillar', checkpoint: 'caterpillar', ms: 4000 }] as const) {
  test(`screens/stages:r1s2#wc8tv ${place} is no stage of its own`, async ({ game }) => {
    let state = await game.continueAt(checkpoint, -1);
    for (let gone = 0; gone < ms; gone += 250) {
      expect(hasText(state, 'STAGE')).toBe(false);
      state = await game.advance(250);
    }
  });
}

test('screens/pause:r1s1#t4crr screens/pause:r2s1#q4jqy Escape stops a game, and lets it go on', async ({ game, page }) => {
  await game.continueAt('landing');
  await game.advance(2000);
  await page.keyboard.down('d');
  const before = (await game.advance(500)).landing;
  expect((await game.press('Escape')).scenes).toEqual(['Pause']);
  await page.keyboard.up('d');
  await game.advance(2000);
  await game.press('Escape');
  const after = (await game.advance(500)).landing;
  if (before === null || after === null) throw new Error('this is not the landing');
  // A key let go during the pause counts as let go
  expect(after.x - before.x).toBeLessThan(15);

  await game.press('Escape');
  expect((await game.click('Back to the game')).scenes).toEqual(['Landing']);
});

test('screens/pause:r1s2#a2kwx screens/pause:r1s3#f7yys the pause button opens it, and the sound and the flags are in it', async ({ game, page }) => {
  const playing = await game.continueAt('door');
  expect([...playing.soundButtons, ...playing.flags].some((button) => button.visible)).toBe(false);
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.click(canvas.x + (canvas.width * 20) / 640, canvas.y + (canvas.height * 222) / 360);
  const paused = await game.advance();
  expect(paused.scenes).toEqual(['Pause']);
  expect([...paused.soundButtons, ...paused.flags].every((button) => button.visible)).toBe(true);
  expect(languages(await game.clickFlag('ru'))).toEqual(['ru']);
  expect(hasText(await game.advance(), 'Выйти в меню')).toBe(true);
});

test('screens/pause:r2s2#p6brq the pause leads to the menu', async ({ game }) => {
  await game.continueAt('river');
  await game.press('Escape');
  expect((await game.click('Quit to the menu')).scenes).toEqual(['Pit', 'Menu']);
  expect((await game.advance(3000)).scenes).toEqual(['Pit', 'Menu']);
});
