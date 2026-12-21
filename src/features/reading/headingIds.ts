import { slug } from 'github-slugger';

/*
 * Heading ids for section links. rehype-slug gives every markdown heading a unique id, but a heading written
 * as raw JSX, or two headings with the same id, would otherwise break a shared link. The first heading that
 * uses an id keeps it; a missing id becomes the slug of the heading's text, and a duplicate gets the
 * github-slugger style suffix ("-1", "-2"), skipping any id already in use. Same input, same ids.
 */

export interface HeadingSource {
  /** The heading's current id, or "" when it has none. */
  id: string;
  text: string;
}

export function uniqueHeadingIds(headings: HeadingSource[], reserved: Iterable<string> = []): string[] {
  const used = new Set(reserved);
  const keep = headings.map((h) => {
    if (!h.id || used.has(h.id)) return false;
    used.add(h.id);
    return true;
  });
  return headings.map((h, i) => {
    if (keep[i]) return h.id;
    const base = h.id || slug(h.text) || 'section';
    let candidate = base;
    for (let n = 1; used.has(candidate); n += 1) candidate = `${base}-${n}`;
    used.add(candidate);
    return candidate;
  });
}

/** The shareable path for one section of a page: `/projects/roundhouse?section=results`. */
export function sectionHref(pathname: string, id: string): string {
  return `${pathname}?section=${encodeURIComponent(id)}`;
}
