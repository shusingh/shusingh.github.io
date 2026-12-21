/*
 * The header button and the dialog live in different parts of the tree. The dialog registers how it opens;
 * the button asks for it, passing itself so focus can return there on dismissal.
 */

type Opener = (trigger: HTMLElement | null) => void;

let opener: Opener | null = null;

export function registerSearchOpener(fn: Opener): () => void {
  opener = fn;
  return () => {
    if (opener === fn) opener = null;
  };
}

export function openSearch(trigger: HTMLElement | null): void {
  opener?.(trigger);
}
