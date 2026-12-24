# The save

There is one save, kept in the player's browser. Where in a stage he is stands in [session.md](session.md); without that, "Continue" opens the stage from its beginning.

## R1. Starting a new game makes a save

A new game MUST replace the save that is there. The stages the player has come to and the achievements stay. The menu asks before ([../menu/items.md](../menu/items.md)).

- **S1.** `#yb9mb` WHEN the player starts a new game and then reloads the page THEN the menu has "Continue".
- **S2.** `#xwr8q` WHEN the player has an achievement and starts a new game THEN the achievement is still there.

## R2. "Continue" keeps the save

- **S1.** `#xaa46` WHEN the player continues THEN the save is the same as before.
- **S2.** `#n7rpr` WHEN the player has come to the cellar ([../tavern/cellar.md](../tavern/cellar.md)), reloads the page and continues THEN the cellar opens.
- **S3.** `#tta88` WHEN the player has come to the door ([../wonderland/door.md](../wonderland/door.md)), reloads the page and continues THEN the door is there.
- **S4.** `#r4tde` WHEN the wave has come ([../wonderland/river.md](../wonderland/river.md)) THEN "Continue" goes on in the river.
- **S5.** `#vn6j3` WHEN all there is of the game has been played THEN "Continue" opens the game with the Queen ([../wonderland/cards.md](../wonderland/cards.md)) again.
- **S6.** `#wxe7t` WHEN the save says that the fight with the skeleton is won THEN "Continue" opens the talk with the caterpillar ([../wonderland/caterpillar.md](../wonderland/caterpillar.md)).

## R3. A save that cannot be read is reported and counts as none

- **S1.** `#exnb2` WHEN the stored save is damaged THEN the menu opens without "Continue" and the damage is reported.
