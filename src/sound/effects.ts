import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { isOn, SoundKind } from './settings';

const BUMPS = [Asset.Bump1, Asset.Bump2, Asset.Bump3];

export type Effect = Asset.Good | Asset.Bad | Asset.Won | Asset.Fall | Asset.Slap | Asset.Shock | Asset.Key | Asset.Robot | Asset.Hatch | Asset.Clank | Asset.Splash | Asset.Rumble | Asset.Wave | Asset.Whoosh | Asset.Smash | Asset.Squeak | Asset.Buzz | Asset.Sizzle | Asset.Hop | Asset.Kettle | Asset.Pop | Asset.Hoot | Asset.Claws | Asset.Laser;
export type Ambience = Asset.Crowd | Asset.Chatter | Asset.Gallop | Asset.River;

const VOLUME: Record<Effect | Ambience, number> = {
  [Asset.Good]: 0.3,
  [Asset.Bad]: 0.3,
  [Asset.Won]: 0.5,
  [Asset.Fall]: 0.4,
  [Asset.Slap]: 0.6,
  [Asset.Shock]: 0.5,
  [Asset.Key]: 0.15,
  [Asset.Robot]: 0.3,
  [Asset.Hatch]: 0.6,
  [Asset.Clank]: 0.5,
  [Asset.Splash]: 0.6,
  [Asset.Rumble]: 0.8,
  [Asset.Wave]: 0.6,
  [Asset.Whoosh]: 0.5,
  [Asset.Smash]: 0.4,
  [Asset.Squeak]: 0.5,
  [Asset.Buzz]: 0.5,
  [Asset.Sizzle]: 0.6,
  [Asset.Hop]: 0.2,
  [Asset.Kettle]: 0.35,
  [Asset.Pop]: 0.5,
  [Asset.Hoot]: 0.7,
  [Asset.Claws]: 0.7,
  [Asset.Laser]: 0.45,
  [Asset.River]: 0.25,
  [Asset.Crowd]: 0.35,
  [Asset.Chatter]: 0.5,
  [Asset.Gallop]: 0.25,
};
const BUMP_VOLUME = 0.35;

type LastingKind = SoundKind.Effects | SoundKind.Voices;

/** What lasts: it goes on in silence when its kind is off, so that it can come back. */
const lasting = new Map<Phaser.Sound.WebAudioSound, LastingKind>();

/** The thud of Elfos against a wall; no two sound quite the same. */
export function playBump(scene: Phaser.Scene): void {
  play(scene, Phaser.Math.RND.pick(BUMPS), BUMP_VOLUME);
}

export function playEffect(scene: Phaser.Scene, effect: Effect): void {
  play(scene, effect, VOLUME[effect]);
}

/** Plays until the scene shuts down. */
export function playAmbience(scene: Phaser.Scene, ambience: Ambience): void {
  last(scene, SoundKind.Effects, ambience, { loop: true, volume: VOLUME[ambience] });
}

/** Says a line, and returns how to cut it short. */
export function speak(scene: Phaser.Scene, line: string): () => void {
  return last(scene, SoundKind.Voices, line, { volume: 1 });
}

/** How long a line lasts, in ms, heard or not. */
export function lineLength(scene: Phaser.Scene, line: string): number {
  const audio: unknown = scene.cache.audio.get(line);
  if (!(audio instanceof AudioBuffer)) throw new Error(`the line ${line} is not loaded`);
  return audio.duration * 1000;
}

/** Makes the lasting effects and the voices heard or silent, as the settings say. */
export function applyLasting(): void {
  for (const [sound, kind] of lasting) sound.setMute(!isOn(kind));
}

function play(scene: Phaser.Scene, key: Asset, volume: number): void {
  // Before the first gesture the browser would hold the sounds back and then play them all at once
  if (!isOn(SoundKind.Effects) || scene.sound.locked) return;
  scene.sound.play(key, { volume, detune: Phaser.Math.RND.between(-150, 150) });
}

function last(scene: Phaser.Scene, kind: LastingKind, key: string, config: Phaser.Types.Sound.SoundConfig): () => void {
  const sound = scene.sound.add(key, { ...config, mute: !isOn(kind) });
  // The game asks for Web Audio, and every browser that runs it has it
  if (!(sound instanceof Phaser.Sound.WebAudioSound)) throw new Error('there is no Web Audio');
  lasting.set(sound, kind);
  // It stands still with its scene
  const stop = (): void => void sound.pause();
  const goOn = (): void => void sound.resume();
  const end = (): void => {
    if (!lasting.delete(sound)) return;
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, end).off(Phaser.Scenes.Events.PAUSE, stop).off(Phaser.Scenes.Events.RESUME, goOn);
    sound.destroy();
  };
  if (config.loop !== true) sound.once(Phaser.Sound.Events.COMPLETE, end);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, end);
  scene.events.on(Phaser.Scenes.Events.PAUSE, stop).on(Phaser.Scenes.Events.RESUME, goOn);
  sound.play();
  return end;
}
