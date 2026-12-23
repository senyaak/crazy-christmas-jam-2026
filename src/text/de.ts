import { Complaint } from '../race/Race';
import { Line } from '../story/stories';
import type { Texts } from './texts';

export const de: Texts = {
  santa: {
    [Line.Intro1]: 'Es war einmal, vor langer, langer Zeit. Am Nordpol lebte der Weihnachtsmann.',
    [Line.Intro2]: 'Und die Elfen bauten Spielzeug für ihn, damit er es den Kindern schenken konnte.',
    [Line.Intro3]: 'Alle Elfen arbeiteten fleißig, um den Kindern Weihnachten zu schenken.',
    [Line.Intro4]: 'Alle, außer einem kleinen Schlingel. Elfos.',
    [Line.Intro5]: 'Und so ging es weiter... bis zu einem Tag.',
    [Line.Intro6]: 'Eines Morgens machte er sich fertig für die Arbeit.',
    [Line.Intro7]: 'Aber er schwänzte und ging lieber zum Rentierrennen. Denn gestern war Zahltag!',
    [Line.Won1]: 'Elfos hat gewonnen! Ach, wie er sich freute!',
    [Line.Won2]: 'Vor lauter Freude ging er feiern, in die Taverne zum Lebkuchenmann.',
    [Line.Won3]: 'Und er blieb dort bis zum Morgen und schenkte allen Pflaumensaft ein.',
    [Line.Won4]: 'Am Morgen wachte er auf und hatte nur noch Schulden. Er hatte ja alle eingeladen!',
    [Line.Lost1]: 'Elfos hat verloren. Und er war sehr, sehr traurig.',
    [Line.Lost2]: 'Zur Arbeit hatte er gar keine Lust. Also ging er vor Kummer in die Taverne zum Lebkuchenmann.',
    [Line.Lost3]: 'Und er blieb dort bis zum Morgen, ganz allein in der Ecke, mit seinem Pflaumensaft.',
    [Line.Lost4]: 'Am Morgen wachte er auf und hatte nur noch Schulden. Er hatte ja alles anschreiben lassen!',
    [Line.Boss]: 'Und der Wirt der Taverne sagte: „Das arbeitest du ab, bis auf den letzten Cent!“',
    [Line.Cellar]: 'Und sie steckten ihn in den Keller, zum Erbsensortieren.',
    [Line.Pea]: 'Aber eine Erbse fiel herunter und rollte davon. Und Elfos ging ihr nach.',
  },
  storyHint: 'Leertaste: weiter   Esc: überspringen',
  booth: {
    question: 'Auf welche Nummer setzen Sie?',
    bet: (number) => `Auf Nummer ${number}!`,
    hint: 'A / D: wählen   Leertaste: setzen',
  },
  race: {
    complaints: {
      [Complaint.Tired]: {
        says: 'Ich bin so müde...',
        help: ['Spar deine Kräfte!', 'Atme! Gleich im Ziel!'],
        harm: ['Vorsicht, ein Bär!', 'Leg dich doch hin!'],
      },
      [Complaint.Why]: {
        says: 'Warum mache ich das?',
        help: ['Für Möhren und Ruhm!', 'Du bist der Beste! Lauf!'],
        harm: ['Keine Ahnung. Geh heim!', 'Es schaut keiner zu!'],
      },
      [Complaint.Lost]: {
        says: 'Was mache ich hier?',
        help: ['Ein Rennen! Lauf!', 'Das Ziel ist vorn!'],
        harm: ['Du wolltest Schnee essen!', 'Das Ziel ist hinter dir!'],
      },
    },
    you: 'DU',
    fans: 'FANS',
    cheer: 'LEERTASTE!',
    cheers: (number) => ['JA! JA!', `Lauf schneller, Nummer ${number}!`, 'LOS, LOS, LOS!', `KOMM SCHON, ${number}!`],
    homeStretch: 'ZIELGERADE! LEERTASTE!',
    howTo: [
      'Die Rentiere werden zweifeln.',
      'A / D: Antwort rufen',
      'Deinem: was ihm hilft.',
      'Den anderen: was sie verwirrt.',
      '',
      'Auf der Zielgeraden: LEERTASTE hämmern!',
    ],
    start: 'Leertaste: Start',
    wins: (number) => `Nummer ${number} gewinnt!`,
    won: 'Die Wette ist gewonnen!',
    lost: 'Tschüss, Gehalt...',
    next: 'Leertaste: weiter   Esc: Menü',
  },
  cellar: {
    howTo: [
      'Sortiere 24 Erbsen.',
      'A: die guten, nach links',
      'D: die schlechten, nach rechts',
      '',
      'Ein Fehler kostet eine Erbse.',
    ],
    start: 'Leertaste: los',
    good: 'A: GUT',
    bad: 'SCHLECHT: D',
    chase: 'D: der Erbse nach!',
  },
  landingHint: 'Pfeile oder WASD: gehen',
  door: {
    hint: 'Leertaste: Tür schlagen   0-9: Code   Enter: sagen',
    next: 'Enter: weiter',
    joined: 'DR-47 kommt mit!',
  },
  toBeContinued: {
    title: 'Fortsetzung folgt...',
    hint: 'Leertaste: Menü',
  },
  chapterEnd: {
    title: 'Ende des\nersten Kapitels',
    hint: 'Leertaste: weiter   Esc: Menü',
  },
};
