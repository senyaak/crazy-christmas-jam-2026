import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Milestone, milestones } from '../milestones';
import { SceneKey } from '../scenes/keys';
import { isOn, SoundKind } from './settings';

export type Track = Asset.MenuMusic | Asset.IntroMusic | Asset.LobbyMusic | Asset.RaceMusic | Asset.CellarMusic | Asset.SurfMusic | Asset.TeaMusic | Asset.WonderlandMusic | Asset.CaterpillarMusic | Asset.SkyMusic | Asset.JingleMusic | Asset.OakMusic | Asset.BossMusic | Asset.CardsMusic | Asset.RosesMusic | Asset.EpilogueMusic | Asset.CreditsMusic | Asset.SuperMusic;

/** The music of the story lies under a voice, that of the lobby under the talk of the crowd. */
const VOLUME: Record<Track, number> = {
  [Asset.MenuMusic]: 0.3,
  [Asset.IntroMusic]: 0.1,
  [Asset.LobbyMusic]: 0.15,
  [Asset.RaceMusic]: 0.3,
  [Asset.SurfMusic]: 0.3,
  [Asset.TeaMusic]: 0.25,
  [Asset.CellarMusic]: 0.2,
  [Asset.WonderlandMusic]: 0.2,
  [Asset.CaterpillarMusic]: 0.25,
  [Asset.SkyMusic]: 0.25,
  [Asset.JingleMusic]: 0.35,
  [Asset.OakMusic]: 0.22,
  [Asset.BossMusic]: 0.25,
  [Asset.CardsMusic]: 0.22,
  [Asset.RosesMusic]: 0.1,
  [Asset.EpilogueMusic]: 0.1,
  [Asset.CreditsMusic]: 0.3,
  [Asset.SuperMusic]: 0.16,
};
/** The music comes in slowly, so that nobody is startled; for a race it is wanted at once. */
const FADE_IN_MS: Record<Track, number> = {
  [Asset.MenuMusic]: 2500,
  [Asset.IntroMusic]: 2500,
  [Asset.LobbyMusic]: 1500,
  [Asset.RaceMusic]: 400,
  [Asset.CellarMusic]: 2500,
  [Asset.SurfMusic]: 400,
  [Asset.TeaMusic]: 400,
  [Asset.WonderlandMusic]: 1500,
  [Asset.CaterpillarMusic]: 1500,
  [Asset.SkyMusic]: 800,
  [Asset.JingleMusic]: 3000,
  [Asset.OakMusic]: 1500,
  [Asset.BossMusic]: 300,
  [Asset.CardsMusic]: 600,
  [Asset.RosesMusic]: 1500,
  [Asset.EpilogueMusic]: 2500,
  [Asset.CreditsMusic]: 1500,
  [Asset.SuperMusic]: 200,
};

/** The track that plays; `leaving` while it fades out for good: nothing may bring it back then. */
let current: { track: Track; leaving: boolean } | null = null;

function find(scene: Phaser.Scene): Phaser.Sound.WebAudioSound | null {
  return current === null ? null : scene.sound.get<Phaser.Sound.WebAudioSound>(current.track);
}

/** Tweens of the scene that is always open: the music plays on when the menu gives way to the credits. */
function fade(scene: Phaser.Scene, music: Phaser.Sound.WebAudioSound, to: number, duration: number, onComplete?: () => void): void {
  // music.volume lags behind what was set, and is 1 before the browser allows sound: a fade from it would blare
  const { volume: from = 0 } = music.currentConfig;
  const { tweens } = scene.scene.get(SceneKey.SoundButtons);
  tweens.killTweensOf(music);
  tweens.add({ targets: music, volume: { from, to }, duration, onComplete });
}

function fadeIn(scene: Phaser.Scene, music: Phaser.Sound.WebAudioSound, track: Track): void {
  music.setVolume(0);
  fade(scene, music, VOLUME[track], FADE_IN_MS[track]);
}

function stop(scene: Phaser.Scene): void {
  const music = find(scene);
  if (music !== null) {
    scene.scene.get(SceneKey.SoundButtons).tweens.killTweensOf(music);
    scene.sound.remove(music);
  }
  current = null;
}

/** Plays the track in place of another, or leaves it alone when it plays. The browser holds it back until the first gesture. */
export function playMusic(scene: Phaser.Scene, track: Track): void {
  const { sound } = scene;
  if (current !== null && current.track === track && !current.leaving) return;
  stop(scene);
  const playing = { track, leaving: false };
  current = playing;
  sound.add(track, { loop: true, volume: 0, mute: !isOn(SoundKind.Music) }).play();

  const start = (): void => {
    const music = find(scene);
    // Not a failure: the player may be elsewhere before the browser allows sound
    if (music !== null && current === playing && !playing.leaving) fadeIn(scene, music, track);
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
  if (music === null || current === null) return;
  const on = isOn(SoundKind.Music);
  music.setMute(!on);
  if (on && !current.leaving) fadeIn(scene, music, current.track);
}

export function isMusicOn(): boolean {
  return current !== null && !current.leaving;
}

export function fadeOutMusic(scene: Phaser.Scene, duration: number): void {
  const music = find(scene);
  if (music === null || current === null) {
    console.warn('There is no music to fade out');
    return;
  }
  current.leaving = true;
  fade(scene, music, 0, duration, () => stop(scene));
}
