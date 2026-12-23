import * as Phaser from 'phaser';
import { Asset } from './assets';
import { Milestone, milestones } from './milestones';

const VOLUME = 0.6;

/** Starts the circus music, or leaves it alone when it plays. The browser holds it back until the first gesture. */
export function playMenuMusic(scene: Phaser.Scene): void {
  const { sound } = scene;
  if (sound.get(Asset.MenuMusic) !== null) return;
  sound.add(Asset.MenuMusic, { loop: true, volume: VOLUME }).play();

  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
  const { context } = sound;
  const tellWhenHeard = (): void => {
    if (context.state === 'running') milestones.emit(Milestone.SoundOn, undefined);
  };
  context.addEventListener('statechange', tellWhenHeard);
  tellWhenHeard();
}

export function fadeOutMenuMusic(scene: Phaser.Scene, duration: number): void {
  const music = scene.sound.get(Asset.MenuMusic);
  if (music === null) {
    console.warn('The menu music is not there to fade out');
    return;
  }
  // The game-wide sound outlives the scene, so it is removed when the fade ends, not when the scene does
  scene.tweens.add({ targets: music, volume: 0, duration, onComplete: () => scene.sound.removeByKey(Asset.MenuMusic) });
}
