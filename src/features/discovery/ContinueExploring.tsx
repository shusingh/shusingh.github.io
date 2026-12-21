import { useId } from 'react';
import { Link } from 'react-router-dom';

import { KIND_LABEL, getEntry, getTopic, relatedFor, type EntryId } from '@/catalog/catalog';
import type { Topic } from '@/data/types';

import { DISCOVERY_STRINGS } from './constants';
import styles from './ContinueExploring.module.css';
import { entryIdFromPath } from './paths';

const S = DISCOVERY_STRINGS.continue;

/**
 * "Continue exploring" at the end of a detail page: two or three related pieces from any section, each with its
 * type and the thread it shares with this one, then the entry's topics as links to the collections across the site.
 * `avoid` holds the paths the previous and next links already show. Renders nothing when there is nothing to offer.
 */
export function ContinueExploring({ id, avoid }: { id: EntryId; avoid: string[] }) {
  const uid = useId();
  const links = relatedFor(id, { avoid: avoid.map(entryIdFromPath).filter((v): v is EntryId => v !== null) });
  const topics = (getEntry(id)?.topics ?? []).map(getTopic).filter((t): t is Topic => Boolean(t));
  if (!links.length && !topics.length) return null;

  return (
    // No id on the heading: the Contents rail lists the article's own h2 headings with ids, and this is not one.
    <section className={styles.section} aria-label={S.title}>
      <h2 className={styles.title}>{S.title}</h2>
      {links.length ? (
        <ul className={styles.links} aria-label={S.linksLabel}>
          {links.map(({ entry, thread }) => (
            <li key={entry.id} className={styles.item}>
              <span id={`${uid}-${entry.id}-kind`} className={styles.kind}>
                {KIND_LABEL[entry.kind].one}
              </span>
              <Link to={entry.route} className={styles.link} aria-describedby={`${uid}-${entry.id}-kind ${uid}-${entry.id}-thread`}>
                {entry.title}
              </Link>
              <span id={`${uid}-${entry.id}-thread`} className={styles.thread}>
                {thread}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {topics.length ? (
        <div className={styles.topics}>
          <p className={styles.topicsLabel} aria-hidden="true">
            {S.topicsLabel}
          </p>
          <ul className={styles.topicList} aria-label={S.topicsLabel}>
            {topics.map((t) => (
              <li key={t.slug}>
                <Link to={`/topics/${t.slug}`} className={`text-link ${styles.topic}`}>
                  <span className="visually-hidden">{S.explore}</span>
                  {t.label}
                  <span className="visually-hidden">{S.everywhere}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
