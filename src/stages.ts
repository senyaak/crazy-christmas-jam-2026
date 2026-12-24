import { Checkpoint } from './save';

/** The games of the game, one after the other. What Elfos walks through on the way to a game belongs to its stage. */
export enum Stage {
  Races = 1,
  Cellar = 2,
  River = 3,
  Tea = 4,
  Clouds = 5,
}

const STAGE_OF: Record<Checkpoint, Stage> = {
  [Checkpoint.Booth]: Stage.Races,
  [Checkpoint.Cellar]: Stage.Cellar,
  [Checkpoint.Landing]: Stage.River,
  [Checkpoint.Door]: Stage.River,
  [Checkpoint.River]: Stage.River,
  [Checkpoint.Beach]: Stage.Tea,
  [Checkpoint.Tea]: Stage.Tea,
  [Checkpoint.Host]: Stage.Tea,
  [Checkpoint.Caterpillar]: Stage.Clouds,
  [Checkpoint.Clouds]: Stage.Clouds,
  [Checkpoint.End]: Stage.Clouds,
};

export function furthestStage(furthest: Checkpoint): Stage {
  return STAGE_OF[furthest];
}
