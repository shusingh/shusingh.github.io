import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';

import { entryId } from '@/catalog/catalog';
import { ArticleLayout } from '@/components/ArticleLayout/ArticleLayout';
import { StatNumber, statIsNumber } from '@/components/Arrow/StatNumber';
import { FlowLine } from '@/components/FlowLine/FlowLine';
import { EntryIntro } from '@/components/PondArt/PondArt';
import { Prose } from '@/components/Prose/Prose';
import { formatMonthYear, getAdjacent, getWorkBySlug, workEntries } from '@/content/load';
import { caseOverviews } from '@/data/overviews';
import { CaseViewSwitch } from '@/features/reading/ReadingTools';
import { CaseOverview } from '@/features/reading/CaseOverview';
import { readingView } from '@/features/reading/view';
import { usePageMeta } from '@/lib/usePageMeta';
import { SITE_ORIGIN } from '@/lib/site';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import styles from '@/styles/article.module.css';

import { WORK_STRINGS as S } from './constants';

export function WorkDetailPage() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const entry = getWorkBySlug(slug);
  const overview = caseOverviews.find((o) => o.id === entryId('work', slug));
  // `?view=overview` shows the quick read in place of the body; header, facts and artwork stay the same.
  const { view } = readingView(params, Boolean(overview), hash);
  usePageMeta(
    entry
      ? {
          title: entry.frontmatter.title,
          description: entry.frontmatter.description,
          type: 'article',
          ogImage: `${SITE_ORIGIN}/og/work-${entry.frontmatter.slug}.png`,
        }
      : { title: 'Not found', noIndex: true }
  );
  if (!entry) return <NotFoundPage />;
  const { frontmatter: f, Component } = entry;
  const { prev, next } = getAdjacent(workEntries, f.slug);

  return (
    <ArticleLayout
      id={entryId('work', f.slug)}
      back={{ to: '/work', label: S.back }}
      contentsLabel={S.contents}
      nav={{
        label: S.nav,
        prevLabel: S.newer,
        nextLabel: S.older,
        prev: prev ? { to: `/work/${prev.frontmatter.slug}`, title: prev.frontmatter.title } : undefined,
        next: next ? { to: `/work/${next.frontmatter.slug}`, title: next.frontmatter.title } : undefined,
      }}
      header={
        <>
          <EntryIntro slug={f.slug}>
            <p className={styles.eyebrow}>
              {f.eyebrow.split(' · ').map((part) => (
                <span key={part}>{part}</span>
              ))}
            </p>
            <h1 className={styles.title}>{f.title}</h1>
            {f.stat ? (
              <p className={styles.outcome}>
                <span className="visually-hidden">{S.outcome} </span>
                <span className={`${styles.statNumber} ${statIsNumber(f.stat.number) ? '' : styles.statQuiet}`}>
                  <StatNumber value={f.stat.number} />
                </span>
                <span className={styles.statLabel}>{f.stat.label}</span>
              </p>
            ) : null}
            <p className={styles.lede}>{f.description}</p>
            {overview ? <CaseViewSwitch /> : null}
          </EntryIntro>
          <dl className={styles.facts}>
            <div className={`${styles.fact} ${styles.factWide}`}>
              <dt>{S.stack}</dt>
              <dd>
                <ul className={styles.tech}>
                  {f.tech.map((t) => (
                    <li key={t}>
                      <Link to={`/work?tech=${encodeURIComponent(t)}`}>{t}</Link>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
            <div className={styles.fact}>
              <dt>{S.date}</dt>
              <dd>
                <time dateTime={f.date}>{formatMonthYear(f.date)}</time>
              </dd>
            </div>
          </dl>
          {f.diagram ? (
            <div className={styles.sketch}>
              <FlowLine {...f.diagram} size="large" />
            </div>
          ) : null}
        </>
      }
    >
      {view === 'overview' && overview ? (
        <CaseOverview overview={overview} />
      ) : (
        <Prose>
          <Component />
        </Prose>
      )}
    </ArticleLayout>
  );
}
