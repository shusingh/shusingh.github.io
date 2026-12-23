import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import { Chips } from '@/components/Filters/Filters';

import { TIMELINE_STRINGS as S } from './constants';
import {
  allTimelineEvents,
  formatTimelineDate,
  groupByYear,
  parseTimelineFilter,
  TIMELINE_FILTERS,
  type TimelineEvent,
  type TimelineFilter,
  type TimelineYear,
} from './events';
import { OPEN_YEARS, openTimelineYears } from './openYears';
import styles from './Timeline.module.css';

/** Events shown in a year before "Show all". */
const FIRST_IN_YEAR = 6;

export const TIMELINE_ID = 'timeline';

const OPTIONS = [{ value: '', label: S.all }, ...TIMELINE_FILTERS.map((f) => ({ value: f, label: S.filters[f] }))];

function When({ event }: { event: TimelineEvent }) {
  return (
    <p className={styles.when}>
      <span className={styles.kind}>{S.kinds[event.kind]}</span>{' '}
      <span className={styles.date}>
        <time dateTime={event.date}>{formatTimelineDate(event.date)}</time>
        {event.end ? (
          <>
            {` ${S.to} `}
            {event.end === 'present' ? S.present : <time dateTime={event.end}>{formatTimelineDate(event.end)}</time>}
          </>
        ) : null}
      </span>
    </p>
  );
}

function EventItem({ event }: { event: TimelineEvent }) {
  const external = /^https?:\/\//.test(event.href);
  return (
    <li className={styles.event}>
      <When event={event} />
      <div className={styles.what}>
        <p className={styles.title}>
          {external ? (
            <a className={styles.link} href={event.href} target="_blank" rel="noreferrer">
              {event.title}
              <span className="visually-hidden">{S.newTab}</span> <Arrow dir="out" />
            </a>
          ) : (
            <Link className={styles.link} to={event.href}>
              {event.title}
              {event.resume ? <span className={styles.dest}> {S.onResume}</span> : null}
            </Link>
          )}
        </p>
        {event.detail ? <p className={styles.detail}>{event.detail}</p> : null}
        {event.pullRequest ? (
          <p className={styles.detail}>
            <a className="text-link" href={event.pullRequest} target="_blank" rel="noreferrer">
              {S.pullRequest}
              <span className="visually-hidden">{S.newTab}</span> <Arrow dir="out" />
            </a>
          </p>
        ) : null}
        {event.related ? (
          <p className={styles.detail}>
            {S.related}{' '}
            <Link className="text-link" to={event.related.route}>
              {event.related.title}
            </Link>
          </p>
        ) : null}
      </div>
    </li>
  );
}

function YearGroup({ group, open, onToggle }: { group: TimelineYear; open: boolean; onToggle: () => void }) {
  const list = useRef<HTMLOListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const toggled = useRef(false);
  const dense = group.events.length > FIRST_IN_YEAR;
  const shown = open || !dense ? group.events : group.events.slice(0, FIRST_IN_YEAR);
  const headingId = `timeline-${group.year}`;
  const listId = `${headingId}-events`;

  // After "Show all", focus moves to the first event that was hidden, so reading continues in order.
  // After "Show fewer", the button moves up with the shortened list; it is brought back into view.
  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    if (open) list.current?.children[FIRST_IN_YEAR]?.querySelector<HTMLElement>('a')?.focus();
    else button.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);

  return (
    <section className={`layout ${styles.year}`} aria-labelledby={headingId}>
      <h3 id={headingId} className={`layout-rail ${styles.yearTitle}`}>
        {group.year}
      </h3>
      <div className="layout-main">
        <ol ref={list} id={listId} className={styles.events}>
          {shown.map((event) => (
            <EventItem key={event.key} event={event} />
          ))}
        </ol>
        {dense ? (
          <button
            ref={button}
            type="button"
            className={styles.more}
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => {
              toggled.current = true;
              onToggle();
            }}
          >
            {open ? S.showFewer : S.showAll(group.events.length, group.year)}
          </button>
        ) : null}
      </div>
    </section>
  );
}

/**
 * The About page's engineering timeline, grouped by year and filtered by category. The filter lives in the
 * URL (`?timeline=essays`); an unknown value shows everything. Choosing a filter folds the years again.
 */
export function Timeline() {
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  const filter = parseTimelineFilter(new URLSearchParams(search).get('timeline'));
  const events = allTimelineEvents();
  const years = groupByYear(events, filter);
  const shownCount = years.reduce((n, y) => n + y.events.length, 0);

  // Replace the query only, keeping any #fragment, so choosing a filter leaves the reader in place.
  const setFilter = (value: string) => {
    const next = new URLSearchParams(search);
    if (value) next.set('timeline', value);
    else next.delete('timeline');
    const query = next.toString();
    navigate({ search: query ? `?${query}` : '', hash }, { replace: true, preventScrollReset: true });
  };

  // The years opened in full are kept with the history entry, so Back and a reload find the page as it was left.
  const openYears = openTimelineYears(state);
  const toggleYear = (year: number) => {
    const next = openYears.includes(year) ? openYears.filter((y) => y !== year) : [...openYears, year];
    navigate({ search, hash }, { replace: true, preventScrollReset: true, state: { [OPEN_YEARS]: next } });
  };

  return (
    <section id={TIMELINE_ID} className={styles.timeline} aria-labelledby="timeline-title">
      <div className={`layout ${styles.head}`}>
        <h2 id="timeline-title" className={`layout-rail ${styles.heading}`}>
          {S.title}
        </h2>
        <div className={`layout-main ${styles.tools}`}>
          <p className={styles.intro}>{S.intro}</p>
          <Chips label={S.filterLabel} options={OPTIONS} value={filter} onChange={(v) => setFilter(v as TimelineFilter | '')} />
          <p className={styles.status} aria-live="polite">
            {S.count(shownCount, events.length)}
          </p>
        </div>
      </div>
      {years.map((group) => (
        <YearGroup key={`${filter}-${group.year}`} group={group} open={openYears.includes(group.year)} onToggle={() => toggleYear(group.year)} />
      ))}
      <div className="layout">
        <p className={`layout-main ${styles.note}`}>{S.note}</p>
      </div>
    </section>
  );
}
