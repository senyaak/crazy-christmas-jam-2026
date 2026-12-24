import { reportFailure } from './failures';

/** Reads a value kept in the browser: null when there is none, or when it cannot be read, which is reported. */
export function readStored<T>(key: string, what: string, parse: (data: unknown) => T | null): T | null {
  try {
    const text = localStorage.getItem(key);
    return text === null ? null : parse(JSON.parse(text));
  } catch (error) {
    reportFailure(`reading ${what}`, error);
    return null;
  }
}

export function forgetStored(key: string, what: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    reportFailure(`forgetting ${what}`, error);
  }
}

export function writeStored<T>(key: string, what: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    reportFailure(`saving ${what}`, error);
  }
}
