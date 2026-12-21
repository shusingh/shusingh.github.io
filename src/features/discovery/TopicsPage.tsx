import { Link } from 'react-router-dom';

import { topicList } from '@/catalog/catalog';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { usePageMeta } from '@/lib/usePageMeta';

import { DISCOVERY_STRINGS } from './constants';
import { kindCounts } from './topicView';
import styles from './Topics.module.css';

const S = DISCOVERY_STRINGS.topics;

/** /topics: every topic with its scope and how much of each kind of work it gathers. */
export function TopicsPage() {
  usePageMeta({ title: S.pageTitle, description: S.metaDescription });
  return (
    <div className="container">
      <PageIntro eyebrow={S.eyebrow} title={S.title} lede={S.lede} />
      <div className="layout">
        <div className={`layout-rail ${styles.rail}`}>
          <p className={styles.railText}>{S.count(topicList.length)}</p>
        </div>
        <ul className={`layout-main ${styles.directory}`} aria-label={S.listLabel}>
          {topicList.map((t) => (
            <li key={t.slug} className={styles.topic}>
              <h2 className={styles.topicTitle}>
                <Link to={`/topics/${t.slug}`} className={styles.topicLink}>
                  {t.label}
                </Link>
              </h2>
              <p className={styles.scope}>{t.scope}</p>
              <p className={styles.counts}>
                <span className="visually-hidden">{S.countsLabel}: </span>
                {kindCounts(t.slug)}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
