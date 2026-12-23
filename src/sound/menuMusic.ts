import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Milestone, milestones } from '../milestones';
import { isOn, SoundKind } from './settings';

const VOLUME = 0.3;

/** Starts the circus music, or leaves it alone when it plays. The browser holds it back until the first gesture. */
export function playMenuMusic(scene: Phaser.Scene): void {
  const { sound } = scene;
  if (sound.get(Asset.MenuMusic) !== null) return;
  sound.add(Asset.MenuMusic, { loop: true, volume: VOLUME, mute: !isOn(SoundKind.Music) }).play();

  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
  const { context } = sound;
  const tellWhenHeard = (): void => {
    if (context.state === 'running') milestones.emit(Milestone.SoundOn, undefined);
  };
  context.addEventListener('statechange', tellWhenHeard);
  tellWhenHeard();
}

/** Makes the music heard or silent, as the settings say. It runs on in silence. */
export function applyMusicSetting(scene: Phaser.Scene): void {
  const music = scene.sound.get<Phaser.Sound.WebAudioSound>(Asset.MenuMusic);
  // Not a failure: there are screens without music, and the next one starts as the settings say
  if (music !== null) music.setMute(!isOn(SoundKind.Music));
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
