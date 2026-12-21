import { useEffect, useLayoutEffect, type RefObject } from 'react';

import { ensureAnnouncer } from './announce';
import { sectionHref, uniqueHeadingIds } from './headingIds';

/**
 * Prepares a rendered article body for the reading tools: every h2 and h3 gets a unique id (before the page
 * scrolls to a `?section=` target), each heading's link mark points at its id, and the live region exists.
 */
export function useArticleBody(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const headings = Array.from(root.querySelectorAll<HTMLHeadingElement>('h2, h3'));
    const own = new Set<Element>(headings);
    const reserved = Array.from(document.querySelectorAll('[id]'))
      .filter((el) => !own.has(el))
      .map((el) => el.id);
    const ids = uniqueHeadingIds(
      headings.map((h) => ({ id: h.id, text: h.textContent ?? '' })),
      reserved,
    );
    headings.forEach((h, i) => {
      if (h.id === ids[i]) return;
      h.id = ids[i];
      h.parentElement?.querySelector(':scope > [data-section-link]')?.setAttribute('href', sectionHref(window.location.pathname, ids[i]));
    });
  }, [ref]);

  useEffect(() => {
    ensureAnnouncer();
  }, []);
}
