# Sound

Three buttons stand in the top left corner of the menu: music, effects and voices, and then the volume. They are also
in the pause ([../screens/pause.md](../screens/pause.md)). Music is what plays
on and on; effects are the sounds of things that happen; voices are everything that is said.

## R1. The music button turns the music off and on

It MUST NOT change the effects.

- **S1.** `#j9fwe` WHEN the music is on and the player clicks the music button THEN the music is silent and the effects are still on.
- **S2.** `#j2kk6` WHEN the music is off and the player clicks the music button THEN the music is heard again, and comes in from silence as in the menu ([../menu/music.md](../menu/music.md)).

## R2. The effects button turns the effects off and on

It MUST NOT change the music or the voices.

- **S1.** `#aak4f` WHEN the effects are off and Elfos touches a wall of the pit THEN no effect is played.
- **S2.** `#em8wk` WHEN the effects are on and Elfos touches a wall of the pit THEN an effect is played.

## R3. A button shows whether its sound is on

The picture of a button whose sound is off MUST be crossed out.

- **S1.** `#h3wqq` WHEN the player clicks a button THEN its picture changes, and changes back with the next click.

## R4. The choice is remembered

All of them MUST be on at the first visit.

- **S1.** `#y52jj` WHEN the player has turned the music off and reloads the page THEN the music is still off and the effects are on.

## R5. The buttons are in the menu and in the pause, and nowhere else

- **S1.** `#sp2fr` WHEN the menu or the pause is open THEN the buttons are on screen; WHEN the credits, the story or a game is open THEN they are not.

## R6. Every sound is music, an effect or a voice

There MUST NOT be a sound that no button turns off.

- **S1.** `#a5gws` WHEN music, effects and voices are off THEN nothing is heard in the menu, in the credits, on the way into the game, in the story, at the booth or in a race.

## R7. The volume can be set

Ten bars show how loud everything is; a click on one of them sets it, and so do the left and right arrow keys in the menu and in the
pause. At the first visit it MUST be half. It is remembered.

- **S1.** `#ze8va` WHEN the game is opened for the first time THEN the volume is half.
- **S2.** `#ht469` WHEN the player clicks a bar or presses the left or right arrow key in the menu THEN everything is as loud as the bars show, also after the page is reloaded.

## R8. Everybody has a voice

Whoever says something in a bubble or in a dialogue MUST be heard saying it in the language of the game; so is Elfos when he chooses an answer or shouts at the reindeer.
Each of the four reindeer has a voice of its own, and what the caterpillar does is told by Santa.
The cashier at the booth is only read. A scene says one thing at a time. Whoever does not like the voices can turn them off alone; everything that is said can be read, and stays as long as it does with them.

- **S1.** `#a9yp3` WHEN somebody says something new THEN what was being said in the scene is cut short.
- **S2.** `#g2tz7` WHEN Elfos asks the door THEN his question is heard first, and then its answer.
- **S3.** `#b7fzb` WHEN the player changes the language THEN whoever speaks next does it in the new one, as soon as its voices are loaded; until then the old ones speak.
- **S4.** `#d4bf3` WHEN a reindeer complains THEN it does so in its own voice.
- **S5.** `#t9vdy` WHEN Elfos tells the caterpillar that he is Batman THEN Santa tells what she does, and then she answers.
- **S6.** `#k8xep` WHEN Santa is telling a line and the player turns the voices off THEN he is silent, the effects are still on, and he is heard again when the voices are turned on.

## R9. The button for the voices tells that a machine speaks

The letters "AI" MUST stand at its lower right, in the menu and in the pause.

- **S1.** `#mc9hz` WHEN the player is in the menu or in the pause THEN "AI" is there; WHEN a game runs THEN it is not.
