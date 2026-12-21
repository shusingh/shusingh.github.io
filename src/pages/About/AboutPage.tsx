import { Link } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import { ABOUT } from '@/content/pages/about';
import { SITE } from '@/content/site';
import { Timeline, TIMELINE_ID } from '@/features/timeline/Timeline';
import { asset } from '@/lib/asset';
import { onAnchorClick } from '@/lib/scroll';
import { useInPageHref } from '@/lib/useInPageHref';
import { usePageMeta } from '@/lib/usePageMeta';

import styles from './About.module.css';
import { ABOUT_STRINGS as S } from './constants';

export function AboutPage() {
  usePageMeta({ title: S.eyebrow, description: S.metaDescription });
  const timelineHref = useInPageHref(TIMELINE_ID);
  return (
    <div className="container">
      <div className={`layout ${styles.page}`}>
        <div className={`layout-rail ${styles.rail}`}>
          <p className={styles.eyebrow}>
            {S.eyebrow}
          </p>
          <figure className={styles.photo}>
            <img src={asset(ABOUT.photo.src)} alt={ABOUT.photo.alt} width="1080" height="1080" decoding="async" />
          </figure>
          <a className={styles.jump} href={timelineHref} onClick={onAnchorClick(TIMELINE_ID)}>
            {S.timeline}
            <Arrow dir="down" />
          </a>
        </div>
        <div className={`layout-main ${styles.main}`}>
          <h1 className={styles.title}>{SITE.name}</h1>
          <p className={styles.lede}>{ABOUT.lede}</p>
          <div className={styles.body}>
            {ABOUT.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <section className={styles.factsBlock} aria-labelledby="about-facts">
            <h2 id="about-facts" className={styles.factsTitle}>
              {S.facts}
            </h2>
            <dl className={styles.facts}>
              {ABOUT.facts.map((f) => (
                <div key={f.label} className={styles.fact}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
              <div className={styles.fact}>
                <dt>{S.resume}</dt>
                <dd className={styles.resumeLinks}>
                  <Link className="text-link" to="/resume">
                    {S.resumeLink}
                  </Link>
                  <a className="text-link" href={asset(ABOUT.resume)} target="_blank" rel="noreferrer">
                    {S.pdf}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
      <Timeline />
    </div>
  );
}
