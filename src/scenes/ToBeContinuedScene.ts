import type { Achievement } from '../save';
import { texts } from '../text/language';
import { Note, NotePlace } from '../ui/Note';
import { SceneKey } from './keys';
import { RollScene } from './RollScene';

/** What the scene is started with: what the player has just achieved. */
export interface EndStart {
  achieved: readonly Achievement[];
}

/** One note after the other. */
const NOTE = { after: 1200, every: 3600 };

/** The end of the game, and the credits. */
export class ToBeContinuedScene extends RollScene {
  constructor() {
    super(SceneKey.ToBeContinued, () => texts().toBeContinued.title, { ms: 900, red: 255, green: 240, blue: 180 });
  }

  override create({ achieved = [] }: Partial<EndStart> = {}): void {
    super.create();
    achieved.forEach((what, i) => {
      const note = new Note(this, NotePlace.Top, () => texts().achieved(texts().menu.collection.achievements[what].name));
      this.time.delayedCall(NOTE.after + i * NOTE.every, () => note.show());
    });
  }
}
