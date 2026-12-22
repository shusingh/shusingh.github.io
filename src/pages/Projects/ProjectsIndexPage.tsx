import { bodyText } from '@/catalog/bodyText';
import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { Chips, FilterPanel, SearchField } from '@/components/Filters/Filters';
import { PageIntro, PageIntroLinks } from '@/components/PageIntro/PageIntro';
import { ProjectRow } from '@/components/ProjectRow/ProjectRow';
import { projectEntries } from '@/content/load';
import type { ProjectFrontmatter } from '@/content/types';
import { DISCOVERY_STRINGS } from '@/features/discovery/constants';
import { useListMemory } from '@/features/discovery/listReturn';
import { matches, snippet, terms } from '@/lib/search';
import { usePageMeta } from '@/lib/usePageMeta';
import { useSearchQuery, useSetParam } from '@/lib/useSearchQuery';

import { ContributionTable } from './ContributionTable';
import { PROJECTS_STRINGS as S } from './constants';
import styles from './Projects.module.css';

const TOP_TOPICS = 14;
/** Every contribution carries this topic, so the Project type filter already covers it. */
const KIND_TOPIC = 'Open Source';

const metaText = (p: ProjectFrontmatter) => [p.title, p.description, p.upstream ?? '', ...p.tags].join(' ');
const knownTags = new Set(projectEntries.flatMap((e) => e.frontmatter.tags));

export function ProjectsIndexPage() {
  usePageMeta({ title: S.pageTitle, description: S.metaDescription });
  useListMemory();
  const [params, setParams] = useSearchParams();
  const { text, setText, flush, query } = useSearchQuery();
  const searchInput = useRef<HTMLInputElement>(null);
  // Values that name no project type or topic are ignored.
  const kindParam = params.get('kind') ?? '';
  const kind = kindParam === 'personal' || kindParam === 'contribution' ? kindParam : '';
  const tagParam = params.get('tag') ?? '';
  const tag = knownTags.has(tagParam) ? tagParam : '';
  const words = terms(query);

  const set = useSetParam();

  const searched = projectEntries
    .map(({ frontmatter: p }) => ({ p, body: bodyText(`projects:${p.slug}`) }))
    .filter(({ p, body }) => !words.length || matches(`${metaText(p)} ${body}`, words));
  const byKind = searched.filter(({ p }) => !kind || p.kind === kind);
  const results = byKind.filter(({ p }) => !tag || p.tags.includes(tag));

  const tagCounts = new Map<string, number>();
  for (const { p } of byKind) for (const t of p.tags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  const allTags = Array.from(new Set(projectEntries.flatMap((e) => e.frontmatter.tags))).filter((t) => t !== KIND_TOPIC);
  const ranked = allTags
    .map((t) => ({ t, n: tagCounts.get(t) ?? 0, all: projectEntries.filter((e) => e.frontmatter.tags.includes(t)).length }))
    .sort((a, b) => b.all - a.all || a.t.localeCompare(b.t));
  // Topics that more than one project shares; a topic unique to one project is better found by search.
  const shared = ranked.filter((x) => x.all > 1).slice(0, TOP_TOPICS);
  const shownTags =
    tag && !shared.some((x) => x.t === tag) ? [...shared, ranked.find((x) => x.t === tag) ?? { t: tag, n: tagCounts.get(tag) ?? 0, all: 0 }] : shared;

  const withNotes = (kindKey: string) =>
    results
      .filter(({ p }) => p.kind === kindKey)
      .map(({ p, body }) => {
        const s = words.length && !matches(metaText(p), words) ? snippet(body, words) : null;
        return {
          p,
          note: s ? (
            <>
              {S.inBody}
              {s.before}
              <mark>{s.hit}</mark>
              {s.after}
            </>
          ) : undefined,
        };
      });
  const personal = withNotes('personal');
  const contributions = withNotes('contribution');
  const filtered = Boolean(text || params.get('kind') || params.get('tag'));

  return (
    <div className="container">
      <PageIntro eyebrow={S.eyebrow} title={S.title} lede={S.lede}>
        <PageIntroLinks>
          <Link to="/topics" className="text-link">
            {DISCOVERY_STRINGS.browseTopics}
          </Link>
        </PageIntroLinks>
      </PageIntro>

      <div className={`layout ${styles.tools}`}>
        <div className={`layout-main ${styles.toolsMain}`}>
          <SearchField label={S.search} placeholder={S.placeholder} value={text} onChange={setText} onCommit={flush} inputRef={searchInput} />
          <FilterPanel active={Number(Boolean(kind)) + Number(Boolean(tag))}>
            <Chips label={S.kindLabel} value={kind} onChange={(v) => set('kind', v)} options={S.kinds.map((k) => ({ ...k }))} />
            <Chips
              label={S.topicLabel}
              value={tag}
              onChange={(v) => set('tag', v)}
              options={shownTags.map(({ t, n }) => ({ value: t, label: t, count: n }))}
            />
          </FilterPanel>
          <div className={styles.status}>
            <p aria-live="polite">{S.count(results.length, projectEntries.length)}</p>
            {filtered ? (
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

      {personal.length ? (
        <section className={`layout ${styles.group}`} aria-labelledby="group-personal">
          <header className={`layout-rail ${styles.groupHead}`}>
            <h2 id="group-personal" className={styles.groupTitle}>
              {S.personal}
            </h2>
            <p className={styles.groupMeta}>{S.personalCount(personal.length)}</p>
          </header>
          <div className={`layout-main ${styles.rows}`}>
            {personal.map(({ p, note }) => (
              <ProjectRow key={p.slug} project={p} note={note} />
            ))}
          </div>
        </section>
      ) : null}

      {contributions.length ? (
        <section className={`layout ${styles.group}`} aria-labelledby="group-contribution">
          <header className={`layout-rail ${styles.groupHead}`}>
            <h2 id="group-contribution" className={styles.groupTitle}>
              {S.contribution}
            </h2>
            <p className={styles.groupMeta}>{S.contributionCount(contributions.length)}</p>
          </header>
          <div className="layout-main">
            <ContributionTable items={contributions} />
          </div>
        </section>
      ) : null}
    </div>
  );
}
