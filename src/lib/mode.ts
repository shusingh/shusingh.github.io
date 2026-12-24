/*
 * The colour mode, as the page currently shows it: <html data-mode>, which the tokens and every canvas read. An inline
 * script in index.html sets it before the first paint. This module has no imports, so the still renderer
 * (scripts/build-stills.ts) can load it on its own; the visitor's choice is kept in src/lib/theme.ts.
 */
export type Mode = 'dark' | 'light';

const THEME_COLOR: Record<Mode, string> = { dark: '#0c2224', light: '#e6eee8' };
const listeners = new Set<() => void>();

export const mode = (): Mode => (typeof document !== 'undefined' && document.documentElement.dataset.mode === 'light' ? 'light' : 'dark');

/** Calls back after each change of mode. Returns the way to stop. */
export function onMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function applyMode(next: Mode) {
  if (next === mode()) return;
  document.documentElement.dataset.mode = next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[next]);
  listeners.forEach((listener) => listener());
}

/** The current value of a colour token, for canvases. */
export const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * The file that shows a piece of artwork in the given mode: stills, diagrams and the shoreline have a day version under
 * public/day, and everything else is the same in both. index.html repeats the pattern for images parsed before the code.
 */
export function artwork(src: string, now: Mode = mode()): string {
  return now === 'light' ? src.replace(/(^|\/)(?=(?:grain|diagrams)\/[^/]+$|(?:shore|banks)\.webp$)/, '$1day/') : src;
}
