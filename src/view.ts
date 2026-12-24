import type * as Phaser from 'phaser';

/** The one pixel grid of the game; the browser enlarges it without smoothing. */
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;

/** Where the keys are named in the pictures of a story: at the top right, as high as the pause button. */
export const CORNER_HINT = { x: GAME_WIDTH - 8, y: 12 };

export const FONT = 'PressStart';

export enum Colour {
  Text = '#f4f1de',
  Muted = '#8d8fb8',
  Selected = '#ffd23f',
  Night = '#0b1026',
  Good = '#5be07a',
  Bad = '#ff5a5a',
}

/** Press Start 2P is drawn on an 8 px grid: only multiples of 8 stay sharp. */
export enum FontSize {
  Small = 8,
  Normal = 16,
  Large = 24,
  Title = 32,
  Huge = 64,
}

/** The edge around the words of DR-47. */
export const NEON = 0x37e6ff;

export function textStyle(size: FontSize, color: Colour): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT, fontSize: size, color };
}
