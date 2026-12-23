import { expect, test } from './game';

test('elfos:r2s1#aq76e the picture is 640 by 360 and not smoothed', async ({ game, page }) => {
  await game.open();
  const canvas = await page.locator('canvas').evaluate((element: HTMLCanvasElement) => ({
    width: element.width,
    height: element.height,
    rendering: getComputedStyle(element).imageRendering,
  }));
  expect(canvas).toEqual({ width: 640, height: 360, rendering: 'pixelated' });
});

test('elfos:r3s1#fhy96 Elfos walks in four directions', async ({ game, page }) => {
  await game.open();
  const frames = await page.evaluate(() => window.gameTest.walkFrames());
  for (const [walk, count] of Object.entries(frames)) expect(count, walk).toBeGreaterThanOrEqual(2);
});
