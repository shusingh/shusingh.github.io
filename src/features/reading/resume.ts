import type { ReadingPosition } from '@/lib/visitor';

/** When a visit is worth remembering: a real start on the piece, not yet finished, and not a glance. */
export const RESUME_RULES = {
  minProgress: 0.1,
  minMs: 4000,
  /** Storage is written at most this often while reading, and once more on leaving. */
  writeEveryMs: 2000,
} as const;

export function worthSaving(progress: number, elapsedMs: number): boolean {
  return progress >= RESUME_RULES.minProgress && progress < 1 && elapsedMs >= RESUME_RULES.minMs;
}

export interface OfferContext {
  saved: ReadingPosition | undefined;
  /** The URL names a destination: `?section=` or a `#fragment`. */
  explicitDestination: boolean;
  /** Back or Forward put the reader back where they were. */
  restored: boolean;
  /** The page shows the full article (not a case study overview). */
  full: boolean;
}

/** Whether to offer "Continue reading". An explicit destination or a restored scroll position always wins. */
export function shouldOfferResume({ saved, explicitDestination, restored, full }: OfferContext): boolean {
  return Boolean(saved) && full && !explicitDestination && !restored;
}
