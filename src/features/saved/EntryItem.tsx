import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { KIND_LABEL, type CatalogEntry } from '@/catalog/catalog';

import styles from './SavedPage.module.css';

interface EntryItemProps {
  entry: CatalogEntry;
  /** Show the entry's summary under its title. */
  summary?: boolean;
  /** A control for this item, set beside the text and never inside the link. */
  action?: ReactNode;
}

/** One entry in a list on the saved page: its content type, its title linking to it, and an optional action. */
export function EntryItem({ entry, summary, action }: EntryItemProps) {
  return (
    <li className={styles.item}>
      <p className={styles.kind}>{KIND_LABEL[entry.kind].one}</p>
      <div className={styles.itemMain}>
        <h3 className={styles.itemTitle}>
          <Link to={entry.route} className={styles.itemLink}>
            {entry.title}
          </Link>
        </h3>
        {summary ? <p className={styles.summary}>{entry.summary}</p> : null}
      </div>
      {action ? <div className={styles.itemAction}>{action}</div> : null}
    </li>
  );
}
