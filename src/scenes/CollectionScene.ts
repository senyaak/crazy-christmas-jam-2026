import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Achievement, Collectable, hasAchieved, hasFound, isOn, switchOn } from '../save';
import { playEffect } from '../sound/effects';
import { onLanguageChange, texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { CollectableIcon } from '../ui/CollectableIcon';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open, swap } from './open';

const PANEL = { width: 440, height: GAME_HEIGHT - 16 };
const ROW = { top: 62, every: 33, icon: 146, words: 176, size: 30 };
/** The box with the tick, at the end of a row. */
const BOX = { x: 512, size: 16 };
const TICK = [[-5, 0], [-3, 2], [-1, 4], [1, 2], [3, 0], [5, -2]] as const;
const STAR = { inner: 6, outer: 14 };
const BACK_Y = 322;

/** Everything that is hidden in the game, and what is still to be found; under it what was achieved. It is opened from the menu, or from the pause of a game.
 * In the menu everything that is found can be switched off and on. */
export class CollectionScene extends Phaser.Scene {
  private list!: ItemList;
  /** The number of the row that is selected; after the last one comes the list. */
  private row = 0;
  private boxes: { what: Collectable; draw(isSelected: boolean): void }[] = [];

  constructor() {
    super(SceneKey.Collection);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  get switches(): { what: Collectable; on: boolean }[] {
    return this.boxes.map(({ what }) => ({ what, on: isOn(what) }));
  }

  create({ game }: { game: SceneKey | null }): void {
    this.boxes = [];
    // Behind the menu is the pit, which may be seen
    if (game !== null) this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05060a, 0.8).setOrigin(0);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, PANEL.width, PANEL.height, 0x0b1026, 0.94).setStrokeStyle(2, 0x8d8fb8);
    const title = this.add.text(GAME_WIDTH / 2, 18, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5, 0);
    const rows = Object.values(Collectable).map((what, i) => {
      const y = ROW.top + i * ROW.every;
      new CollectableIcon(this, what, { x: ROW.icon, y, size: ROW.size });
      const isFound = hasFound(what);
      if (isFound && game === null) this.addBox(what, y);
      return {
        what, isFound,
        name: this.add.text(ROW.words, y - 13, '', textStyle(FontSize.Normal, isFound ? Colour.Text : Colour.Muted)),
        about: this.add.text(ROW.words, y + 5, '', textStyle(FontSize.Small, isFound ? Colour.Selected : Colour.Muted)),
      };
    });
    const achieved = Object.values(Achievement).filter(hasAchieved).map((what, i) => {
      const y = ROW.top + (rows.length + i) * ROW.every;
      this.add.star(ROW.icon, y, 5, STAR.inner, STAR.outer, 0xffd23f);
      return { what, name: this.add.text(ROW.words, y - 13, '', textStyle(FontSize.Normal, Colour.Text)), about: this.add.text(ROW.words, y + 5, '', textStyle(FontSize.Small, Colour.Selected)) };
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
    this.list = new ItemList(this, GAME_WIDTH / 2, BACK_Y, [{ item: MenuItem.Back, press: back }], () => this.select(this.boxes.length));
    this.select(this.boxes.length);
    onKey(this, KeyName.Up, () => this.select(this.row - 1));
    onKey(this, KeyName.Down, () => this.select(this.row + 1));
    onKey(this, [KeyName.Enter, KeyName.Space], () => {
      if (this.row < this.boxes.length) this.toggle(this.boxes[this.row].what);
    });
    onKey(this, KeyName.Escape, back);
  }

  private addBox(what: Collectable, y: number): void {
    const row = this.boxes.length;
    const box = this.add.graphics();
    this.boxes.push({
      what,
      draw: (isSelected) => {
        const half = BOX.size / 2;
        box.clear().fillStyle(0x05060a).fillRect(BOX.x - half, y - half, BOX.size, BOX.size);
        box.lineStyle(2, isSelected ? 0xffd23f : 0x8d8fb8).strokeRect(BOX.x - half, y - half, BOX.size, BOX.size);
        if (!isOn(what)) return;
        box.fillStyle(0x7be06a);
        for (const [dx, dy] of TICK) box.fillRect(BOX.x + dx - 1, y + dy - 2, 3, 3);
      },
    });
    const zone = this.add.zone(GAME_WIDTH / 2, y, PANEL.width - 20, ROW.every).setInteractive({ useHandCursor: true });
    zone.on(Phaser.Input.Events.POINTER_OVER, () => this.select(row));
    zone.on(Phaser.Input.Events.POINTER_UP, () => this.toggle(what));
  }

  private toggle(what: Collectable): void {
    switchOn(what, !isOn(what));
    playEffect(this, Asset.Key);
    this.select(this.row);
  }

  private select(row: number): void {
    this.row = Phaser.Math.Wrap(row, 0, this.boxes.length + 1);
    this.boxes.forEach(({ draw }, i) => draw(i === this.row));
    this.list.focus(this.row === this.boxes.length);
  }
}
