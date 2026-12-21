import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';

import { entryId } from '@/catalog/catalog';
import { ArticleLayout } from '@/components/ArticleLayout/ArticleLayout';
import { Arrow } from '@/components/Arrow/Arrow';
import { StatNumber, statIsNumber } from '@/components/Arrow/StatNumber';
import { FlowLine } from '@/components/FlowLine/FlowLine';
import { EntryIntro } from '@/components/PondArt/PondArt';
import { PROJECT_STRINGS } from '@/components/ProjectRow/constants';
import { Prose } from '@/components/Prose/Prose';
import { getAdjacent, getProjectBySlug, projectEntries } from '@/content/load';
import { usePageMeta } from '@/lib/usePageMeta';
import { SITE_ORIGIN } from '@/lib/site';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import styles from '@/styles/article.module.css';

import { PROJECTS_STRINGS as S } from './constants';

function External({ href, children, primary }: { href: string; children: ReactNode; primary?: boolean }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`${styles.action} ${primary ? styles.actionPrimary : ''}`}>
      {children}
      <span className="visually-hidden">{S.newTab}</span>
      <Arrow dir="out" />
    </a>
  );
}

export function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const entry = getProjectBySlug(slug);
  usePageMeta(
    entry
      ? { title: entry.frontmatter.title, description: entry.frontmatter.description, type: 'article', ogImage: `${SITE_ORIGIN}/og/project-${entry.frontmatter.slug}.png` }
      : { title: 'Not found', noIndex: true },
  );
  if (!entry) return <NotFoundPage />;
  const { frontmatter: f, Component } = entry;
  // Neighbours come from the same group the index shows this entry in: personal projects, or pull requests.
  const { prev, next } = getAdjacent(
    projectEntries.filter((e) => e.frontmatter.kind === f.kind),
    f.slug
  );

  return (
    <ArticleLayout
      id={entryId('projects', f.slug)}
      back={{ to: '/projects', label: S.back }}
      contentsLabel={S.contents}
      nav={{
        label: S.nav,
        prevLabel: S.prev,
        nextLabel: S.next,
        prev: prev ? { to: `/projects/${prev.frontmatter.slug}`, title: prev.frontmatter.title } : undefined,
        next: next ? { to: `/projects/${next.frontmatter.slug}`, title: next.frontmatter.title } : undefined,
      }}
      header={
        <>
          <EntryIntro slug={f.slug}>
            <p className={styles.eyebrow}>
              <span>{PROJECT_STRINGS.kind[f.kind]}</span>
              <span>{f.year}</span>
              {f.status ? <span>{PROJECT_STRINGS.status[f.status]}</span> : null}
              {f.upstream ? <span>{f.upstream}</span> : null}
            </p>
            <h1 className={styles.title}>{f.title}</h1>
            <p className={styles.lede}>{f.description}</p>
          </EntryIntro>
          <div className={styles.actions}>
            {f.liveUrl ? (
              <External href={f.liveUrl} primary>
                {f.liveLabel ?? S.live}
              </External>
            ) : null}
            {f.prUrl ? <External href={f.prUrl}>{S.pr(f.prNumber)}</External> : <External href={f.repo ?? f.link}>{S.repo}</External>}
            {f.pypiUrl ? <External href={f.pypiUrl}>{S.pypi}</External> : null}
          </div>
          <dl className={styles.facts}>
            {f.stat ? (
              <div className={styles.fact}>
                <dt>{S.outcome}</dt>
                <dd>
                  <span className={`${styles.statNumber} ${statIsNumber(f.stat.number) ? '' : styles.statQuiet}`}>
                    <StatNumber value={f.stat.number} />
                  </span>
                  <span className={styles.statLabel}>{f.stat.label}</span>
                </dd>
              </div>
            ) : null}
            <div className={`${styles.fact} ${styles.factWide}`}>
              <dt>{S.topics}</dt>
              <dd>
                <ul className={styles.tech}>
                  {f.tags.map((t) => (
                    <li key={t}>
                      <Link to={`/projects?tag=${encodeURIComponent(t)}`}>{t}</Link>
                    </li>
                  ))}
                </ul>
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
      <Prose>
        <Component />
      </Prose>
    </ArticleLayout>
  );
}
