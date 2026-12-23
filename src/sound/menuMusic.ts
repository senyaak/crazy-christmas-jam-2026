import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Milestone, milestones } from '../milestones';
import { SceneKey } from '../scenes/keys';
import { isOn, SoundKind } from './settings';

const VOLUME = 0.3;
/** The music comes in slowly, so that nobody is startled. */
const FADE_IN_MS = 2500;

/** Set while the music fades out for good: nothing may bring it back then. */
let leaving = false;

const find = (scene: Phaser.Scene): Phaser.Sound.WebAudioSound | null =>
  scene.sound.get<Phaser.Sound.WebAudioSound>(Asset.MenuMusic);

/** Tweens of the scene that is always open: the music plays on when the menu gives way to the credits. */
function fade(scene: Phaser.Scene, music: Phaser.Sound.WebAudioSound, to: number, duration: number, onComplete?: () => void): void {
  // music.volume lags behind what was set, and is 1 before the browser allows sound: a fade from it would blare
  const { volume: from = 0 } = music.currentConfig;
  const { tweens } = scene.scene.get(SceneKey.SoundButtons);
  tweens.killTweensOf(music);
  tweens.add({ targets: music, volume: { from, to }, duration, onComplete });
}

function fadeIn(scene: Phaser.Scene, music: Phaser.Sound.WebAudioSound): void {
  music.setVolume(0);
  fade(scene, music, VOLUME, FADE_IN_MS);
}

/** Starts the circus music, or leaves it alone when it plays. The browser holds it back until the first gesture. */
export function playMenuMusic(scene: Phaser.Scene): void {
  const { sound } = scene;
  if (find(scene) !== null) return;
  leaving = false;
  sound.add(Asset.MenuMusic, { loop: true, volume: 0, mute: !isOn(SoundKind.Music) }).play();

  const start = (): void => {
    const music = find(scene);
    // Not a failure: the player may be out of the menu before the browser allows sound
    if (music !== null && !leaving) fadeIn(scene, music);
  };
  if (sound.locked) sound.once(Phaser.Sound.Events.UNLOCKED, start);
  else start();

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
  const music = find(scene);
  // Not a failure: there are screens without music, and the next one starts as the settings say
  if (music === null) return;
  const on = isOn(SoundKind.Music);
  music.setMute(!on);
  if (on && !leaving) fadeIn(scene, music);
}

export function fadeOutMenuMusic(scene: Phaser.Scene, duration: number): void {
  const music = find(scene);
  if (music === null) {
    console.warn('The menu music is not there to fade out');
    return;
  }
  leaving = true;
  fade(scene, music, 0, duration, () => scene.sound.removeByKey(Asset.MenuMusic));
}
