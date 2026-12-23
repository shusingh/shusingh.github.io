import { useEffect, type RefObject } from 'react';

/*
 * Input made before React has taken the static page over. A small script in index.html keeps it (on a slow connection
 * the page can be read, and typed into, seconds before its code arrives); once the page is live, fields adopt what was
 * typed and pressed buttons are pressed again.
 */

export interface EarlyInput {
  /** Button presses and the search shortcut, in order. `buttons` is every button on the static page at that moment. */
  events: { event: Event; buttons: ArrayLike<HTMLButtonElement> }[];
  /** The latest value of each field, by its label. */
  fields: Record<string, string>;
  /** The label of the field that has the focus, or ''. */
  focus: string;
  /** Stops recording. */
  stop: () => void;
}

declare global {
  interface Window {
    earlyInput?: EarlyInput;
  }
}

/** Gives a field what the reader typed or chose in its static copy, and the focus if replacing that copy lost it. */
export function useEarlyValue(field: RefObject<HTMLElement | null>, label: string, value: string, onChange: (v: string) => void) {
  useEffect(() => {
    const early = window.earlyInput;
    if (!early) return;
    const typed = early.fields[label];
    if (typed !== undefined && typed !== value) onChange(typed);
    if (early.focus === label && document.activeElement === document.body) field.current?.focus({ preventScroll: true });
    // Only the first page has early input, and only as it mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** What a button is called, without the counts that a filter changes. */
const nameOf = (button: HTMLButtonElement) => (button.getAttribute('aria-label') ?? button.textContent ?? '').replace(/[\d()\s]+/g, '');

/** The live copy of a static button: itself once hydrated, or its namesake where the page was rendered anew. */
function liveButton(button: HTMLButtonElement, all: ArrayLike<HTMLButtonElement>): HTMLButtonElement | undefined {
  if (button.isConnected) return button;
  const namesakes = (list: ArrayLike<HTMLButtonElement>) => Array.from(list).filter((b) => nameOf(b) === nameOf(button));
  return namesakes(document.querySelectorAll('button'))[namesakes(all).indexOf(button)];
}

/**
 * Repeats the early presses on the live page, then forgets them. A button pressed several times because nothing
 * happened is pressed once, so a toggle ends up on rather than back where it began.
 */
export function replayEarlyInput() {
  const early = window.earlyInput;
  if (!early) return;
  early.stop();
  delete window.earlyInput;
  const presses = new Map<EventTarget, () => void>();
  for (const { event, buttons } of early.events) {
    if (event instanceof KeyboardEvent) {
      presses.delete(window);
      presses.set(window, () => document.body.dispatchEvent(new KeyboardEvent('keydown', event)));
      continue;
    }
    const button = (event.target as Element).closest('button');
    // A press still under way is the one that made React take over, and React is about to handle it.
    if (!button || event.eventPhase !== Event.NONE) continue;
    presses.delete(button);
    presses.set(button, () => liveButton(button, buttons)?.click());
  }
  presses.forEach((press) => press());
}
