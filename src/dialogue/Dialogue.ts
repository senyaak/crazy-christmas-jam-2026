export interface Choice {
  words: string;
  /** The name of the passage it leads to. */
  to: string;
}

export interface Passage {
  words: string;
  choices: readonly Choice[];
}

/** The passages of a dialogue by their names. */
export type Dialogue = ReadonlyMap<string, Passage>;

const LINK = /\[\[(.+?)\]\]/g;

/** All the ways Twine lets a link be written. */
function readLink(link: string): Choice {
  const right = link.lastIndexOf('->');
  if (right >= 0) return { words: link.slice(0, right).trim(), to: link.slice(right + 2).trim() };
  const left = link.indexOf('<-');
  if (left >= 0) return { words: link.slice(left + 2).trim(), to: link.slice(0, left).trim() };
  const bar = link.indexOf('|');
  if (bar >= 0) return { words: link.slice(0, bar).trim(), to: link.slice(bar + 1).trim() };
  return { words: link.trim(), to: link.trim() };
}

/** Reads a story published by Twine; throws when a link leads nowhere or a passage that the game needs is missing. */
export function readTwine(name: string, html: string, needed: readonly string[]): Dialogue {
  const dialogue = new Map<string, Passage>();
  for (const element of new DOMParser().parseFromString(html, 'text/html').querySelectorAll('tw-passagedata')) {
    const text = element.textContent;
    dialogue.set(String(element.getAttribute('name')), {
      words: text.replace(LINK, '').replace(/\s+/g, ' ').trim(),
      choices: [...text.matchAll(LINK)].map((match) => readLink(match[1])),
    });
  }
  const missing = needed.filter((passage) => !dialogue.has(passage));
  if (missing.length > 0) throw new Error(`the dialogue ${name} has no ${missing.join(', ')}`);
  for (const [from, { choices }] of dialogue) {
    for (const { to } of choices) if (!dialogue.has(to)) throw new Error(`the dialogue ${name} leads from ${from} to ${to}, which is not there`);
  }
  return dialogue;
}
