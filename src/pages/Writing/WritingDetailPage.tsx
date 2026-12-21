import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';

import { entryId } from '@/catalog/catalog';
import { ArticleLayout } from '@/components/ArticleLayout/ArticleLayout';
import { Arrow } from '@/components/Arrow/Arrow';
import { EntryIntro } from '@/components/PondArt/PondArt';
import { Prose } from '@/components/Prose/Prose';
import { formatDate, getAdjacent, getWritingBySlug, tagLabel, writingEntries } from '@/content/load';
import { usePageMeta } from '@/lib/usePageMeta';
import { SITE_ORIGIN } from '@/lib/site';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import styles from '@/styles/article.module.css';

import { WRITING_STRINGS as S } from './constants';
import local from './Writing.module.css';

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={styles.action}>
      {children}
      <span className="visually-hidden">{S.newTab}</span>
      <Arrow dir="out" />
    </a>
  );
}

export function WritingDetailPage() {
  const { slug = '' } = useParams();
  const entry = getWritingBySlug(slug);
  usePageMeta(
    entry
      ? { title: entry.frontmatter.title, description: entry.frontmatter.excerpt, type: 'article', ogImage: `${SITE_ORIGIN}/og/writing-${entry.frontmatter.slug}.png` }
      : { title: 'Not found', noIndex: true },
  );
  if (!entry) return <NotFoundPage />;
  const { frontmatter: f, Component } = entry;
  const { prev, next } = getAdjacent(writingEntries, f.slug);

  return (
    <ArticleLayout
      id={entryId('writing', f.slug)}
      back={{ to: '/writing', label: S.back }}
      contentsLabel={S.contents}
      nav={{
        label: S.nav,
        prevLabel: S.newer,
        nextLabel: S.older,
        prev: prev ? { to: `/writing/${prev.frontmatter.slug}`, title: prev.frontmatter.title } : undefined,
        next: next ? { to: `/writing/${next.frontmatter.slug}`, title: next.frontmatter.title } : undefined,
      }}
      header={
        <>
          <EntryIntro slug={f.slug}>
            <p className={styles.eyebrow}>
              <time dateTime={f.date}>{formatDate(f.date)}</time>
              <span>{f.readTime}</span>
            </p>
            <h1 className={styles.title}>{f.title}</h1>
            <p className={styles.lede}>{f.excerpt}</p>
          </EntryIntro>
          {f.tags.length || f.liveUrl || f.repo || f.pypiUrl ? (
            <div className={local.essayMeta}>
              {f.tags.length ? (
                <ul className={styles.tech} aria-label={S.topics}>
                  {f.tags.map((t) => (
                    <li key={t}>
                      <Link to={`/writing?tag=${encodeURIComponent(t)}`}>{tagLabel(t)}</Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              {f.liveUrl || f.repo || f.pypiUrl ? (
                <div className={local.essayActions}>
                  {f.liveUrl ? <External href={f.liveUrl}>{f.liveLabel ?? S.live}</External> : null}
                  {f.pypiUrl ? <External href={f.pypiUrl}>{S.pypi}</External> : null}
                  {f.repo ? <External href={f.repo}>{S.repo}</External> : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      }
    >
      <Prose essay={f.slug}>
        <Component />
      </Prose>
    </ArticleLayout>
  );
}
