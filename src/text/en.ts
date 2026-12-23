import { Complaint } from '../race/Race';
import type { Texts } from './texts';

export const en: Texts = {
  intro: {
    lines: [
      'Long, long ago, at the North Pole, there lived Santa Claus.',
      'And the elves made toys for him, so that he could give them to children.',
      'All the elves worked hard to bring Christmas to every child.',
      'All but one little rascal. Elfos.',
      'And so it went... until one day.',
      'One morning, he was getting ready for work.',
      'But he skipped it, and went to the reindeer races instead. Because yesterday was payday!',
    ],
    hint: 'Space: next   Esc: skip',
  },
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
    again: 'Space: bet again   Esc: menu',
  },
};
