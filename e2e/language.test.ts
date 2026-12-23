import { expect, hasText, languages, test } from './game';

test('language:r1s1#vkd2r language:r2s1#w944m a flag chooses its language, and Santa tells the line anew', async ({ game }) => {
  await game.open();
  expect(languages(await game.advance())).toEqual(['en']);
  await game.click('New game');
  await game.advance(2500);

  const russian = await game.clickFlag('ru');
  expect(russian.story).toEqual({ story: 'intro', frame: 1 });
  expect(languages(russian)).toEqual(['ru']);
  expect(hasText(russian, 'Давным-давно')).toBe(true);
  expect(russian.audible).toContain('intro-1-ru');
  expect(russian.audible).not.toContain('intro-1-en');

  const german = await game.clickFlag('de');
  expect(hasText(german, 'Es war einmal')).toBe(true);
  expect(german.audible).toContain('intro-1-de');
  expect(languages(await game.clickFlag('en'))).toEqual(['en']);
});

test('language:r1s2#n9xge the booth and the race speak the language', async ({ game }) => {
  await game.open();
  await game.clickFlag('ru');
  expect(hasText(await game.toBooth(), 'На какой номер ставите?')).toBe(true);
  expect(hasText(await game.press('Space'), 'Пробел: старт')).toBe(true);
});

test('language:r3s1#g2x3c the choice is remembered', async ({ game }) => {
  await game.open();
  await game.clickFlag('ru');
  await game.reload();
  expect(languages(await game.advance())).toEqual(['ru']);
});

test.describe('in a German browser', () => {
  test.use({ locale: 'de-DE' });
  test('language:r3s2#nwa49 the first visit is in the language of the browser', async ({ game }) => {
    await game.open();
    expect(languages(await game.advance())).toEqual(['de']);
  });
});
