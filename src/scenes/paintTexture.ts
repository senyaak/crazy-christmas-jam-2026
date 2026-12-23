import * as Phaser from 'phaser';

export type Rect = (colour: number, x: number, y: number, w: number, h: number) => void;

/** A texture painted by code; it is painted only once. */
export function paintTexture(scene: Phaser.Scene, key: string, width: number, height: number, paint: (rect: Rect) => void): string {
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, width, height);
  if (canvas === null) throw new Error(`cannot create the texture ${key}`);
  paint((colour, x, y, w, h) => {
    canvas.context.fillStyle = Phaser.Display.Color.IntegerToColor(colour).rgba;
    canvas.context.fillRect(x, y, w, h);
  });
  canvas.refresh();
  return key;
}
