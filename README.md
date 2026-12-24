<div align="center">

<img src="docs/media/cover.png" width="420" alt="Elfos in Wonderland: an elf falls head first into a pit">

**One elf hates milk and cookies, loves fermented plum juice, and has fallen down a very deep pit.**

### [▶ Play in the browser](https://senyaak.github.io/crazy-christmas-jam-2026/) &nbsp;·&nbsp; [⬇ Download as one page](https://github.com/senyaak/crazy-christmas-jam-2026/releases)

An entry for the [Christmas Jam 2026](https://itch.io/jam/christmas-jam-catstudios) by Cat Studios. Theme: **Crazy Christmas**.

</div>

All elves work hard, so that every child has a Christmas. All but Elfos. Yesterday was payday, so today he goes to the reindeer races. Then to the
tavern. Then into debt, into a cellar, and down a pit, where a talking code lock calls him a meatbag and Christmas is nowhere to be seen.

<div align="center">
<img src="docs/media/skeleton-fight.gif" width="640" alt="A skeleton with a boiling head throws it at Elfos, who throws it back">
</div>

Seven stages, no two of them alike, seven things to find, and two endings. Everything is voiced in English, German and Russian.

| | |
|---|---|
| ![Reindeer races](docs/media/race.png) | ![A flood, and a door to ride on](docs/media/river.png) |
| ![A tea party for giants](docs/media/tea.png) | ![A caterpillar who smokes too much](docs/media/caterpillar.png) |
| ![Down a hollow oak with a laser](docs/media/oak.png) | ![Cards against the Queen](docs/media/cards.png) |

## Controls

| key | what it does |
|---|---|
| **A / D** or the arrows | run |
| **W / Up** | jump |
| **S / Down** | hide under a cup, drop from a branch, go through a hollow |
| **Space** | take, throw, shoot, go on; hold it to skip a story |
| **Esc** | pause, sound and language |

The whole game can be played with the mouse, too. It saves itself.

## Made with help of AI

<div align="center">
<img src="docs/media/made-with-claude.gif" width="640" alt="An impostor of Claude rolls over the screen and writes his name">
</div>

A human had the ideas, chose and complained. An AI did the rest.

| what | who |
|---|---|
| Code, levels, specs, tests | Claude Opus 5.6 by Anthropic, in Claude Code |
| Story and characters | Senyaak, after *Alice in Wonderland* by Lewis Carroll; the words together with Claude |
| Pictures | FLUX.2 klein 4B with pixel-art LoRAs, in ComfyUI |
| Voices | Qwen3-TTS, and Chatterbox for the Russian Santa; none is of a real person |
| Music | ACE-Step 1.5 |
| Made by people | the menu music, the sound effects and the font |

The full list is in the credits of the game.

In numbers: 23.5 hours at work, 122 commits, 16,783 lines of game and 4,779 lines of tests, 378 voice lines, 559 million tokens and one meatbag.
At the list prices of the Claude API that would be $257; it ran on a subscription, so that is not what was paid.
[All the statistics, hour by hour](docs/ai-statistics.md)

## For developers

Phaser 4 and TypeScript, built with Vite. What the game does is written down in [docs/spec](docs/spec/README.md), and Playwright checks it.

```
npm install
npm run assets   # fetches the pictures and sounds; they are in a private repository
npm run dev      # opens the game in the browser
npm test         # end-to-end tests in Chromium
npm run build    # the web build, in dist/
npm run build:single   # the whole game in one page, dist-single/elfos-in-wonderland.html: opens without a server
```
