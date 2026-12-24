# The story

It opens a new game: a storyboard that Santa Claus tells, like a fairy tale.

## R1. Seven frames, a line of Santa for each

Each frame MUST show its picture and Santa's line as a subtitle, and Santa MUST say the line. The next frame MUST come
after he has said it.

| frame | picture | what Santa says |
|---|---|---|
| 1 | the house of Santa, close | long ago, at the North Pole, there lived Santa Claus |
| 2 | the camera moves away: a huge factory behind the same house | the elves made toys for him, to give to children |
| 3 | toys on a belt, elves at work as silhouettes | all the elves worked hard to bring children Christmas |
| 4 | Elfos asleep behind crates of plum juice | all but one, Elfos |
| 5 | darkness | until one day |
| 6 | Elfos alone at home | the last working day of the year, just before Christmas: he was getting ready for work |
| 7 | Elfos on his way to the races, with money | but he went to the reindeer races: yesterday was payday |

- **S1.** `#ty63s` WHEN a new game opens and the player does nothing THEN the seven frames follow each other, each with its line, and the betting booth ([../races/booth.md](../races/booth.md)) opens after the last.
- **S2.** `#vqw7m` WHEN the fifth frame is shown THEN there is nothing but the line on a black screen.

- **S3.** `#m9e6z` WHEN the story is told THEN quiet Christmas music plays under it.
- **S4.** `#dgp4b` WHEN a line of any story needs four rows THEN the bar under it is higher and all rows are on screen.

## R2. The player can hurry it

- **S1.** `#cd88k` WHEN the player presses Space THEN the next frame comes and the line before it is cut short.
- **S2.** `#q5mxn` WHEN the player clicks the picture THEN the next frame comes.
- **S3.** `#jtqv6` WHEN the player holds Space, Enter or the mouse THEN a bar fills, and then the booth opens and Santa is silent.
- **S4.** `#dwj6v` WHEN the player presses Escape THEN the pause ([../screens/pause.md](../screens/pause.md)) opens and Santa is silent; WHEN it is closed THEN he goes on where he was.
