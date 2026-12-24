import * as Phaser from 'phaser';
import { Asset, SOUND_BUTTON } from '../assets';
import { applyLasting } from '../sound/effects';
import { Milestone, milestones } from '../milestones';
import { loadSpoken } from '../sound/voices';
import { applyMusicSetting } from '../sound/music';
import { applyVolume, isOn, setOn, SoundKind } from '../sound/settings';
import { language, onLanguageChange } from '../text/language';
import { reportFailure } from '../failures';
import { type Flag, Flags } from '../ui/Flags';
import { KeyName, onKey, onWord } from '../ui/onKey';
import { VolumeBar } from '../ui/VolumeBar';
import { Colour, FontSize, textStyle } from '../view';
import { SceneKey } from './keys';
import { open, pause } from './open';

const LEFT = 4;
const TOP = 4;
const GAP = 4;
/** Where the volume begins, from the first button. */
const BAR_AT = 122;

/** The pictures of the story, with words at the bottom. */
const PICTURES_OF_STORY: readonly SceneKey[] = [SceneKey.Story, SceneKey.Wood, SceneKey.Table, SceneKey.Hollow, SceneKey.Roses, SceneKey.Epilogue];
/** What can be paused. */
const GAMES: readonly SceneKey[] = [
  ...PICTURES_OF_STORY, SceneKey.Fall,
  SceneKey.Booth, SceneKey.Race, SceneKey.Cellar, SceneKey.Landing, SceneKey.Door, SceneKey.River, SceneKey.Beach, SceneKey.Tea,
  SceneKey.Host, SceneKey.Caterpillar, SceneKey.Clouds, SceneKey.Burrow, SceneKey.Cards,
];
/** Where all is in the pause. */
const IN_PAUSE = { left: 142, top: 142, flags: { right: 498, y: 149 } };
const PAUSE_TEXTURE = 'pause-button';
const PAUSE_SIZE = 24;
/** The pause button is at the bottom left; higher where words stand there. */
const PAUSE_Y = 328;
const PAUSE_TOP = 8;
const PAUSE_ABOVE: Partial<Record<SceneKey, number>> = { [SceneKey.Race]: PAUSE_TOP, [SceneKey.Cellar]: PAUSE_TOP, [SceneKey.Door]: 204, [SceneKey.Caterpillar]: 210, [SceneKey.Tea]: 312, [SceneKey.Host]: 312 };

/** "elfos", typed anywhere, leads to all the levels. */
const CHEAT = ['KeyE', 'KeyL', 'KeyF', 'KeyO', 'KeyS'];

enum Layout {
  /** In the corners of the menu. */
  Corners = 'corners',
  InPause = 'inPause',
  /** Only the button that pauses. */
  Game = 'game',
  /** Other screens have none of it. */
  Nothing = 'nothing',
}

/** Stands at the lower right of the button for the voices: a machine speaks them. */
const AI = { words: 'AI', right: 3, bottom: 2, edge: 4 };

/** From left to right. */
const KINDS = [SoundKind.Music, SoundKind.Effects, SoundKind.Voices];
const PITCH = SOUND_BUTTON.frameWidth + GAP;

/** Frames of the sheet of pictures. */
const PICTURES: Record<SoundKind, { on: number; off: number }> = {
  [SoundKind.Music]: { on: 0, off: 1 },
  [SoundKind.Effects]: { on: 2, off: 3 },
  [SoundKind.Voices]: { on: 4, off: 5 },
};

export interface SoundButton {
  kind: SoundKind;
  on: boolean;
  picture: Phaser.Textures.Frame['name'];
  /** The middle of the button, in game pixels. */
  x: number;
  y: number;
  visible: boolean;
}

/** The buttons for the music, the effects and the voices, and the flags of the languages, in the menu and in the pause; during a game and the story only a button for the pause. */
export class SoundButtonsScene extends Phaser.Scene {
  private images!: Record<SoundKind, Phaser.GameObjects.Image>;
  private aiMark!: Phaser.GameObjects.Text;
  private flags!: Flags;
  private volumeBar!: VolumeBar;
  private pauseButton!: Phaser.GameObjects.Image;
  private placed = Layout.Corners;

  constructor() {
    super(SceneKey.SoundButtons);
  }

  create(): void {
    this.images = {
      [SoundKind.Music]: this.addButton(SoundKind.Music, LEFT),
      [SoundKind.Effects]: this.addButton(SoundKind.Effects, LEFT + PITCH),
      [SoundKind.Voices]: this.addButton(SoundKind.Voices, LEFT + PITCH * 2),
    };
    this.aiMark = this.add.text(0, 0, AI.words, textStyle(FontSize.Small, Colour.Text)).setOrigin(1).setStroke('#0b1026', AI.edge);
    this.markVoices();
    this.flags = new Flags(this);
    this.volumeBar = new VolumeBar(this).place(LEFT + BAR_AT, TOP + 4);
    applyVolume(this);
    onKey(this, KeyName.Left, () => this.changeVolume(-1));
    onKey(this, KeyName.Right, () => this.changeVolume(1));
    this.pauseButton = this.add
      .image(LEFT + 4, PAUSE_Y, pauseTexture(this))
      .setOrigin(0)
      .setVisible(false)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_UP, () => {
        const game = this.running();
        if (game !== undefined) pause(this.scene.get(game));
      });
    this.placed = Layout.Corners;
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      reportFailure(`loading ${file.key}`, `cannot load ${String(file.url)}`);
    });
    this.load.on(Phaser.Loader.Events.COMPLETE, () => milestones.emit(Milestone.Voices, undefined));
    onLanguageChange(this, () => {
      loadSpoken(this, language());
      this.load.start();
    });
    onWord(this, CHEAT, () => this.openLevels());
  }

  private openLevels(): void {
    const screen = this.scene.manager.getScenes(true).find(({ scene }) => ![SceneKey.SoundButtons, SceneKey.Pit, SceneKey.Boot, SceneKey.Disclosure, SceneKey.Levels].some((key) => key === scene.key));
    if (screen !== undefined) open(screen, SceneKey.Levels);
  }

  override update(): void {
    const layout = this.layout();
    if (layout !== this.placed) this.place(layout);
    const game = this.running();
    if (game !== undefined) this.pauseButton.setY(PICTURES_OF_STORY.includes(game) ? PAUSE_TOP : (PAUSE_ABOVE[game] ?? PAUSE_Y));
  }

  private layout(): Layout {
    if (this.scene.isActive(SceneKey.Pause)) return Layout.InPause;
    if (this.scene.isActive(SceneKey.Menu)) return Layout.Corners;
    return this.running() === undefined ? Layout.Nothing : Layout.Game;
  }

  /** With the arrow keys, where nothing else uses them. */
  private changeVolume(steps: number): void {
    if (this.placed === Layout.InPause || this.scene.isActive(SceneKey.Menu)) this.volumeBar.change(steps);
  }

  volumeSteps(): { x: number; y: number }[] {
    return this.volumeBar.steps;
  }

  /** The game that runs. */
  private running(): SceneKey | undefined {
    return GAMES.find((key) => this.scene.isActive(key));
  }

  private place(layout: Layout): void {
    this.placed = layout;
    const isShown = layout === Layout.Corners || layout === Layout.InPause;
    const { left, top } = layout === Layout.InPause ? IN_PAUSE : { left: LEFT, top: TOP };
    KINDS.forEach((kind, i) => this.images[kind].setPosition(left + i * PITCH, top).setVisible(isShown));
    this.markVoices();
    this.volumeBar.place(left + BAR_AT, top + 4).setVisible(isShown);
    if (layout === Layout.InPause) this.flags.place(IN_PAUSE.flags);
    else this.flags.place();
    this.flags.setVisible(isShown);
    this.pauseButton.setVisible(layout === Layout.Game);
  }

  private markVoices(): void {
    const { x, y, width, height, visible } = this.images[SoundKind.Voices];
    this.aiMark.setPosition(x + width + AI.right, y + height + AI.bottom).setVisible(visible);
  }

  languageFlags(): Flag[] {
    return this.flags.snapshot();
  }

  snapshot(): SoundButton[] {
    return KINDS.map((kind) => {
      const { x, y, width, height, frame, visible } = this.images[kind];
      return { kind, on: isOn(kind), picture: frame.name, x: x + width / 2, y: y + height / 2, visible };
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
      else applyLasting();
    });
    return image;
  }

  private picture(kind: SoundKind): number {
    return isOn(kind) ? PICTURES[kind].on : PICTURES[kind].off;
  }
}

function pauseTexture(scene: Phaser.Scene): string {
  if (scene.textures.exists(PAUSE_TEXTURE)) return PAUSE_TEXTURE;
  const canvas = scene.textures.createCanvas(PAUSE_TEXTURE, PAUSE_SIZE, PAUSE_SIZE);
  if (canvas === null) throw new Error('cannot create the texture of the pause button');
  for (const [colour, inset] of [['#0b1026', 0], ['#ffd23f', 2]] as const) {
    canvas.context.fillStyle = colour;
    for (const x of [3, 13]) canvas.context.fillRect(x + inset, 2 + inset, 8 - inset * 2, PAUSE_SIZE - 4 - inset * 2);
  }
  canvas.refresh();
  return PAUSE_TEXTURE;
}
