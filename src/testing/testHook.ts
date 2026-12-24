import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Milestone, milestones } from '../milestones';
import { BootScene } from '../scenes/BootScene';
import { BoothScene } from '../scenes/BoothScene';
import { CellarScene, type CellarSnapshot } from '../scenes/CellarScene';
import { StagesScene } from '../scenes/StagesScene';
import { CollectionScene } from '../scenes/CollectionScene';
import { DoorScene, type DoorSnapshot } from '../scenes/DoorScene';
import { LandingScene, type LandingSnapshot } from '../scenes/LandingScene';
import { LevelsScene } from '../scenes/LevelsScene';
import { SceneKey } from '../scenes/keys';
import { open } from '../scenes/open';
import { MenuScene } from '../scenes/MenuScene';
import { PauseScene } from '../scenes/PauseScene';
import { PitScene, type PitSnapshot } from '../scenes/PitScene';
import { RaceScene, type RaceSnapshot } from '../scenes/RaceScene';
import { BeachScene, type BeachSnapshot } from '../scenes/BeachScene';
import { TableScene, type TableSnapshot } from '../scenes/TableScene';
import { ICON_NAME } from '../ui/CollectableIcon';
import { WoodScene, type WoodSnapshot } from '../scenes/WoodScene';
import { BurrowScene, type BurrowSnapshot } from '../scenes/BurrowScene';
import { CardsScene, type CardsSnapshot } from '../scenes/CardsScene';
import { CaterpillarScene, type CaterpillarSnapshot } from '../scenes/CaterpillarScene';
import { CloudsScene, type CloudsSnapshot } from '../scenes/CloudsScene';
import { PartyScene, type TeaSnapshot } from '../scenes/PartyScene';
import { RiverScene, type RiverSnapshot } from '../scenes/RiverScene';
import { type SoundButton, SoundButtonsScene } from '../scenes/SoundButtonsScene';
import { StoryScene, type StorySnapshot } from '../scenes/StoryScene';
import { volume } from '../sound/settings';
import type { Flag } from '../ui/Flags';

export interface TextSnapshot {
  text: string;
  /** The middle of the text, in game pixels. */
  x: number;
  y: number;
  height: number;
}

export interface GameSnapshot {
  /** The open scenes, but for the sound buttons, which are on top of all of them. */
  scenes: string[];
  /** The texts on screen. */
  texts: TextSnapshot[];
  /** What can be switched off in the collection of the menu. */
  switches: { what: string; on: boolean }[];
  /** The selected item of the menu or of the credits. */
  selected: string | null;
  pit: PitSnapshot | null;
  music: { playing: boolean; loop: boolean; seek: number; mute: boolean; volume: number };
  /** The keys of all sounds that play and are not muted. */
  audible: string[];
  soundButtons: SoundButton[];
  flags: Flag[];
  story: StorySnapshot | null;
  /** The number chosen at the booth. */
  bet: number | null;
  race: RaceSnapshot | null;
  cellar: CellarSnapshot | null;
  landing: LandingSnapshot | null;
  door: DoorSnapshot | null;
  river: RiverSnapshot | null;
  beach: BeachSnapshot | null;
  table: TableSnapshot | null;
  wood: WoodSnapshot | null;
  /** The icon of the collectable of this stage: missing or found. */
  collectable: string | null;
  /** The tea party, and the fight after it. */
  tea: TeaSnapshot | null;
  caterpillar: CaterpillarSnapshot | null;
  clouds: CloudsSnapshot | null;
  burrow: BurrowSnapshot | null;
  cards: CardsSnapshot | null;
  /** What is set for the whole game, from 0 to 1. The browser itself tells it only a moment later. */
  volume: number;
  /** Where to click for each step of the volume. */
  volumeSteps: { x: number; y: number }[];
  /** How many effects have been played. */
  effects: number;
}

export interface TestHook {
  /** The menu is up and the game's clock is stopped. */
  ready: Promise<void>;
  /** Resolves with the first failure the game reported. */
  failed(): Promise<string>;
  /** Resolves when the browser lets the game be heard. */
  soundOn(): Promise<void>;
  /** Resolves when the voices of the first other language are loaded. */
  voices(): Promise<void>;
  /** What the screen shows before the game is ready: its words, null until there are letters for them, and the part of the bar that is full. */
  loading(): { words: string | null; part: number } | null;
  /** Runs game time forward by hand, in 1/60 s steps, and returns the state after. */
  advance(ms: number): GameSnapshot;
  state(): GameSnapshot;
  /** From the first screen, without a press. */
  openMenu(): void;
  /** Goes to a screen at once. */
  show(scene: SceneKey): void;
  /** The mean brightness, 0 to 255, of a band of the picture; heights are in game pixels. */
  brightness(top: number, height: number): number;
  /** How many different frames each walk of Elfos has. */
  walkFrames(): Record<Walk, number>;
}

declare global {
  interface Window {
    gameTest: TestHook;
  }
}

const STEP_MS = 1000 / 60;

/** Puts the game on a virtual clock and a fixed seed. The clock is patched before the game starts. */
export function installTestHook(startGame: (seed: Phaser.Types.Core.GameConfig['seed']) => Phaser.Game): void {
  let elapsed = 0;
  const dateStart = Date.now();
  const performanceStart = performance.now();
  // TweenManager reads Date.now() itself: without this tweens would stay on real time
  Date.now = () => dateStart + elapsed;
  performance.now = () => performanceStart + elapsed;

  const game = startGame(['test-seed']);

  let effects = 0;
  game.events.once(Phaser.Core.Events.READY, () => {
    // The music is an object of its own; what goes through play() is an effect
    const play = game.sound.play.bind(game.sound);
    game.sound.play = (key, extra) => {
      effects += 1;
      return play(key, extra);
    };
  });

  const step = (): void => {
    elapsed += STEP_MS;
    game.step(performance.now(), STEP_MS);
  };

  const state = (): GameSnapshot => {
    const all = game.scene.getScenes(true);
    const buttons = all.find((scene) => scene instanceof SoundButtonsScene);
    const scenes = all.filter((scene) => scene !== buttons);
    const texts = all
      .flatMap((scene) => scene.children.getAll())
      .flatMap((child) => (child instanceof Phaser.GameObjects.Container ? (child.visible ? child.list : []) : [child]))
      .filter((child) => child instanceof Phaser.GameObjects.Text)
      .filter((text) => text.visible && text.alpha > 0 && text.text !== '')
      .map((text) => {
        const { centerX, centerY, height } = text.getBounds();
        return { text: text.text, x: centerX, y: centerY, height };
      });
    const list = scenes.find((scene) => scene instanceof MenuScene || scene instanceof StagesScene || scene instanceof CollectionScene || scene instanceof LevelsScene || scene instanceof PauseScene);
    const pit = scenes.find((scene) => scene instanceof PitScene);
    const music = game.sound.get<Phaser.Sound.WebAudioSound>(Asset.MenuMusic);
    const story = scenes.find((scene) => scene instanceof StoryScene);
    const cellar = scenes.find((scene) => scene instanceof CellarScene);
    const landing = scenes.find((scene) => scene instanceof LandingScene);
    const door = scenes.find((scene) => scene instanceof DoorScene);
    const river = scenes.find((scene) => scene instanceof RiverScene);
    const beach = scenes.find((scene) => scene instanceof BeachScene);
    const table = scenes.find((scene) => scene instanceof TableScene);
    const icon = scenes.map((scene) => scene.children.getByName(ICON_NAME)).find((object) => object !== null);
    const wood = scenes.find((scene) => scene instanceof WoodScene);
    const tea = scenes.find((scene) => scene instanceof PartyScene);
    const caterpillar = scenes.find((scene) => scene instanceof CaterpillarScene);
    const clouds = scenes.find((scene) => scene instanceof CloudsScene);
    const burrow = scenes.find((scene) => scene instanceof BurrowScene);
    const cards = scenes.find((scene) => scene instanceof CardsScene);
    const booth = scenes.find((scene) => scene instanceof BoothScene);
    const race = scenes.find((scene) => scene instanceof RaceScene);
    if (buttons === undefined) throw new Error('the buttons are not on screen');
    return {
      audible: game.sound.getAllPlaying().filter((sound) => sound.currentConfig.mute !== true).map((sound) => sound.key),
      scenes: scenes.map((scene) => scene.scene.key),
      texts,
      switches: list instanceof CollectionScene ? list.switches : [],
      selected: list === undefined ? null : list.selected,
      pit: pit === undefined ? null : pit.snapshot(),
      music: music === null
        ? { playing: false, loop: false, seek: 0, mute: false, volume: 0 }
        : { playing: music.isPlaying, loop: music.loop, seek: music.seek, mute: music.currentConfig.mute === true, volume: music.currentConfig.volume ?? 1 },
      soundButtons: buttons.snapshot(),
      flags: buttons.languageFlags(),
      story: story === undefined ? null : story.snapshot(),
      bet: booth === undefined ? null : booth.number,
      race: race === undefined ? null : race.snapshot(),
      cellar: cellar === undefined ? null : cellar.snapshot(),
      landing: landing === undefined ? null : landing.snapshot(),
      door: door === undefined ? null : door.snapshot(),
      river: river === undefined ? null : river.snapshot(),
      beach: beach === undefined ? null : beach.snapshot(),
      table: table === undefined ? null : table.snapshot(),
      wood: wood === undefined ? null : wood.snapshot(),
      collectable: icon === undefined ? null : String(icon.state),
      tea: tea === undefined ? null : tea.snapshot(),
      caterpillar: caterpillar === undefined ? null : caterpillar.snapshot(),
      clouds: clouds === undefined ? null : clouds.snapshot(),
      burrow: burrow === undefined ? null : burrow.snapshot(),
      cards: cards === undefined ? null : cards.snapshot(),
      volume: volume(),
      volumeSteps: buttons.volumeSteps(),
      effects,
    };
  };

  window.gameTest = {
    ready: milestones.when(Milestone.Ready).then(() => {
      game.loop.sleep();
      // The pit is launched by the menu and is created in the step after it
      step();
    }),
    failed: () => milestones.when(Milestone.Failed),
    soundOn: () => milestones.when(Milestone.SoundOn),
    async voices() {
      let loaded = false;
      const done = milestones.when(Milestone.Voices).then(() => {
        loaded = true;
      });
      // The loader asks for its next files only when the game runs
      const run = (): void => {
        if (loaded) return;
        step();
        requestAnimationFrame(run);
      };
      run();
      await done;
    },
    loading() {
      const boot = game.scene.getScenes(false).find((scene) => scene instanceof BootScene);
      if (boot === undefined || boot.loading === undefined) return null;
      return { words: boot.loading.words, part: boot.loading.part };
    },
    advance(ms) {
      for (let t = 0; t < ms; t += STEP_MS) step();
      return state();
    },
    state,
    openMenu() {
      open(game.scene.getScene(SceneKey.Disclosure), SceneKey.Menu);
      step();
      // The pit is launched by the menu and is created in the step after it
      step();
    },
    show(scene) {
      const now = game.scene.getScenes(true).find(({ sys }) => sys.settings.key !== SceneKey.SoundButtons && sys.settings.key !== SceneKey.Pit);
      if (now === undefined) throw new Error('there is no screen to leave');
      open(now, scene);
    },
    brightness(top, height) {
      // WebGL keeps the picture only until the browser shows it: draw it anew and copy it at once
      step();
      const copy = document.createElement('canvas');
      copy.width = game.canvas.width;
      copy.height = height;
      const context = copy.getContext('2d');
      if (context === null) throw new Error('no 2d context to read the picture with');
      context.drawImage(game.canvas, 0, -top);
      const { data } = context.getImageData(0, 0, copy.width, copy.height);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
      return sum / (data.length / 4);
    },
    walkFrames() {
      const count = (walk: Walk): number => {
        const animation = game.anims.get(walk);
        if (animation === undefined) throw new Error(`there is no animation ${walk}`);
        return new Set(animation.frames.map((frame) => frame.textureFrame)).size;
      };
      return {
        [Walk.Down]: count(Walk.Down),
        [Walk.Left]: count(Walk.Left),
        [Walk.Right]: count(Walk.Right),
        [Walk.Up]: count(Walk.Up),
      };
    },
  };
}
