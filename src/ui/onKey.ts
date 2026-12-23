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

/** Tells whether any of the keys is held down. */
export function holdKeys(scene: Phaser.Scene, keys: readonly KeyName[]): () => boolean {
  const { keyboard } = scene.input;
  const names: readonly string[] = keys;
  const held = new Set<string>();
  if (keyboard === null) {
    console.warn(`No keyboard input: ${names.join(', ')} does nothing in ${scene.scene.key}`);
    return () => false;
  }
  keyboard.on('keydown', (event: KeyboardEvent) => {
    if (names.includes(event.code)) held.add(event.code);
  });
  keyboard.on('keyup', (event: KeyboardEvent) => held.delete(event.code));
  // The page does not hear of a key that is let go elsewhere
  const letGo = (): void => held.clear();
  scene.game.events.on('blur', letGo);
  scene.events.once('shutdown', () => scene.game.events.off('blur', letGo));
  return () => held.size > 0;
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
