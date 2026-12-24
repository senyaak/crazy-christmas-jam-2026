import { expect, test } from './game';

test('screens/loading:r1s1#pn6ts screens/loading:r1s2#vkv4r screens/loading:r1s3#c4pky the player sees how far the loading is until the menu opens', async ({ game, page }) => {
  let letGo = (): void => {};
  const held = new Promise<void>((resolve) => {
    letGo = resolve;
  });
  await page.route('**/super-music.mp3', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/');
  await page.waitForFunction(() => 'gameTest' in window);
  const early = await page.waitForFunction(() => {
    const shown = window.gameTest.loading();
    return shown !== null && shown.words !== null && shown.part > 0 ? shown : null;
  });
  const first = await early.jsonValue();
  if (first === null) throw new Error('nothing is shown');
  expect(first.words).toMatch(/^Loading \d{1,2}%$/);
  expect(first.part).toBeLessThan(1);
  // Everything but the track that is held back
  const more = await page.waitForFunction((before) => {
    const shown = window.gameTest.loading();
    return shown !== null && shown.part > Math.max(before, 0.9) ? shown : null;
  }, first.part);
  const last = await more.jsonValue();
  if (last === null) throw new Error('the bar stands still');
  expect(last.part).toBeLessThan(1);
  const { SHOT } = process.env;
  if (SHOT !== undefined) await page.screenshot({ path: SHOT });
  letGo();
  await page.evaluate(() => window.gameTest.ready);
  expect((await game.advance()).scenes).toContain('Disclosure');
});
