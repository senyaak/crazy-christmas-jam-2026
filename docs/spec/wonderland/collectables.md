# Collectables

There are seven: the golden antlers of the race ([../races/race.md](../races/race.md)), the golden pea in the cellar ([../tavern/cellar.md](../tavern/cellar.md)), DR-47 at the door ([door.md](door.md)), the shoe of Alice in the river ([river.md](river.md)) the golden acorn in the crowns ([tea.md](tea.md)), the eyes of the cat in the oak ([oak.md](oak.md)) and the crown of the Queen ([cards.md](cards.md)). Whoever has all of them sees the secret ending ([roses.md](roses.md)).

## R1. A stage shows whether its collectable is found

In each of these stages an icon MUST stand in the top right corner: a silhouette of the collectable as long as it is not found, its picture afterwards.

- **S1.** `#gdf3f` WHEN a stage with a collectable begins THEN its silhouette is there, or its picture if it is in the save.
- **S2.** `#yv47f` WHEN Elfos finds the collectable THEN the silhouette fills with its picture.

## R2. Everything is found only once, but can be taken again

What is found is with Elfos in every stage, unless it is switched off ([../menu/collection.md](../menu/collection.md)). The save MUST keep it, also when a stage is played again; a new game forgets it. The eyes of the cat are gone once he has them. The shoe and the golden acorn are there every time, and
MUST give Elfos one cell of health back. The first time every one of them gives him a new cell ([health.md](health.md)).

- **S1.** `#wade9` WHEN Elfos takes DR-47 along who has had him before THEN DR-47 comes along, but no note says that a collectable is found.
- **S2.** `#n5erd` WHEN a stage is played again THEN what was found is still in the save; WHEN a new game is started THEN it is not.

## R3. The first two are won outside Wonderland

The golden antlers MUST go to whoever wins the race with his bet. Among the peas a golden one MUST come after some others, and again and again as
long as Elfos has not kept it. It is a good pea like any other for whoever sorts it; Down, S or a click on it keeps it instead, and then it does not
count as sorted. The rules of the cellar do not tell of it.

- **S1.** `#gta2w` WHEN the reindeer of the player wins THEN he has the golden antlers; WHEN another wins THEN he has not.
- **S2.** `#hfh6z` WHEN the player presses S at a golden pea or clicks it THEN Elfos keeps it; WHEN he presses S at another pea THEN nothing happens.
- **S3.** `#bj6pz` WHEN a golden pea is sorted into the good bowl THEN it counts, and another golden one comes later; WHEN he has it already THEN none comes.
