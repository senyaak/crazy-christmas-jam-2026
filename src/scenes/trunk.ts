import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { asideOf, RADIUS, ROUND, Side } from '../oak/shaft';
import { GAME_HEIGHT, GAME_WIDTH } from '../view';

// A round trunk without a third dimension. Outside it is seen from far away: what is on it is as far from the middle of the picture
// as the sine of its angle, and as narrow as the cosine. Inside he is seen from beyond the shaft, through the wall in front: the wall bends towards us at both
// sides, so that everything there is nearer and higher, but turned sideways, and so narrower. Elfos stays in the middle, and the trunk turns.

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

/** Inside, the eye is so many radii behind the middle of the trunk (at 1 nothing gets narrower at the sides; the further away, the flatter are the floors and the narrower the things; from 4 on the wall no longer fills the picture), and so high in the picture: below most floors, so that they bend up a little at both sides, like a bowl. */
const EYE = { back: 3, y: 300 };
/** Further round the wall is out of the picture, or behind the eye. */
const SIDEWAYS = 1.5;

export interface Seen {
  left: number;
  right: number;
  /** 1 in the middle; outside 0 at the edge, less than that behind the trunk; inside 0 for all that is not in the picture. */
  facing: number;
  /** How much bigger it is than in the middle. */
  scale: number;
  /** How much narrower than high it is, since it is seen from the side: 1 in the middle. */
  squeeze: number;
}

function scaleAt(side: Side, angle: number, radius = RADIUS): number {
  return side === Side.Inside ? (1 + EYE.back) / ((radius / RADIUS) * Math.cos(angle) + EYE.back) : 1;
}

/** How wide something flat on the wall is seen there, by how high. */
function squeezeAt(side: Side, angle: number): number {
  return side === Side.Inside ? Math.max(0, (1 + EYE.back * Math.cos(angle)) / (Math.cos(angle) + EYE.back)) : Math.max(0, Math.cos(angle));
}

/** Where something is seen that is so wide and sticks out so far, from `x` of Elfos. */
export function seen(side: Side, from: number, x: number, width: number, out = STICKS_OUT): Seen {
  const isInside = side === Side.Inside;
  const angle = asideOf(from, x) / RADIUS;
  const half = width / 2 / RADIUS;
  const end = isInside ? RADIUS - out : RADIUS + out;
  const most = isInside ? SIDEWAYS : 2;
  const corners = [RADIUS, end].flatMap((radius) => [angle - half, angle + half].map((at) => {
    const seenAt = Phaser.Math.Clamp(at, -most, most);
    return MIDDLE + radius * Math.sin(seenAt) * scaleAt(side, seenAt, radius);
  }));
  const facing = isInside ? Number(Math.abs(angle) < SIDEWAYS) : Math.cos(angle);
  return { left: Math.min(...corners), right: Math.max(...corners), facing, scale: scaleAt(side, Phaser.Math.Clamp(angle, -most, most)), squeeze: squeezeAt(side, Phaser.Math.Clamp(angle, -most, most)) };
}

/** Inside, what is nearer is further from the height of the eye, too. */
export function heightOf(down: number, scale: number): number {
  return EYE.y + (down - EYE.y) * scale;
}

/** A strip of a bent picture is so wide. */
const STRIP = 8;

/** A picture that lies on the hollow wall and is bent with it: in upright strips, each as narrow and as high as the wall is there. */
export class BentPicture {
  private readonly strips: Phaser.GameObjects.Image[] = [];

  /** So wide and so high it is in the middle of the picture. */
  constructor(scene: Phaser.Scene, private readonly source: Phaser.GameObjects.Image, private readonly width: number, private readonly height: number) {
    source.setVisible(false);
    const count = Math.ceil(width / STRIP);
    for (let i = 0; i < count; i++) this.strips.push(scene.add.image(0, 0, source.texture.key).setOrigin(0, source.originY).setVisible(false));
  }

  hide(): void {
    for (const strip of this.strips) strip.setVisible(false);
  }

  draw(from: number, x: number, down: number, depth: number): void {
    const { strips, width, height, source } = this;
    const edges = [...strips, null].map((_strip, i) => seen(Side.Inside, from, x + (i / strips.length - 0.5) * width, 0, 0));
    strips.forEach((strip, i) => {
      const left = Math.round(edges[i].left);
      const wide = Math.round(edges[i + 1].left) - left;
      strip.setVisible(wide > 0);
      if (wide <= 0) return;
      const scale = (edges[i].scale + edges[i + 1].scale) / 2;
      const part = source.width / strips.length;
      const scaleX = wide / part;
      strip.setCrop(i * part, 0, part, source.height).setScale(scaleX, (height / source.height) * scale);
      strip.setPosition(left - i * part * scaleX, Math.round(heightOf(down, scale))).setDepth(depth);
    });
  }
}

/** The wall itself, painted column by column. */
export class Trunk {
  private readonly wall: Phaser.Textures.CanvasTexture;
  readonly picture: Phaser.GameObjects.Image;
  /** What is painted: the same view is not painted twice. */
  private painted = '';
  private readonly columns: Record<Side, { at: number; from: number; width: number; scale: number }[]>;

  constructor(scene: Phaser.Scene) {
    for (const side of [Side.Inside, Side.Outside]) dyeBark(scene, side);
    const { textures } = scene;
    if (textures.exists(KEY.wall)) textures.remove(KEY.wall);
    const wall = textures.createCanvas(KEY.wall, GAME_WIDTH, GAME_HEIGHT);
    if (wall === null) throw new Error('cannot create the wall of the oak');
    this.wall = wall;
    this.picture = scene.add.image(MIDDLE, 0, KEY.wall).setOrigin(0.5, 0);
    this.columns = { [Side.Inside]: columnsOf(Side.Inside), [Side.Outside]: columnsOf(Side.Outside) };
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
    context.clearRect(0, 0, width, height);
    for (const { at, from, width: wide, scale } of this.columns[side]) {
      context.drawImage(bark, Phaser.Math.Wrap(x + from, 0, BARK * 2), down + EYE.y * (1 - 1 / scale), wide, height / scale, at, 0, COLUMN, height);
    }
    const left = side === Side.Inside ? 0 : MIDDLE - RADIUS;
    const right = width - left;
    const shade = context.createLinearGradient(left, 0, right, 0);
    const [edge, middle] = side === Side.Inside ? [0.1, 0.4] : [0.82, 0];
    for (const [at, dark] of [[0, edge], [0.12, side === Side.Inside ? 0.2 : 0.45], [0.35, middle], [0.65, middle], [0.88, side === Side.Inside ? 0.2 : 0.5], [1, edge]]) shade.addColorStop(at, `rgba(8, 4, 14, ${dark})`);
    context.fillStyle = shade;
    context.fillRect(left, 0, right - left, height);
    this.wall.refresh();
  }
}

/** Which part of the wall is seen in which column of the picture. */
function columnsOf(side: Side): { at: number; from: number; width: number; scale: number }[] {
  const most = side === Side.Inside ? SIDEWAYS : Math.PI / 2;
  const angleAt = (column: number): number => {
    // Further along the wall is always further aside in the picture
    let [low, high] = [-most, most];
    for (let i = 0; i < 24; i++) {
      const angle = (low + high) / 2;
      if (MIDDLE + RADIUS * Math.sin(angle) * scaleAt(side, angle) < column) low = angle;
      else high = angle;
    }
    return (low + high) / 2;
  };
  const edge = side === Side.Inside ? 0 : Math.ceil(MIDDLE - RADIUS);
  const columns = [];
  for (let at = edge; at < GAME_WIDTH - edge; at += COLUMN) {
    const from = angleAt(at) * RADIUS;
    columns.push({ at, from, width: Math.max(1, angleAt(at + COLUMN) * RADIUS - from), scale: scaleAt(side, angleAt(at + COLUMN / 2)) });
  }
  return columns;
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
