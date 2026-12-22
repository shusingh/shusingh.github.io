import { bodyText } from '@/catalog/bodyText';
import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { EssayList, EssayRow } from '@/components/EssayList/EssayList';
import { Chips, FilterPanel, SearchField } from '@/components/Filters/Filters';
import { PageIntro, PageIntroLinks } from '@/components/PageIntro/PageIntro';
import { formatMonthYear, tagLabel, writingEntries } from '@/content/load';
import type { WritingFrontmatter } from '@/content/types';
import { DISCOVERY_STRINGS } from '@/features/discovery/constants';
import { useListMemory } from '@/features/discovery/listReturn';
import { asset } from '@/lib/asset';
import { SITE_ORIGIN } from '@/lib/site';
import { matches, snippet, terms } from '@/lib/search';
import { usePageMeta } from '@/lib/usePageMeta';
import { useSearchQuery, useSetParam } from '@/lib/useSearchQuery';

import { WRITING_STRINGS as S } from './constants';
import styles from './Writing.module.css';

const TOP_TOPICS = 16;

const metaText = (e: WritingFrontmatter) => [e.title, e.excerpt, ...e.tags.map(tagLabel)].join(' ');
const knownTags = new Set(writingEntries.flatMap((x) => x.frontmatter.tags));

export function WritingIndexPage() {
  usePageMeta({ title: S.pageTitle, description: S.metaDescription });
  useListMemory();
  const [params, setParams] = useSearchParams();
  const { text, setText, flush, query } = useSearchQuery();
  const searchInput = useRef<HTMLInputElement>(null);
  // A topic no essay carries is ignored.
  const tagParam = params.get('tag') ?? '';
  const tag = knownTags.has(tagParam) ? tagParam : '';
  const words = terms(query);

  const setParam = useSetParam();
  const setTag = (value: string) => setParam('tag', value);

  const searched = writingEntries
    .map(({ frontmatter: e }) => ({ e, body: bodyText(`writing:${e.slug}`) }))
    .filter(({ e, body }) => !words.length || matches(`${metaText(e)} ${body}`, words));
  const results = searched.filter(({ e }) => !tag || e.tags.includes(tag));

  const counts = new Map<string, number>();
  for (const { e } of searched) for (const t of e.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const ranked = Array.from(new Set(writingEntries.flatMap((x) => x.frontmatter.tags)))
    .map((t) => ({ t, all: writingEntries.filter((x) => x.frontmatter.tags.includes(t)).length }))
    .sort((a, b) => b.all - a.all || a.t.localeCompare(b.t));
  const shared = ranked.filter((x) => x.all > 1).slice(0, TOP_TOPICS);
  const shown = tag && !shared.some((x) => x.t === tag) ? [...shared, { t: tag, all: 0 }] : shared;

  // Grouped by month, newest first.
  const months: { label: string; items: typeof results }[] = [];
  for (const r of results) {
    const label = formatMonthYear(r.e.date);
    const last = months[months.length - 1];
    if (last && last.label === label) last.items.push(r);
    else months.push({ label, items: [r] });
  }

  return (
    <div className="container">
      <PageIntro eyebrow={S.eyebrow} title={S.title} lede={S.lede}>
        <PageIntroLinks>
          <Link to="/topics" className="text-link">
            {DISCOVERY_STRINGS.browseTopics}
          </Link>
          <a href={asset('/rss.xml')} type="application/rss+xml" className="text-link" aria-describedby="feed-hint">
            {S.rss}
          </a>
        </PageIntroLinks>
        <p id="feed-hint" className={styles.feedHint}>
          {S.rssHint(`${SITE_ORIGIN.replace(/^https:\/\//, '')}/rss.xml`)}
        </p>
      </PageIntro>

      <div className={`layout ${styles.tools}`}>
        <div className={`layout-main ${styles.toolsMain}`}>
          <SearchField label={S.search} placeholder={S.placeholder} value={text} onChange={setText} onCommit={flush} inputRef={searchInput} />
          <FilterPanel active={Number(Boolean(tag))}>
            <Chips label={S.topicLabel} value={tag} onChange={setTag} options={shown.map(({ t }) => ({ value: t, label: tagLabel(t), count: counts.get(t) ?? 0 }))} />
          </FilterPanel>
          <div className={styles.status}>
            <p aria-live="polite">{S.count(results.length, writingEntries.length)}</p>
            {text || params.get('tag') ? (
              <button
                type="button"
                className={styles.clear}
                onClick={() => {
                  setText('');
                  setParams({}, { replace: true });
                  searchInput.current?.focus();
                }}
              >
                {S.clear}
              </button>
            ) : null}
          </div>
          {results.length === 0 ? <p className={styles.none}>{S.none}</p> : null}
        </div>
      </div>

      {months.map((m) => {
        const id = `m-${m.label.replace(/\s/g, '-')}`;
        return (
          <section key={m.label} className={`layout ${styles.month}`} aria-labelledby={id}>
            <header className={`layout-rail ${styles.monthHead}`}>
              <h2 id={id} className={styles.monthTitle}>
                {m.label}
              </h2>
              <p className={styles.monthCount}>{S.monthCount(m.items.length)}</p>
            </header>
            <div className="layout-main">
              <EssayList>
                {m.items.map(({ e, body }) => {
                  const s = words.length && !matches(metaText(e), words) ? snippet(body, words) : null;
                  return (
                    <EssayRow
                      key={e.slug}
                      essay={e}
                      dayMonth
                      showTags
                      note={
                        s ? (
                          <>
                            {S.inBody}
                            {s.before}
                            <mark>{s.hit}</mark>
                            {s.after}
                          </>
                        ) : undefined
                      }
                    />
                  );
                })}
              </EssayList>
            </div>
          </section>
        );
      })}
    </div>
  );
}
