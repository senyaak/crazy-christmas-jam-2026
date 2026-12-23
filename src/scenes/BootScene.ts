import * as Phaser from 'phaser';
import { Asset, INTRO_PICTURES, introLine, REINDEER, SOUND_BUTTON } from '../assets';
import { reportFailure } from '../failures';
import { Language } from '../text/language';
import { FONT } from '../view';
import { SceneKey } from './keys';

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
    this.load.animation(Asset.ElfosAnimations, 'gen/elfos.anims.json');
    this.load.spritesheet(Asset.ElfosFalling, 'gen/elfos-falling.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet(Asset.SoundButtons, 'gen/sound-buttons.png', SOUND_BUTTON);
    this.load.image(Asset.PitWall, 'gen/pit-wall.png');
    this.load.image(Asset.PitBack, 'gen/pit-back.png');
    this.load.image(Asset.Booth, 'gen/booth.png');
    this.load.image(Asset.Stand, 'gen/race-stand.png');
    this.load.image(Asset.Shouting, 'gen/elfos-shouting.png');
    this.load.spritesheet(Asset.Reindeer, 'gen/reindeer.png', REINDEER);
    INTRO_PICTURES.forEach((picture, frame) => {
      if (picture !== null) this.load.image(picture, `gen/${picture}.png`);
      for (const language of Object.values(Language)) {
        this.load.audio(introLine(frame, language), `gen/voice/${introLine(frame, language)}.mp3`);
      }
    });
    for (const track of [Asset.IntroMusic, Asset.LobbyMusic, Asset.RaceMusic]) this.load.audio(track, `gen/${track}.mp3`);
    this.load.audio(Asset.MenuMusic, ['bundle/menu-circus.ogg', 'bundle/menu-circus.mp3']);
    for (const effect of [Asset.Bump1, Asset.Bump2, Asset.Bump3, Asset.Crowd, Asset.Chatter, Asset.Gallop, Asset.Good, Asset.Bad, Asset.Won]) {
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
