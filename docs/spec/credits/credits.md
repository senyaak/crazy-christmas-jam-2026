# Credits

The jam's rule 7 asks for an AI disclosure inside the game. The credits are it. They go up the screen like those of a film,
the same ones from the menu and after the end of the game. They MUST be a screen of their own, with snow and with a Christmas track that plays nowhere else.

## R1. The credits say first of all that AI made the game

The title MUST stand alone in the middle for a moment, and go up before anything else comes from below. The first part MUST say that an AI (Claude, by Anthropic) made the game with Senyaak, the meatbag who typed the prompts.
After it each part of the work MUST have its makers: the design of the game, the story, the levels, the code, the design of the
assets, the pictures, the voices, the music and the sounds; every AI model whose output is in the game MUST be named with what it was used for.

- **S1.** `#qp9bf` WHEN the player opens the credits THEN only the title is there, and the first text after it names Claude as the maker and Senyaak as the meatbag who wrote the prompts.
- **S2.** `#rby5m` WHEN the credits go on THEN they name the models of the pictures, the voices and the music.
- **S3.** `#gnx3v` WHEN the credits have come to their end THEN "Made by Senyaak" stays on screen.
- **S4.** `#tvjm2` WHEN the player holds Space THEN the credits go faster.

## R2. Work that is not AI's is credited to its makers

The credits MUST name the makers of the menu music, the sounds and the font, which people made.

- **S1.** `#t5ktv` WHEN the credits go on THEN Gamemaster Audio is named for the music and the font is named.

## R3. The credits lead back to the menu

- **S1.** `#fg6v5` WHEN the player clicks "Back" THEN the menu items are on screen again.
- **S2.** `#fs6xa` WHEN the player presses Escape THEN the menu items are on screen again.

## R4. The credits are the end of the game

After the epilogue ([../wonderland/roses.md](../wonderland/roses.md)) "The end" MUST stand on screen, and then the credits MUST go up under it.

- **S1.** `#fnwy2` WHEN "The end" has stood for a while THEN the credits follow, and at their end Space or a click leads to the menu; the same click MUST NOT press anything there.
