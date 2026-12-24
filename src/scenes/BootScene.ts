import * as Phaser from 'phaser';
import { Asset, BIRD, REINDEER, SMOKER, SOUND_BUTTON } from '../assets';
import { reportFailure } from '../failures';
import { Line, spoken, STORIES } from '../story/stories';
import { Language } from '../text/language';
import { FONT } from '../view';
import { SceneKey } from './keys';

const BEYOND_THE_RIVER = [
  Asset.Beach, Asset.Wood, Asset.TeaWood, Asset.TeaCup, Asset.TeaPlate, Asset.TeaBee, Asset.TeaCheese, Asset.TeaPot, Asset.TeaCake, Asset.TeaChicken, Asset.TeaBones, Asset.TeaBody, Asset.TeaHead, Asset.TeaSkull, Asset.TeaHat, Asset.TeaChair,
  Asset.Cloud, Asset.SmallCloud, Asset.Pouch, Asset.Smoke, Asset.Fog, Asset.Sky, Asset.Moon, Asset.Trunk, Asset.Branch, Asset.Log, Asset.Twig,
];

/** Loads everything, then opens the menu. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKey.Boot);
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      reportFailure(`loading ${file.key}`, `cannot load ${String(file.url)}`);
    });
    this.load.font(FONT, 'fonts/PressStart2P-Regular.ttf', 'truetype');
    this.load.atlas(Asset.Elfos, 'gen/elfos.png', 'gen/elfos.atlas.json');
    this.load.atlas(Asset.TeaSquirrel, 'gen/tea-squirrel.png', 'gen/tea-squirrel.atlas.json');
    this.load.spritesheet(Asset.TeaChipmunk, 'gen/tea-chipmunk.png', { frameWidth: 72, frameHeight: 56 });
    this.load.animation(Asset.ElfosAnimations, 'gen/elfos.anims.json');
    this.load.spritesheet(Asset.ElfosPoke, 'gen/elfos-poke.png', { frameWidth: 40, frameHeight: 32 });
    this.load.spritesheet(Asset.ElfosFalling, 'gen/elfos-falling.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet(Asset.SoundButtons, 'gen/sound-buttons.png', SOUND_BUTTON);
    this.load.spritesheet(Asset.Caterpillar, 'gen/caterpillar.png', SMOKER);
    this.load.spritesheet(Asset.Pelican, 'gen/pelican.png', BIRD);
    this.load.image(Asset.PitWall, 'gen/pit-wall.png');
    this.load.spritesheet(Asset.ElfosDrowning, 'gen/elfos-drowning.png', { frameWidth: 32, frameHeight: 32 });
    this.load.image(Asset.PitBack, 'gen/pit-back.png');
    this.load.image(Asset.Booth, 'gen/booth.png');
    this.load.image(Asset.Stand, 'gen/race-stand.png');
    this.load.image(Asset.Shouting, 'gen/elfos-shouting.png');
    this.load.spritesheet(Asset.Reindeer, 'gen/reindeer.png', REINDEER);
    this.load.spritesheet(Asset.RiverBoulders, 'gen/river-boulders.png', { frameWidth: 25, frameHeight: 26 });
    this.load.image(Asset.Cellar, 'gen/cellar.png');
    for (const picture of [Asset.Landing, Asset.DoorOpen, Asset.DoorLeaf, Asset.FloodWave, Asset.RiverFire, Asset.RiverRock, Asset.RiverCrab, Asset.RiverGull, Asset.RiverDodo, Asset.RiverShoe, ...BEYOND_THE_RIVER]) this.load.image(picture, `gen/${picture}.png`);
    const pictures = Object.values(STORIES).flatMap((story) => story.frames.map((frame) => frame.picture));
    for (const picture of new Set(pictures)) if (picture !== null) this.load.image(picture, `gen/${picture}.png`);
    for (const line of Object.values(Line)) {
      for (const language of Object.values(Language)) this.load.audio(spoken(line, language), `gen/voice/${spoken(line, language)}.mp3`);
    }
    for (const track of [Asset.IntroMusic, Asset.LobbyMusic, Asset.RaceMusic, Asset.CellarMusic, Asset.SurfMusic, Asset.TeaMusic, Asset.WonderlandMusic, Asset.CaterpillarMusic, Asset.SkyMusic]) this.load.audio(track, `gen/${track}.mp3`);
    for (const sound of [Asset.Kettle, Asset.Pop]) this.load.audio(sound, `gen/${sound}.mp3`);
    this.load.audio(Asset.MenuMusic, ['bundle/menu-circus.ogg', 'bundle/menu-circus.mp3']);
    for (const effect of [
      Asset.Bump1, Asset.Bump2, Asset.Bump3, Asset.Crowd, Asset.Chatter, Asset.Gallop, Asset.Good, Asset.Bad, Asset.Won, Asset.Fall,
      Asset.Slap, Asset.Shock, Asset.Key, Asset.Robot, Asset.Hatch, Asset.Clank, Asset.Splash, Asset.Rumble, Asset.Wave, Asset.River, Asset.Whoosh,
      Asset.Smash, Asset.Squeak, Asset.Buzz, Asset.Sizzle, Asset.Hop,
    ]) {
      this.load.audio(effect, [`bundle/${effect}.ogg`, `bundle/${effect}.mp3`]);
    }
  }

  create(): void {
    // Else the page around the game scrolls with them
    if (this.input.keyboard !== null) this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT');
    this.scene.launch(SceneKey.SoundButtons);
    this.scene.start(SceneKey.Menu);
  }
}
