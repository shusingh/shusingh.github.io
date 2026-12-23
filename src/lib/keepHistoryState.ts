import { isRecord, STORAGE_PREFIX } from '@/lib/storage';

const KEY = `${STORAGE_PREFIX}history-state`;
const address = () => (window.location.pathname.replace(/\/$/, '') || '/') + window.location.search;

/**
 * GitHub Pages redirects /about to /about/, and browsers drop a history entry's state when its page is reloaded through
 * a redirect. The router keeps the entry's key there, which the scroll position, the way back to a list and the opened
 * timeline years depend on. The state is kept for this tab as the page is left, and put back when a reload, Back or
 * Forward opens the same address without it. Call before the router starts.
 */
export function keepHistoryState() {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (entry?.type !== 'navigate' && !window.history.state && isRecord(kept) && kept.address === address()) {
      window.history.replaceState(kept.state, '');
    }
  } catch {
    /* Storage blocked or corrupt: the page opens as if by address. */
  }
  window.addEventListener('pagehide', () => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ address: address(), state: window.history.state }));
    } catch {
      /* Storage blocked or full. */
    }
  });
}
