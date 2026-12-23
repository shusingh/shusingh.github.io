/** The key in a history entry's state that lists the timeline years shown in full. */
export const OPEN_YEARS = 'timelineOpen';

/** The years a history entry's state holds open; empty for any other state. */
export function openTimelineYears(state: unknown): number[] {
  const years = typeof state === 'object' && state !== null ? (state as Record<string, unknown>)[OPEN_YEARS] : null;
  return Array.isArray(years) ? years.filter((y): y is number => typeof y === 'number') : [];
}
