import { expect, hasText, test } from './game';

test('races/booth:r1s1#s9wjx races/booth:r1s2#dsx5q the keys choose a number and Space bets on it', async ({ game }) => {
  await game.open();
  const booth = await game.toBooth();
  expect(hasText(booth, 'Which number are you betting on?')).toBe(true);
  expect(booth.bet).toBe(1);
  expect((await game.press('a')).bet).toBe(4);
  expect((await game.press('ArrowRight')).bet).toBe(1);
  const third = await game.press('d').then(() => game.press('d'));
  expect(third.bet).toBe(3);
  expect(hasText(third, 'On number 3!')).toBe(true);
  expect((await game.press('Space')).race).toMatchObject({ own: 2, phase: 'howTo' });
});

test('races/booth:r1s3#g8vs8 a click bets on the number under it', async ({ game }) => {
  await game.open();
  await game.toBooth();
  expect((await game.click('2')).race).toMatchObject({ own: 1 });
});

test('races/booth:r3s1#gbg2h Escape leads to the menu', async ({ game }) => {
  await game.open();
  await game.toBooth();
  expect((await game.press('Escape')).scenes).toEqual(['Pit', 'Menu']);
});

test('races/booth:r2s1#f42md the music of the lobby and the talk of a crowd are heard', async ({ game }) => {
  await game.open();
  const { audible } = await game.toBooth();
  expect(audible).toEqual(expect.arrayContaining(['lobby-music', 'chatter']));
  expect(audible).not.toContain('menu-music');
});
