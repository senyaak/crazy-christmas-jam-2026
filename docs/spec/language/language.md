# Language

The game speaks English, Russian and German. Their three flags stand in the top right
corner of the screen, during a game in the pause ([../screens/pause.md](../screens/pause.md)), and the chosen one stands out.

## R1. A click on a flag chooses its language

All that is written MUST be in the language, at once; only the name of the game stays as it is.

- **S1.** `#vkd2r` WHEN the player clicks a flag THEN the language is that of the flag, and only this flag stands out.
- **S2.** `#n9xge` WHEN the language is Russian THEN the cashier asks and the race explains itself in Russian.
- **S3.** `#ss357` WHEN the player clicks the Russian flag in the menu, the stages or the credits THEN they are in Russian at once.

## R2. Santa speaks each language

He MUST NOT be cut short by a change of the language: he ends his line, and goes on in the new one.

- **S1.** `#w944m` WHEN the player changes the language during a frame of the story THEN its line is written in the new language, and Santa goes on speaking the old one.
- **S2.** `#wfw6h` WHEN the next frame comes after that THEN Santa speaks the new language.

## R3. The choice is remembered

At the first visit the language MUST be that of the browser, or English when the game does not speak it.

- **S1.** `#g2x3c` WHEN the player has chosen Russian and reloads the page THEN the language is Russian.
- **S2.** `#nwa49` WHEN the game is opened for the first time in a German browser THEN the language is German.
