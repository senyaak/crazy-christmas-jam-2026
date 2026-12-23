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

  async open(): Promise<void> {
    await this.page.goto('/');
    await this.untilReady();
  }

  async reload(): Promise<void> {
    await this.page.reload();
    await this.untilReady();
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

  async clickSoundButton(kind: `${SoundButton['kind']}`): Promise<GameSnapshot> {
    const { x, y } = await this.onPage(soundButton(await this.advance(), kind));
    await this.page.mouse.click(x, y);
    return this.advance();
  }

  async clickFlag(language: 'en' | 'ru' | 'de'): Promise<GameSnapshot> {
    const flag = (await this.advance()).flags.find((f) => f.language === language);
    if (flag === undefined) throw new Error(`there is no flag for ${language}`);
    const { x, y } = await this.onPage(flag);
    await this.page.mouse.click(x, y);
    return this.advance();
  }

  /** From the menu through the skipped story to the betting booth. */
  async toBooth(): Promise<GameSnapshot> {
    await this.click('New game');
    await this.advance(2500);
    await this.press('Escape');
    return this.advance(1000);
  }

  /** On to the start of a race with the bet on the given number. */
  async toRace(number = 1): Promise<GameSnapshot> {
    await this.toBooth();
    for (let i = 1; i < number; i++) await this.press('d');
    await this.press('Space');
    return this.press('Space');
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
  const labels = ['New game', 'Continue', 'Credits', 'Exit'];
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
