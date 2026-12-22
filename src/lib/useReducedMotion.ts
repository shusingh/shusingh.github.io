import { useSyncExternalStore } from 'react';

const motion = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
function subscribe(notify: () => void) {
  motion?.addEventListener('change', notify);
  return () => motion?.removeEventListener('change', notify);
}

/** Static HTML starts still. Use the device setting as soon as React takes over. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => motion?.matches ?? true, () => true);
}
