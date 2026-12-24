import * as Phaser from 'phaser';
import { texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { CreditRoll } from '../ui/CreditRoll';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { GAME_HEIGHT, GAME_WIDTH } from '../view';
import { SceneKey } from './keys';
import { open } from './open';

/** Also the AI disclosure that rule 7 of the jam asks for: it is there from the beginning. */
const ROLL = { top: 14, bottom: 306, from: 38, waits: 2500, title: (): string => texts().menu.items[MenuItem.Credits] };

export class CreditsScene extends Phaser.Scene {
  private list!: ItemList;
  private roll!: CreditRoll;

  constructor() {
    super(SceneKey.Credits);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  create(): void {
    // The pit goes on behind: the panel only darkens it
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 440, GAME_HEIGHT - 24, 0x0b1026, 0.88).setStrokeStyle(2, 0x8d8fb8);
    this.roll = new CreditRoll(this, ROLL);
    const back = (): void => {
      open(this, SceneKey.Menu);
    };
    this.list = new ItemList(this, GAME_WIDTH / 2, 316, [{ item: MenuItem.Back, press: back }]);
    onKey(this, KeyName.Escape, back);
  }

  override update(_time: number, delta: number): void {
    this.roll.update(delta);
  }
}
