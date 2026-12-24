import * as Phaser from 'phaser';
import { Achievement, Collectable, hasAchieved, hasFound } from '../save';
import { onLanguageChange, texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { CollectableIcon } from '../ui/CollectableIcon';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open, swap } from './open';

const PANEL = { width: 440, height: GAME_HEIGHT - 72 };
const ROW = { top: 104, every: 47, icon: 146, words: 180 };
const STAR = { inner: 6, outer: 14 };
const BACK_Y = 288;

/** Everything that is hidden in the game, and what is still to be found; under it what was achieved. It is opened from the menu, or from the pause of a game. */
export class CollectionScene extends Phaser.Scene {
  private list!: ItemList;

  constructor() {
    super(SceneKey.Collection);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  create({ game }: { game: SceneKey | null }): void {
    // Behind the menu is the pit, which may be seen
    if (game !== null) this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05060a, 0.8).setOrigin(0);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, PANEL.width, PANEL.height, 0x0b1026, 0.94).setStrokeStyle(2, 0x8d8fb8);
    const title = this.add.text(GAME_WIDTH / 2, 52, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5, 0);
    const rows = Object.values(Collectable).map((what, i) => {
      const y = ROW.top + i * ROW.every;
      new CollectableIcon(this, what, { x: ROW.icon, y });
      const isFound = hasFound(what);
      return {
        what, isFound,
        name: this.add.text(ROW.words, y - 15, '', textStyle(FontSize.Normal, isFound ? Colour.Text : Colour.Muted)),
        about: this.add.text(ROW.words, y + 7, '', textStyle(FontSize.Small, isFound ? Colour.Selected : Colour.Muted)),
      };
    });
    const achieved = Object.values(Achievement).filter(hasAchieved).map((what, i) => {
      const y = ROW.top + (rows.length + i) * ROW.every;
      this.add.star(ROW.icon, y, 5, STAR.inner, STAR.outer, 0xffd23f);
      return { what, name: this.add.text(ROW.words, y - 15, '', textStyle(FontSize.Normal, Colour.Text)), about: this.add.text(ROW.words, y + 7, '', textStyle(FontSize.Small, Colour.Selected)) };
    });
    const show = (): void => {
      const { items, collection } = texts().menu;
      title.setText(items[MenuItem.Collection]);
      for (const { what, isFound, name, about } of rows) {
        name.setText(isFound ? collection.things[what].name : '???');
        about.setText(isFound ? collection.things[what].about : collection.missing);
      }
      for (const { what, name, about } of achieved) {
        name.setText(collection.achievements[what].name);
        about.setText(collection.achievements[what].about);
      }
    };
    show();
    onLanguageChange(this, show);

    const back = (): void => {
      if (game === null) open(this, SceneKey.Menu);
      else swap(this, SceneKey.Pause, { game });
    };
    this.list = new ItemList(this, GAME_WIDTH / 2, BACK_Y, [{ item: MenuItem.Back, press: back }]);
    onKey(this, KeyName.Escape, back);
  }
}
