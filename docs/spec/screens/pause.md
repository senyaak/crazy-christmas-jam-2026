# The pause

Everything where Elfos does or says something is a game, and so are the pictures of the story: they can be paused.

## R1. Escape pauses a game

Everything in the game MUST stand still, also what is being said. In the pause are the buttons and the volume of [the sound](../sound/sound.md) and the flags of
[the languages](../language/language.md); during the game itself they are not on screen, so that a click beside them does nothing in it.

- **S1.** `#t4crr` WHEN the player presses Escape in a game THEN the pause opens, and the game stands still.
- **S2.** `#a2kwx` WHEN the player clicks the pause button at the bottom left THEN the pause opens.
- **S3.** `#f7yys` WHEN the pause is open THEN the buttons for the sound and the flags are on screen, and they are not during the game.

## R2. From the pause the player goes back or to the menu

- **S1.** `#q4jqy` WHEN the player presses Escape or "Back to the game" THEN the game goes on where it was.
- **S2.** `#p6brq` WHEN the player chooses "Quit to the menu" THEN the menu opens, and the game is over.
