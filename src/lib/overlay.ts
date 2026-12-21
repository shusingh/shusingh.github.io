/*
 * One modal surface at a time. The search dialog, the diagram viewer, the mobile menu and the full-screen
 * hero each claim the overlay while open and release it on close, so only the topmost surface handles
 * Escape, a shortcut cannot open a second modal on top of an incompatible one, and focus has one owner.
 */

export type OverlayName = 'search' | 'diagram' | 'menu' | 'pond';

let current: OverlayName | null = null;
const listeners = new Set<() => void>();

export const activeOverlay = (): OverlayName | null => current;

/** Takes the overlay. Returns false if another surface holds it. */
export function claimOverlay(name: OverlayName): boolean {
  if (current && current !== name) return false;
  current = name;
  listeners.forEach((l) => l());
  return true;
}

export function releaseOverlay(name: OverlayName): void {
  if (current !== name) return;
  current = null;
  listeners.forEach((l) => l());
}

export function onOverlayChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
