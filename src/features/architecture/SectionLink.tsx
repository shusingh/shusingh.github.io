import { Link, useLocation, useNavigate } from 'react-router-dom';

import type { EntryId } from '@/catalog/catalog';
import { scrollToId } from '@/lib/scroll';

import { headingText } from './walkthroughs';

/**
 * A link to a section of the article on this page, as a shareable `?section=<heading id>` URL. Following it
 * runs `onLeave` first (the focused view closes), then scrolls to the heading and moves focus there.
 */
export function SectionLink({ entry, section, onLeave, className }: { entry: EntryId; section: string; onLeave?: () => void; className?: string }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const text = headingText(entry, section);
  if (!text) return null;
  const to = { pathname, search: `?section=${encodeURIComponent(section)}` };
  return (
    <Link
      to={to}
      className={className}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onLeave?.();
        navigate(to, { replace: search === to.search });
        requestAnimationFrame(() => scrollToId(section));
      }}
    >
      {text}
    </Link>
  );
}
