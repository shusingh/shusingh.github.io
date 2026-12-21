import { getEntry } from '@/catalog/catalog';
import type { EntryId, Walkthrough } from '@/data/types';
import { projectWalkthroughs } from '@/data/walkthroughs-projects';
import { workWalkthroughs } from '@/data/walkthroughs-work';

/** Every walkthrough, keyed by the entry it explains. */
export const walkthroughs: ReadonlyMap<EntryId, Walkthrough> = new Map(
  [...workWalkthroughs, ...projectWalkthroughs].map((w) => [w.id, w]),
);

export const walkthroughFor = (id: EntryId): Walkthrough | undefined => walkthroughs.get(id);

/** The visible text of a heading in an entry, or nothing when the id is not one of its headings. */
export function headingText(entry: EntryId, section: string): string | undefined {
  return getEntry(entry)?.headings.find((h) => h.id === section)?.text;
}
