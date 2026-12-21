import type { HTMLAttributes, MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { announce } from './announce';
import { nodeText } from './articleText';
import { copyText } from './clipboard';
import { READING_STRINGS as S } from './constants';
import { sectionHref } from './headingIds';
import { LinkIcon } from './icons';
import styles from './ArticleTools.module.css';

/** The heading a link mark belongs to: the h2 or h3 beside it in its `data-section-heading` wrapper. */
function headingOfMark(mark: Element): HTMLHeadingElement | null {
  return mark.closest('[data-section-heading]')?.querySelector<HTMLHeadingElement>(':scope > :is(h2, h3)') ?? null;
}

/**
 * An article heading followed by its link mark. The mark is the heading's sibling, not its child, so the
 * heading is announced by its own text alone; the wrapper takes the heading's place in the flow.
 */
export function SectionHeading({ level, children, ...rest }: HTMLAttributes<HTMLHeadingElement> & { level: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <div className={styles.sectionHeading} data-section-heading={level}>
      <Heading {...rest}>{children}</Heading>
      <SectionLink id={rest.id} name={nodeText(children)} />
    </div>
  );
}

/**
 * The link mark after an article heading. Its address is the shareable `?section=` link, so a modified
 * click opens the section in a new tab; a plain click goes to the section and copies its full address.
 * The id is read from the heading at click time, since a duplicate id is corrected after render.
 */
function SectionLink({ id, name }: { id?: string; name: string }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = headingOfMark(e.currentTarget)?.id;
    if (!target) return;
    e.preventDefault();
    const href = sectionHref(pathname, target);
    navigate(href, { replace: `${pathname}${search}` === href });
    void copyText(`${window.location.origin}${href}`).then((ok) => announce(ok ? S.section.announceCopied : S.section.announceFailed));
  };

  return (
    <a href={id ? sectionHref(pathname, id) : pathname} className={styles.sectionLink} aria-label={S.section.label(name)} data-section-link="" onClick={onClick}>
      <LinkIcon />
    </a>
  );
}
