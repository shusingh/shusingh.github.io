import { useSyncExternalStore } from 'react';

import { applyMode, mode, onMode, type Mode } from './mode';
import { createStore } from './storage';

/** The visitor's choice of theme: grain:v1:theme. Dark until they choose otherwise. */
export const themeStore = createStore<Mode>('theme', 'dark', (raw) => (raw === 'light' || raw === 'dark' ? raw : null));

/** Keeps the page on the stored choice, including one made in another tab. */
export function startTheme() {
  const sync = () => applyMode(themeStore.get());
  themeStore.subscribe(sync);
  sync();
}

/** The mode on show. The static pages are dark, so hydration starts there and follows at once. */
export function useMode(): Mode {
  return useSyncExternalStore(onMode, mode, () => 'dark');
}

/** Changes the theme; the new light spreads from the control that was pressed. */
export function chooseTheme(next: Mode, from: Element) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || !document.startViewTransition) {
    themeStore.set(next);
    return;
  }
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  document
    .startViewTransition(() => void themeStore.set(next))
    .ready.then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 620, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    // The browser may skip the transition (a hidden tab, a second press); the theme has changed all the same.
    .catch(() => {});
}
