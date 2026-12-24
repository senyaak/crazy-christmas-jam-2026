import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../view';

/** The colour of the picture when there is nothing but fog. */
export const FOG = { colour: 0xe4dcf6, fade: [228, 220, 246] } as const;
const PUFFS = { across: 6, down: 4, scale: 2.1 };
/** They come from so far outside of the picture. */
const OUTSIDE = 260;

/** Puffs of fog all over the picture, each with the way from the nearest side to its place. */
function layFog(scene: Phaser.Scene, depth: number): { puff: Phaser.GameObjects.Image; out: { x: number; y: number }; place: { x: number; y: number } }[] {
  const { RND } = Phaser.Math;
  const fog = [];
  for (let i = 0; i < PUFFS.across * PUFFS.down; i++) {
    const x = ((i % PUFFS.across) + 0.5) * (GAME_WIDTH / PUFFS.across);
    const y = (Math.floor(i / PUFFS.across) + 0.5) * (GAME_HEIGHT / PUFFS.down);
    const way = new Phaser.Math.Vector2(x - GAME_WIDTH / 2, (y - GAME_HEIGHT / 2) * 1.6).normalize();
    const puff = scene.add.image(x, y, Asset.Smoke).setScale(PUFFS.scale * RND.realInRange(0.85, 1.15)).setFlipX(i % 2 === 0).setDepth(depth).setScrollFactor(0);
    fog.push({ puff, place: { x, y }, out: { x: x + way.x * (GAME_WIDTH / 2 + OUTSIDE), y: y + way.y * (GAME_HEIGHT / 2 + OUTSIDE) } });
  }
  return fog;
}

/** Fog comes from all sides until nothing else is to be seen. */
export function drawFogOver(scene: Phaser.Scene, ms: number, depth: number, done: () => void): void {
  for (const { puff, out, place } of layFog(scene, depth)) {
    puff.setPosition(out.x, out.y).setAlpha(0.9);
    scene.tweens.add({ targets: puff, ...place, alpha: 1, duration: ms * 0.8, delay: Phaser.Math.RND.between(0, ms * 0.2), ease: 'Sine.easeOut' });
  }
  const white = scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, FOG.colour, 0).setOrigin(0).setDepth(depth).setScrollFactor(0);
  scene.tweens.add({ targets: white, fillAlpha: 1, delay: ms * 0.6, duration: ms * 0.4, onComplete: done });
}

/** The other way round: it drifts apart. */
export function partFog(scene: Phaser.Scene, ms: number, depth: number): void {
  for (const { puff, out } of layFog(scene, depth)) scene.tweens.add({ targets: puff, ...out, alpha: 0, duration: ms, ease: 'Sine.easeIn', onComplete: () => puff.destroy() });
}
