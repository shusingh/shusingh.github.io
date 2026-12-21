import { Link } from 'react-router-dom';

import type { EntryId } from '@/catalog/catalog';
import { Arrow } from '@/components/Arrow/Arrow';

import { useBackLink } from './listReturn';

interface BackLinkProps {
  id: EntryId;
  /** The plain list link, used when the reader did not come from a list in this tab. */
  back: { to: string; label: string };
  className?: string;
}

/** An entry's way back: to the list the reader came from, filters and place included, or to the plain list. */
export function BackLink({ id, back, className }: BackLinkProps) {
  const target = useBackLink(id, back);
  return (
    <Link to={target.to} state={target.state} className={className}>
      <Arrow dir="left" />
      {target.label}
    </Link>
  );
}
