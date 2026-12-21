import { NOW } from '@/content/pages/now';
import { SITE } from '@/content/site';
import { usePageMeta } from '@/lib/usePageMeta';
import { NOW_DATE } from '@/lib/site';

import { NOW_STRINGS as S } from './constants';
import styles from './Now.module.css';

export function NowPage() {
  usePageMeta({ title: S.pageTitle, description: `What Shubham Singh is working on, learning, and reading in ${NOW_DATE}.` });
  return (
    <div className="container">
      <header className={`layout ${styles.header}`}>
        <div className="layout-rail">
          <p className={styles.eyebrow}>
            {S.eyebrow}
          </p>
          <p className={styles.date}>
            {SITE.nowDate} · {SITE.nowPlace}
          </p>
        </div>
        <div className="layout-main">
          <h1 className={styles.title}>{NOW.title}</h1>
          <p className={styles.lede}>{NOW.lede}</p>
        </div>
      </header>
      <dl className={styles.list}>
        {NOW.entries.map((e) => (
          <div key={e.label} className={`layout ${styles.entry}`}>
            <dt className="layout-rail">{e.label}</dt>
            <dd className="layout-main">{e.value}</dd>
          </div>
        ))}
      </dl>
      <div className="layout">
        <p className={`layout-main ${styles.footer}`}>{S.updated(SITE.nowDate)}</p>
      </div>
    </div>
  );
}
