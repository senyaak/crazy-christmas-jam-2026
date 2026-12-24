# Health and the game over

## R1. The health of Elfos is on screen

The health is a strip cut by black lines into cells. It MUST be on screen where Elfos can be moved, and before the door.

- **S1.** `#a7nfj` WHEN Elfos has stood up at the bottom of the pit THEN his health is on screen, and not before.

## R2. Without health the game is over

Elfos stands with a mug of plum juice, falls over, and spills all of it on himself.

- **S1.** `#h3dsc` WHEN Elfos loses his last cell THEN the game over screen comes.
- **S2.** `#hq2pw` WHEN the player presses Space after "GAME OVER" has come THEN Elfos is back at the beginning of that stage, with all his health; the branch of the oak and the fight with the owl are such beginnings too.
- **S3.** `#dg4wx` WHEN the player presses Escape on the game over screen THEN the menu opens, and "Continue" is there.

## R3. Whatever is found gives Elfos a cell for good

He MUST begin with one cell. Every collectable ([collectables.md](collectables.md)) that the save holds MUST give him one more. The strip gets longer as soon as he finds
one, and the new cell is full.

- **S1.** `#j8k4h` WHEN nothing is found THEN Elfos has one cell.
- **S2.** `#y7jaj` WHEN a stage begins THEN he has one cell and one for every collectable in the save, and all are full.
- **S3.** `#pxs5h` WHEN a collectable is switched off THEN it gives him no cell.
