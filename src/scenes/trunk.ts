import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { asideOf, RADIUS, ROUND, Side } from '../oak/shaft';
import { GAME_HEIGHT, GAME_WIDTH } from '../view';

// A round trunk without a third dimension: what is on it is as far from the middle of the picture as the sine of its angle, and
// as narrow as the cosine. Elfos stays in the middle, and the trunk turns.

export const MIDDLE = GAME_WIDTH / 2;
/** Columns of the wall are so wide. */
const COLUMN = 2;
/** So much of the picture of the bark, and the same mirrored, go twice round the trunk. */
const BARK = ROUND / 4;
const KEY = { wall: 'oak-wall', [Side.Inside]: 'oak-wall-inside', [Side.Outside]: 'oak-wall-outside' };
/** The wood inside is dark and red, and the light falls on the bark outside from the moon. */
const DYE = { [Side.Inside]: 'rgb(190, 112, 84)', [Side.Outside]: 'rgb(150, 150, 205)' };
/** What sticks out of the wall sticks out so far, to the outside or into the shaft. */
export const STICKS_OUT = 46;

export interface Seen {
  left: number;
  right: number;
  /** 1 in the middle, 0 at the edge, less than that behind the trunk. */
  facing: number;
}

/** Where something is seen that is so wide and sticks out so far, from `x` of Elfos. */
export function seen(side: Side, from: number, x: number, width: number, out = STICKS_OUT): Seen {
  const angle = asideOf(from, x) / RADIUS;
  const half = width / 2 / RADIUS;
  const end = side === Side.Inside ? RADIUS - out : RADIUS + out;
  const corners = [RADIUS, end].flatMap((radius) => [angle - half, angle + half].map((at) => MIDDLE + radius * Math.sin(Phaser.Math.Clamp(at, -2, 2))));
  return { left: Math.min(...corners), right: Math.max(...corners), facing: Math.cos(angle) };
}

/** The wall itself, painted column by column. */
export class Trunk {
  private readonly wall: Phaser.Textures.CanvasTexture;
  readonly picture: Phaser.GameObjects.Image;
  /** What is painted: the same view is not painted twice. */
  private painted = '';
  private readonly columns: { at: number; from: number; width: number }[] = [];

  constructor(scene: Phaser.Scene) {
    for (const side of [Side.Inside, Side.Outside]) dyeBark(scene, side);
    const { textures } = scene;
    if (textures.exists(KEY.wall)) textures.remove(KEY.wall);
    const wall = textures.createCanvas(KEY.wall, Math.ceil(RADIUS) * 2, GAME_HEIGHT);
    if (wall === null) throw new Error('cannot create the wall of the oak');
    this.wall = wall;
    this.picture = scene.add.image(MIDDLE, 0, KEY.wall).setOrigin(0.5, 0);
    const angleAt = (column: number): number => Math.asin(Phaser.Math.Clamp((column - wall.width / 2) / RADIUS, -1, 1));
    for (let at = 0; at < wall.width; at += COLUMN) {
      const from = angleAt(at) * RADIUS;
      this.columns.push({ at, from, width: Math.max(1, angleAt(at + COLUMN) * RADIUS - from) });
    }
  }

  draw(side: Side, x: number, top: number): void {
    const view = `${side} ${x.toFixed(1)} ${Math.round(top)}`;
    if (view === this.painted) return;
    this.painted = view;
    const { context, width, height } = this.wall;
    const bark = this.wall.manager.get(KEY[side]).getSourceImage();
    if (!(bark instanceof HTMLCanvasElement)) throw new Error('the bark is not painted');
    const period = bark.height - GAME_HEIGHT;
    const down = Phaser.Math.Wrap(Math.round(top), 0, period);
    context.imageSmoothingEnabled = false;
    for (const { at, from, width: wide } of this.columns) context.drawImage(bark, Phaser.Math.Wrap(x + from, 0, BARK * 2), down, wide, height, at, 0, COLUMN, height);
    const shade = context.createLinearGradient(0, 0, width, 0);
    const [edge, middle] = side === Side.Inside ? [0.1, 0.4] : [0.82, 0];
    for (const [at, dark] of [[0, edge], [0.12, side === Side.Inside ? 0.2 : 0.45], [0.35, middle], [0.65, middle], [0.88, side === Side.Inside ? 0.2 : 0.5], [1, edge]]) shade.addColorStop(at, `rgba(8, 4, 14, ${dark})`);
    context.fillStyle = shade;
    context.fillRect(0, 0, width, height);
    this.wall.refresh();
  }
}

/** The bark and its mirror picture, and a little more at the right and below, so that no column has to be put together. */
function dyeBark(scene: Phaser.Scene, side: Side): void {
  const { textures } = scene;
  if (textures.exists(KEY[side])) return;
  const source = textures.get(Asset.Trunk).getSourceImage();
  if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) throw new Error('the bark is no picture');
  const { height } = source;
  const canvas = textures.createCanvas(KEY[side], BARK * 2 + 80, height + GAME_HEIGHT);
  if (canvas === null) throw new Error('cannot paint the bark');
  const { context } = canvas;
  const cut = 60;
  for (let y = 0; y < canvas.height; y += height) {
    context.drawImage(source, cut, 0, BARK, height, 0, y, BARK, height);
    context.save();
    context.translate(BARK * 2, y);
    context.scale(-1, 1);
    context.drawImage(source, cut, 0, BARK, height, 0, 0, BARK, height);
    context.restore();
    context.drawImage(source, cut, 0, 80, height, BARK * 2, y, 80, height);
  }
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = DYE[side];
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'source-over';
  canvas.refresh();
}
