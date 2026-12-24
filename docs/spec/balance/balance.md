# The numbers of the balance

How strong, how fast and how often: what makes the game easier or harder, why it is so, and who decided it.
"A first guess" is a number that nobody has questioned yet. Colours, places in the picture and lengths of animations are not here.

## R1. The numbers here are those of the game

Each number MUST be the one in the file above its table. Whoever changes one MUST change it here too, and MUST add a line to the log: from what to what, who wanted it, and why.

- **S1.** `#gnk6p` WHEN a number of the game is another one than here THEN a test names it.

### The race

File: `src/race/Race.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `PACE` | `140` | pixels a second of the player's reindeer when nobody shouts | Claude | a race lasts about 40 seconds |
| `RIVAL_LEAD` | `{ min: 1, max: 3 }` | so much faster the others are by themselves | Claude | a race that is only watched must be lost |
| `ANSWERED` | `42` | what an answer given at once adds to the pace | Claude | there are only about seven questions in a race while everybody is heard to the end, and playing well must decide it |
| `LATE` | `0.2` | the part of it that an answer in the last moment is worth | Senyaak | the longer the question has been open, the less an answer does; the number is Claude's |
| `UNANSWERED` | `-18` | what silence takes from the pace | Claude | weaker than an answer, so that a missed question does not lose the race |
| `RIVAL_SKILL` | `{ min: 35, max: 70 }` | how many of a hundred answers of another player are right; drawn for each of the three in every race | Senyaak | three more players take part, each with a reindeer; the numbers are Claude's |
| `RIVAL_ANSWERS_MS` | `{ min: 3000, max: 6000 }` | the time between two answers of another player | Claude | about as often as the player is asked |
| `RIVAL_THINKS` | `{ min: 20, max: 90 }` | how long another player thinks, in percent of `ANSWER_MS` | Claude | people are not equally quick each time |
| `SPURT` | `6` | so much faster or slower a reindeer gets by itself | Senyaak | a little chance is wanted, but the shouts decide; the number is Claude's |
| `EASES_OFF` | `0.5` | how much a lead slows the next spurt | Claude | luck alone must not decide the race |
| `ANSWER_MS` | `4500` | how long a reindeer waits for an answer | Claude | enough to read both answers |
| `CHEER_SPEED` | `40` | so much faster a reindeer runs while its bar is full | Senyaak | pressing is speed, and a full bar has to be kept full; the number is Claude's |
| `CHEER_PER_PRESS` | `0.12` | the part of the bar that a press fills | Claude | about five or six presses a second keep it full |
| `CHEER_LOSS` | `0.65` | the part of the bar that is lost in a second | Claude | the same |
| `RIVAL_FILLS_MS` | `{ min: 4500, max: 8000 }` | how long another player needs until their bar is full, and it stays full | Senyaak | they get there too, only later: whoever is first has a lead and must not fall behind; the numbers are Claude's |

### Health

File: `src/health.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `START_HP` | `1` | cells of health at the start | Senyaak | every collectable that is found gives one more |

### The peas in the cellar

File: `src/cellar/Sorting.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `PEAS_TO_SORT` | `24` | peas to sort | Claude | a first guess |
| `PATIENCE_MS` | `{ first: 2800, last: 1000 }` | how long the first pea waits, and the last | Claude | it gets faster to the end |
| `GOLDEN_AFTER` | `{ min: 7, max: 11 }` | after how many peas a golden one comes, again and again | Claude | two or three chances in a game |

### The river

File: `src/river/River.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `SPEED` | `115` | how fast the door drifts | Claude | slower since the picture shows more of the river |
| `RAMP` | `{ speed: 105, seconds: 1.5, flies: 1 }` | how much faster a ramp makes it, how long, and how long it flies | Claude | without ramps the wave catches Elfos, so they must be worth the way |
| `WAVE` | `{ speed: 130, first: 150, furthest: 190 }` | how fast the wave is, how far behind it starts, and how far behind it can fall | Claude | a little faster than Elfos without ramps |
| `SLOWED` | `0.5` | the part of the speed that a hit leaves | Claude | a first guess |

### What lies in the river

File: `src/river/Course.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `SLACK` | `{ from: 50, to: 32 }` | free water beside the door in the wide lane, at the beginning and at the end | Senyaak | the river was a little empty; the number is Claude's |
| `APART` | `{ from: 48, to: 30 }` | free water between two obstacles, at the beginning and at the end | Senyaak | the river was a little empty; the number is Claude's |
| `PATHS` | `{ count: 2, slack: { from: 24, to: 16 }, away: 100, picks: 5 }` | the narrow ways beside the wide one | Senyaak | a few narrower ways that do not lead over the ramps; the number is Claude's |
| `DODOS` | `{ from: 420, to: 1000 }` | how far it is from one dodo with a fire to the next | Senyaak | now and then, never two in one picture |

### The tea party

File: `src/tea/TeaParty.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `RUN` | `150` | how fast Elfos runs | Claude | a first guess |
| `JUMP` | `400` | how fast he leaves the ground | Claude | high enough from the table to the lower branches |
| `SAFE` | `1.8` | seconds in which nothing hurts him again | Claude | a first guess |
| `PRICKED` | `{ y: 340, safe: 1 }` | how the splinters throw him up, and for how long they leave him alone | Senyaak | one second, as in Ori |
| `CHIPMUNK` | `{ width: 22, height: 34, first: 1.2, every: 3.8, reach: 170 }` | when a chipmunk throws, and how far | Claude | a first guess |

### The skeleton

File: `src/tea/Duel.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `HOST_HP` | `4` | hits with his own head that he takes | Claude | a first guess |
| `REST` | `{ slow: 2.3, fast: 1.5, hit: 1.8, first: 1.2 }` | from one throw to the next, with all his health and with none | Claude | he gets angrier |
| `MUGS` | `2` | mugs before he throws the head | Claude | a first guess |
| `LOB` | `{ seconds: 1.5, rolls: { from: 40, to: 420 }, drag: 130 }` | how the head flies high, and how far it rolls then | Senyaak | a random distance, as far as the end of the table |
| `GLARE` | `{ size: 12, speed: RUN * 1.12, turns: 1.4, seconds: 5, aims: 16, eye: { x: -10, y: -24 } }` | what comes out of his eye | Senyaak | a little faster than Elfos runs, as the price for the head that knocks animals down |

### The clouds

File: `src/clouds/Climb.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `RUN` | `170` | how fast Elfos runs | Claude | the way is longer than at the tea party |
| `JUMP` | `445` | how fast he leaves the ground | Claude | all clouds are laid out for it: whoever changes it changes the level |
| `THIN` | `{ bears: 1.1, gone: 4, shrinks: 0.45 }` | how long a thin cloud bears him, and how long there is none after it | Senyaak | it shrinks, bursts, and a new one comes after about four seconds |
| `STRUGGLE` | `{ presses: 8, tires: 1.4 }` | presses that open the beak of a pelican | Claude | a first guess |
| `OWL` | `{ first: 7, every: 4, warns: 1.2, hits: 2 }` | when the owl strikes at the branch, how often, and how hard | Senyaak | two cells every four seconds; the first blow comes later, so that one has time to arrive |

### The oak

File: `src/oak/Burrow.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `JUMP` | `445` | how fast Elfos leaves the ground | Senyaak | the same as over the clouds: where a ledge is too high, the ledge is lowered |
| `WATCH` | `{ first: 6, every: 4, warns: 1.2, hits: 2 }` | when the owl strikes outside, how often, and how hard | Senyaak | two cells every four seconds; the edges of the picture beat red before it |
| `NOSE` | `{ seconds: 3, aside: 300, updown: 150 }` | seconds until the nose of Rudolph shoots again, and how far it finds a squirrel | Claude | a first guess |
| `SQUIRREL` | `{ aside: 200, updown: 150, threatens: 0.75, flight: 0.55, run: 115, rests: 1.2, reach: { x: 21, y: 26 }, lost: 420, back: 3, burns: 1 }` | how a squirrel in the oak attacks | Claude | it shows its teeth first, so that one can answer |
| `THROWER` | `{ first: 2, slow: 2.4, fast: 1.5, swings: 0.5, sees: 390 }` | how often the squirrels above throw nuts in the fight | Senyaak | the fight was too easy; the number is Claude's |

### The owl in the fight

File: `src/oak/Owl.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `OWL_HP` | `5` | hits that she takes | Claude | a first guess |
| `LURE` | `{ aside: 62, seconds: 1.3 }` | how long Elfos must stay at a hole until she comes to it | Senyaak | she comes only to whoever stays, and he must get away in time; the number is Claude's |

### The cards

File: `src/cards/CardGame.ts`

| Number | Value | What it is | Decided by | Why |
|---|---|---|---|---|
| `DEALT` | `6` | cards for each at the start | Senyaak | the rules of 101 |

## The log

Newest last. Taken from the history of the code until 2026-12-24.

| Day | Number | Change | Wanted by | Why |
|---|---|---|---|---|
| 2026-12-23 | `OUT_CHEERED` | `25` → `45` | Claude | the bars on the home stretch came too late to matter |
| 2026-12-23 | `CHEERS_TO_FILL` | `16` → `12` | Claude | the same |
| 2026-12-23 | `FANS_FILL_MS` | `5500`–`8000` → `2600`–`3400` | Claude | the same |
| 2026-12-23 | `ANSWERED`, `OUT_CHEERED` | `45` → `23` | Senyaak | the push was far too strong; about half of it |
| 2026-12-23 | `UNANSWERED` | `-35` → `-18` | Senyaak | halved with the answers |
| 2026-12-23 | health at the start | `100` → `4` | Senyaak | cells that one can count instead of a bar; an electric shock costs one |
| 2026-12-23 | `SPEED` of the river | `150` → `115` | Claude | the picture shows twice as much of the river, as Senyaak wanted, and the rest was made slower with it |
| 2026-12-23 | `WAVE` of the river | speed `164` → `128` → `130` | Claude | stays a little faster than the door |
| 2026-12-23 | `SLACK` of the river | `62`–`38` → `50`–`32` | Senyaak | a little empty, more obstacles |
| 2026-12-23 | `APART` of the river | `105`–`74` → `80`–`52` → `48`–`30` | Senyaak | the same |
| 2026-12-24 | `START_HP` | `4` → `2` | Senyaak | every collectable gives a cell instead |
| 2026-12-24 | `LOB` | rolls `30`–`90` → `40`–`420` | Senyaak | rolling is fun, let it go as far as the end of the table |
| 2026-12-24 | `THIN` | gone `2.4` → `4` | Senyaak | a new cloud comes only after about four seconds |
| 2026-12-24 | `RUN` over the clouds | `150` → `170` | Claude | the level went from upwards to sideways and got longer |
| 2026-12-24 | how the owl hides and glares | `2.4` and `1.3` → `1.2` and `0.85` seconds | Senyaak | the fight was too easy; the numbers are Claude's |
| 2026-12-24 | `JUMP` in the oak | `445` → `465` → `445` | Senyaak | Claude raised it because two ledges were too high; the ledges were lowered instead |
| 2026-12-24 | `ANSWERED` | `23` → `42` | Claude | since everybody is heard to the end there are about half as many questions. In 300 simulated races with long lines a perfect player won 51 % before and 88 % after, a good one 21 % and 50 %, a slow one 0 % and 1 %, and whoever only watches 0 % both times |
| 2026-12-24 | `START_HP` | `2` → `1` | Senyaak | the golden antlers and the golden pea are two more cells to be won before Wonderland |
| 2026-12-24 | `GOLDEN_AFTER` | new | Claude | the golden pea is Senyaak's |
| 2026-12-24 | `SPURT` | `40` → `10`, and a new one every `1200`–`3000` → `2000`–`4500` ms | Senyaak | they passed each other so wildly that the shouts seemed to do nothing. In 400 simulated races a reindeer ran on average 22 pixels a second faster or slower by itself, and 4 because of the shouts; now it is 8 against 4. Who wins stays as it was: a perfect player always, a good one three times in four, a slow one hardly ever, and whoever only watches never |
| 2026-12-24 | `RIVAL_SKILL`, `RIVAL_ANSWERS_MS`, `RIVAL_THINKS` | new | Senyaak | when a reindeer gets faster or slower, there must be a reason: three more players shout at their own. The numbers are Claude's |
| 2026-12-24 | `SPURT`, `RIVAL_LEAD` | `10` → `6`, `1`–`8` → `1`–`3` | Claude | the other players bring the change and the speed now. In 400 simulated races a perfect player won 100 %, a good one 68 %, one who guesses 13 %, a slow one and whoever only watches none |
| 2026-12-24 | `OUT_CHEERED`, `CHEERS_TO_FILL`, `FANS_FILL_MS` | gone; `CHEER_SPEED`, `CHEER_PER_PRESS`, `CHEER_LOSS`, `RIVAL_CHEER` new | Senyaak | mashing was too strong: a full bar gave a push and began anew. The bar is the speed itself now, and has to be kept up. The numbers are Claude's |
| 2026-12-24 | `RIVAL_SKILL` | `55`–`90` → `40`–`75` | Claude | with the weaker mashing a good player won only 28 % of 400 simulated races, and now 64 %; one who only mashes 5 % |
| 2026-12-24 | `RIVAL_CHEER` → `RIVAL_FILLS_MS` | `25`–`70` percent → full after `4500`–`8000` ms | Senyaak | the bars of the others get full too, only more slowly; whoever is first gets a lead and must not fall behind then |
| 2026-12-24 | `CHEER_SPEED`, `CHEER_LOSS`, `RIVAL_SKILL` | `35` → `40`, `0.85` → `0.65`, `40`–`75` → `35`–`70` | Claude | a full bar must be possible to hold. In 400 simulated races a perfect player won 100 %, a good one 68 %, one who only mashes 3 %, and whoever only watches none |
| 2026-12-24 | the queen of the cards | goes on every card, not only on her suit or another queen | Senyaak | nobody has to take cards while he holds a queen |
| 2026-12-24 | the eights of the Queen | she lays one that is bad for her when nothing else goes, and does not take a card instead | Senyaak | she had saved three of them |
