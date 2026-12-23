import type * as Phaser from 'phaser';

/** Keys by their place on the keyboard: they stay the same in a Russian or a German layout. */
export enum KeyName {
  Up = 'ArrowUp',
  Down = 'ArrowDown',
  Left = 'ArrowLeft',
  Right = 'ArrowRight',
  A = 'KeyA',
  D = 'KeyD',
  Enter = 'Enter',
  Space = 'Space',
  Escape = 'Escape',
}

/** Calls back on every press of any of the keys, but not on the repeats of a held one. */
export function onKey(scene: Phaser.Scene, keys: KeyName | readonly KeyName[], pressed: () => void): void {
  const { keyboard } = scene.input;
  const names: readonly string[] = typeof keys === 'string' ? [keys] : keys;
  if (keyboard === null) {
    console.warn(`No keyboard input: ${names.join(', ')} does nothing in ${scene.scene.key}`);
    return;
  }
  keyboard.on('keydown', (event: KeyboardEvent) => {
    if (!event.repeat && names.includes(event.code)) pressed();
  });
}
