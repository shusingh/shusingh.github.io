import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

import { KIND_LABEL, topicList } from '@/catalog/catalog';
import { useStore } from '@/lib/storage';
import { positionsStore, savedStore, searchesStore } from '@/lib/visitor';

import { SEARCH_STRINGS as S } from './constants';
import { continueReading } from './destinations';
import { groupResults, queryTerms, search, type SearchIndex, type Segment } from './engine';
import { withRecent } from './recent';
import styles from './SearchPanel.module.css';

interface SearchPanelProps {
  titleId: string;
  onNavigate: (href: string) => void;
  onClose: () => void;
}

/** Text with its hits inside <mark>; React escapes every segment, so content never becomes markup. */
function Marked({ segments }: { segments: Segment[] }) {
  return <>{segments.map((s, i) => (s.hit ? <mark key={i}>{s.text}</mark> : <span key={i}>{s.text}</span>))}</>;
}

const narrowScreen = typeof window === 'undefined' ? null : window.matchMedia('(max-width: 359px)');

const onNarrowChange = (onChange: () => void) => {
  narrowScreen?.addEventListener('change', onChange);
  return () => narrowScreen?.removeEventListener('change', onChange);
};

/** True below 360 px wide, following the window as it resizes. */
function useNarrowScreen() {
  return useSyncExternalStore(
    onNarrowChange,
    () => narrowScreen?.matches ?? false,
    () => false
  );
}

/** A plain left click that the page should handle itself; modified clicks keep the browser's own behaviour (new tab). */
const isPlainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** The search field, results and empty states inside the search dialog. */
export function SearchPanel({ titleId, onNavigate, onClose }: SearchPanelProps) {
  const [text, setText] = useState('');
  const [selection, setSelection] = useState(0);
  const pendingEnter = useRef(false);
  const changeQuery = (query: string) => {
    pendingEnter.current = false;
    setSelection(0);
    setText(query);
  };
  const [status, setStatus] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const listId = useId();
  const optionId = (i: number) => `${listId}-option-${i}`;
  const fieldName = useNarrowScreen() ? S.fieldNarrow : S.field;

  // Mount the input synchronously so even the first keystroke survives a slow index download.
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    import('./siteIndex')
      .then(({ siteIndex }) => {
        if (active) setIndex(siteIndex());
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const results = useMemo(() => (index ? search(index, text) : []), [index, text]);
  const pending = failed ? S.unavailable : S.loading;
  const groups = useMemo(() => groupResults(results), [results]);
  const hasTerms = queryTerms(text).length > 0;
  const flat = useMemo(() => groups.flatMap((g) => g.results), [groups]);

  // Arrow keys may arrive while the index is loading. Wrap once the result count is known.
  const count = flat.length;
  const active = count ? ((selection % count) + count) % count : -1;

  // The count is announced once typing pauses, not on every keystroke.
  useEffect(() => {
    const q = text.trim();
    const next = !q
      ? ''
      : !index
        ? pending
        : hasTerms && flat.length
          ? S.resultsFor(flat.length, q)
          : hasTerms
            ? S.noResults(q)
            : S.noTerms;
    const timer = window.setTimeout(() => setStatus(next), 400);
    return () => window.clearTimeout(timer);
  }, [text, hasTerms, flat.length, index, pending]);

  useEffect(() => {
    if (active < 0) return;
    list.current?.querySelector(`[id="${optionId(active)}"]`)?.scrollIntoView({ block: 'nearest' });
    // optionId only depends on listId, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const choose = useCallback((href: string) => {
    searchesStore.set(withRecent(searchesStore.get(), text));
    onNavigate(href);
  }, [onNavigate, text]);

  useEffect(() => {
    if (!index || !pendingEnter.current) return;
    pendingEnter.current = false;
    const pick = flat[active];
    if (pick && document.activeElement === input.current) choose(pick.href);
  }, [index, flat, active, choose]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Composition, and modified keys (Shift+Arrow selects text), keep their native meaning.
    if (e.nativeEvent.isComposing || e.keyCode === 229 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!flat.length && (index || !hasTerms || failed)) return;
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      pendingEnter.current = false;
      setSelection((i) => i + step);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const pick = flat[active];
      if (pick) choose(pick.href);
      else if (!index && hasTerms && !failed) pendingEnter.current = true;
    }
  };

  const onLink = (href: string, record: boolean) => (e: MouseEvent) => {
    if (!isPlainClick(e)) return;
    e.preventDefault();
    if (record) choose(href);
    else onNavigate(href);
  };

  const fill = (q: string) => {
    changeQuery(q);
    input.current?.focus();
  };

  const expanded = hasTerms && flat.length > 0;
  let n = -1;

  return (
    <div className={styles.panel}>
      <h2 id={titleId} className="visually-hidden">
        {S.dialogTitle}
      </h2>
      <div className={styles.bar}>
        <label htmlFor={inputId} className="visually-hidden">
          {fieldName}
        </label>
        <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <circle cx="9" cy="9" r="5.6" />
          <path d="m13.2 13.2 3.6 3.6" />
        </svg>
        <input
          ref={input}
          id={inputId}
          className={styles.input}
          type="search"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
          placeholder={fieldName}
          value={text}
          onChange={(e) => changeQuery(e.target.value)}
          onBlur={() => { pendingEnter.current = false; }}
          onKeyDown={onKeyDown}
          maxLength={120}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        <button type="button" className={styles.close} onClick={onClose}>
          {S.close}
          <kbd className={styles.closeHint} aria-hidden="true">
            {S.closeHint}
          </kbd>
        </button>
      </div>

      <div className={styles.body}>
        <div
          ref={list}
          id={listId}
          role="listbox"
          aria-label={S.resultsLabel}
          className={styles.results}
          hidden={!expanded}
        >
          {expanded
            ? groups.map((g) => {
                const label = KIND_LABEL[g.kind].many;
                return (
                  <div
                    key={g.kind}
                    role="group"
                    aria-label={`${label}, ${S.groupCount(g.results.length)}`}
                    className={styles.group}
                  >
                    <div className={styles.groupLabel} aria-hidden="true">
                      {label}
                      <span className={styles.groupCount}>{g.results.length}</span>
                    </div>
                    {g.results.map((r) => {
                      n += 1;
                      const i = n;
                      const entryKind = KIND_LABEL[r.kind].one;
                      const id = optionId(i);
                      return (
                        <a
                          key={r.id}
                          id={id}
                          role="option"
                          aria-describedby={r.snippet.length ? `${id}-snippet` : undefined}
                          aria-selected={i === active}
                          tabIndex={-1}
                          href={r.href}
                          className={styles.option}
                          onClick={onLink(r.href, true)}
                        >
                          <span className={styles.optionTitle}>
                            <Marked segments={r.titleSegments} />
                          </span>{' '}
                          <span className={styles.optionMeta}>
                            {entryKind} · {r.date.slice(0, 4)}
                            {r.section ? (
                              <>
                                {' · '}
                                {S.inSection}
                              </>
                            ) : null}
                            {r.via ? (
                              <>
                                {' · '}
                                <mark>{r.via}</mark>
                              </>
                            ) : null}
                          </span>{' '}
                          {r.snippet.length ? (
                            // Left out of the option's name (its title and type) and read after it as the description.
                            <span
                              id={`${id}-snippet`}
                              aria-hidden="true"
                              className={r.section ? styles.optionSection : styles.optionSnippet}
                            >
                              <Marked segments={r.snippet} />
                            </span>
                          ) : null}
                        </a>
                      );
                    })}
                  </div>
                );
              })
            : null}
        </div>

        {!text.trim() ? <EmptyState onLink={onLink} onFill={fill} /> : null}

        {text.trim() && !expanded ? (
          <div className={styles.none}>
            <p className={styles.noneTitle}>{!index ? pending : hasTerms ? S.noResults(text.trim()) : S.noTerms}</p>
            {index && hasTerms ? <p className={styles.noneHint}>{S.noResultsHint}</p> : null}
            <button type="button" className={styles.textButton} onClick={() => fill('')}>
              {S.clearSearch}
            </button>
            <nav aria-label={S.browseLabel}>
              <ul className={styles.browse}>
                {S.browse.map((b) => (
                  <li key={b.to}>
                    <a href={b.to} className={styles.pill} onClick={onLink(b.to, false)}>
                      {b.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        ) : null}
      </div>

      <p role="status" className="visually-hidden">
        {status}
      </p>
    </div>
  );
}

interface EmptyStateProps {
  onLink: (href: string, record: boolean) => (e: MouseEvent) => void;
  onFill: (q: string) => void;
}

/** Where to go without a query: saved items, topics, recent searches and articles left part-way. */
function EmptyState({ onLink, onFill }: EmptyStateProps) {
  const saved = useStore(savedStore);
  const recent = useStore(searchesStore);
  const positions = useStore(positionsStore);
  const resume = useMemo(() => continueReading(positions), [positions]);
  const goToId = useId();
  const recentId = useId();
  const resumeId = useId();
  const topicsId = useId();

  return (
    <div className={styles.empty}>
      <section aria-labelledby={goToId} className={styles.section}>
        <h3 id={goToId} className={styles.sectionTitle}>
          {S.goTo}
        </h3>
        <ul className={styles.places}>
          <li>
            <a href="/saved" className={styles.place} onClick={onLink('/saved', false)}>
              <span className={styles.placeName}>{S.saved}</span>{' '}
              <span className={styles.placeHint}>{S.savedCount(saved.length)}</span>
            </a>
          </li>
          <li>
            <a href="/topics" className={styles.place} onClick={onLink('/topics', false)}>
              <span className={styles.placeName}>{S.topics}</span>{' '}
              <span className={styles.placeHint}>{S.topicsHint}</span>
            </a>
          </li>
        </ul>
      </section>

      {resume.length ? (
        <section aria-labelledby={resumeId} className={styles.section}>
          <h3 id={resumeId} className={styles.sectionTitle}>
            {S.continueReading}
          </h3>
          <ul className={styles.places}>
            {resume.map((e) => (
              <li key={e.id}>
                <a href={e.route} className={styles.place} onClick={onLink(e.route, false)}>
                  <span className={styles.placeName}>{e.title}</span>{' '}
                  <span className={styles.placeHint}>{KIND_LABEL[e.kind].one}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {recent.length ? (
        <section aria-labelledby={recentId} className={styles.section}>
          <div className={styles.sectionHead}>
            <h3 id={recentId} className={styles.sectionTitle}>
              {S.recent}
            </h3>
            <button
              type="button"
              className={styles.textButton}
              aria-label={S.clearRecentLabel}
              onClick={() => {
                searchesStore.clear();
                onFill('');
              }}
            >
              {S.clearRecent}
            </button>
          </div>
          <ul className={styles.chips}>
            {recent.map((q) => (
              <li key={q}>
                <button type="button" className={styles.pill} onClick={() => onFill(q)}>
                  {q}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby={topicsId} className={styles.section}>
        <h3 id={topicsId} className={styles.sectionTitle}>
          {S.topicsLabel}
        </h3>
        <ul className={styles.chips}>
          {topicList.map((t) => (
            <li key={t.slug}>
              <a href={`/topics/${t.slug}`} className={styles.pill} onClick={onLink(`/topics/${t.slug}`, false)}>
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
