# The caterpillar

After the fight ([host.md](host.md)) Elfos stands in the middle of the fog, and a caterpillar on the left looks at him and smokes a hookah.

## R1. She talks with Elfos

She says something, and the player chooses what Elfos says, as at the door ([door.md](door.md)). What is said is in the files of
[src/text/dialogue](../../../src/text/dialogue/README.md), one per language, with the same cards.

- **S1.** `#f4ha9` WHEN the fog has parted THEN she asks who Elfos is, and there are lines to choose from.
- **S2.** `#bp7gq` WHEN the player chooses a line THEN she answers it.
- **S3.** `#z8d55` WHEN the player chooses another language THEN the talk goes on in it at the same place.

## R2. After the last card the climb begins

A card without choices is the last one.

- **S1.** `#b7aym` WHEN the player goes on after the last card THEN she fills the picture with smoke, and the climb begins ([clouds.md](clouds.md)).
