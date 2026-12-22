import { useEffect, useRef, type RefObject } from 'react';

import type { EntryId } from '@/catalog/catalog';
import { POSITIONS_CAP, positionsStore, type ReadingPosition } from '@/lib/visitor';

import { readingProgress, sectionAt, type BodyBox, type HeadingMark } from './progress';
import { RESUME_RULES, worthSaving } from './resume';

/** The article body of the page a control sits on (the full article, or a case study overview). */
export function articleBody(from: Element | null): HTMLElement | null {
  return from?.closest('article')?.querySelector<HTMLElement>('[data-article-body]') ?? null;
}

/** How far below the top of the window reading starts: the root's scroll padding (the fixed header plus a gap). */
export function readingLine(): number {
  return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 84;
}

/** The body's box and its section headings, in document coordinates. */
export function measureBody(body: HTMLElement): { box: BodyBox; headings: HeadingMark[] } {
  const y = window.scrollY;
  const rect = body.getBoundingClientRect();
  const headings = Array.from(body.querySelectorAll<HTMLElement>('h2[id], h3[id]')).map((h) => ({ id: h.id, top: h.getBoundingClientRect().top + y }));
  return { box: { top: rect.top + y, height: rect.height }, headings };
}

function remember(id: EntryId, position: ReadingPosition) {
  const all: Partial<Record<EntryId, ReadingPosition>> = { ...positionsStore.get(), [id]: position };
  const ids = Object.keys(all) as EntryId[];
  if (ids.length > POSITIONS_CAP) {
    ids.sort((a, b) => (all[b]?.at ?? 0) - (all[a]?.at ?? 0));
    for (const old of ids.slice(POSITIONS_CAP)) delete all[old];
  }
  positionsStore.set(all);
}

function forget(id: EntryId) {
  const all = positionsStore.get();
  if (!all[id]) return;
  const rest = { ...all };
  delete rest[id];
  positionsStore.set(rest);
}

interface TrackerOptions {
  id: EntryId;
  /** Any element inside the entry's article, to find its body. */
  anchor: RefObject<HTMLElement | null>;
  /** The progress line, scaled with a transform. */
  bar: RefObject<HTMLElement | null>;
  /** Whether this view is the full article, whose reading position is remembered. An overview never is. */
  record: boolean;
  /** Re-measure when this changes (the view being shown). */
  view: string;
  onProgress?: (progress: number) => void;
}

/**
 * Follows the reader through the article body: draws the progress line (at most once a frame, from passive
 * listeners and resize observers) and, for the full article, remembers a meaningful partial read in
 * positionsStore. Storage is written at most every couple of seconds while reading and once on leaving, and
 * the position is forgotten as soon as the end of the article is in view.
 */
export function useReadingTracker({ id, anchor, bar, record, view, onProgress }: TrackerOptions) {
  const report = useRef(onProgress);
  report.current = onProgress;

  useEffect(() => {
    const body = articleBody(anchor.current);
    // The progress bar mounts in a portal after the static page has hydrated.
    let line = bar.current;
    if (!body) return;
    const article = body.closest('article') ?? body;
    const started = performance.now();
    let geometry = measureBody(body);
    let offset = readingLine();
    let progress = 0;
    let finished = false;
    let frame = 0;
    let pending = 0;
    // The latest reading worth keeping. Scrolling back up to the top to leave does not erase it.
    let kept: Omit<ReadingPosition, 'at'> | null = null;

    const save = () => {
      window.clearTimeout(pending);
      pending = 0;
      if (record && !finished && kept) remember(id, { ...kept, at: Date.now() });
    };

    const update = () => {
      frame = 0;
      // Leaving the page: the body is already gone, and the last reading stands.
      if (!body.isConnected) return;
      progress = readingProgress(window.scrollY, window.innerHeight, offset, geometry.box);
      line = bar.current;
      if (line) {
        line.style.transform = `scaleX(${progress})`;
        line.toggleAttribute('data-started', progress > 0);
      }
      report.current?.(progress);
      if (!record) return;
      if (progress >= 1) {
        if (!finished) {
          finished = true;
          window.clearTimeout(pending);
          forget(id);
        }
        return;
      }
      if (!finished && worthSaving(progress, performance.now() - started)) {
        kept = { ...sectionAt(geometry.headings, window.scrollY + offset, geometry.box), progress };
        if (!pending) pending = window.setTimeout(save, RESUME_RULES.writeEveryMs);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const remeasure = () => {
      if (!body.isConnected) return;
      geometry = measureBody(body);
      offset = readingLine();
      schedule();
    };

    // ResizeObserver misses the entrance transform, which shifts every heading by up to 8px.
    const page = body.closest('main > div');
    const onEntrance = (event: Event) => {
      if (event.target === page) remeasure();
    };
    page?.addEventListener('animationend', onEntrance);
    const resize = new ResizeObserver(remeasure);
    resize.observe(body);
    if (article !== body) resize.observe(article);
    const onHide = () => {
      if (document.visibilityState === 'hidden') save();
    };
    let live = true;
    void document.fonts?.ready.then(() => live && remeasure());
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', remeasure, { passive: true });
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onHide);
    update();

    return () => {
      live = false;
      save();
      cancelAnimationFrame(frame);
      resize.disconnect();
      page?.removeEventListener('animationend', onEntrance);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHide);
      if (line) {
        line.style.transform = 'scaleX(0)';
        line.removeAttribute('data-started');
      }
    };
  }, [id, anchor, bar, record, view]);
}
