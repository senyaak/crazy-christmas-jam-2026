import { Complaint } from '../race/Race';
import { Line } from '../story/stories';
import type { Texts } from './texts';

export const en: Texts = {
  santa: {
    [Line.Intro1]: 'Long, long ago, at the North Pole, there lived Santa Claus.',
    [Line.Intro2]: 'And the elves made toys for him, so that he could give them to children.',
    [Line.Intro3]: 'All the elves worked hard to bring Christmas to every child.',
    [Line.Intro4]: 'All but one little rascal. Elfos.',
    [Line.Intro5]: 'And so it went... until one day.',
    [Line.Intro6]: 'One morning, he was getting ready for work.',
    [Line.Intro7]: 'But he skipped it, and went to the reindeer races instead. Because yesterday was payday!',
    [Line.Won1]: 'Elfos won! And oh, how happy he was!',
    [Line.Won2]: 'In his joy he went to celebrate at the tavern called The Gingerbread Man.',
    [Line.Won3]: 'And he stayed there until the morning, and poured plum juice for everyone.',
    [Line.Won4]: 'In the morning he woke up deep in debt. He had treated the whole tavern!',
    [Line.Lost1]: 'Elfos lost. And he was very, very sad.',
    [Line.Lost2]: 'He did not feel like working at all. So he took his sorrow to the tavern called The Gingerbread Man.',
    [Line.Lost3]: 'And he stayed there until the morning, all alone in a corner, with his plum juice.',
    [Line.Lost4]: 'In the morning he woke up deep in debt. He had been drinking on credit!',
    [Line.Boss]: 'And the owner of the tavern said: "You will work off every last penny!"',
    [Line.Cellar]: 'And they put him in the cellar, to sort peas.',
    [Line.Pea]: 'But one pea fell down and rolled away. And Elfos went to pick it up.',
  },
  storyHint: 'Space: next   Esc: skip',
  booth: {
    question: 'Which number are you betting on?',
    bet: (number) => `On number ${number}!`,
    hint: 'A / D: choose   Space: bet',
  },
  race: {
    complaints: {
      [Complaint.Tired]: {
        says: 'I am so tired...',
        help: ['Save your strength!', 'Breathe! Almost there!'],
        harm: ['Careful, a bear!', 'Then lie down and nap!'],
      },
      [Complaint.Why]: {
        says: 'Why am I doing this?',
        help: ['For carrots and glory!', 'You are the best! Run!'],
        harm: ['No idea. Go home!', 'Nobody is even watching!'],
      },
      [Complaint.Lost]: {
        says: 'What am I doing here?',
        help: ['It is a race! Run!', 'The finish is ahead!'],
        harm: ['You came to eat snow!', 'The finish is behind you!'],
      },
    },
    you: 'YOU',
    fans: 'FANS',
    cheer: 'SPACE!',
    cheers: (number) => ['YES! YES!', `Run faster, number ${number}!`, 'GO, GO, GO!', `COME ON, ${number}!`],
    homeStretch: 'HOME STRETCH! MASH SPACE!',
    howTo: [
      'The reindeer will start to doubt.',
      'A / D: shout an answer',
      'Yours: say what helps.',
      'Others: say what throws them off.',
      '',
      'Home stretch: mash SPACE and cheer!',
    ],
    start: 'Space: start',
    wins: (number) => `Number ${number} wins!`,
    won: 'Your bet is in the money!',
    lost: 'There goes the pay...',
    next: 'Space: next   Esc: menu',
  },
  cellar: {
    howTo: [
      'Sort 24 peas.',
      'A: the good ones, to the left',
      'D: the bad ones, to the right',
      '',
      'A mistake costs you a pea.',
    ],
    start: 'Space: start',
    good: 'A: GOOD',
    bad: 'BAD: D',
    chase: 'D: after the pea!',
  },
  landingHint: 'Arrows or WASD: walk',
  door: {
    hint: 'Space: slap the door   0-9: code   Enter: say',
    next: 'Enter: next',
    joined: 'DR-47 comes with you!',
  },
  toBeContinued: {
    title: 'To be continued...',
    hint: 'Space: menu',
  },
  chapterEnd: {
    title: 'End of\nchapter one',
    hint: 'Space: next   Esc: menu',
  },
};
