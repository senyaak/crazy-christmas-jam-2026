import { Complaint } from '../race/Race';
import type { Texts } from './texts';

export const de: Texts = {
  intro: {
    lines: [
      'Es war einmal, vor langer, langer Zeit. Am Nordpol lebte der Weihnachtsmann.',
      'Und die Elfen bauten Spielzeug für ihn, damit er es den Kindern schenken konnte.',
      'Alle Elfen arbeiteten fleißig, um den Kindern Weihnachten zu schenken.',
      'Alle, außer einem kleinen Schlingel. Elfos.',
      'Und so ging es weiter... bis zu einem Tag.',
      'Eines Morgens machte er sich fertig für die Arbeit.',
      'Aber er schwänzte und ging lieber zum Rentierrennen. Denn gestern war Zahltag!',
    ],
    hint: 'Leertaste: weiter   Esc: überspringen',
  },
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
    again: 'Leertaste: neue Wette   Esc: Menü',
  },
};
