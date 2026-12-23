import * as Phaser from 'phaser';
import { onLanguageChange, texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open } from './open';

/** Also the AI disclosure that rule 7 of the jam asks for. */
export class CreditsScene extends Phaser.Scene {
  private list!: ItemList;

  constructor() {
    super(SceneKey.Credits);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  create(): void {
    // The pit goes on behind: the panel only darkens it
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 440, GAME_HEIGHT - 24, 0x0b1026, 0.88).setStrokeStyle(2, 0x8d8fb8);
    const title = this.add
      .text(GAME_WIDTH / 2, 28, '', textStyle(FontSize.Normal, Colour.Selected))
      .setOrigin(0.5, 0);
    const list = this.add
      .text(GAME_WIDTH / 2, 60, '', { ...textStyle(FontSize.Small, Colour.Text), align: 'center', lineSpacing: 4 })
      .setOrigin(0.5, 0);

    const show = (): void => {
      title.setText(texts().menu.items[MenuItem.Credits]);
      list.setText([...texts().menu.credits]);
    };
    show();
    onLanguageChange(this, show);

    const back = (): void => {
      open(this, SceneKey.Menu);
    };
    this.list = new ItemList(this, GAME_WIDTH / 2, 316, [{ item: MenuItem.Back, press: back }]);
    onKey(this, KeyName.Escape, back);
  }
}
