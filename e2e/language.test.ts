import { expect, hasText, languages, test } from './game';

test('language:r1s1#vkd2r language:r2s1#w944m language:r2s2#wfw6h a flag chooses its language; Santa ends his line in the old one', async ({ game }) => {
  await game.open();
  expect(languages(await game.advance())).toEqual(['en']);
  await game.click('New game');
  await game.advance(2500);

  const russian = await game.clickFlag('ru');
  expect(russian.story).toEqual({ story: 'intro', frame: 1 });
  expect(languages(russian)).toEqual(['ru']);
  expect(hasText(russian, 'Давным-давно')).toBe(true);
  expect(russian.audible).toContain('intro-1-en');
  expect(russian.audible).not.toContain('intro-1-ru');

  await game.page.evaluate(() => window.gameTest.voices());
  const next = await game.press('Space');
  expect(next.audible).toContain('intro-2-ru');
  expect(next.audible).not.toContain('intro-1-en');
  expect(languages(await game.clickFlag('de'))).toEqual(['de']);
});

test('language:r1s3#ss357 the menu, the stages and the credits change with the flag', async ({ game }) => {
  await game.continueAt('landing');
  await game.toMenu();
  const menu = await game.clickFlag('ru');
  for (const words of ['Новая игра', 'Продолжить', 'Стейджи', 'Титры', 'Выход', 'Тех. информация']) expect(hasText(menu, words)).toBe(true);
  expect(hasText(menu, 'Credits')).toBe(false);
  await game.click('Титры');
  expect(hasText(await game.advance(8000), 'Эту игру сделал ИИ')).toBe(true);
  expect(hasText(await game.clickFlag('de'), 'Dieses Spiel hat eine KI gemacht')).toBe(true);
  await game.press('Escape');
  await game.click('Stages');
  expect(hasText(await game.advance(), '3. Der Fluss')).toBe(true);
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
