import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Collectable, hasFound } from '../save';
import { displayTexture } from '../scenes/riverTextures';
import { acornTexture, marblesTexture } from '../scenes/teaTextures';
import { Bowl } from '../cellar/Sorting';
import { peaTexture } from '../scenes/peaTextures';
import { antlersTexture, crownTexture } from '../scenes/treasureTextures';
import { GAME_WIDTH } from '../view';

const SIZE = 34;
/** The top right corner. */
const CORNER = { x: GAME_WIDTH - 8 - SIZE / 2, y: 8 + SIZE / 2 };
const DEPTH = 20;
const SILHOUETTE = 0x4a4f7a;
const EDGE = { missing: 0x8d8fb8, found: 0xffd23f };
/** The shoe is black: what is found stands on something lighter. */
const GROUND = { missing: 0x05060a, found: 0x3d5494 };
const FILL_MS = 700;
const POP = { scale: 1.35, ms: 160 };

export const ICON_NAME = 'collectable';

export enum IconState {
  Missing = 'missing',
  Found = 'found',
}

export function pictureOf(scene: Phaser.Scene, what: Collectable): { texture: string; scale: number } {
  if (what === Collectable.Dr47) return { texture: displayTexture(scene), scale: 2 };
  if (what === Collectable.Marbles) return { texture: marblesTexture(scene), scale: 1 };
  if (what === Collectable.Antlers) return { texture: antlersTexture(scene), scale: 1 };
  if (what === Collectable.Pea) return { texture: peaTexture(scene, { bowl: Bowl.Good, look: 0, isGolden: true }), scale: 1 };
  if (what === Collectable.Crown) return { texture: crownTexture(scene), scale: 1 };
  return { texture: what === Collectable.Shoe ? Asset.RiverShoe : acornTexture(scene, true), scale: 1 };
}

/** What can be found in this stage: a silhouette, which fills with its picture once it is found. */
export class CollectableIcon {
  private readonly slot: Phaser.GameObjects.Rectangle;
  private readonly silhouette: Phaser.GameObjects.Image;
  private readonly picture: Phaser.GameObjects.Image;

  constructor(private readonly scene: Phaser.Scene, what: Collectable, { x, y, size = SIZE, depth = DEPTH }: { x: number; y: number; size?: number; depth?: number } = CORNER) {
    const { texture, scale } = pictureOf(scene, what);
    this.slot = scene.add.rectangle(x, y, size, size).setScrollFactor(0).setDepth(depth);
    this.silhouette = scene.add.image(x, y, texture).setScale(scale).setTint(SILHOUETTE).setTintMode(Phaser.TintModes.FILL).setScrollFactor(0).setDepth(depth);
    this.picture = scene.add.image(x, y, texture).setScale(scale).setName(ICON_NAME).setScrollFactor(0).setDepth(depth);
    this.mark(hasFound(what));
    this.picture.setVisible(this.isFound);
  }

  get isFound(): boolean {
    return this.picture.state === IconState.Found;
  }

  /** The picture rises in the silhouette from below. */
  fill(): void {
    if (this.isFound) return;
    this.mark(true);
    const { picture, scene } = this;
    const { width, height, scale } = picture;
    const level = { height: 0 };
    picture.setVisible(true).setCrop(0, height, width, 0);
    scene.tweens.add({
      targets: level, height, duration: FILL_MS, ease: 'Sine.easeInOut',
      onUpdate: () => picture.setCrop(0, height - Math.round(level.height), width, Math.round(level.height)),
      onComplete: () => {
        picture.setCrop();
        scene.tweens.add({ targets: picture, scale: scale * POP.scale, duration: POP.ms, yoyo: true, ease: 'Quad.easeOut' });
      },
    });
  }

  /** The stage is over. */
  fade(ms: number): void {
    this.scene.tweens.add({ targets: [this.slot, this.silhouette, this.picture], alpha: 0, duration: ms });
  }

  private mark(found: boolean): void {
    this.picture.setState(found ? IconState.Found : IconState.Missing);
    this.slot.setFillStyle(found ? GROUND.found : GROUND.missing, found ? 0.95 : 0.7);
    this.slot.setStrokeStyle(1, found ? EDGE.found : EDGE.missing);
  }
}
