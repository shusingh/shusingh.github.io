import { useSyncExternalStore } from 'react';

/*
 * Visitor state kept in this browser only: saved items, opt-in reading history, recent searches and reading
 * positions. Keys are namespaced and versioned ("grain:v1:<name>"). Nothing here is ever sent anywhere,
 * written into URLs, build output or feeds.
 *
 * Persistence degrades in order: localStorage, then sessionStorage (blocked or full local storage), then memory
 * (all storage blocked). `persistence` reports which one holds the data so the interface can say so honestly.
 * Stored values are validated on read; corrupt or stale data is discarded, never trusted.
 */

export const STORAGE_PREFIX = 'grain:v1:';

export type Persistence = 'local' | 'session' | 'memory';

function usable(kind: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    const store = window[kind];
    const probe = `${STORAGE_PREFIX}probe`;
    store.setItem(probe, '1');
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}

let backend: { store: Storage | null; persistence: Persistence } | null = null;
function pickBackend() {
  if (backend) return backend;
  const local = typeof window === 'undefined' ? null : usable('localStorage');
  const session = local || typeof window === 'undefined' ? null : usable('sessionStorage');
  backend = local ? { store: local, persistence: 'local' } : session ? { store: session, persistence: 'session' } : { store: null, persistence: 'memory' };
  return backend;
}

export interface Store<T> {
  readonly key: string;
  initial: T;
  get(): T;
  /** Returns false when the value could not be persisted (it is still held in memory for this page). */
  set(value: T): boolean;
  clear(): void;
  subscribe(listener: () => void): () => void;
  persistence(): Persistence;
}

/**
 * A typed value in visitor storage. `parse` receives the decoded JSON (unknown) and returns a valid value or
 * null; null falls back to `initial`. The same store object is shared by every component on the page, and
 * changes made in another tab arrive through the `storage` event.
 */
export function createStore<T>(name: string, initial: T, parse: (raw: unknown) => T | null): Store<T> {
  const key = STORAGE_PREFIX + name;
  const listeners = new Set<() => void>();
  let cached: { raw: string | null; value: T } | null = null;
  let memory: T | undefined;
  // A failed write keeps the value in memory and reports the downgrade.
  let degraded = false;

  function read(): T {
    const { store } = pickBackend();
    if (!store || degraded) return memory ?? initial;
    let raw: string | null = null;
    try {
      raw = store.getItem(key);
    } catch {
      return memory ?? initial;
    }
    if (cached && cached.raw === raw) return cached.value;
    let value = initial;
    if (raw !== null) {
      try {
        value = parse(JSON.parse(raw)) ?? initial;
      } catch {
        value = initial;
      }
    }
    cached = { raw, value };
    return value;
  }

  function notify() {
    for (const listener of listeners) listener();
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) {
      cached = null;
      notify();
    }
  };

  return {
    key,
    initial,
    get: read,
    set(value) {
      memory = value;
      const { store } = pickBackend();
      let ok = false;
      if (store && !degraded) {
        try {
          const raw = JSON.stringify(value);
          store.setItem(key, raw);
          cached = { raw, value };
          ok = true;
        } catch {
          // Quota exceeded or storage revoked mid-session: keep going in memory.
          degraded = true;
        }
      }
      notify();
      return ok;
    },
    clear() {
      memory = undefined;
      cached = null;
      const { store } = pickBackend();
      try {
        store?.removeItem(key);
      } catch {
        /* Storage is unavailable; the in-memory copy is already cleared. */
      }
      notify();
    },
    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener('storage', onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', onStorage);
      };
    },
    persistence: () => (degraded ? 'memory' : pickBackend().persistence),
  };
}

/** The current value of a store, re-rendering on changes in this tab and others. */
export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}

/** Validation helpers for stored JSON. */
export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const isString = (v: unknown): v is string => typeof v === 'string';
export const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** For tests: forget the chosen backend so a test can simulate blocked storage. */
export function resetStorageBackendForTests() {
  backend = null;
}
