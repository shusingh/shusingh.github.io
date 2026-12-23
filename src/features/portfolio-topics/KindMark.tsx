import type { EntryKind } from '@/catalog/catalog';

import styles from './TopicMap.module.css';

const PATHS: Record<EntryKind, string> = {
  work: 'M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11M8 7.2a.8.8 0 1 1 0 1.6a.8.8 0 1 1 0-1.6',
  projects: 'M8 2.6 14 13H2zM8 2.6 9.9 9.6',
  writing: 'M3 4.2h10M3 8h10M3 11.8h6',
};

/** A fine mark at the end of each line, one per type. Decorative: the type is always written beside it. */
export function KindMark({ kind }: { kind: EntryKind }) {
  return (
    <svg className={styles.mark} data-kind={kind} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d={PATHS[kind]} />
    </svg>
  );
}
