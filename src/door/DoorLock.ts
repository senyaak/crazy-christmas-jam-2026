/** The rules of the lock with a code, without a picture. */

export enum Entry {
  /** More digits are to come. */
  Typing = 'typing',
  Wrong = 'wrong',
  Right = 'right',
  /** One of the codes of the owner. */
  Owner = 'owner',
}

export const CODE_LENGTH = 4;
const OWNER_CODES: readonly string[] = ['0000', '1234'];
export const FULL_HP = 100;

export interface Random {
  /** A whole number between the two, both included. */
  between(min: number, max: number): number;
}

export class DoorLock {
  /** What stands on the display. */
  typed = '';
  slaps = 0;
  shocks = 0;
  hp = FULL_HP;
  private readonly code: string;
  /** The digits on the display were pressed by a slap, not typed. */
  private slapped = false;

  constructor(random: Random, private readonly slapsToOpen: number) {
    // Above the codes of the owner: a slap must not enter one of them
    this.code = String(random.between(1235, 9999));
  }

  /** A wrong code costs half of what Elfos has left: it hurts, but it does not kill. */
  type(digit: number): Entry {
    if (this.slapped || this.typed.length === CODE_LENGTH) this.typed = '';
    this.slapped = false;
    this.typed += String(digit);
    if (this.typed.length < CODE_LENGTH) return Entry.Typing;
    if (OWNER_CODES.includes(this.typed)) return Entry.Owner;
    if (this.typed === this.code) return Entry.Right;
    this.shocks += 1;
    this.hp = Math.ceil(this.hp / 2);
    return Entry.Wrong;
  }

  /** Every slap presses some digits; the last one happens to press the right ones. */
  slap(random: Random): Entry {
    this.slaps += 1;
    this.slapped = true;
    if (this.slaps >= this.slapsToOpen) {
      this.typed = this.code;
      return Entry.Right;
    }
    this.typed = String(random.between(1, 999)).padStart(CODE_LENGTH - 1, '0');
    return Entry.Typing;
  }
}
