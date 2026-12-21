import type { ReadingPosition } from '@/lib/visitor';

/*
 * Reading geometry, in document coordinates (px from the top of the page). `line` is the reading line: how
 * far below the top of the window the text starts, under the fixed header.
 */

export interface BodyBox {
  top: number;
  height: number;
}

export interface HeadingMark {
  id: string;
  top: number;
}

const clamp01 = (n: number) => (n <= 0 ? 0 : n >= 1 ? 1 : n);

/** The scroll range over which the body is read: from its top meeting the reading line to its end coming into view. */
function readRange(body: BodyBox, viewport: number, line: number) {
  return { start: body.top - line, end: body.top + body.height - viewport };
}

/**
 * How far through the article body the reader is, 0 to 1. It is 1 exactly when the end of the body is in view,
 * which on a page shorter than the window is from the start.
 */
export function readingProgress(scrollY: number, viewport: number, line: number, body: BodyBox): number {
  if (body.height <= 0) return 0;
  // Two px of slack: browsers round scroll offsets and box edges differently.
  if (scrollY + viewport >= body.top + body.height - 2) return 1;
  const { start, end } = readRange(body, viewport, line);
  if (end <= start) return 0;
  return Math.min(clamp01((scrollY - start) / (end - start)), 0.999);
}

/** The section at the reading line (the last heading above it, or "" before the first) and how far through it. */
export function sectionAt(headings: HeadingMark[], lineY: number, body: BodyBox): { section: string; within: number } {
  let index = -1;
  for (let i = 0; i < headings.length; i += 1) {
    if (headings[i].top <= lineY) index = i;
    else break;
  }
  const start = index < 0 ? body.top : headings[index].top;
  const end = index + 1 < headings.length ? headings[index + 1].top : body.top + body.height;
  const within = end > start ? clamp01((lineY - start) / (end - start)) : 0;
  return { section: index < 0 ? '' : headings[index].id, within };
}

/**
 * Where to scroll to return to a saved position: the same point of the same section when that section still
 * exists, otherwise the same share of the body.
 */
export function positionScrollY(
  position: Pick<ReadingPosition, 'section' | 'within' | 'progress'>,
  headings: HeadingMark[],
  body: BodyBox,
  viewport: number,
  line: number,
): number {
  const index = position.section ? headings.findIndex((h) => h.id === position.section) : -1;
  if (position.section === '' || index >= 0) {
    const start = index < 0 ? body.top : headings[index].top;
    const end = index + 1 < headings.length ? headings[index + 1].top : body.top + body.height;
    return Math.max(0, start + clamp01(position.within) * Math.max(0, end - start) - line);
  }
  const { start, end } = readRange(body, viewport, line);
  return Math.max(0, start + clamp01(position.progress) * Math.max(0, end - start));
}
