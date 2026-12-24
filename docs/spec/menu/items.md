# The menu items

The menu opens as soon as the game has loaded; there is no screen before it. The items are "New game", "Continue",
"Collection" ([collection.md](collection.md)), "Credits" and "Exit", and "Technical Info" in the bottom left corner, and the mark of GitHub in the right one.

## R1. "Continue" is there only with a save

Once the player has come to the second stage there is "Stages" too ([stages.md](stages.md)).

- **S1.** `#xsp3f` WHEN there is no save THEN the items are "New game", "Collection", "Credits" and "Exit".
- **S2.** `#w647j` WHEN there is a save THEN the items are "New game", "Continue", "Collection", "Credits", "Reset all saves" and "Exit".

## R2. The items work with the mouse and with the keyboard

The arrow keys MUST move the selection, from the last item round to the first and back; Enter MUST press the selected
item. A click MUST press the item under the pointer.

- **S1.** `#yhz5q` WHEN the player clicks "Credits" THEN the credits open.
- **S2.** `#p76dq` WHEN "New game" is selected and the player presses Down THEN the next item is selected.
- **S3.** `#xc9g5` WHEN the last item is selected and the player presses Down THEN "New game" is selected.
- **S4.** `#zg37j` WHEN "Credits" is selected and the player presses Enter THEN the credits open.

## R3. "Exit" closes the game

It MUST close the browser tab, or the window of the desktop version. A browser may refuse to close a tab; the menu
MUST then say that the player has to close it.

- **S1.** `#k4zzp` WHEN the player clicks "Exit" THEN the game asks its window to close.
- **S2.** `#yy9dh` WHEN the browser refuses to close the tab THEN the menu says to close the tab by hand.

## R4. "Technical Info" is a rickroll

- **S1.** `#xkpy8` WHEN the player clicks "Technical Info" THEN `https://www.youtube.com/watch?v=dQw4w9WgXcQ` opens in a new tab and the menu stays open.

## R5. The mark of GitHub leads to the code

- **S1.** `#x2q7c` WHEN the player clicks the mark THEN `https://github.com/senyaak/crazy-christmas-jam-2026` opens in a new tab and the menu stays open.

## R6. "New game" asks before something is lost

Once Elfos has come further than the booth or has found something, the menu MUST ask whether to begin anew, say what is lost and what stays, and
have "no" selected first.

- **S1.** `#ry79w` WHEN there is something to lose and the player clicks "New game" THEN the menu asks; WHEN he says no or presses Escape THEN the save is as it was.
- **S2.** `#hrh2k` WHEN he says yes THEN the new game begins.

## R7. "Reset all saves" forgets everything, and asks before

The game, the stages, the collectables and the achievements MUST be gone then, as if nobody had ever played. The language and the sound stay as they are set.
"No" is selected first.

- **S1.** `#e3xqw` WHEN the player clicks "Reset all saves" and says yes THEN the game begins like the first time, with the first screen ([../screens/disclosure.md](../screens/disclosure.md)) and the menu of somebody who has never played, and it is so after the page is loaded anew, too.
- **S2.** `#jd7ey` WHEN he says no THEN nothing is lost.
