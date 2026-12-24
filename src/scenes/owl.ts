import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { GAME_WIDTH } from '../view';

/** The owl outside is too fast to be seen: her shadow, ghosts of her across the picture, and cuts that glow and fade. */
const STRIKE = { ms: 170, ghosts: 6, claws: 420 };
const NIGHT = 0x05060a;

/** She passes high above, far too near. */
export function castShadow(scene: Phaser.Scene, ms: number, depth: number): void {
  const shadow = scene.add.image(GAME_WIDTH + 160, 70, Asset.Owl).setTintMode(Phaser.TintModes.FILL).setTint(NIGHT).setAlpha(0.55).setScale(2.4).setScrollFactor(0).setDepth(depth);
  scene.tweens.add({ targets: shadow, x: -200, y: 40, duration: ms * 0.8, onComplete: () => shadow.destroy() });
}

/** The place is in the scene, as is everything there. */
export function strikeThrough(scene: Phaser.Scene, x: number, y: number, depth: number): void {
  for (let i = 0; i < STRIKE.ghosts; i++) {
    const part = i / (STRIKE.ghosts - 1);
    scene.time.delayedCall(part * STRIKE.ms, () => {
      const ghost = scene.add.image(x + 260 - part * 520, y - 190 + Math.sin(part * Math.PI) * 175, Asset.Owl).setTintMode(Phaser.TintModes.FILL).setTint(NIGHT).setAlpha(0.85).setScale(1.5).setDepth(depth);
      scene.tweens.add({ targets: ghost, alpha: 0, duration: 260, onComplete: () => ghost.destroy() });
    });
  }
  scene.time.delayedCall(STRIKE.ms / 2, () => cutWithClaws(scene, x, y, depth));
}

function cutWithClaws(scene: Phaser.Scene, x: number, y: number, depth: number): void {
  scene.cameras.main.shake(220, 0.018).flash(90, 255, 255, 255);
  const claws = scene.add.graphics().setPosition(x, y).setDepth(depth);
  for (const aside of [-20, 0, 20]) {
    // Thick in the middle and sharp at both ends, a little bent
    for (const [colour, thick] of [[0xff2a3c, 5], [0xffffff, 2.2]] as const) {
      claws.fillStyle(colour);
      for (let i = 0; i <= 40; i++) {
        const part = i / 40;
        const bend = Math.sin(part * Math.PI);
        claws.fillRect(Math.round(aside + 34 - part * 68 + bend * 7), Math.round(-42 + part * 84), Math.max(1, Math.round(thick * bend)), 3);
      }
    }
  }
  scene.tweens.add({ targets: claws, alpha: 0, delay: 120, duration: STRIKE.claws, onComplete: () => claws.destroy() });
}
