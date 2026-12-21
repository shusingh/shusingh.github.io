/* Which view of a detail page the URL asks for. `?section=` or a `#fragment` always means the full article. */

export type ReadingView = 'overview' | 'full';

export const VIEW_PARAM = 'view';
export const SECTION_PARAM = 'section';
export const OVERVIEW_VALUE = 'overview';

export function readingView(params: URLSearchParams, hasOverview: boolean, hash = ''): { view: ReadingView; section: string | null } {
  const raw = params.get(SECTION_PARAM);
  const section = raw && raw.length <= 200 ? raw : null;
  const view = hasOverview && !section && hash.length <= 1 && params.get(VIEW_PARAM) === OVERVIEW_VALUE ? 'overview' : 'full';
  return { view, section };
}

/** The page's own address in each view: the overview keeps `?view=overview`, the full article has no query. */
export function viewHref(pathname: string, view: ReadingView): string {
  return view === 'overview' ? `${pathname}?${VIEW_PARAM}=${OVERVIEW_VALUE}` : pathname;
}
