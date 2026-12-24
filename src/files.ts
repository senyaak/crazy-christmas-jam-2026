declare global {
  interface Window {
    /** The game as a single page has its files in itself, as data URLs by their paths. */
    embeddedFiles?: Readonly<Record<string, string>>;
  }
}

/** Where a file of the game is loaded from. */
export function fileUrl(path: string): string {
  if (window.embeddedFiles === undefined) return path;
  if (!(path in window.embeddedFiles)) throw new Error(`${path} is not in the page`);
  return window.embeddedFiles[path];
}

/** A sound that is there twice: ogg has no gap where it repeats, mp3 plays everywhere, and is the one in a single page. */
export function soundUrls(name: string): string[] {
  const paths = window.embeddedFiles === undefined ? [`${name}.ogg`, `${name}.mp3`] : [`${name}.mp3`];
  return paths.map(fileUrl);
}
