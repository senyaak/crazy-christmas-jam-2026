import type * as Phaser from 'phaser';

/** Keys by their place on the keyboard: they stay the same in a Russian or a German layout. */
export enum KeyName {
  Up = 'ArrowUp',
  Down = 'ArrowDown',
  Left = 'ArrowLeft',
  Right = 'ArrowRight',
  A = 'KeyA',
  D = 'KeyD',
  W = 'KeyW',
  S = 'KeyS',
  Enter = 'Enter',
  Space = 'Space',
  Escape = 'Escape',
  AltLeft = 'AltLeft',
  AltRight = 'AltRight',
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
  // The page does not hear of a key that is let go elsewhere, nor does a scene that stands still
  const letGo = (): void => held.clear();
  scene.game.events.on('blur', letGo);
  scene.events.on('pause', letGo);
  scene.events.once('shutdown', () => {
    scene.game.events.off('blur', letGo);
    scene.events.off('pause', letGo);
  });
  return () => scene.input.enabled && held.size > 0;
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
    // Another listener of the same press may have taken the controls away
    if (scene.input.enabled && !event.repeat && names.includes(event.code)) pressed();
  });
}

/** Calls back whenever one of the keys is let go. */
export function onRelease(scene: Phaser.Scene, keys: readonly KeyName[], released: () => void): void {
  const { keyboard } = scene.input;
  const names: readonly string[] = keys;
  if (keyboard === null) {
    console.warn(`No keyboard input: ${names.join(', ')} does nothing in ${scene.scene.key}`);
    return;
  }
  keyboard.on('keyup', (event: KeyboardEvent) => {
    if (scene.input.enabled && names.includes(event.code)) released();
  });
}

/** Calls back when these keys are pressed one after another, with no other between them. */
export function onWord(scene: Phaser.Scene, word: readonly string[], typed: () => void): void {
  const { keyboard } = scene.input;
  if (keyboard === null) {
    console.warn(`No keyboard input: ${word.join(', ')} does nothing in ${scene.scene.key}`);
    return;
  }
  let last: string[] = [];
  keyboard.on('keydown', (event: KeyboardEvent) => {
    if (event.repeat) return;
    last = [...last, event.code].slice(-word.length);
    if (last.join() === word.join()) typed();
  });
}

/** Calls back on every digit, of the row above the letters and of the number pad. */
export function onDigit(scene: Phaser.Scene, pressed: (digit: number) => void): void {
  const { keyboard } = scene.input;
  if (keyboard === null) {
    console.warn(`No keyboard input: digits do nothing in ${scene.scene.key}`);
    return;
  }
  keyboard.on('keydown', (event: KeyboardEvent) => {
    const match = /^(?:Digit|Numpad)(\d)$/.exec(event.code);
    if (scene.input.enabled && match !== null && !event.repeat) pressed(Number(match[1]));
  });
}
