import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

import { getEntry, getTopic, kindOf, type EntryId } from '@/catalog/catalog';
import { STORAGE_PREFIX, isNumber, isRecord, isString } from '@/lib/storage';

import { DISCOVERY_STRINGS as S } from './constants';
import { listHolds, parseListPath, type ListKind } from './paths';

/*
 * The way back to a list. When a reader leaves an index page or a topic collection, the list's address (with its
 * filters) and scroll position are kept for this tab in sessionStorage under "grain:v1:list-return", together with
 * the history entries the reader reached from it. An entry opened in one of those history entries, directly from the
 * list or by moving on from entry to entry, points its in-page back link at the remembered address. A direct arrival,
 * a typed address, or an arrival by way of any other page keeps the plain link.
 */

export const LIST_RETURN_KEY = `${STORAGE_PREFIX}list-return`;
/**
 * The last list address per section (Work, Projects, Writing), in localStorage, so an entry opened later in another
 * tab (from Saved, a bookmark or "Continue reading") can still lead back to the filtered list the reader built.
 */
export const LAST_LIST_KEY = `${STORAGE_PREFIX}last-list`;
const LAST_LIST_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export interface ListReturn {
  /** The list's path and query string, validated by parseListPath. */
  path: string;
  /** How far down the list the reader was when they left it. */
  scrollY: number;
  /** Router keys of the history entries reached from the list: its first destination, then each one reached from an entry on the way. */
  keys: string[];
}

const MAX_KEYS = 30;
const isKey = (v: unknown): v is string => isString(v) && v.length > 0 && v.length <= 40;

// Holds the value when sessionStorage is blocked, so the way back still works until the page reloads.
let memory: ListReturn | null = null;

function session(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function parseListReturn(raw: unknown): ListReturn | null {
  if (!isRecord(raw) || !isString(raw.path) || !isNumber(raw.scrollY) || !Array.isArray(raw.keys)) return null;
  if (!parseListPath(raw.path)) return null;
  return { path: raw.path, scrollY: Math.max(0, raw.scrollY), keys: raw.keys.filter(isKey).slice(-MAX_KEYS) };
}

export function readListReturn(): ListReturn | null {
  try {
    const raw = session()?.getItem(LIST_RETURN_KEY);
    if (raw) return parseListReturn(JSON.parse(raw));
  } catch {
    /* Unreadable or corrupt: fall back to this page's copy. */
  }
  return memory;
}

function writeListReturn(value: ListReturn) {
  memory = value;
  try {
    session()?.setItem(LIST_RETURN_KEY, JSON.stringify(value));
  } catch {
    /* Storage blocked or full: the in-memory copy serves this page. */
  }
  const list = parseListPath(value.path);
  if (list && list.kind !== 'topic') writeLastList(list.kind, value.path);
}

type LastLists = Partial<Record<'work' | 'projects' | 'writing', { path: string; at: number }>>;

function readLastLists(): LastLists {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(LAST_LIST_KEY) ?? '{}');
    return isRecord(raw) ? (raw as LastLists) : {};
  } catch {
    return {};
  }
}

function writeLastList(kind: 'work' | 'projects' | 'writing', path: string) {
  try {
    window.localStorage.setItem(LAST_LIST_KEY, JSON.stringify({ ...readLastLists(), [kind]: { path, at: Date.now() } }));
  } catch {
    /* Storage blocked or full: only this tab's way back remains. */
  }
}

/**
 * The section's last list address, when it is recent and its filters can hold the entry: every tag or technology
 * it filters by is one of the entry's own (a search or an order is accepted as is).
 */
function lastListFor(id: EntryId): string | null {
  const kind = kindOf(id);
  const entry = getEntry(id);
  if (!entry || !kind) return null;
  const last = readLastLists()[kind];
  if (!last || !isString(last.path) || !isNumber(last.at) || Date.now() - last.at > LAST_LIST_MAX_AGE_MS) return null;
  const list = parseListPath(last.path);
  if (!list || list.kind !== kind) return null;
  const params = new URLSearchParams(last.path.slice(last.path.indexOf('?') + 1 || last.path.length));
  const tags = entry.tags.map((t) => t.toLowerCase());
  const filters = [...params.getAll('tag'), ...params.getAll('tech')].map((t) => t.toLowerCase());
  return filters.every((t) => tags.includes(t)) ? last.path : null;
}

/**
 * The router's key for the history entry the address bar shows. It survives a reload; the first page of a tab, and
 * any address typed or opened directly, has none.
 */
function currentKey(): string | null {
  const state: unknown = window.history.state;
  return isRecord(state) && isKey(state.key) ? state.key : null;
}

/** The scroll position the back link asks a list to return to, carried in the navigation's history state. */
const returnScrollOf = (state: unknown): number | null =>
  isRecord(state) && isNumber(state.returnScroll) && state.returnScroll >= 0 ? state.returnScroll : null;

/**
 * For a list page: remembers its address and scroll position when the reader leaves, and, when the in-page back
 * link of an entry brings the reader back, returns to the remembered position.
 */
export function useListMemory() {
  const { pathname, search, state } = useLocation();
  const navigation = useNavigationType();
  const address = useRef(pathname + search);

  useEffect(() => {
    address.current = pathname + search;
  }, [pathname, search]);

  // A search typed and left in one gesture reaches the address bar as focus leaves the field, which can be just
  // before the link is followed and before the page renders again; reading the address bar on the click keeps it.
  useEffect(() => {
    const onClick = () => {
      if (window.location.pathname === pathname) address.current = window.location.pathname + window.location.search;
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [pathname]);

  // Only a new visit made by the back link moves the page; Back, Forward and reloads keep the site's own scroll
  // restoration. The site layout moves a newly opened page to the top in its own layout effect, which runs after
  // this one; the microtask lands after it and before the frame is painted.
  const arrival = useRef({ state, navigation });
  useLayoutEffect(() => {
    const y = arrival.current.navigation === 'PUSH' ? returnScrollOf(arrival.current.state) : null;
    if (y !== null) queueMicrotask(() => window.scrollTo(0, y));
  }, []);

  // A layout cleanup runs before the next page replaces this one, while the scroll position is still the list's;
  // by then the history entry is already the one the reader went to.
  useLayoutEffect(
    () => () => {
      const key = currentKey();
      if (parseListPath(address.current)) writeListReturn({ path: address.current, scrollY: window.scrollY, keys: key ? [key] : [] });
    },
    [],
  );
}

export interface BackLinkTarget {
  to: string;
  label: string;
  state?: { returnScroll: number };
}

interface Found {
  saved: ListReturn;
  list: { kind: ListKind; topic?: string };
}

/**
 * The in-page back link of an entry: the list the reader came from, with its filters and scroll position, when
 * they came from that list in this tab; otherwise the plain list link it was given.
 */
export function useBackLink(id: EntryId, plain: { to: string; label: string }): BackLinkTarget {
  const { key } = useLocation();
  const [found, setFound] = useState<Found | null>(null);

  // Read after the list page's own cleanup has recorded where the reader went: that cleanup runs in the same
  // commit, after this page has rendered but before its layout effects, so the link is right before it is painted.
  const opened = useRef(key);
  useLayoutEffect(() => {
    const saved = readListReturn();
    if (saved && saved.keys.includes(opened.current)) {
      const list = parseListPath(saved.path);
      if (list && listHolds(list, id)) setFound({ saved, list });
      return;
    }
    // No way back in this tab: lead to the section's last filtered list, from the top.
    const path = lastListFor(id);
    const list = path ? parseListPath(path) : null;
    if (path && list) setFound({ saved: { path, scrollY: 0, keys: [] }, list });
  }, [id]);

  // Wherever the reader goes from here stays on the way back, so moving on to another entry, or coming back here
  // with Back, keeps the link. A page that is not one of the list's entries never extends it further.
  useLayoutEffect(
    () => () => {
      const next = currentKey();
      const saved = found ? readListReturn() : null;
      if (!saved || !next || saved.path !== found?.saved.path) return;
      writeListReturn({ ...saved, keys: [...saved.keys.filter((k) => k !== next), next].slice(-MAX_KEYS) });
    },
    [found],
  );

  if (!found) return plain;
  const topic = found.list.kind === 'topic' && found.list.topic ? getTopic(found.list.topic) : undefined;
  return {
    to: found.saved.path,
    label: topic ? S.backToTopic(topic.label) : plain.label,
    state: { returnScroll: found.saved.scrollY },
  };
}
