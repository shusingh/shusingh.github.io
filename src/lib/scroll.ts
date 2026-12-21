/**
 * In-page jumps done by hand, because in the single-file build the URL hash holds the route
 * (a plain "#section" link would be read as a page). Moves focus to the target as well.
 */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

export function onAnchorClick(id: string) {
  return (e: React.MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    scrollToId(id);
  };
}

/** How long the layout must stay unchanged, after fonts are ready, before a hold lets go. */
const STABLE_MS = 700;
/** The longest a hold lasts, whatever the page does. */
const MAX_HOLD_MS = 8000;
const INTENT_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/**
 * Keeps an element at the top of the view (below the sticky header, via scroll-padding) while the page settles:
 * fonts, images, late sections and the entrance animation move everything above it after the first scroll.
 * Re-aligns on every layout change until fonts are ready and the layout has stayed unchanged for a moment (at most
 * eight seconds), and stops at once when the reader scrolls (by any means), taps, clicks or types. The browser's
 * own scroll anchoring is off while it holds, so every scroll it does not make itself is the reader's.
 * Returns a function that stops it early.
 */
export function holdInView(el: HTMLElement): () => void {
  let frame = 0;
  let stopped = false;
  let fontsReady = false;
  let quiet = 0;
  // Where this hold last put the page; a scroll anywhere else (a scrollbar drag, a script) is the reader's own.
  let placed = window.scrollY;
  const root = document.documentElement;
  const anchoring = root.style.overflowAnchor;
  root.style.overflowAnchor = 'none';
  const settleLater = () => {
    clearTimeout(quiet);
    if (fontsReady) quiet = window.setTimeout(stop, STABLE_MS);
  };
  const align = () => {
    if (stopped) return;
    settleLater();
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (stopped || !el.isConnected) return;
      el.scrollIntoView({ block: 'start' });
      placed = window.scrollY;
    });
  };
  const onScroll = () => {
    if (Math.abs(window.scrollY - placed) > 2) stop();
  };
  const observer = new ResizeObserver(align);
  observer.observe(document.body);
  // The page's entrance animation moves everything a few pixels while it plays; align again once it ends.
  document.addEventListener('animationend', align);
  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('animationend', align);
    clearTimeout(timer);
    clearTimeout(quiet);
    root.style.overflowAnchor = anchoring;
    for (const type of INTENT_EVENTS) window.removeEventListener(type, stop, true);
    window.removeEventListener('scroll', onScroll);
  };
  for (const type of INTENT_EVENTS) window.addEventListener(type, stop, { capture: true, passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  const timer = window.setTimeout(stop, MAX_HOLD_MS);
  const fonts = document.fonts?.ready ?? Promise.resolve();
  void fonts.then(() => {
    fontsReady = true;
    align();
  });
  return stop;
}
