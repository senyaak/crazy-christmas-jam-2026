import { texts } from '../text/language';
import { SceneKey } from './keys';
import { RollScene } from './RollScene';

/** The end of the game, and the credits. */
export class ToBeContinuedScene extends RollScene {
  constructor() {
    super(SceneKey.ToBeContinued, () => texts().toBeContinued.title, { ms: 900, red: 255, green: 240, blue: 180 });
  }
}
