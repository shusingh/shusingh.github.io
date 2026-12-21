import { Link } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';

import styles from './ArticleNav.module.css';

interface Item {
  to: string;
  title: string;
}

export interface ArticleNavProps {
  label: string;
  prev?: Item;
  next?: Item;
  prevLabel: string;
  nextLabel: string;
}

/** End of a piece: the one before it on the left, the one after it on the right. */
export function ArticleNav({ label, prev, next, prevLabel, nextLabel }: ArticleNavProps) {
  if (!prev && !next) return null;
  return (
    <nav className={styles.nav} aria-label={label}>
      {prev ? (
        <Link to={prev.to} className={`${styles.item} ${styles.prev}`}>
          <span className={styles.label}>
            <Arrow dir="left" />
            {prevLabel}
          </span>
          <span className={styles.title}>{prev.title}</span>
        </Link>
      ) : null}
      {next ? (
        <Link to={next.to} className={`${styles.item} ${styles.next}`}>
          <span className={styles.label}>
            {nextLabel}
            <Arrow />
          </span>
          <span className={styles.title}>{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}
