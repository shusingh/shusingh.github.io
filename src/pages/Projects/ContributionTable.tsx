import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import { PondPrint } from '@/components/PondArt/PondArt';
import type { ProjectFrontmatter } from '@/content/types';

import { PROJECTS_STRINGS as S } from './constants';
import styles from './ContributionTable.module.css';

/** "MarkItDown: EML email converter" reads as "EML email converter" next to a Project column that already names it. */
function change(title: string) {
  const at = title.indexOf(': ');
  const rest = at > 0 ? title.slice(at + 2) : title;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function State({ p }: { p: ProjectFrontmatter }) {
  return p.status ? (
    <span className={styles.state} data-state={p.status}>
      {S.table.state[p.status] ?? p.status}
    </span>
  ) : null;
}

function PullRequest({ p }: { p: ProjectFrontmatter }) {
  return p.prUrl ? (
    <a href={p.prUrl} target="_blank" rel="noreferrer" className={styles.prLink}>
      #{p.prNumber}
      <span className="visually-hidden">{S.newTab}</span>
      <Arrow dir="out" />
    </a>
  ) : null;
}

interface ContributionTableProps {
  items: Array<{ p: ProjectFrontmatter; note?: ReactNode }>;
}

/**
 * Pull requests to other projects: what changed, where, and whether it was merged. On a phone the table
 * keeps only its first column, and the project, status and pull request move into that cell.
 */
export function ContributionTable({ items }: ContributionTableProps) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <caption className="visually-hidden">{S.table.caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={styles.project}>
              {S.table.project}
            </th>
            <th scope="col">{S.table.change}</th>
            <th scope="col" className={styles.stateCell}>
              {S.table.status}
            </th>
            <th scope="col" className={styles.year}>
              {S.table.year}
            </th>
            <th scope="col" className={styles.pr}>
              {S.table.pr}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ p, note }) => (
            <tr key={p.slug}>
              <td className={styles.project}>{p.upstream}</td>
              <th scope="row" className={styles.change}>
                <PondPrint slug={p.slug} kind="contribution" />
                <span className={styles.upstreamInline}>{p.upstream}</span>
                <Link to={`/projects/${p.slug}`} className={styles.link}>
                  {change(p.title)}
                </Link>
                {note ? <span className={styles.note}>{note}</span> : null}
                <span className={styles.metaInline}>
                  <State p={p} />
                  <PullRequest p={p} />
                </span>
              </th>
              <td className={styles.stateCell}>
                <State p={p} />
              </td>
              <td className={styles.year}>{p.year}</td>
              <td className={styles.pr}>
                <PullRequest p={p} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
