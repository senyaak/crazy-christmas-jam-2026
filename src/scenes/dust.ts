import * as Phaser from 'phaser';

/** So many pixels of the picture make one grain, to each side. */
const GRAIN = 2;
/** It begins at the top and eats its way down. */
const EATS_MS = 1500;
const LOOSE_MS = 350;
const LIFE = { from: 700, to: 1500 };
const GRAVITY = 330;
const GREY = [0xb9b4ae, 0x8f8a86, 0xd9d5cd];

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  colour: number;
  /** When it comes loose, and how long it flies then. */
  from: number;
  life: number;
}

function pixelsOf(scene: Phaser.Scene, key: string): ImageData {
  const image = scene.textures.get(key).getSourceImage();
  if (!(image instanceof HTMLImageElement) && !(image instanceof HTMLCanvasElement)) throw new Error(`${key} is no picture to take apart`);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('no 2d context to take a picture apart with');
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** The picture falls to dust, grain by grain, but for what is in the picture of `stays` too. The dust lies down on the next floor below it. */
export function crumble(scene: Phaser.Scene, image: Phaser.GameObjects.Image, stays: string | null, floors: readonly number[]): void {
  const { RND } = Phaser.Math;
  const whole = pixelsOf(scene, image.texture.key);
  const left = stays === null ? null : pixelsOf(scene, stays);
  const at = image.getWorldTransformMatrix();
  const grains: Grain[] = [];
  for (let y = 0; y < whole.height; y += GRAIN) {
    for (let x = 0; x < whole.width; x += GRAIN) {
      const i = (y * whole.width + x) * 4;
      if (whole.data[i + 3] < 128) continue;
      if (left !== null && left.data[i + 3] > 127 && [0, 1, 2].every((channel) => left.data[i + channel] === whole.data[i + channel])) continue;
      const place = at.transformPoint(x - image.displayOriginX, y - image.displayOriginY);
      grains.push({
        x: place.x, y: place.y, vx: RND.between(-26, 14), vy: RND.between(-30, 10),
        colour: Phaser.Display.Color.GetColor(whole.data[i], whole.data[i + 1], whole.data[i + 2]),
        from: (y / whole.height) * EATS_MS + RND.between(0, LOOSE_MS), life: RND.between(LIFE.from, LIFE.to),
      });
    }
  }
  const size = Math.ceil(GRAIN * image.scale);
  const cloud = scene.add.graphics().setDepth(image.depth);
  if (stays === null) image.setVisible(false);
  else image.setTexture(stays);

  let time = 0;
  const step = (_now: number, delta: number): void => {
    time += delta;
    cloud.clear();
    let flying = false;
    for (const [i, grain] of grains.entries()) {
      const flies = time - grain.from;
      if (flies > grain.life) continue;
      flying = true;
      if (flies > 0) {
        grain.vy += (GRAVITY * delta) / 1000;
        grain.x += (grain.vx * delta) / 1000;
        const { y } = grain;
        const floor = floors.find((height) => y <= height);
        grain.y += (grain.vy * delta) / 1000;
        if (floor !== undefined && grain.y > floor) {
          grain.y = floor;
          grain.vx = grain.vy = 0;
        }
      }
      cloud.fillStyle(flies > 0 ? GREY[i % GREY.length] : grain.colour, flies > 0 ? 1 - flies / grain.life : 1).fillRect(Math.round(grain.x), Math.round(grain.y), size, size);
    }
    if (flying) return;
    scene.events.off(Phaser.Scenes.Events.UPDATE, step);
    cloud.destroy();
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, step);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, step));
  step(0, 0);
}
