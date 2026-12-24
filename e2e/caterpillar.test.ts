import { readFileSync } from 'node:fs';
import type { CaterpillarSnapshot } from '../src/scenes/CaterpillarScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, test } from './game';

function talkOf(state: GameSnapshot): CaterpillarSnapshot {
  if (state.caterpillar === null) throw new Error(`this is not the caterpillar: ${state.scenes.join(', ')}`);
  return state.caterpillar;
}

test('wonderland/caterpillar:r1s1#f4ha9 wonderland/caterpillar:r1s2#bp7gq wonderland/caterpillar:r2s1#b7aym she talks with Elfos, and then fills the picture with smoke', async ({ game }) => {
  expect(talkOf(await game.toActTwo('caterpillar', 1500)).phase).toBe('coming');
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
  expect((await game.advance(3500)).scenes).toEqual(['Clouds']);
});

test('wonderland/caterpillar:r1s3#z8d55 the talk goes on in another language', async ({ game }) => {
  const english = talkOf(await game.toActTwo('caterpillar', 5000));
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
