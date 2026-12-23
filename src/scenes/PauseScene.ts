import * as Phaser from 'phaser';
import { MenuItem } from '../text/texts';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open, resume, swap } from './open';

const BOX = { width: 400, height: 200 };

/** Lies over a game that stands still. The buttons for the sound and the flags are in it: see SoundButtonsScene. */
export class PauseScene extends Phaser.Scene {
  private list!: ItemList;

  constructor() {
    super(SceneKey.Pause);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  create({ game }: { game: SceneKey }): void {
    const middle = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 };
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05060a, 0.6).setOrigin(0);
    this.add.rectangle(middle.x, middle.y, BOX.width, BOX.height, 0x0b1026, 0.96).setStrokeStyle(2, 0x8d8fb8);
    this.add.text(middle.x, middle.y - 76, 'PAUSE', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5);
    this.list = new ItemList(this, middle.x, middle.y + 16, [
      { item: MenuItem.Resume, press: () => resume(this, game) },
      { item: MenuItem.Collection, press: () => swap(this, SceneKey.Collection, { game }) },
      { item: MenuItem.ToMenu, press: () => open(this, SceneKey.Menu) },
    ]);
    onKey(this, KeyName.Escape, () => resume(this, game));
  }
}
