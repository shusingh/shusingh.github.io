import { bodyText } from '@/catalog/bodyText';
import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { Chips, FilterPanel, SearchField, Select } from '@/components/Filters/Filters';
import { PageIntro, PageIntroLinks } from '@/components/PageIntro/PageIntro';
import { WorkRow } from '@/components/WorkRow/WorkRow';
import { workEntries } from '@/content/load';
import { DISCOVERY_STRINGS } from '@/features/discovery/constants';
import { useListMemory } from '@/features/discovery/listReturn';
import { filterWork, isDefaultView, matchesOnlyInBody, parseWorkParams, workCatalog, workDomains, workTech } from '@/features/discovery/workFilter';
import { snippet, terms } from '@/lib/search';
import { usePageMeta } from '@/lib/usePageMeta';
import { useSearchQuery, useSetParam } from '@/lib/useSearchQuery';

import { WORK_STRINGS as S } from './constants';
import styles from './Work.module.css';

const frontmatterBySlug = new Map(workEntries.map((e) => [e.frontmatter.slug, e.frontmatter]));

export function WorkIndexPage() {
  usePageMeta({ title: S.pageTitle, description: S.metaDescription });
  useListMemory();
  const [params, setParams] = useSearchParams();
  const { text, setText, flush, query } = useSearchQuery();
  const searchInput = useRef<HTMLInputElement>(null);
  const state = parseWorkParams(params, query);
  const words = terms(query);
  const shown = filterWork(state);
  const lead = isDefaultView(state);
  const total = workCatalog.length;

  const set = useSetParam();

  // Each count shows what choosing that option would leave, given the other constraints.
  const domainOptions = workDomains.map((t) => ({ value: t.slug, label: t.label, count: filterWork({ ...state, domain: t.slug }).length }));
  const techOptions = workTech.map((t) => ({ value: t, label: t, count: filterWork({ ...state, tech: t }).length }));
  const sortOptions = words.length ? S.sorts : S.sorts.filter((o) => o.value !== 'relevance');
  const filtered = Boolean(text || params.get('domain') || params.get('tech') || params.get('sort'));
  const domainLabel = workDomains.find((t) => t.slug === state.domain)?.label ?? '';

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
          <FilterPanel active={[state.domain, state.tech, state.sort !== 'newest'].filter(Boolean).length}>
            <Chips label={S.domainLabel} value={state.domain} onChange={(v) => set('domain', v)} options={domainOptions} />
            {/* Filtering keeps to case studies; the topic's collection holds its projects and essays too. */}
            {state.domain && domainLabel ? (
              <p className={styles.explore}>
                <Link to={`/topics/${state.domain}`} className="text-link">
                  {S.exploreTopic(domainLabel)}
                </Link>
              </p>
            ) : null}
            <Select label={S.techLabel} anyLabel={S.techAny} value={state.tech} onChange={(v) => set('tech', v)} options={techOptions} />
            <Chips
              label={S.sortLabel}
              value={state.sort}
              onChange={(v) => set('sort', v === 'newest' ? '' : v)}
              options={sortOptions.map((o) => ({ ...o }))}
            />
          </FilterPanel>
          {/* The rail shows the count; this announces it as the filters change. */}
          <p className="visually-hidden" aria-live="polite">
            {S.showing(shown.length, total)}
          </p>
        </div>
      </div>

      <div className="layout">
        <div className={`layout-rail ${styles.rail}`}>
          {shown.length ? (
            <p className={styles.count}>{S.rail(S.showing(shown.length, total), S.order[state.sort])}</p>
          ) : null}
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
        <div className={`layout-main ${shown.length ? styles.list : ''}`}>
          {shown.length === 0 ? (
            <div className={styles.none}>
              <p>{S.none(query.trim(), domainLabel, state.tech)}</p>
              <p>{S.noneHint}</p>
            </div>
          ) : null}
          {shown.map((e, i) => {
            const work = frontmatterBySlug.get(e.slug);
            if (!work) return null;
            const s = words.length && matchesOnlyInBody(e, words) ? snippet(bodyText(e.id), words) : null;
            return (
              <WorkRow
                key={e.slug}
                work={work}
                lead={lead && i === 0}
                headingLevel="h2"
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
        </div>
      </div>
    </div>
  );
}
