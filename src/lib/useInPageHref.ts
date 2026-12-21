import { useLocation } from 'react-router-dom';

/**
 * The href for an in-page jump. Served, it is "#id". In the single-file build the hash already holds the
 * route, so the href points at the current page instead (a modified click then opens this page, not a 404).
 */
export function inPageHref(id: string, pathname: string): string {
  return import.meta.env.MODE === 'file' ? `#${pathname}` : `#${id}`;
}

export function useInPageHref(id: string): string {
  return inPageHref(id, useLocation().pathname);
}
