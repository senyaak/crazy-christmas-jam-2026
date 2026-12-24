import { Checkpoint, type Save } from '../save';
import { SceneKey } from './keys';

export const CONTINUE_AT: Record<Checkpoint, SceneKey> = {
  [Checkpoint.Booth]: SceneKey.Booth,
  [Checkpoint.Cellar]: SceneKey.Cellar,
  [Checkpoint.Landing]: SceneKey.Landing,
  [Checkpoint.Door]: SceneKey.Door,
  [Checkpoint.River]: SceneKey.River,
  [Checkpoint.Beach]: SceneKey.Beach,
  [Checkpoint.Tea]: SceneKey.Tea,
  [Checkpoint.Host]: SceneKey.Host,
  [Checkpoint.Caterpillar]: SceneKey.Caterpillar,
  [Checkpoint.Clouds]: SceneKey.Clouds,
  [Checkpoint.Oak]: SceneKey.Clouds,
  [Checkpoint.Hollow]: SceneKey.Hollow,
  [Checkpoint.Burrow]: SceneKey.Burrow,
  [Checkpoint.Arena]: SceneKey.Burrow,
  [Checkpoint.Roses]: SceneKey.Roses,
  [Checkpoint.Cards]: SceneKey.Cards,
  // The last stage once again
  [Checkpoint.End]: SceneKey.Cards,
};

/** The screen where the game goes on, or null when there is nothing to go on with. */
export function continueAt(save: Save | null): SceneKey | null {
  return save === null ? null : CONTINUE_AT[save.checkpoint];
}
