import { expect, test } from '@playwright/test';
import type {} from '../src/testing/testHook';

test('the game boots into its first scene and runs without failures', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  // The hook is installed after the page loads; a reported failure ends the wait at once
  await page.waitForFunction(() => 'gameTest' in window || document.querySelector('#failure:not([hidden])') !== null);
  expect(errors).toEqual([]);
  await page.evaluate(() => window.gameTest.ready);
  const state = await page.evaluate(() => window.gameTest.advance(1000));

  expect(state.scenes).toEqual(['Boot']);
  expect(errors).toEqual([]);
  await expect(page.locator('#failure')).toBeHidden();
});
