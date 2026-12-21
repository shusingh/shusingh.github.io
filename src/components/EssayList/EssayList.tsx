import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { PondPrint } from '@/components/PondArt/PondArt';
import { formatDate, formatDayMonth, tagLabel } from '@/content/load';
import type { WritingFrontmatter } from '@/content/types';

import styles from './EssayList.module.css';

interface EssayRowProps {
  essay: WritingFrontmatter;
  headingLevel?: 'h2' | 'h3';
  /** An index grouped by month shows only the day and month. */
  dayMonth?: boolean;
  /** A matching passage from the body, shown when a search finds the words only there. */
  note?: ReactNode;
  showTags?: boolean;
}

export function EssayRow({ essay, headingLevel: H = 'h3', dayMonth, note, showTags }: EssayRowProps) {
  return (
    <article className={`${styles.row} ${dayMonth ? styles.compact : ''}`}>
      <p className={styles.date}>
        <time dateTime={essay.date}>{dayMonth ? formatDayMonth(essay.date) : formatDate(essay.date)}</time>
      </p>
      <div className={styles.main}>
        <H className={styles.title}>
          <Link to={`/writing/${essay.slug}`} className={styles.link}>
            {essay.title}
          </Link>
        </H>
        <p className={styles.excerpt}>{essay.excerpt}</p>
        {note ? <p className={styles.note}>{note}</p> : null}
        {showTags && essay.tags.length ? (
          <p className={styles.tags}>
            <span className="visually-hidden">Topics: </span>
            {essay.tags.slice(0, 4).map(tagLabel).join(', ')}
          </p>
        ) : null}
      </div>
      <PondPrint slug={essay.slug} kind="essay" />
      <p className={styles.time}>{essay.readTime}</p>
    </article>
  );
}

export function EssayList({ children }: { children: ReactNode }) {
  return <div className={styles.list}>{children}</div>;
}
