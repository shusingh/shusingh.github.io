/*
 * One polite live region for the reading tools' confirmations ("Code copied"). It is created once, before
 * the first message, because a region added at the moment it speaks is often not read out.
 */

let region: HTMLElement | null = null;
let timer = 0;

export function ensureAnnouncer(): HTMLElement {
  if (region?.isConnected) return region;
  region = document.createElement('div');
  region.className = 'visually-hidden';
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  region.dataset.readingAnnouncer = '';
  document.body.append(region);
  return region;
}

/** Speaks `message` once. The same message twice in a row is read twice: the region is emptied first. */
export function announce(message: string): void {
  const el = ensureAnnouncer();
  el.textContent = '';
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    el.textContent = message;
  }, 60);
}
