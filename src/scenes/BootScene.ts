import * as Phaser from 'phaser';
import { Asset, BIRD, REINDEER, SMOKER, SOUND_BUTTON } from '../assets';
import { Loading } from '../ui/Loading';
import { reportFailure } from '../failures';
import { fileUrl, soundUrls } from '../files';
import { loadSpoken } from '../sound/voices';
import { STORIES } from '../story/stories';
import { language } from '../text/language';
import { FONT } from '../view';
import { Milestone, milestones } from '../milestones';
import { goOn, readSession } from '../session';
import { SceneKey } from './keys';
import { pause } from './open';

const BEYOND_THE_RIVER = [
  Asset.Beach, Asset.Wood, Asset.TeaWood, Asset.TeaCup, Asset.TeaPlate, Asset.TeaBee, Asset.TeaCheese, Asset.TeaPot, Asset.TeaCake, Asset.TeaChicken, Asset.TeaBones, Asset.TeaBody, Asset.TeaHead, Asset.TeaSkull, Asset.TeaHat, Asset.TeaChair,
  Asset.Cloud, Asset.SmallCloud, Asset.Pouch, Asset.Smoke, Asset.Fog, Asset.Sky, Asset.Moon, Asset.Trunk, Asset.Branch, Asset.Log, Asset.Twig, Asset.Hollow, Asset.Owl,
  Asset.OakLedge, Asset.OakLeaves, Asset.OwlHead, Asset.CardsLawn, Asset.CardsBody, Asset.CardsLegs, Asset.CardHearts, Asset.CardSpades, Asset.CardDiamonds, Asset.CardClubs, Asset.CardBack, Asset.Queen, Asset.OakBed, Asset.OakTable, Asset.OakDresser, Asset.OakArmchair, Asset.OakPortrait, Asset.OakPortrait2, Asset.Cat1, Asset.Cat2, Asset.CatFrame, Asset.CatEyes, Asset.CatSmile,
];

const MUSIC = [
  Asset.IntroMusic, Asset.LobbyMusic, Asset.RaceMusic, Asset.CellarMusic, Asset.SurfMusic, Asset.TeaMusic, Asset.WonderlandMusic, Asset.CaterpillarMusic, Asset.SkyMusic,
  Asset.JingleMusic, Asset.OakMusic, Asset.BossMusic, Asset.CardsMusic, Asset.RosesMusic, Asset.EpilogueMusic, Asset.CreditsMusic, Asset.SuperMusic,
];

/** Loads everything, then says that AI has helped, before the menu. */
export class BootScene extends Phaser.Scene {
  loading!: Loading;

  constructor() {
    super(SceneKey.Boot);
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      reportFailure(`loading ${file.key}`, `cannot load ${String(file.url)}`);
    });
    this.loading = new Loading(this, [...MUSIC, Asset.MenuMusic]);
    this.load.font(FONT, fileUrl('fonts/PressStart2P-Regular.ttf'), 'truetype');
    this.load.spritesheet(Asset.ElfosFalling, fileUrl('gen/elfos-falling.png'), { frameWidth: 128, frameHeight: 128 });
    this.load.atlas(Asset.Elfos, fileUrl('gen/elfos.png'), fileUrl('gen/elfos.atlas.json'));
    this.load.atlas(Asset.TeaSquirrel, fileUrl('gen/tea-squirrel.png'), fileUrl('gen/tea-squirrel.atlas.json'));
    this.load.spritesheet(Asset.TeaChipmunk, fileUrl('gen/tea-chipmunk.png'), { frameWidth: 72, frameHeight: 56 });
    this.load.animation(Asset.ElfosAnimations, fileUrl('gen/elfos.anims.json'));
    this.load.spritesheet(Asset.ElfosCarrying, fileUrl('gen/elfos-carrying.png'), { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet(Asset.ElfosPoke, fileUrl('gen/elfos-poke.png'), { frameWidth: 40, frameHeight: 32 });
    this.load.spritesheet(Asset.SoundButtons, fileUrl('gen/sound-buttons.png'), SOUND_BUTTON);
    this.load.spritesheet(Asset.Caterpillar, fileUrl('gen/caterpillar.png'), SMOKER);
    this.load.spritesheet(Asset.Pelican, fileUrl('gen/pelican.png'), BIRD);
    this.load.image(Asset.PitWall, fileUrl('gen/pit-wall.png'));
    this.load.spritesheet(Asset.ElfosDrowning, fileUrl('gen/elfos-drowning.png'), { frameWidth: 32, frameHeight: 32 });
    this.load.image(Asset.PitBack, fileUrl('gen/pit-back.png'));
    this.load.image(Asset.Booth, fileUrl('gen/booth.png'));
    this.load.image(Asset.Stand, fileUrl('gen/race-stand.png'));
    this.load.image(Asset.Shouting, fileUrl('gen/elfos-shouting.png'));
    this.load.spritesheet(Asset.Reindeer, fileUrl('gen/reindeer.png'), REINDEER);
    this.load.spritesheet(Asset.RiverBoulders, fileUrl('gen/river-boulders.png'), { frameWidth: 25, frameHeight: 26 });
    this.load.image(Asset.Cellar, fileUrl('gen/cellar.png'));
    for (const picture of [Asset.Landing, Asset.DoorOpen, Asset.DoorLeaf, Asset.FloodWave, Asset.RiverFire, Asset.RiverRock, Asset.RiverCrab, Asset.RiverGull, Asset.RiverDodo, Asset.RiverShoe, ...BEYOND_THE_RIVER]) this.load.image(picture, fileUrl(`gen/${picture}.png`));
    const pictures = Object.values(STORIES).flatMap((story) => story.frames.flatMap(({ picture, dim }) => [picture, dim ?? null]));
    for (const picture of new Set(pictures)) if (picture !== null) this.load.image(picture, fileUrl(`gen/${picture}.png`));
    loadSpoken(this, language());
    for (const track of MUSIC) this.load.audio(track, fileUrl(`gen/${track}.mp3`));
    for (const sound of [Asset.Kettle, Asset.Pop, Asset.Laser]) this.load.audio(sound, fileUrl(`gen/${sound}.mp3`));
    this.load.audio(Asset.MenuMusic, soundUrls('bundle/menu-circus'));
    for (const effect of [
      Asset.Bump1, Asset.Bump2, Asset.Bump3, Asset.Crowd, Asset.Chatter, Asset.Gallop, Asset.Good, Asset.Bad, Asset.Won, Asset.Fall,
      Asset.Slap, Asset.Shock, Asset.Key, Asset.Robot, Asset.Hatch, Asset.Clank, Asset.Splash, Asset.Rumble, Asset.Wave, Asset.River, Asset.Whoosh,
      Asset.Smash, Asset.Squeak, Asset.Buzz, Asset.Sizzle, Asset.Hop, Asset.Hoot, Asset.Claws,
    ]) {
      this.load.audio(effect, soundUrls(`bundle/${effect}`));
    }
  }

  create(): void {
    // Else the page around the game scrolls with them
    if (this.input.keyboard !== null) this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT');
    this.scene.launch(SceneKey.SoundButtons);
    const session = readSession();
    if (session === null || !session.isOpen) {
      this.scene.start(SceneKey.Disclosure);
      return;
    }
    // The page was loaded anew in the middle of a game: it waits there for the player
    goOn();
    const game = this.scene.get(session.scene);
    game.events.once(Phaser.Scenes.Events.CREATE, () => {
      game.cameras.main.resetFX();
      pause(game);
      milestones.emit(Milestone.Ready, undefined);
    });
    this.scene.start(session.scene, session.data);
  }
}
