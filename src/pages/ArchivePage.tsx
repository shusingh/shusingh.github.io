import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FilterPicker } from '@/components/FilterPicker/FilterPicker';
import { SEO } from '@/components/SEO/SEO';
import { formatWritingDate, projectEntries, writingEntries } from '@/content/load';
import styles from './ArchivePage.module.css';

const archives = {
  writing: writingEntries.map(({ frontmatter: f }) => ({
    ...f,
    summary: f.excerpt,
    dateLabel: formatWritingDate(f.date),
    meta: f.readTime,
    kind: '',
  })),
  projects: projectEntries.map(({ frontmatter: f }) => ({
    ...f,
    summary: f.description,
    dateLabel: String(f.year),
    meta: f.kind === 'personal' ? 'Personal' : 'Open source',
  })),
};
const kinds = [
  ['', 'All projects'],
  ['personal', 'Personal'],
  ['contribution', 'Open source'],
];

export function ArchivePage({ section }: { section: keyof typeof archives }) {
  const writing = section === 'writing';
  const entries = archives[section];
  const [params, setParams] = useSearchParams();
  const search = useRef<HTMLInputElement>(null);
  const query = params.get('q') ?? '';
  // Router updates run in a transition. Let the browser handle fast typing,
  // and only sync back from the URL once that navigation is current.
  useEffect(() => {
    const input = search.current;
    const current = new URLSearchParams(window.location.search).get('q') ?? '';
    if (input && query === current && input.value !== query) input.value = query;
  }, [query]);
  const term = query.trim().toLowerCase();
  const kind = writing ? '' : (kinds.find(([key]) => key === params.get('kind'))?.[0] ?? '');
  const topic = params.get('tag') ?? '';
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === 'q' });
  }
  const searched = entries.filter((e) => [e.title, e.summary, ...e.tags].join(' ').toLowerCase().includes(term));
  const byKind = searched.filter((e) => !kind || kind === e.kind);
  const byTag = searched.filter((e) => !topic || e.tags.includes(topic));
  const results = byKind.filter((e) => !topic || e.tags.includes(topic));
  const tags = Array.from(new Set(entries.flatMap((e) => e.tags))).sort((a, b) => a.localeCompare(b));
  const topics = [
    { value: '', label: 'All topics', count: byKind.length },
    ...tags.map((tag) => ({ value: tag, label: tag, count: byKind.filter((e) => e.tags.includes(tag)).length })),
  ];
  const types = kinds.map(([value, label]) => ({
    value,
    label,
    count: byTag.filter((e) => !value || e.kind === value).length,
  }));
  const intro = writing
    ? 'Field notes on AI infrastructure, distributed systems, and the decisions behind them.'
    : 'Personal builds and contributions to open source, with architecture notes and benchmarks.';
  return (
    <section className={'container ' + styles.archive} aria-labelledby="archive-title">
      <SEO title={writing ? 'Writing' : 'Projects'} description={intro} />
      <div className={styles.label}>{writing ? '03 · Writing' : '02 · Projects'}</div>
      <h1 id="archive-title">
        {writing ? (
          <>
            Notes on <i>production systems</i>
          </>
        ) : (
          <>
            Open source <i>&amp; projects</i>
          </>
        )}
      </h1>
      <p>{intro}</p>
      <div className={styles.tools}>
        <input
          type="search"
          ref={search}
          aria-label={writing ? 'Search essays' : 'Search projects'}
          placeholder={writing ? 'Search essays' : 'Search projects'}
          defaultValue={query}
          onChange={(e) => change('q', e.target.value)}
        />
        {!writing && (
          <FilterPicker label="Project type" value={kind} options={types} onChange={(v) => change('kind', v)} />
        )}
        <FilterPicker
          searchable
          label="Filter by topic"
          value={topic}
          options={topics}
          onChange={(v) => change('tag', v)}
        />
      </div>
      <div className={styles.status}>
        {(query || topic || kind) && (
          <button
            onClick={() => {
              setParams({});
              search.current?.focus();
            }}
          >
            Clear filters
          </button>
        )}
        <span aria-live="polite">
          {results.length} {writing ? 'essay' : 'project'}
          {results.length !== 1 ? 's' : ''}
        </span>
      </div>
      {results.length === 0 && <p>No matches. Try another topic or clear the filters.</p>}
      {results.map((e) => (
        <Link key={e.slug} className={styles.row} to={'/' + section + '/' + e.slug}>
          <div className={styles.meta}>
            {e.dateLabel}
            <span>{e.meta}</span>
          </div>
          <div>
            <h2>{e.title}</h2>
            <p>{e.summary}</p>
            <div className={styles.tags}>
              {e.tags.slice(0, 3).map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </div>
          </div>
          <span className={styles.arrow} aria-hidden="true">
            →
          </span>
        </Link>
      ))}
    </section>
  );
}
