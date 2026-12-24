# The door DR-47

An ordinary door in a plain, empty room, on the right of the screen, and on it a code lock: a black display with a neon face,
the code, and neon keys. It speaks like a robot, names what it is about to do, and calls Elfos a meatbag.

## R1. Elfos can talk to the door

The door says something, and the player chooses what Elfos says, with the arrow keys and Enter or with the mouse. What is said
is in the files of [src/text/dialogue](../../../src/text/dialogue/README.md), one per language. When there is nothing to answer,
the choices from before MUST be back.

- **S1.** `#b4ax6` WHEN Elfos comes to the door THEN it speaks, and then there are lines to choose from.
- **S2.** `#qdm3r` WHEN the player presses Enter while the door speaks THEN all it says is there at once.
- **S3.** `#d4r9v` WHEN the player chooses a line THEN the door answers it.
- **S4.** `#x7vxj` WHEN the player clicks a line THEN the door answers it.
- **S5.** `#aj5t8` WHEN the player chooses another language THEN the talk goes on in it at the same place.

## R2. The door can be slapped

Space or a click on the door MUST slap it. Every slap presses some digits; the last one MUST happen to enter the right code.
After each a note at the top right says that DR-47 will remember it, and goes away by itself.

- **S1.** `#wkm8e` WHEN the player slaps the door once THEN it complains.
- **S2.** `#jb45x` WHEN the player has slapped the door three times and its last words are said THEN it opens, a wave carries Elfos and the door off, and the river begins ([river.md](river.md)).
- **S3.** `#geyx8` WHEN the player clicks the door beside the keys THEN it is slapped.
- **S4.** `#c9z6z` WHEN the player slaps the door THEN "DR-47 will remember that." stands at the top right for a while.

## R3. A code can be entered

With the digits of the keyboard or by clicking the keys of the panel. A code has four digits.

- **S1.** `#tz8c9` WHEN the player enters a wrong code THEN Elfos gets an electric shock and loses one cell of his health ([health.md](health.md)).
- **S2.** `#e5v6n` WHEN the player clicks a key of the panel THEN its digit is on the display and the door is not slapped.

## R4. 0000 and 1234 reset the door

The panel MUST fall off the door, get small and go into the pocket of Elfos, as DR-47. "Collectable found" stands at the top for a while;
it does not say what ([collectables.md](collectables.md)).

- **S1.** `#a3vgq` WHEN the player enters 0000 THEN the door asks whether he is its master, opens, and the save remembers that DR-47 is found.
- **S2.** `#f4vvk` WHEN the player enters 1234 THEN the same happens.
- **S3.** `#sytv3` WHEN the door was opened by slaps and DR-47 was never found THEN he does not come along.
