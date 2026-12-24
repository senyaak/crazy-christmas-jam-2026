import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Achievement, Collectable, hasAchieved, hasFound, isOn, switchOn } from '../save';
import { playEffect } from '../sound/effects';
import { onLanguageChange, texts } from '../text/language';
import { CollectionTab, MenuItem } from '../text/texts';
import { CollectableIcon } from '../ui/CollectableIcon';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open, swap } from './open';

const PANEL = { width: 440, height: GAME_HEIGHT - 16 };
const ROW = { top: 62, every: 36, icon: 148, words: 180, size: 32 };
/** The box with the tick, at the end of a row. */
const BOX = { x: 512, size: 16 };
const TICK = [[-5, 0], [-3, 2], [-1, 4], [1, 2], [3, 0], [5, -2]] as const;
const STAR = { inner: 6, outer: 12, done: 0xffd23f, locked: 0x3a3f5c };
/** Instead of the name of what he does not have. */
const UNKNOWN = '???';
/** The names of the two lists, to the left and to the right of the middle. */
const TABS = { y: 14, aside: 106, line: 34 };
const BACK_Y = 324;

/** Everything that is hidden in the game, and what is still to be found; on the second tab what was achieved. It is opened from the menu, or from the pause of a game.
 * In the menu everything that is found can be switched off and on. */
export class CollectionScene extends Phaser.Scene {
  private list!: ItemList;
  /** The game that waits, or null in the menu. */
  private waiting: SceneKey | null = null;
  private tab = CollectionTab.Things;
  private tabs: { tab: CollectionTab; name: Phaser.GameObjects.Text; line: Phaser.GameObjects.Rectangle }[] = [];
  /** What belongs to the open tab. */
  private shown: Phaser.GameObjects.GameObject[] = [];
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
    this.waiting = game;
    this.shown = [];
    // Behind the menu is the pit, which may be seen
    if (game !== null) this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05060a, 0.8).setOrigin(0);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, PANEL.width, PANEL.height, 0x0b1026, 0.94).setStrokeStyle(2, 0x8d8fb8);
    this.tabs = [this.addTab(CollectionTab.Things, GAME_WIDTH / 2 - TABS.aside), this.addTab(CollectionTab.Achievements, GAME_WIDTH / 2 + TABS.aside)];

    const back = (): void => {
      if (game === null) open(this, SceneKey.Menu);
      else swap(this, SceneKey.Pause, { game });
    };
    this.list = new ItemList(this, GAME_WIDTH / 2, BACK_Y, [{ item: MenuItem.Back, press: back }], () => this.select(this.boxes.length));
    this.show(CollectionTab.Things);
    onLanguageChange(this, () => this.show(this.tab));
    onKey(this, KeyName.Up, () => this.select(this.row - 1));
    onKey(this, KeyName.Down, () => this.select(this.row + 1));
    onKey(this, KeyName.Left, () => this.show(CollectionTab.Things));
    onKey(this, KeyName.Right, () => this.show(CollectionTab.Achievements));
    onKey(this, [KeyName.Enter, KeyName.Space], () => {
      if (this.row < this.boxes.length) this.toggle(this.boxes[this.row].what);
    });
    onKey(this, KeyName.Escape, back);
  }

  private addTab(tab: CollectionTab, x: number): (typeof this.tabs)[number] {
    const name = this.add.text(x, TABS.y, '', textStyle(FontSize.Normal, Colour.Text)).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
    name.on(Phaser.Input.Events.POINTER_UP, () => this.show(tab));
    return { tab, name, line: this.add.rectangle(x, TABS.line, 0, 2, 0xffd23f) };
  }

  /** Builds the rows of a tab anew, and takes those of the other one away. */
  private show(tab: CollectionTab): void {
    this.tab = tab;
    for (const one of this.tabs) {
      one.name.setText(texts().menu.collection.tabs[one.tab]).setColor(one.tab === tab ? Colour.Selected : Colour.Muted);
      one.line.setSize(one.name.width, 2).setOrigin(0.5).setVisible(one.tab === tab);
    }
    for (const old of this.shown) old.destroy();
    this.boxes = [];
    const others = this.children.length;
    if (tab === CollectionTab.Things) this.addThings();
    else this.addAchievements();
    this.shown = this.children.list.slice(others);
    this.select(this.boxes.length);
  }

  private addThings(): void {
    const { things, missing } = texts().menu.collection;
    Object.values(Collectable).forEach((what, i) => {
      const y = ROW.top + i * ROW.every;
      new CollectableIcon(this, what, { x: ROW.icon, y, size: ROW.size });
      const isFound = hasFound(what);
      if (isFound && this.waiting === null) this.addBox(what, y);
      this.addWords(y, isFound, isFound ? things[what] : { name: UNKNOWN, about: missing });
    });
  }

  private addAchievements(): void {
    const { achievements, locked } = texts().menu.collection;
    Object.values(Achievement).forEach((what, i) => {
      const y = ROW.top + i * ROW.every;
      const isDone = hasAchieved(what);
      this.add.star(ROW.icon, y, 5, STAR.inner, STAR.outer, isDone ? STAR.done : STAR.locked);
      this.addWords(y, isDone, isDone ? achievements[what] : { name: UNKNOWN, about: locked });
    });
  }

  private addWords(y: number, isHis: boolean, { name, about }: { name: string; about: string }): void {
    this.add.text(ROW.words, y - 13, name, textStyle(FontSize.Normal, isHis ? Colour.Text : Colour.Muted));
    this.add.text(ROW.words, y + 5, about, textStyle(FontSize.Small, isHis ? Colour.Selected : Colour.Muted));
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
