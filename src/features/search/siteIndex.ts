import { buildIndex, type SearchIndex } from './engine';
import { sourcesFromCatalog } from './sources';

let index: SearchIndex | null = null;

/**
 * The search index for the whole site, built on first use and kept for the page's lifetime. The build time is
 * recorded as the performance measure "search:index".
 */
export function siteIndex(): SearchIndex {
  if (!index) {
    const start = performance.now();
    index = buildIndex(sourcesFromCatalog());
    performance.measure('search:index', { start, end: performance.now() });
  }
  return index;
}
