import { Checkpoint, type Save } from '../save';
import { SceneKey } from './keys';

const CONTINUE_AT: Record<Exclude<Checkpoint, Checkpoint.End>, SceneKey> = {
  [Checkpoint.Booth]: SceneKey.Booth,
  [Checkpoint.Cellar]: SceneKey.Cellar,
  [Checkpoint.Landing]: SceneKey.Landing,
  [Checkpoint.Door]: SceneKey.Door,
  [Checkpoint.River]: SceneKey.River,
  [Checkpoint.Beach]: SceneKey.Beach,
  [Checkpoint.Tea]: SceneKey.Tea,
  [Checkpoint.Host]: SceneKey.Host,
};

/** The screen where the game goes on, or null when there is nothing to go on with. */
export function continueAt(save: Save | null): SceneKey | null {
  return save === null || save.checkpoint === Checkpoint.End ? null : CONTINUE_AT[save.checkpoint];
}
