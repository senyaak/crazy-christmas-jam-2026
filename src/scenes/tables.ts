import type * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Furniture, gapsOf, type Layout, TABLE_TOP } from '../tea/layout';
import { GAME_HEIGHT } from '../view';
import { mugTexture } from './mugTexture';
import { candleTexture, flameTexture, plumTexture, poolTexture, SPLINTER, splinterTexture, SURFACE, tableTexture, trunkTexture } from './teaTextures';

export const DEPTH = { behind: 1, table: 2, host: 2.5, lying: 3, foes: 4, elfos: 5, flying: 6, leaves: 7, screen: 20 };
/** All that stands on something ends so far below its height in the rules: one line for everybody. */
export const LINE = 4;
const FURNITURE_PICTURE: Record<Exclude<Furniture, Furniture.Candle | Furniture.Mug | Furniture.Plums>, Asset> = { [Furniture.Pot]: Asset.TeaPot, [Furniture.Cake]: Asset.TeaCake };

/** The mug that Elfos has drunk from, on its side: so much bigger than its picture, and so far its middle is over the table. */
export const LYING_MUG = { scale: 20 / 3, middle: 80 / 3 };
const ROT = 0x9be15a;
const STEAM = 0xf4f1de;

/** The tables and all that stands on them for good. Without `dark` one can see the ground below them. */
export function layTables(scene: Phaser.Scene, layout: Layout, dark = true): void {
  const { tables, cheeses, puddles, solids, bones, trees } = layout;
  for (const x of trees) {
    scene.add.image(x, 0, trunkTexture(scene)).setOrigin(0.5, 0);
    if (layout.top < 0) scene.add.image(x, 0, trunkTexture(scene)).setOrigin(0.5, 0).setFlipY(true).setY(-GAME_HEIGHT);
  }
  for (const table of tables) scene.add.image(table.from, TABLE_TOP - SURFACE.feet, tableTexture(scene, table, dark, layout.startsAt)).setOrigin(0).setDepth(DEPTH.table);
  for (const { from, to } of cheeses) {
    scene.add.image((from + to) / 2, TABLE_TOP + LINE, Asset.TeaCheese).setOrigin(0.5, 1).setDepth(DEPTH.table);
    scene.add.image(from, TABLE_TOP, poolTexture(scene, 'tea-slime', to - from, { rim: 0x2f7a2a, body: 0x6fd03c, shine: 0xd6ff9a })).setOrigin(0, 0.5).setDepth(DEPTH.table);
    rise(scene, (from + to) / 2, TABLE_TOP - 56, ROT, 900);
  }
  for (const { from, to } of puddles) {
    scene.add.image(from, TABLE_TOP, poolTexture(scene, 'tea-puddle', to - from, { rim: 0x5a2a10, body: 0xb8601e, shine: 0xffc878 })).setOrigin(0, 0.5).setDepth(DEPTH.table);
    rise(scene, (from + to) / 2, TABLE_TOP - 6, STEAM, 420);
  }
  for (const { from, to } of gapsOf(tables)) {
    scene.add.image(from - SPLINTER.stub, TABLE_TOP - SURFACE.feet, splinterTexture(scene, to - from, true)).setOrigin(0).setDepth(DEPTH.table);
    scene.add.image(from - SPLINTER.stub, TABLE_TOP - SURFACE.feet, splinterTexture(scene, to - from, false)).setOrigin(0).setDepth(DEPTH.flying);
  }
  for (const { from, to } of bones) layBones(scene, from, to);
  for (const { kind, x, y, height } of solids) {
    if (kind === Furniture.Candle) lightCandle(scene, x, y, height);
    else if (kind === Furniture.Mug) {
      spillJuice(scene, x);
      scene.add.image(x, y + LINE - LYING_MUG.middle, mugTexture(scene, false)).setFlipX(true).setAngle(90).setScale(LYING_MUG.scale).setDepth(DEPTH.table);
    } else if (kind === Furniture.Plums) for (const [way, lower] of [[-8, 0], [9, -1]]) scene.add.image(x + way, y + LINE + lower, plumTexture(scene)).setOrigin(0.5, 1).setScale(2.5).setDepth(DEPTH.table);
    else scene.add.image(x, y + LINE, FURNITURE_PICTURE[kind]).setOrigin(0.5, 1).setDepth(DEPTH.table);
  }
}

/** What was left in the mug has run out of it. */
export function spillJuice(scene: Phaser.Scene, x: number): Phaser.GameObjects.Image {
  return scene.add.image(x + 12, TABLE_TOP + LINE, poolTexture(scene, 'tea-juice', 58, { rim: 0x3c1458, body: 0x8e3fb8, shine: 0xdba8f4 })).setOrigin(0, 0.5).setDepth(DEPTH.table);
}

function lightCandle(scene: Phaser.Scene, x: number, y: number, height: number): void {
  scene.add.image(x, y + LINE, candleTexture(scene)).setOrigin(0.5, 1).setDepth(DEPTH.lying);
  const top = y - height;
  const glow = scene.add.circle(x, top - 6, 22, 0xffb040, 0.22).setDepth(DEPTH.lying);
  const flame = scene.add.image(x, top + 2, flameTexture(scene)).setOrigin(0.5, 1).setDepth(DEPTH.lying);
  scene.tweens.add({ targets: flame, scaleY: 1.25, scaleX: 0.85, duration: 170, yoyo: true, repeat: -1 });
  scene.tweens.add({ targets: glow, scale: 1.2, duration: 310, yoyo: true, repeat: -1 });
}

/** So close together that nobody thinks he could step between them. */
function layBones(scene: Phaser.Scene, from: number, to: number): void {
  const count = Math.round((to - from) / 46);
  const wide = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const x = from + (i + 0.5) * wide;
    if (i % 3 === 1) scene.add.image(x, TABLE_TOP + LINE, Asset.TeaChicken).setOrigin(0.5, 1).setFlipX(i % 2 === 0).setDepth(DEPTH.table);
    else scene.add.image(x, TABLE_TOP + LINE, Asset.TeaBones).setOrigin(0.5, 1).setFlipX(i % 2 === 0).setDepth(DEPTH.table);
  }
}

/** Steam over the hot tea, or the stink of the cheese. */
function rise(scene: Phaser.Scene, x: number, y: number, colour: number, every: number): void {
  for (let i = 0; i < 3; i++) {
    const puff = scene.add.rectangle(x + (i - 1) * 14, y, 4, 4, colour, 0.8).setDepth(DEPTH.lying);
    scene.tweens.add({ targets: puff, y: y - 34, x: puff.x + (i % 2 === 0 ? 6 : -6), alpha: 0, scale: 2, delay: i * every * 0.6, duration: every * 3, repeat: -1 });
  }
}
