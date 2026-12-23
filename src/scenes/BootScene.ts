import * as Phaser from 'phaser';
import { Asset, SOUND_BUTTON } from '../assets';
import { reportFailure } from '../failures';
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
    this.load.audio(Asset.MenuMusic, ['bundle/menu-circus.ogg', 'bundle/menu-circus.mp3']);
    for (const bump of [Asset.Bump1, Asset.Bump2, Asset.Bump3]) {
      this.load.audio(bump, [`bundle/${bump}.ogg`, `bundle/${bump}.mp3`]);
    }
  }

  create(): void {
    this.scene.launch(SceneKey.SoundButtons);
    this.scene.start(SceneKey.Menu);
  }
}
