/** How many cells of health Elfos has before he has found anything. */
export const START_HP = 1;

/** What Elfos comes into a stage with. */
export interface Health {
  /** All his cells. */
  full: number;
  /** The collectable of the stage is not found yet, and will give him one cell more for good. */
  grows: boolean;
}
