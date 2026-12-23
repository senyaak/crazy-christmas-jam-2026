import * as Phaser from 'phaser';
import { Asset, SOUND_BUTTON } from '../assets';
import { applyEffectsSetting } from '../sound/effects';
import { applyMusicSetting } from '../sound/music';
import { isOn, setOn, SoundKind } from '../sound/settings';
import { type Flag, Flags } from '../ui/Flags';
import { SceneKey } from './keys';

const LEFT = 4;
const TOP = 4;
const GAP = 4;

/** Frames of the sheet of pictures. */
const PICTURES: Record<SoundKind, { on: number; off: number }> = {
  [SoundKind.Music]: { on: 0, off: 1 },
  [SoundKind.Effects]: { on: 2, off: 3 },
};

export interface SoundButton {
  kind: SoundKind;
  on: boolean;
  picture: Phaser.Textures.Frame['name'];
  /** The middle of the button, in game pixels. */
  x: number;
  y: number;
}

/** The buttons for the music and the effects, and the flags of the languages, on top of every other scene. */
export class SoundButtonsScene extends Phaser.Scene {
  private images!: Record<SoundKind, Phaser.GameObjects.Image>;
  private flags!: Flags;

  constructor() {
    super(SceneKey.SoundButtons);
  }

  create(): void {
    this.images = {
      [SoundKind.Music]: this.addButton(SoundKind.Music, LEFT),
      [SoundKind.Effects]: this.addButton(SoundKind.Effects, LEFT + SOUND_BUTTON.frameWidth + GAP),
    };
    this.flags = new Flags(this);
  }

  languageFlags(): Flag[] {
    return this.flags.snapshot();
  }

  snapshot(): SoundButton[] {
    return [SoundKind.Music, SoundKind.Effects].map((kind) => {
      const { x, y, width, height, frame } = this.images[kind];
      return { kind, on: isOn(kind), picture: frame.name, x: x + width / 2, y: y + height / 2 };
    });
  }

  private addButton(kind: SoundKind, x: number): Phaser.GameObjects.Image {
    const image = this.add
      .image(x, TOP, Asset.SoundButtons, this.picture(kind))
      .setOrigin(0)
      .setInteractive({ useHandCursor: true });
    image.on(Phaser.Input.Events.POINTER_UP, () => {
      setOn(kind, !isOn(kind));
      image.setFrame(this.picture(kind));
      if (kind === SoundKind.Music) applyMusicSetting(this);
      else applyEffectsSetting();
    });
    return image;
  }

  private picture(kind: SoundKind): number {
    return isOn(kind) ? PICTURES[kind].on : PICTURES[kind].off;
  }
}
