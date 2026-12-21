import { getEntry, type EntryId } from '@/catalog/catalog';

import { createStore, isNumber, isRecord, isString } from './storage';

/*
 * The visitor's own state, stored only in this browser (see src/lib/storage.ts for keys and fallbacks).
 * Ids that no longer exist in the catalogue are dropped on read, so a removed entry never breaks a list.
 * Two more keys belong to the way back to a list (src/features/discovery/listReturn.ts): grain:v1:list-return in
 * sessionStorage, the list URL and scroll position an entry's back link returns to in this tab, and
 * grain:v1:last-list in localStorage, the last list URL per section, used in a later tab when its filters hold the entry.
 */

const knownId = (v: unknown): v is EntryId => isString(v) && Boolean(getEntry(v));

/* ---------- Saved items: grain:v1:saved ---------- */

export interface SavedItem {
  id: EntryId;
  /** When it was saved, ms since epoch; newest first in the library. */
  at: number;
}

export const savedStore = createStore<SavedItem[]>('saved', [], (raw) =>
  Array.isArray(raw)
    ? raw
        .filter((v): v is SavedItem => isRecord(v) && knownId(v.id) && isNumber(v.at))
        .filter((v, i, all) => all.findIndex((w) => w.id === v.id) === i)
    : null,
);

/* ---------- Reading history (opt-in): grain:v1:history, grain:v1:history-on ---------- */

export const HISTORY_CAP = 12;

export interface HistoryItem {
  id: EntryId;
  at: number;
}

export const historyEnabledStore = createStore<boolean>('history-on', false, (raw) => (typeof raw === 'boolean' ? raw : null));

export const historyStore = createStore<HistoryItem[]>('history', [], (raw) =>
  Array.isArray(raw) ? raw.filter((v): v is HistoryItem => isRecord(v) && knownId(v.id) && isNumber(v.at)).slice(0, HISTORY_CAP) : null,
);

/* ---------- Recent searches (submitted or selected only): grain:v1:searches ---------- */

export const SEARCHES_CAP = 6;

export const searchesStore = createStore<string[]>('searches', [], (raw) =>
  Array.isArray(raw) ? raw.filter((v): v is string => isString(v) && v.length > 0 && v.length <= 120).slice(0, SEARCHES_CAP) : null,
);

/* ---------- Reading positions: grain:v1:positions ---------- */

export const POSITIONS_CAP = 30;

export interface ReadingPosition {
  /** The heading id of the section the reader was in, or "" before the first heading. */
  section: string;
  /** How far through that section, 0 to 1. */
  within: number;
  /** Fallback: how far through the article body, 0 to 1. */
  progress: number;
  at: number;
}

export const positionsStore = createStore<Partial<Record<EntryId, ReadingPosition>>>('positions', {}, (raw) => {
  if (!isRecord(raw)) return null;
  const out: Partial<Record<EntryId, ReadingPosition>> = {};
  for (const [id, v] of Object.entries(raw)) {
    if (!knownId(id) || !isRecord(v)) continue;
    if (!isString(v.section) || !isNumber(v.within) || !isNumber(v.progress) || !isNumber(v.at)) continue;
    out[id] = { section: v.section, within: Math.min(1, Math.max(0, v.within)), progress: Math.min(1, Math.max(0, v.progress)), at: v.at };
  }
  return out;
});
