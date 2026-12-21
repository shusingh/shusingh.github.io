import { useEffect } from 'react';

import type { EntryId } from '@/catalog/catalog';
import { historyEnabledStore, historyStore } from '@/lib/visitor';

import { recordVisit } from './collection';

/** Adds the open entry to the reading history, only while the visitor has turned history on. */
export function useRecordVisit(id: EntryId) {
  useEffect(() => {
    if (!historyEnabledStore.get()) return;
    historyStore.set(recordVisit(historyStore.get(), id, Date.now()));
  }, [id]);
}
