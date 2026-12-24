import { expect, hasText, test } from './game';

test('intro:r1s1#ty63s intro:r1s3#m9e6z Santa tells the story frame by frame, and the booth opens after it', async ({ game }) => {
  await game.open();
  await game.click('New game');
  const first = await game.advance(1500);
  expect(first.story).toEqual({ story: 'intro', frame: 1 });
  expect(hasText(first, 'there lived Santa Claus')).toBe(true);
  expect(first.audible).toContain('intro-1-en');

  expect(first.audible).toContain('intro-music');

  const seen = new Set<number>();
  let state = first;
  for (let i = 0; i < 90 && state.story !== null; i++) {
    seen.add(state.story.frame);
    state = await game.advance(1000);
  }
  expect([...seen]).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(state.scenes).toEqual(['Booth']);
});

test('intro:r1s2#vqw7m the fifth frame is dark', async ({ game, page }) => {
  await game.open();
  await game.click('New game');
  await game.advance(2500);
  for (let i = 0; i < 4; i++) await game.press('Space');
  expect((await game.advance(700)).story).toEqual({ story: 'intro', frame: 5 });
  // Below the buttons and the hint, above the words
  expect(await page.evaluate(() => window.gameTest.brightness(50, 90))).toBeLessThan(1);
});

test('intro:r2s1#cd88k intro:r2s2#q5mxn Space and a click go to the next frame, and only the new line is heard', async ({ game, page }) => {
  await game.open();
  await game.click('New game');
  await game.advance(2500);
  const second = await game.press('Space');
  expect(second.story).toEqual({ story: 'intro', frame: 2 });
  expect(second.audible).toContain('intro-2-en');
  expect(second.audible).not.toContain('intro-1-en');
  await page.mouse.click(700, 300);
  expect((await game.advance()).story).toEqual({ story: 'intro', frame: 3 });
});

test('intro:r2s3#jtqv6 Space, held, skips the story', async ({ game }) => {
  await game.open();
  const state = await game.toBooth();
  expect(state.scenes).toEqual(['Booth']);
  expect(state.audible.filter((key) => key.startsWith('intro-'))).toEqual([]);
});

test('intro:r2s4#dwj6v Escape stops the story and Santa, and lets them go on', async ({ game }) => {
  await game.open();
  await game.click('New game');
  expect((await game.advance(2000)).audible).toContain('intro-1-en');
  const paused = await game.press('Escape');
  expect(paused.scenes).toEqual(['Pause']);
  expect(paused.audible).not.toContain('intro-1-en');
  await game.advance(20_000);
  const back = await game.press('Escape');
  expect(back.story).toEqual({ story: 'intro', frame: 1 });
  expect(back.audible).toContain('intro-1-en');
});

test('intro:r1s4#dgp4b a line of four rows is on screen as a whole', async ({ game }) => {
  await game.continueAt('hollow', 500);
  await game.press('Escape');
  await game.clickFlag('de');
  await game.press('Escape');
  let line;
  for (let i = 0; i < 60 && line === undefined; i++) line = (await game.advance(500)).texts.find(({ text }) => text.startsWith('Der kleine Rudolph'));
  if (line === undefined) throw new Error('Rudolph does not come');
  expect(line.y + line.height / 2).toBeLessThan(360);
  expect(line.height).toBeGreaterThan(66);
});
