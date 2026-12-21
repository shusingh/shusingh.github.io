import { useCallback, useEffect, useState, type RefObject } from 'react';

import { activeOverlay } from '@/lib/overlay';

import { announce } from './announce';
import { READING_STRINGS as S } from './constants';
import { readingLine } from './useReadingTracker';

/** The attribute on <html> that switches the page into focus mode (styles in the reading and article modules). */
export const FOCUS_ATTRIBUTE = 'data-reading-focus';

const BLOCKS = 'h1, h2, h3, h4, p, li, pre, figure, blockquote, table, dt, dd';

/** The first block of the article at or below the reading line, and where it sits in the window. */
function readingAnchor(article: Element | null): { el: Element; top: number } | null {
  if (!article) return null;
  const line = readingLine();
  for (const el of article.querySelectorAll(BLOCKS)) {
    // The rail (way back, contents) is hidden by focus mode, so it cannot hold the place.
    if (el.closest('.layout-rail, nav')) continue;
    const rect = el.getBoundingClientRect();
    if (rect.height > 0 && rect.bottom > line) return { el, top: rect.top };
  }
  return null;
}

/**
 * Focus mode for one entry: a quieter page with the text in a single centred column. The paragraph being read
 * stays where it was through the change of layout. Escape leaves it (unless a dialog holds the overlay), and so
 * does leaving the entry.
 */
export function useFocusMode(anchor: RefObject<HTMLElement | null>) {
  const [on, setOn] = useState(false);

  const set = useCallback(
    (next: boolean) => {
      const root = document.documentElement;
      if (root.hasAttribute(FOCUS_ATTRIBUTE) === next) return;
      const keep = readingAnchor(anchor.current?.closest('article') ?? null);
      root.toggleAttribute(FOCUS_ATTRIBUTE, next);
      if (keep) window.scrollBy({ top: keep.el.getBoundingClientRect().top - keep.top, behavior: 'instant' });
      setOn(next);
      announce(next ? S.focus.entered : S.focus.left);
    },
    [anchor],
  );

  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || activeOverlay()) return;
      set(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [on, set]);

  useEffect(() => () => document.documentElement.removeAttribute(FOCUS_ATTRIBUTE), []);

  return [on, set] as const;
}
