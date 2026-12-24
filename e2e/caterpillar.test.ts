import { readFileSync } from 'node:fs';
import type { CaterpillarSnapshot } from '../src/scenes/CaterpillarScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, hasText, test } from './game';

function talkOf(state: GameSnapshot): CaterpillarSnapshot {
  if (state.caterpillar === null) throw new Error(`this is not the caterpillar: ${state.scenes.join(', ')}`);
  return state.caterpillar;
}

test('wonderland/caterpillar:r1s1#f4ha9 wonderland/caterpillar:r1s2#bp7gq wonderland/caterpillar:r3s1#b7aym she talks with Elfos, and then fills the picture with smoke', async ({ game }) => {
  expect(talkOf(await game.continueAt('caterpillar', 1500)).phase).toBe('coming');
  const first = talkOf(await game.advance(3000));
  expect(first).toMatchObject({ phase: 'talking', passage: 'Start' });
  expect(first.choices.length).toBeGreaterThan(1);
  await game.press('Enter');
  expect(talkOf(await game.press('Enter')).passage).not.toBe('Start');
  // Whatever she says, it comes to an end when one does not always say the same
  let state = await game.advance();
  for (let i = 0; i < 60 && talkOf(state).phase === 'talking'; i++) {
    if (i % 3 === 0) await game.press('ArrowDown');
    state = await game.press('Enter');
  }
  expect(talkOf(state).phase).toBe('leaving');
  expect((await game.advance(9000)).scenes).toEqual(['Clouds']);
});

/** Elfos is Batman: she has asked, and the last press ends what she says to it. */
async function saysBatman(game: Game): Promise<CaterpillarSnapshot> {
  await game.press('ArrowDown');
  await game.press('Enter');
  return talkOf(await game.press('Enter'));
}

test('wonderland/caterpillar:r2s1#j54jz menu/collection:r1s3#c45my save:r1s2#xwr8q DR-47 is sent to attack her, and respects him no more', async ({ game }) => {
  await game.continueAt('caterpillar', 5000, { found: ['antlers', 'dr47'] });
  expect(await saysBatman(game)).toMatchObject({ passage: 'Batman', choices: ['DR-47, attack!', 'Sigh...'] });
  await game.press('Enter');
  const state = await game.advance(1500);
  expect(talkOf(state).passage).toBe('attack');
  expect(hasText(state, 'meatbag status restored')).toBe(true);
  expect(hasText(state, "Achievement: The lock's respect")).toBe(true);
  await game.press('Escape');
  await game.click('Collection');
  expect(hasText(await game.click('Achievements'), 'Earned, and lost.')).toBe(true);
  await game.toMenu();
  await game.startOver();
  await game.reload();
  await game.advance();
  await game.click('Collection');
  expect(hasText(await game.click('Achievements'), "The lock's respect")).toBe(true);
});

test('wonderland/caterpillar:r2s2#bq2hh the second time there is no note', async ({ game }) => {
  await game.continueAt('caterpillar', 5000, { found: ['antlers', 'dr47'], achievements: ['lock-respect'] });
  await saysBatman(game);
  await game.press('Enter');
  const state = await game.advance(1500);
  expect(hasText(state, 'meatbag status restored')).toBe(true);
  expect(hasText(state, 'Achievement:')).toBe(false);
});

test('wonderland/caterpillar:r2s3#sxw3j menu/collection:r1s3#c45my without DR-47 nobody attacks', async ({ game }) => {
  await game.continueAt('caterpillar', 5000);
  expect((await saysBatman(game)).choices).toEqual(['Sigh...']);
  expect(talkOf(await game.press('Enter')).passage).toBe('intro_done');
  await game.press('Escape');
  await game.click('Collection');
  expect(hasText(await game.click('Achievements'), 'respect')).toBe(false);
});

test('wonderland/caterpillar:r1s3#z8d55 the talk goes on in another language', async ({ game }) => {
  const english = talkOf(await game.continueAt('caterpillar', 5000));
  const german = talkOf(await game.clickFlag('de'));
  expect(german.passage).toBe(english.passage);
  expect(german.choices).toHaveLength(english.choices.length);
  expect(german.choices).not.toEqual(english.choices);
});

test('wonderland/caterpillar:r1s3#z8d55 the cards of all languages are the same', () => {
  const cards = (language: string): string[] => [...readFileSync(`src/text/dialogue/caterpillar.${language}.html`, 'utf8').matchAll(/<tw-passagedata[^>]* name="([^"]*)"/g)].map((match) => match[1]).sort();
  expect(cards('ru')).toEqual(cards('en'));
  expect(cards('de')).toEqual(cards('en'));
});

/** He says that he is Elfos twice, and goes the straight way to the last card. */
async function toLastCard(game: Game): Promise<void> {
  let state = await game.advance();
  for (let i = 0; i < 20 && talkOf(state).passage !== 'finish'; i++) state = await game.press('Enter');
  // The words are written out, and then he goes on
  await game.press('Enter');
  if (talkOf(await game.advance()).phase === 'talking') await game.press('Enter');
}

test('wonderland/caterpillar:r3s2#nb5en the last card is heard to its end', async ({ game }) => {
  await game.continueAt('caterpillar', 5000);
  await toLastCard(game);
  // The words of Elfos and the card take almost seven seconds
  const state = await game.advance(5000);
  expect(state.scenes).toEqual(['Caterpillar']);
  expect(talkOf(state).phase).toBe('leaving');
  expect((await game.advance(4000)).scenes).toEqual(['Clouds']);
});

test('wonderland/caterpillar:r3s2#nb5en nobody waits for voices that are off', async ({ game }) => {
  await game.continueAt('caterpillar', 5000);
  await game.press('Escape');
  await game.clickSoundButton('voices');
  await game.press('Escape');
  await toLastCard(game);
  expect((await game.advance(3000)).scenes).toEqual(['Clouds']);
});

test('wonderland/caterpillar:r2s4#dmst2 with DR-47 beside him Elfos can only sigh, too', async ({ game }) => {
  await game.continueAt('caterpillar', 5000, { found: ['antlers', 'dr47'] });
  await saysBatman(game);
  await game.press('ArrowDown');
  await game.press('Enter');
  expect(talkOf(await game.press('Enter')).passage).toBe('intro_done');
  await game.press('Escape');
  await game.click('Collection');
  expect(hasText(await game.click('Achievements'), 'respect')).toBe(false);
});
