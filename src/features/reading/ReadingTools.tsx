import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom';

import { getEntry, type EntryId } from '@/catalog/catalog';
import { caseOverviews } from '@/data/overviews';
import { SITE_ORIGIN } from '@/lib/site';
import { positionsStore, type ReadingPosition } from '@/lib/visitor';

import { READING_STRINGS as S } from './constants';
import { CopyLinkButton } from './CopyLinkButton';
import { ChevronIcon, CloseIcon, FocusIcon, PrintIcon } from './icons';
import { positionScrollY } from './progress';
import styles from './ReadingTools.module.css';
import { shouldOfferResume } from './resume';
import { useFocusMode } from './useFocusMode';
import { articleBody, measureBody, readingLine, useReadingTracker } from './useReadingTracker';
import { readingView, viewHref } from './view';

/**
 * Reading tools under a detail page header: the page's link to copy, focus mode and printing (the last two behind More on narrow screens) and Continue reading on a return visit, shown on the
 * line of the way back (the `data-resume-slot` of src/components/ArticleLayout), the progress line under the
 * site header, and focus mode's Exit in the site header. Section links, Copy on code and the figure viewer
 * live in the article body (src/components/Prose).
 */
export function ReadingTools({ id }: { id: EntryId }) {
  const { pathname, hash } = useLocation();
  const navigation = useNavigationType();
  const [params] = useSearchParams();
  const hasOverview = caseOverviews.some((o) => o.id === id);
  const { view, section } = readingView(params, hasOverview, hash);
  const anchor = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const moreId = useId();
  const [more, setMore] = useState(false);
  const [offer, setOffer] = useState<ReadingPosition | null>(null);
  const [focus, setFocus] = useFocusMode(anchor);
  // Where the offer and the Exit button are drawn: beside the way back, and in the site header.
  const [places, setPlaces] = useState<{ slot: Element | null; header: Element | null }>({ slot: null, header: null });
  useEffect(() => {
    setPlaces({
      slot: anchor.current?.closest('article')?.querySelector('[data-resume-slot]') ?? null,
      header: document.querySelector('#root > header > .container'),
    });
  }, []);

  // Decided once, after the page has scrolled to its destination: a saved position is offered only on a plain visit.
  const arrival = useRef({ section, hash, navigation, view });
  useEffect(() => {
    const first = arrival.current;
    const saved = positionsStore.get()[id];
    const offered = shouldOfferResume({
      saved,
      explicitDestination: Boolean(first.section || first.hash),
      restored: first.navigation === 'POP' && window.scrollY > 0,
      full: first.view === 'full',
    });
    if (offered) setOffer(saved ?? null);
  }, [id]);

  const offerRef = useRef(offer);
  offerRef.current = offer;
  useReadingTracker({
    id,
    anchor,
    bar,
    record: view === 'full',
    view,
    // Once the reader is back at the saved point on their own, the offer has done its work.
    onProgress: (progress) => {
      const saved = offerRef.current;
      if (saved && progress >= saved.progress - 0.01 && progress > 0) setOffer(null);
    },
  });

  // A section link followed on this page (an overview jump, a heading's link mark) moves focus to that heading.
  const lastSection = useRef(section);
  useEffect(() => {
    if (section === lastSection.current) return;
    lastSection.current = section;
    const heading = section ? document.getElementById(section) : null;
    // A heading's own link mark, beside it, keeps focus when it is followed.
    if (!heading || (heading.closest('[data-section-heading]') ?? heading).contains(document.activeElement)) return;
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }, [section]);

  // Entering focus mode moves focus to its Exit button, early in the page's order in the site header; leaving it
  // from there, where the button then goes away, returns focus to the toggle (or to More, if that has closed).
  const wasFocus = useRef(focus);
  useEffect(() => {
    const entered = !wasFocus.current && focus;
    const left = wasFocus.current && !focus;
    wasFocus.current = focus;
    if (entered) exit.current?.focus({ preventScroll: true });
    if (left && document.activeElement === document.body) {
      (toggle.current?.offsetParent ? toggle.current : moreButton.current)?.focus({ preventScroll: true });
    }
  }, [focus]);

  const resume = () => {
    const body = articleBody(anchor.current);
    if (!body || !offer) return;
    const { box, headings } = measureBody(body);
    const top = positionScrollY(offer, headings, box, window.innerHeight, readingLine());
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    // Focus follows the reader: to the section's heading, or the start of the body before the first heading.
    const target = (offer.section ? document.getElementById(offer.section) : null) ?? body;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    setOffer(null);
  };

  const dismiss = () => {
    const all = { ...positionsStore.get() };
    delete all[id];
    positionsStore.set(all);
    setOffer(null);
    // The offer sits after the way back, which then takes focus.
    places.slot?.parentElement?.querySelector<HTMLElement>('a[href]')?.focus({ preventScroll: true });
  };

  const sectionTitle = offer?.section ? getEntry(id)?.headings.find((h) => h.id === offer.section)?.text : undefined;

  return (
    <>
      <span ref={anchor} hidden />
      <CopyLinkButton pathname={pathname} view={view} />
      <div className={styles.more} data-open={more || undefined}>
        <button
          ref={moreButton}
          type="button"
          className={`${styles.tool} ${styles.moreToggle}`}
          aria-expanded={more}
          aria-controls={moreId}
          onClick={() => setMore(!more)}
        >
          {S.more}
          <ChevronIcon />
        </button>
        <div id={moreId} className={styles.moreItems}>
          <button
            ref={toggle}
            type="button"
            className={styles.tool}
            aria-pressed={focus}
            onClick={() => setFocus(!focus)}
          >
            <FocusIcon />
            {S.focus.enter}
          </button>
          <button type="button" className={styles.tool} onClick={() => window.print()}>
            <PrintIcon />
            {S.print}
          </button>
        </div>
      </div>
      <p className={styles.printSource} data-print-source="">
        {`${SITE_ORIGIN.replace(/^https?:\/\//, '')}${pathname}`}
      </p>
      {offer && view === 'full' && places.slot
        ? createPortal(
            <div className={styles.resume}>
              <button type="button" className={styles.resumeAction} onClick={resume}>
                {S.resume.action}
                {sectionTitle ? <span className={styles.resumeAt}> {S.resume.at(sectionTitle)}</span> : null}
              </button>
              <button
                type="button"
                className={styles.resumeDismiss}
                onClick={dismiss}
                aria-label={S.resume.dismiss}
                title={S.resume.dismiss}
              >
                <CloseIcon />
              </button>
            </div>,
            places.slot
          )
        : null}
      {places.header &&
        createPortal(
          <span className={styles.progress} aria-hidden="true">
            <span ref={bar} className={styles.progressLine} />
          </span>,
          document.body
        )}
      {focus
        ? createPortal(
            <button
              ref={exit}
              type="button"
              className={styles.focusExit}
              data-focus-exit=""
              onClick={() => setFocus(false)}
            >
              <CloseIcon />
              <span>
                {S.focus.exitShort}
                <span className={styles.focusExitMore}> {S.focus.exitMore}</span>
              </span>
            </button>,
            places.header ?? document.body
          )
        : null}
    </>
  );
}

/** The quick read is available before the stack and the architecture diagram. */
export function CaseViewSwitch() {
  const { pathname, hash } = useLocation();
  const [params] = useSearchParams();
  const { view, section } = readingView(params, true, hash);
  // Restore focus when the link that changed views left the DOM with the old article.
  const views = useRef<HTMLDivElement>(null);
  const lastView = useRef(view);
  useEffect(() => {
    if (view === lastView.current) return;
    lastView.current = view;
    if (view === 'overview') {
      const intro = views.current?.closest('article')?.querySelector<HTMLElement>('[data-article-body]');
      if (intro) {
        intro.tabIndex = -1;
        intro.focus({ preventScroll: true });
        intro.scrollIntoView({ block: 'start' });
      }
      return;
    }
    if (section || (document.activeElement && document.activeElement !== document.body)) return;
    views.current?.querySelector<HTMLElement>('[aria-current]')?.focus();
  }, [view, section]);

  return (
    <div ref={views} className={styles.views} role="group" aria-label={S.view.label}>
      {(['overview', 'full'] as const).map((v) => (
        <Link
          key={v}
          to={viewHref(pathname, v)}
          replace
          className={styles.view}
          aria-current={view === v ? 'true' : undefined}
        >
          {S.view[v]}
        </Link>
      ))}
    </div>
  );
}
