import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import { StatNumber, statIsNumber } from '@/components/Arrow/StatNumber';
import { PondPrint } from '@/components/PondArt/PondArt';
import { FlowLine } from '@/components/FlowLine/FlowLine';
import { formatMonthYear } from '@/content/load';
import type { WorkFrontmatter } from '@/content/types';

import { WORK_ROW_STRINGS as S } from './constants';
import styles from './WorkRow.module.css';

interface WorkRowProps {
  work: WorkFrontmatter;
  lead?: boolean;
  headingLevel?: 'h2' | 'h3';
  /** A matching passage from the case study, shown when a search finds the words only there. */
  note?: ReactNode;
}

/** One case study as an editorial row: role, problem and outcome, with the whole row as one link target. */
export function WorkRow({ work, lead, headingLevel: H = 'h3', note }: WorkRowProps) {
  return (
    <article className={`${styles.row} ${lead ? styles.lead : ''}`}>
      <div className={styles.inner}>
        <div className={styles.main}>
          {/* The eyebrow's parts are separate items, so a separator never ends a line on its own. */}
          <p className={styles.eyebrow}>
            {work.eyebrow.split(' · ').map((part) => (
              <span key={part}>{part}</span>
            ))}
            <time dateTime={work.date}>{formatMonthYear(work.date)}</time>
          </p>
          <H className={styles.title}>
            <Link to={`/work/${work.slug}`} className={styles.link}>
              {work.title}
            </Link>
          </H>
          <p className={styles.description}>{work.description}</p>
          {note ? <p className={styles.note}>{note}</p> : null}
          {work.diagram ? <FlowLine {...work.diagram} /> : null}
          <p className={styles.more} aria-hidden="true">
            {S.read}
            <Arrow className={styles.arrow} />
          </p>
        </div>
        <div className="pond-aside">
          <PondPrint slug={work.slug} />
          {work.stat ? (
            <p className={styles.stat}>
              <span className="visually-hidden">{S.outcome}: </span>
              <span className={`${styles.statNumber} ${statIsNumber(work.stat.number) ? '' : styles.statQuiet}`}>
                <StatNumber value={work.stat.number} />
              </span>
              <span className={styles.statLabel}>{work.stat.label}</span>
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
