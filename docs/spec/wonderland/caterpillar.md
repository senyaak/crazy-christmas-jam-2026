# The caterpillar

After the fight ([host.md](host.md)) Elfos stands in the middle of the fog, and a caterpillar on the left looks at him and smokes a hookah.

## R1. She talks with Elfos

She says something, and the player chooses what Elfos says, as at the door ([door.md](door.md)). What is said is in the files of
[src/text/dialogue](../../../src/text/dialogue/README.md), one per language, with the same cards.

- **S1.** `#f4ha9` WHEN the fog has parted THEN she asks who Elfos is, and there are lines to choose from.
- **S2.** `#bp7gq` WHEN the player chooses a line THEN she answers it.
- **S3.** `#z8d55` WHEN the player chooses another language THEN the talk goes on in it at the same place.

## R2. DR-47 can be sent to attack her, and thinks less of Elfos for it

After the fight DR-47 respects Elfos ([host.md](host.md)). It is an achievement to lose that again, and nobody tells the player of it before.

- **S1.** `#j54jz` WHEN Elfos says that he is Batman, and sends DR-47 to attack THEN DR-47 states that he is a meatbag again, and a note tells of the achievement.
- **S2.** `#bq2hh` WHEN the player has the achievement and does it again THEN DR-47 says the same, and there is no note.
- **S3.** `#sxw3j` WHEN DR-47 did not come along THEN Elfos cannot send him, and can only sigh; the talk goes on.
- **S4.** `#dmst2` WHEN DR-47 is there and Elfos only sighs THEN nobody attacks, DR-47 keeps his respect, and the talk goes on.

## R3. After the last card the climb begins

A card without choices is the last one.

- **S1.** `#b7aym` WHEN the player goes on after the last card THEN she fills the picture with smoke, and the climb begins ([clouds.md](clouds.md)).
- **S2.** `#nb5en` WHEN the last card is still being spoken as the player goes on THEN it is heard to its end before the climb begins; WHEN the voices are off THEN nobody waits for them.
