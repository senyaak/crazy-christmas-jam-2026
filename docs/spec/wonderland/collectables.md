# Collectables

DR-47 at the door ([door.md](door.md)), the shoe of Alice in the river ([river.md](river.md)) the golden acorn in the crowns ([tea.md](tea.md)) and the eyes of the cat in the oak ([oak.md](oak.md)).

## R1. A stage shows whether its collectable is found

In each of these stages an icon MUST stand in the top right corner: a silhouette of the collectable as long as it is not found, its picture afterwards.

- **S1.** `#gdf3f` WHEN a stage with a collectable begins THEN its silhouette is there, or its picture if it is in the save.
- **S2.** `#yv47f` WHEN Elfos finds the collectable THEN the silhouette fills with its picture.

## R2. Everything is found only once, but can be taken again

What is found is with Elfos in every stage, unless it is switched off ([../menu/collection.md](../menu/collection.md)). The save MUST keep it, also when a stage is played again; a new game forgets it. The eyes of the cat are gone once he has them. The shoe and the golden acorn are there every time, and
MUST give Elfos one cell of health back. The first time every one of the four gives him a new cell ([health.md](health.md)).

- **S1.** `#wade9` WHEN Elfos takes DR-47 along who has had him before THEN DR-47 comes along, but no note says that a collectable is found.
- **S2.** `#n5erd` WHEN a stage is played again THEN what was found is still in the save; WHEN a new game is started THEN it is not.
