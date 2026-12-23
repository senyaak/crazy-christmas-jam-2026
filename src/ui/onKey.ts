import type * as Phaser from 'phaser';

export enum KeyName {
  Up = 'UP',
  Down = 'DOWN',
  Enter = 'ENTER',
  Escape = 'ESC',
}

/** Calls back on every press of the key, but not on the repeats of a held one. */
export function onKey(scene: Phaser.Scene, key: KeyName, pressed: () => void): void {
  const { keyboard } = scene.input;
  if (keyboard === null) {
    console.warn(`No keyboard input: ${key} does nothing in ${scene.scene.key}`);
    return;
  }
  keyboard.on(`keydown-${key}`, (event: KeyboardEvent) => {
    if (!event.repeat) pressed();
  });
}
