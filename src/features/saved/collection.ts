import type { EntryId } from '@/catalog/catalog';
import type { Persistence } from '@/lib/storage';
import { HISTORY_CAP, POSITIONS_CAP, type HistoryItem, type ReadingPosition, type SavedItem } from '@/lib/visitor';

/*
 * Pure list operations behind saved items and reading history. Every function returns a fresh list and never
 * mutates its input. Lists are kept newest first and hold each id at most once.
 */

const newestFirst = <T extends { at: number }>(a: T, b: T) => b.at - a.at;

/** Drops repeated ids, keeping the first (newest) occurrence. */
function unique<T extends { id: EntryId }>(items: T[]): T[] {
  const seen = new Set<EntryId>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export const isSaved = (items: SavedItem[], id: EntryId) => items.some((item) => item.id === id);

/** Adds an entry to the front; an entry that is already saved keeps its place and date. */
export const addSaved = (items: SavedItem[], id: EntryId, at: number): SavedItem[] =>
  isSaved(items, id) ? items : [{ id, at }, ...items];

export const removeSaved = (items: SavedItem[], id: EntryId): SavedItem[] => items.filter((item) => item.id !== id);

/**
 * Puts removed items back into the current list in date order, for Undo. Items saved again in the meantime,
 * here or in another tab, keep their current record.
 */
export const restoreSaved = (current: SavedItem[], removed: SavedItem[]): SavedItem[] =>
  unique([...current, ...removed].sort(newestFirst));

/** Moves an entry to the front of the history, once, and keeps the list within the cap. */
export const recordVisit = (items: HistoryItem[], id: EntryId, at: number, cap = HISTORY_CAP): HistoryItem[] =>
  unique([{ id, at }, ...items]).slice(0, cap);

/** Merges cleared history back for Undo: date order, one record per entry (the newest), within the cap. */
export const restoreHistory = (current: HistoryItem[], cleared: HistoryItem[], cap = HISTORY_CAP): HistoryItem[] =>
  unique([...current, ...cleared].sort(newestFirst)).slice(0, cap);

/** Merges cleared searches back for Undo: searches made since stay first, repeats are dropped. */
export const restoreSearches = (current: string[], cleared: string[], cap: number): string[] =>
  [...new Set([...current, ...cleared])].slice(0, cap);

type Positions = Partial<Record<EntryId, ReadingPosition>>;

/** Merges cleared reading positions back for Undo; a position recorded since wins, and the newest stay within the cap. */
export const restorePositions = (current: Positions, cleared: Positions, cap = POSITIONS_CAP): Positions =>
  Object.fromEntries(
    Object.entries({ ...cleared, ...current })
      .sort(([, a], [, b]) => (b?.at ?? 0) - (a?.at ?? 0))
      .slice(0, cap),
  );

export const positionCount = (positions: Positions) => Object.keys(positions).length;

const STRENGTH: Record<Persistence, number> = { memory: 0, session: 1, local: 2 };

/** The least durable of several stores' persistence, so the page never promises more than the weakest keeps. */
export const weakest = (kinds: Persistence[]): Persistence =>
  kinds.reduce<Persistence>((low, kind) => (STRENGTH[kind] < STRENGTH[low] ? kind : low), 'local');
