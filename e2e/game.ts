import type { Achievement, Collectable } from '../src/save';
import { test as base, expect, type Page } from '@playwright/test';
import type { SoundButton } from '../src/scenes/SoundButtonsScene';
import type { GameSnapshot, TestHook } from '../src/testing/testHook';

const FRAME = 50;

/** Drives the game in the page: presses go through the real mouse and keyboard, time only through advance(). */
export class Game {
  /** Set when the test breaks something on purpose; any other failure ends the test. */
  expectFailure = false;
  readonly errors: string[] = [];

  constructor(readonly page: Page) {
    page.on('pageerror', (error) => this.errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') this.errors.push(message.text());
    });
  }

  /** Opens the menu, although a game may have been left in the middle. */
  async open(): Promise<void> {
    await this.page.goto('/');
    await this.untilReady();
    await this.leave();
  }

  /** The page anew, and then the menu. */
  async reload(): Promise<void> {
    await this.refresh();
    await this.leave();
  }

  /** What F5 does. */
  async refresh(): Promise<GameSnapshot> {
    await this.page.reload();
    await this.untilReady();
    return this.advance();
  }

  private async leave(): Promise<void> {
    const { scenes } = await this.advance();
    if (scenes.includes('Pause')) await this.click('Quit to the menu');
    // Without a press, which would let the game be heard
    if (scenes.includes('Disclosure')) await this.page.evaluate(() => window.gameTest.openMenu());
  }

  advance(ms = FRAME): Promise<GameSnapshot> {
    return this.page.evaluate((time) => window.gameTest.advance(time), ms);
  }

  async press(key: string): Promise<GameSnapshot> {
    await this.page.keyboard.press(key);
    return this.advance();
  }

  /** Lets the game be heard, as the first key press of a player does. */
  async unlockSound(): Promise<GameSnapshot> {
    await this.page.keyboard.press('a');
    await this.page.evaluate(() => window.gameTest.soundOn());
    return this.advance();
  }

  /** Clicks the middle of a text. */
  async click(label: string): Promise<GameSnapshot> {
    const { x, y } = await this.locate(label);
    await this.page.mouse.click(x, y);
    return this.advance();
  }

  /** Clicks a point of the game that has no words. */
  async clickAt(x: number, y: number): Promise<GameSnapshot> {
    const at = await this.onPage({ x, y });
    await this.page.mouse.click(at.x, at.y);
    return this.advance();
  }

  async clickSoundButton(kind: `${SoundButton['kind']}`): Promise<GameSnapshot> {
    return this.clickInPause(() => this.advance().then((state) => soundButton(state, kind)));
  }

  async clickVolume(step: number): Promise<GameSnapshot> {
    const { x, y } = await this.onPage((await this.advance()).volumeSteps[step - 1]);
    await this.page.mouse.click(x, y);
    return this.advance();
  }

  /** During a game the button is in the pause: opens it, and goes back into the game. */
  private async clickInPause(button: () => Promise<{ x: number; y: number; visible: boolean }>): Promise<GameSnapshot> {
    const inGame = !(await button()).visible;
    if (inGame) await this.press('Escape');
    const { x, y } = await this.onPage(await button());
    await this.page.mouse.click(x, y);
    await this.advance();
    return inGame ? this.press('Escape') : this.advance();
  }

  /** Begins anew, although something is lost. */
  async startOver(): Promise<GameSnapshot> {
    await this.click('New game');
    return this.click('Yes, start over');
  }

  /** Holds Space until the pictures of the story are skipped. */
  async skip(): Promise<GameSnapshot> {
    await this.page.keyboard.down('Space');
    await this.advance(1000);
    await this.page.keyboard.up('Space');
    return this.advance();
  }

  /** Leaves with Escape, through the pause if it is a game. */
  async toMenu(): Promise<GameSnapshot> {
    const state = await this.press('Escape');
    return state.scenes.includes('Pause') ? this.click('Quit to the menu') : state;
  }

  async clickFlag(language: 'en' | 'ru' | 'de'): Promise<GameSnapshot> {
    return this.clickInPause(async () => {
      const flag = (await this.advance()).flags.find((f) => f.language === language);
      if (flag === undefined) throw new Error(`there is no flag for ${language}`);
      return flag;
    });
  }

  /** From the menu through the skipped story to the betting booth. */
  async toBooth(ms = 1000): Promise<GameSnapshot> {
    // It is the first item in every language
    await this.press('Enter');
    await this.advance(2500);
    await this.skip();
    return this.advance(ms);
  }

  /** On to the start of a race with the bet on the given number. */
  async toRace(number = 1): Promise<GameSnapshot> {
    await this.toBooth();
    for (let i = 1; i < number; i++) await this.press('d');
    await this.press('Space');
    return this.press('Space');
  }

  /** Opens the game and goes on in the cellar, as a player does who has been there. */
  async toCellar(ms = 2500): Promise<GameSnapshot> {
    await this.open();
    await this.page.evaluate(() => {
      localStorage.removeItem('elfos-in-wonderland/session');
      localStorage.setItem('elfos-in-wonderland/save', JSON.stringify({ startedAt: 12345, checkpoint: 'cellar' }));
    });
    await this.reload();
    await this.click('Continue');
    return this.advance(ms);
  }

  /** Opens the game and goes on where a player has been, who has won the race if nothing else is said. */
  async continueAt(checkpoint: 'landing' | 'door' | 'river' | 'beach' | 'tea' | 'host' | 'caterpillar' | 'clouds' | 'oak' | 'hollow' | 'burrow' | 'arena' | 'after-oak' | 'cards' | 'the-end', ms = 2500, found: { off?: `${Collectable}`[]; found?: `${Collectable}`[]; achievements?: `${Achievement}`[] } = { found: ['antlers'] }): Promise<GameSnapshot> {
    await this.open();
    await this.page.evaluate(([reached, things]) => {
      localStorage.removeItem('elfos-in-wonderland/session');
      localStorage.setItem('elfos-in-wonderland/save', JSON.stringify({ startedAt: 12345, checkpoint: reached, ...things }));
    }, [checkpoint, found] as const);
    await this.reload();
    await this.click('Continue');
    return this.advance(ms);
  }

  /** On to the pea that has rolled away: all peas are sorted right. */
  async toChase(): Promise<GameSnapshot> {
    await this.toCellar();
    await this.press('Space');
    await this.sortAll();
    return this.advance(4000);
  }

  async sortAll(): Promise<GameSnapshot> {
    for (let i = 0; i < 40; i++) {
      const state = await this.advance(17);
      if (state.cellar === null) throw new Error('this is not the cellar');
      if (state.cellar.phase !== 'sorting') return state;
      await this.page.keyboard.press(state.cellar.pea === 'good' ? 'a' : 'd');
    }
    throw new Error('the peas do not end');
  }

  /** Leads Elfos behind the barrel, where he falls down the pit. */
  async toFall(): Promise<GameSnapshot> {
    await this.toChase();
    await this.page.keyboard.down('d');
    const state = await this.advance(6000);
    await this.page.keyboard.up('d');
    return state;
  }

  async locate(label: string): Promise<{ x: number; y: number }> {
    const state = await this.page.evaluate(() => window.gameTest.state());
    const text = state.texts.find((t) => plain(t.text) === label);
    if (text === undefined) throw new Error(`"${label}" is not on screen: ${state.texts.map((t) => t.text).join(' | ')}`);
    return this.onPage(text);
  }

  /** Where a point of the game is on the page. */
  private async onPage(point: { x: number; y: number }): Promise<{ x: number; y: number }> {
    const { box, size } = await this.page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => ({
      box: canvas.getBoundingClientRect().toJSON() as DOMRect,
      size: { width: canvas.width, height: canvas.height },
    }));
    return { x: box.x + (point.x / size.width) * box.width, y: box.y + (point.y / size.height) * box.height };
  }

  private async untilReady(): Promise<void> {
    // The hook is installed after the page loads; a reported failure ends the wait at once
    await this.page.waitForFunction(() => 'gameTest' in window || document.querySelector('#failure:not([hidden])') !== null);
    await this.page.evaluate(async (failureIsFine) => {
      const hook: TestHook = window.gameTest;
      if (failureIsFine) return hook.ready;
      return Promise.race([
        hook.ready,
        hook.failed().then((text) => {
          throw new Error(text);
        }),
      ]);
    }, this.expectFailure);
  }
}

/** The text of an item without the marks of the selected one. */
const plain = (text: string): string => text.replace(/^> (.*) <$/, '$1');

/** The menu items on screen, from top to bottom. */
export function items(state: GameSnapshot): string[] {
  const labels = ['New game', 'Continue', 'Stages', 'Collection', 'Credits', 'Reset all saves', 'Exit'];
  return state.texts.map((t) => plain(t.text)).filter((text) => labels.includes(text));
}

export function soundButton(state: GameSnapshot, kind: `${SoundButton['kind']}`): SoundButton {
  const button = state.soundButtons.find((b) => b.kind === kind);
  if (button === undefined) throw new Error(`there is no ${kind} button on screen`);
  return button;
}

/** The languages whose flags are shown as chosen. */
export function languages(state: GameSnapshot): string[] {
  return state.flags.filter((flag) => flag.chosen).map((flag) => flag.language);
}

export function hasText(state: GameSnapshot, part: string): boolean {
  return state.texts.some((t) => t.text.includes(part));
}

export const test = base.extend<{ game: Game }>({
  game: async ({ page }, use) => {
    const game = new Game(page);
    await use(game);
    if (!game.expectFailure) expect(game.errors).toEqual([]);
  },
});

export { expect };
