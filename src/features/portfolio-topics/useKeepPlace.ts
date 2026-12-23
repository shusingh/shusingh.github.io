import { useCallback, useLayoutEffect, useRef, type MouseEvent, type RefObject } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** The link last followed from each history entry of this visit, so Back can return focus to it. */
const followed = new Map<string, string>();

/**
 * Every choice on the map is a history entry, so Back undoes it. The site's layout treats a new entry as a new page
 * and scrolls to the top; this keeps the reader where they were, returns focus to the link they had followed when they
 * come back (from another choice, or from a page they opened), and moves focus to the selected entry when the link
 * they used is gone. Links are identified by `data-spot`.
 */
export function useKeepPlace(root: RefObject<HTMLElement | null>, selected: string | null) {
  const { key } = useLocation();
  const navigation = useNavigationType();
  const scrollY = useRef<number | null>(null);

  const onClickCapture = useCallback(
    (e: MouseEvent) => {
      const link = (e.target as Element).closest<HTMLElement>('[data-spot]');
      if (!link?.dataset.spot || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      followed.set(key, link.dataset.spot);
      scrollY.current = window.scrollY;
    },
    [key],
  );

  useLayoutEffect(() => {
    const y = scrollY.current;
    scrollY.current = null;
    // After the layout's own effect, which runs later in this commit, and before the browser paints.
    queueMicrotask(() => {
      const spot = (id: string | null | undefined) =>
        id ? root.current?.querySelector<HTMLElement>(`[data-spot="${CSS.escape(id)}"]`) : null;
      if (navigation === 'POP') {
        spot(followed.get(key))?.focus({ preventScroll: true });
      } else if (navigation === 'PUSH' && y !== null) {
        window.scrollTo(0, y);
        const target = spot(selected);
        if (!target || root.current?.contains(document.activeElement)) return;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'nearest' });
      }
    });
    // Only a new history entry moves the reader; `selected` changes with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return onClickCapture;
}
