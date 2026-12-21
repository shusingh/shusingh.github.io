import { Link, useLocation } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import type { CaseOverview as Overview } from '@/data/types';

import { READING_STRINGS as S } from './constants';
import { sectionHref } from './headingIds';
import styles from './CaseOverview.module.css';

/**
 * The quick read of a case study, in place of the article body: five labelled points from src/data/overviews.ts,
 * links into the full article's sections, and the way to the full case study.
 */
export function CaseOverview({ overview }: { overview: Overview }) {
  const { pathname } = useLocation();
  return (
    <section className={styles.overview} data-article-body="" aria-label={S.overview.title}>
      <h2 className={styles.title}>{S.overview.title}</h2>
      <dl className={styles.points}>
        {overview.points.map((point) => (
          <div key={point.aspect} className={styles.point}>
            <dt className={styles.aspect}>{S.overview.aspects[point.aspect]}</dt>
            <dd className={styles.text}>{point.text}</dd>
          </div>
        ))}
      </dl>
      {overview.jumps.length ? (
        <nav className={styles.jumps} aria-label={S.overview.jumpsTitle}>
          <h3 className={styles.jumpsTitle}>{S.overview.jumpsTitle}</h3>
          <ul className={styles.jumpList}>
            {overview.jumps.map((jump) => (
              <li key={jump.section}>
                <Link to={sectionHref(pathname, jump.section)} className={styles.jump}>
                  <span>{jump.label}</span>
                  <Arrow />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <Link to={pathname} className={styles.readFull}>
        {S.overview.readFull}
        <Arrow />
      </Link>
    </section>
  );
}
