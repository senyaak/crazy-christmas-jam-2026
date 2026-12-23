import type * as Phaser from 'phaser';
import { Colour, FontSize, textStyle } from '../view';

const SPARK_TEXTURE = 'spark';
const CLOUD_TEXTURE = 'ouch-cloud';
const CLOUD = { width: 64, height: 34 };
const CLOUD_MS = 750;
/** From the wall to the middle of the cloud, so that it never lies on the menu items. */
const CLOUD_FROM_WALL = 52;
const CLOUD_ABOVE = 74;

/** The puffs of the cloud: x, y, radius. */
const PUFFS = [
  [14, 18, 10],
  [25, 12, 10],
  [39, 12, 10],
  [50, 17, 10],
  [22, 23, 9],
  [36, 24, 9],
  [45, 23, 8],
] as const;

/** What is seen when Elfos hits a wall: sparks and a cloud that says "Ouch!". */
export class WallHit {
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly cloud: Phaser.GameObjects.Image;
  private readonly text: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene) {
    drawTextures(scene);
    this.sparks = scene.add.particles(0, 0, SPARK_TEXTURE, {
      emitting: false,
      lifespan: { min: 200, max: 480 },
      speed: { min: 70, max: 230 },
      gravityY: 320,
      scale: { values: [3, 2, 1] },
      tint: [0xffffff, 0xffd23f, 0xff9a3c],
    });
    this.cloud = scene.add.image(0, 0, CLOUD_TEXTURE).setVisible(false);
    this.text = scene.add.text(0, 0, 'Ouch!', textStyle(FontSize.Small, Colour.Night)).setOrigin(0.5).setVisible(false);
  }

  get sparksAlive(): number {
    return this.sparks.getAliveParticleCount();
  }

  /** `away` is the way off the wall: 1 to the right, -1 to the left. */
  show(x: number, y: number, away: number): void {
    const middle = away > 0 ? 0 : 180;
    this.sparks.updateConfig({ angle: { min: middle - 70, max: middle + 70 } });
    this.sparks.explode(22, x, y);

    const parts = [this.cloud, this.text];
    this.scene.tweens.killTweensOf(parts);
    for (const part of parts) {
      part.setPosition(Math.round(x + away * CLOUD_FROM_WALL), Math.round(y - CLOUD_ABOVE)).setScale(0.4).setAlpha(1).setVisible(true);
    }
    this.scene.tweens.add({ targets: parts, scale: 1, duration: 140, ease: 'Back.easeOut' });
    // Elfos falls on, so the cloud stays behind above him. By whole pixels: between them the letters lose rows
    this.scene.tweens.add({ targets: parts, y: '-=14', duration: CLOUD_MS, ease: 'Stepped', easeParams: [14] });
    this.scene.tweens.add({
      targets: parts,
      alpha: 0,
      delay: CLOUD_MS - 150,
      duration: 150,
      onComplete: () => {
        for (const part of parts) part.setVisible(false);
      },
    });
  }
}

function drawTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists(CLOUD_TEXTURE)) return;
  const spark = scene.textures.createCanvas(SPARK_TEXTURE, 2, 2);
  const cloud = scene.textures.createCanvas(CLOUD_TEXTURE, CLOUD.width, CLOUD.height);
  if (spark === null || cloud === null) throw new Error('cannot create the textures of a hit');
  spark.context.fillStyle = '#ffffff';
  spark.context.fillRect(0, 0, 2, 2);
  spark.refresh();

  // Pixel by pixel: a canvas arc would be smoothed at its edge
  const isIn = (x: number, y: number, grow: number): boolean =>
    PUFFS.some(([px, py, radius]) => (x - px) ** 2 + (y - py) ** 2 <= (radius + grow) ** 2);
  for (let y = 0; y < CLOUD.height; y++) {
    for (let x = 0; x < CLOUD.width; x++) {
      if (!isIn(x, y, 1.5)) continue;
      const shaded = isIn(x, y, 0) && !isIn(x, y + 3, 0);
      cloud.context.fillStyle = !isIn(x, y, 0) ? '#0b1026' : shaded ? '#c9c6e6' : '#ffffff';
      cloud.context.fillRect(x, y, 1, 1);
    }
  }
  cloud.refresh();
}
