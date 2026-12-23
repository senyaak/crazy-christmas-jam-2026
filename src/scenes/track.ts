import * as Phaser from 'phaser';
import { RACERS } from '../race/Race';

export const TRACK_TOP = 130;
export const LANE_HEIGHT = 38;
export const TRACK_WIDTH = 256;

const TRACK_TEXTURE = 'race-track';
const FINISH_TEXTURE = 'race-finish';
const CHECK = 8;

/** Draws the snow with its lanes and the finish line, and returns their textures. */
export function drawTrack(scene: Phaser.Scene): { track: string; finish: string } {
  const textures = { track: TRACK_TEXTURE, finish: FINISH_TEXTURE };
  if (scene.textures.exists(TRACK_TEXTURE)) return textures;
  const height = LANE_HEIGHT * RACERS;
  const track = scene.textures.createCanvas(TRACK_TEXTURE, TRACK_WIDTH, height);
  const finish = scene.textures.createCanvas(FINISH_TEXTURE, CHECK * 3, height);
  if (track === null || finish === null) throw new Error('cannot create the textures of the track');

  const snow = track.context;
  snow.fillStyle = '#e4ecfa';
  snow.fillRect(0, 0, TRACK_WIDTH, height);
  // Furrows and lumps: without them the snow would not seem to move
  for (let i = 0; i < 90; i++) {
    const wide = Phaser.Math.RND.between(3, 16);
    snow.fillStyle = Phaser.Math.RND.pick(['#cbd8f0', '#d6e1f5', '#ffffff']);
    snow.fillRect(Phaser.Math.RND.between(0, TRACK_WIDTH - wide), Phaser.Math.RND.between(0, height - 2), wide, 2);
  }
  snow.fillStyle = '#8fa6d8';
  for (let lane = 0; lane < RACERS; lane++) snow.fillRect(0, lane * LANE_HEIGHT, TRACK_WIDTH, 2);
  track.refresh();

  for (let y = 0; y < height; y += CHECK) {
    for (let x = 0; x < CHECK * 3; x += CHECK) {
      finish.context.fillStyle = ((x + y) / CHECK) % 2 === 0 ? '#0b1026' : '#ffffff';
      finish.context.fillRect(x, y, CHECK, CHECK);
    }
  }
  finish.refresh();
  return textures;
}
