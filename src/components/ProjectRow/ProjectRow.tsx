import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { StatNumber, statIsNumber } from '@/components/Arrow/StatNumber';
import { PondPrint } from '@/components/PondArt/PondArt';
import type { ProjectFrontmatter } from '@/content/types';
import { PROJECT_VISUALS } from '@/content/visuals';
import { asset } from '@/lib/asset';

import { PROJECT_STRINGS as S } from './constants';
import styles from './ProjectRow.module.css';

interface ProjectRowProps {
  project: ProjectFrontmatter;
  headingLevel?: 'h2' | 'h3';
  /** A matching passage from the write-up, shown when a search finds the words only there. */
  note?: ReactNode;
}

/** A personal project as an editorial row: the words on the left, its screenshot or headline number on the right. */
export function ProjectRow({ project: p, headingLevel: H = 'h3', note }: ProjectRowProps) {
  const shot = PROJECT_VISUALS[p.slug];
  const meta = [String(p.year), p.status ? S.status[p.status] : '', p.liveUrl ? (p.liveLabel ?? S.live) : ''].filter(Boolean);

  return (
    <article className={styles.row}>
      <div className={styles.inner}>
        <div className={styles.main}>
          <p className={styles.meta}>{meta.join(' · ')}</p>
          <H className={styles.title}>
            <Link to={`/projects/${p.slug}`} className={styles.link}>
              {p.title}
            </Link>
          </H>
          <p className={styles.description}>{p.description}</p>
          {note ? <p className={styles.note}>{note}</p> : null}
          {p.tags.length ? (
            <p className={styles.topics}>
              <span className="visually-hidden">{S.topics}: </span>
              {p.tags.join(', ')}
            </p>
          ) : null}
        </div>
        {shot ? (
          <div className={styles.mat}>
            <img src={asset(shot.src)} alt={shot.alt} loading="lazy" decoding="async" style={{ objectPosition: shot.position ?? 'center' }} />
          </div>
        ) : (
          <div className="pond-aside">
            <PondPrint slug={p.slug} />
            {p.stat ? (
              <p className={styles.stat}>
                <span className="visually-hidden">{S.outcome}: </span>
                <span className={`${styles.statNumber} ${statIsNumber(p.stat.number) ? '' : styles.statQuiet}`}>
                  <StatNumber value={p.stat.number} />
                </span>
                <span className={styles.statLabel}>{p.stat.label}</span>
              </p>
            ) : null}
          </div>
        )}
      </div>
    </article>
  );
}
