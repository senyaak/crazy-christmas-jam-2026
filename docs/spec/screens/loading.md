# Loading

The whole game is loaded before the menu opens. That is about 30 MB, which takes minutes on a slow connection.

## R1. While the game loads, the player sees how far it is

A bar MUST fill with what has been loaded, the percent MUST stand under it in the language of the game, and Elfos falls above it. The bar MUST NOT
go back. Before the game itself is there, the page says "Loading...".

- **S1.** `#pn6ts` WHEN a part of the files is still missing THEN the word for loading and a number under 100 percent are on screen.
- **S2.** `#vkv4r` WHEN more files have come in THEN the bar is fuller.
- **S3.** `#c4pky` WHEN the last file has come in THEN the first screen opens ([disclosure.md](disclosure.md)).
