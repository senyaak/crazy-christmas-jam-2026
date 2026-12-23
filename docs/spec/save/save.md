# The save

> **Incomplete.** What of the game is saved: so far only that one was started.

There is one save, kept in the player's browser.

## R1. Starting a new game makes a save

A new game MUST replace the save that is there.

- **S1.** `#yb9mb` WHEN the player starts a new game and then reloads the page THEN the menu has "Continue".

## R2. "Continue" keeps the save

- **S1.** `#xaa46` WHEN the player continues THEN the save is the same as before.

## R3. A save that cannot be read is reported and counts as none

- **S1.** `#exnb2` WHEN the stored save is damaged THEN the menu opens without "Continue" and the damage is reported.
