# Health and the game over

## R1. Elfos has four cells of health

The health is a strip cut by black lines into four cells. It MUST be on screen where Elfos can be moved, and before the door.

- **S1.** `#a7nfj` WHEN Elfos has stood up at the bottom of the pit THEN his health is on screen, and not before.

## R2. Without health the game is over

Elfos stands with a mug of plum juice, falls over, and spills all of it on himself.

- **S1.** `#h3dsc` WHEN Elfos loses his last cell THEN the game over screen comes.
- **S2.** `#hq2pw` WHEN the player presses Space after "GAME OVER" has come THEN Elfos is back where he lost his last cell, with all his health.
- **S3.** `#dg4wx` WHEN the player presses Escape on the game over screen THEN the menu opens, and "Continue" is there.
