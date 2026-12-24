import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../view';

const KEY = 'edges';
const CELL = 4;
/** From the edge of the picture it reaches so far to the middle. */
const REACHES = 88;
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const RED = 0xff1428;
const MIST = 0x5f9cff;
/** Below this part of the time nothing is seen yet; then it beats faster and faster. */
const WARNS = { from: 0.35, slow: 3.5, fast: 15 };
const HIDES = { alpha: 0.6, fades: 5 };

/** White at the edges, and nothing in the middle: it takes any colour. */
function edgesTexture(scene: Phaser.Scene): string {
  if (scene.textures.exists(KEY)) return KEY;
  const canvas = scene.textures.createCanvas(KEY, GAME_WIDTH, GAME_HEIGHT);
  if (canvas === null) throw new Error('cannot paint the edges');
  for (let y = 0; y < GAME_HEIGHT; y += CELL) {
    for (let x = 0; x < GAME_WIDTH; x += CELL) {
      const away = Math.min(x, y, GAME_WIDTH - CELL - x, GAME_HEIGHT - CELL - y);
      const part = Math.max(0, 1 - away / REACHES) ** 1.6;
      const early = (DITHER[((y / CELL) % 4) * 4 + ((x / CELL) % 4)] + 0.5) / 16;
      const step = Math.min(6, Math.floor(part * 6 + early));
      canvas.context.fillStyle = `rgba(255, 255, 255, ${step / 6})`;
      canvas.context.fillRect(x, y, CELL, CELL);
    }
  }
  canvas.refresh();
  return KEY;
}

/** The edges of the picture beat red before the owl strikes, and are a blue mist while she cannot see him. */
export class Edges {
  private readonly red: Phaser.GameObjects.Image;
  private readonly mist: Phaser.GameObjects.Image;
  private beat = 0;

  constructor(scene: Phaser.Scene, depth: number) {
    const edge = (colour: number): Phaser.GameObjects.Image => scene.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, edgesTexture(scene)).setScrollFactor(0).setDepth(depth).setTint(colour).setAlpha(0);
    this.red = edge(RED);
    this.mist = edge(MIST);
  }

  get shown(): { red: number; mist: number } {
    return { red: this.red.alpha, mist: this.mist.alpha };
  }

  /** `danger` goes from 0 to 1, when she strikes. */
  draw(seconds: number, danger: number, isHidden: boolean): void {
    const part = isHidden ? 0 : Phaser.Math.Clamp((danger - WARNS.from) / (1 - WARNS.from), 0, 1);
    this.beat = part === 0 ? 0 : this.beat + seconds * (WARNS.slow + (WARNS.fast - WARNS.slow) * part);
    this.red.setAlpha(part * (0.65 + 0.35 * Math.sin(this.beat)));
    const { alpha } = this.mist;
    this.mist.setAlpha(alpha + ((isHidden ? HIDES.alpha : 0) - alpha) * Math.min(1, seconds * HIDES.fades));
  }
}
