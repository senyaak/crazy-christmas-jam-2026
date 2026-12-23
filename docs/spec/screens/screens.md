# From one screen to the next

A screen is the menu, the chapters, the credits, a part of the story or a part of the game. The pit is only a picture behind
some of them.

## R1. There is one screen at a time

Whatever the player presses, and whenever, two screens MUST NOT be open together.

- **S1.** `#k22gz` WHEN the player presses any keys in any order THEN there is always exactly one screen, and Escape still leads to the menu.

## R2. A screen that is being left takes no input

From the moment the way to the next screen begins, the keys and the mouse MUST do nothing on the old one. The buttons for the
sound and the flags work all the time.

- **S1.** `#a3m34` WHEN a chapter has been chosen and the player presses Escape while Elfos falls into the light THEN the chapter begins and the menu does not open.

## R3. A screen can be left as soon as it is there

- **S1.** `#ty5er` WHEN the player presses Escape while the story is still coming out of the white THEN the booth opens.
