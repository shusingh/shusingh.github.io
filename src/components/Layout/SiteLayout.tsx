import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';

import { ErrorBoundary } from '@/components/ErrorBoundary/ErrorBoundary';
import { Footer } from '@/components/Footer/Footer';
import { Header } from '@/components/Header/Header';
import { SearchRoot } from '@/features/search/SearchRoot';
import { replayEarlyInput } from '@/lib/early';
import { holdInView, onAnchorClick } from '@/lib/scroll';
import { useInPageHref } from '@/lib/useInPageHref';

import styles from './SiteLayout.module.css';

const POSITIONS_KEY = 'grain:v1:scroll';
const POSITIONS_CAP = 50;

/**
 * Scroll positions by history entry, kept for this tab in sessionStorage so a reload, or Back from another site,
 * returns to the same place; the browser's own restoration runs before the page has rendered, so it is turned off.
 */
function loadPositions(): Map<string, number> {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(POSITIONS_KEY) ?? '[]');
    if (Array.isArray(raw)) {
      return new Map(raw.filter((p): p is [string, number] => Array.isArray(p) && typeof p[0] === 'string' && Number.isFinite(p[1])));
    }
  } catch {
    /* Storage blocked or corrupt: positions last for this page only. */
  }
  return new Map();
}

const positions = loadPositions();

/**
 * The router gives every page opened directly the same key, "default", so those are told apart by address. Opening an
 * address afresh is a new visit: only a reload, or Back from another site, returns to the old position.
 */
const entryOf = (key: string, address: string) => (key === 'default' ? `default ${address}` : key);
if (typeof window !== 'undefined') {
  const [opened] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (opened?.type === 'navigate') positions.delete(entryOf('default', (window.location.pathname.replace(/\/$/, '') || '/') + window.location.search));
}
if (typeof history !== 'undefined' && 'scrollRestoration' in history) history.scrollRestoration = 'manual';

let pendingWrite = 0;
function writePositions() {
  window.clearTimeout(pendingWrite);
  pendingWrite = 0;
  try {
    sessionStorage.setItem(POSITIONS_KEY, JSON.stringify([...positions].slice(-POSITIONS_CAP)));
  } catch {
    /* Storage blocked or full: positions last for this page only. */
  }
}
function persistPositions() {
  if (!pendingWrite) pendingWrite = window.setTimeout(writePositions, 400);
}
// A reload or a link to another site within the write delay still keeps the latest position.
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => pendingWrite && writePositions());

function decode(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}

export function SiteLayout() {
  const location = useLocation();
  const { pathname, hash, search } = location;
  const key = entryOf(location.key, pathname + search);
  const navigation = useNavigationType();
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);
  const spot = useRef({ pathname, hash });
  const arriving = useRef(true);
  const skipHref = useInPageHref('main');
  // Stops keeping an explicit section in view once the next navigation happens.
  const release = useRef<() => void>(() => {});

  // This runs after the effects of everything on the page, so every control is ready.
  useEffect(replayEarlyInput, []);

  // Remember how far down each page was, so Back returns to the same place. Only real scroll events record a
  // position. The listener moves to the new history entry in the layout phase, before the new page scrolls
  // anywhere, so no scroll of one page is ever recorded against another.
  useLayoutEffect(() => {
    const save = () => {
      positions.delete(key);
      positions.set(key, window.scrollY);
      persistPositions();
    };
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [key]);

  // New page: start at the top (or at the anchor, or where Back left it), and move focus to the content
  // for keyboard and screen reader users. Only on a real change of page, never on first load.
  useLayoutEffect(() => {
    const samePlace = spot.current.pathname === pathname && spot.current.hash === hash;
    spot.current = { pathname, hash };
    // A replace that only changes the query or state (typing in a search, choosing a filter) leaves the reader where
    // they are, and leaves a section hold running.
    if (samePlace && navigation === 'REPLACE') {
      // A replace gives the history entry a new key; Back to it must still find where the reader is.
      positions.set(key, window.scrollY);
      persistPositions();
      return;
    }
    release.current();
    const arrived = arriving.current;
    arriving.current = false;
    // An explicit destination: a #fragment, or ?section=<heading id> (the shareable section links).
    const section = new URLSearchParams(search).get('section');
    const targetId = hash ? decode(hash) : section;
    const target = targetId ? document.getElementById(targetId) : null;
    // Back and Forward return to exactly where the reader was, even on a URL that names a section.
    if (navigation === 'POP' && positions.has(key)) window.scrollTo(0, positions.get(key) ?? 0);
    else if (target) {
      target.scrollIntoView();
      release.current = holdInView(target);
    } else if (arrived) {
      // The static page could already be scrolled, so the reader stays where they have got to.
      if (window.scrollY) {
        positions.set(key, window.scrollY);
        persistPositions();
      }
    } else window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (target && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    (target ?? main.current)?.focus({ preventScroll: true });
  }, [pathname, hash, key, search, navigation]);

  return (
    <>
      <a className="skip-link" href={skipHref} onClick={onAnchorClick('main')}>
        Skip to content
      </a>
      <Header />
      <main id="main" ref={main} tabIndex={-1} className={styles.main}>
        <ErrorBoundary resetKey={pathname}>
          <div key={pathname} className={styles.page}>
            <Outlet />
          </div>
        </ErrorBoundary>
      </main>
      <Footer />
      <SearchRoot />
    </>
  );
}
