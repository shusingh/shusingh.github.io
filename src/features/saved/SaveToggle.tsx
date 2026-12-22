import { useId, useSyncExternalStore } from 'react';

import type { EntryId } from '@/catalog/catalog';
import { useStore } from '@/lib/storage';
import { savedStore } from '@/lib/visitor';

import { addSaved, isSaved, removeSaved } from './collection';
import { SAVED_STRINGS, SAVE_TOGGLE_STRINGS as S } from './constants';
import styles from './SaveToggle.module.css';
import { useRecordVisit } from './useRecordVisit';

/**
 * Save or unsave an entry, shown in its detail page header. `aria-pressed` carries the state and the label
 * follows it ("Save", "Saved"). When this browser keeps saved items only for the tab or the page, a note says
 * so: it describes the button from the start and shows once the entry is saved. Opening the page also records
 * it in the reading history when the visitor has turned history on.
 */
export function SaveToggle({ id }: { id: EntryId }) {
  useRecordVisit(id);
  const saved = isSaved(useStore(savedStore), id);
  // The static page cannot know which storage a visitor permits.
  const persistence = useSyncExternalStore(savedStore.subscribe, savedStore.persistence, () => 'local' as const);
  const noteId = useId();
  const lasting = persistence === 'local';
  return (
    <div className={styles.save} data-save-toggle="" data-clarity-mask="true">
      <button
        type="button"
        className={styles.toggle}
        aria-pressed={saved}
        aria-describedby={lasting ? undefined : noteId}
        onClick={() => savedStore.set(saved ? removeSaved(savedStore.get(), id) : addSaved(savedStore.get(), id, Date.now()))}
      >
        <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />
        </svg>
        {saved ? S.saved : S.save}
      </button>
      {lasting ? null : (
        <p id={noteId} className={styles.note} hidden={!saved}>
          {SAVED_STRINGS.persistence[persistence]}
        </p>
      )}
    </div>
  );
}
