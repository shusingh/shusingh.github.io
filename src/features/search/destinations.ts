import { getEntry, type CatalogEntry, type EntryId } from '@/catalog/catalog';
import type { ReadingPosition } from '@/lib/visitor';

/** How far through an article counts as finished, so it is no longer offered to continue. */
export const FINISHED_AT = 0.95;
/** How many articles the empty search offers to continue. */
export const CONTINUE_MAX = 3;

/** Articles with a partial reading position (started, not finished), most recently read first. */
export function continueReading(positions: Partial<Record<EntryId, ReadingPosition>>, max = CONTINUE_MAX): CatalogEntry[] {
  return (Object.entries(positions) as [EntryId, ReadingPosition | undefined][])
    .filter((pair): pair is [EntryId, ReadingPosition] => {
      const p = pair[1];
      return Boolean(p) && (p!.progress > 0 || p!.section !== '') && p!.progress < FINISHED_AT;
    })
    .sort((a, b) => b[1].at - a[1].at || (a[0] < b[0] ? -1 : 1))
    .map(([id]) => getEntry(id))
    .filter((e): e is CatalogEntry => Boolean(e))
    .slice(0, max);
}
