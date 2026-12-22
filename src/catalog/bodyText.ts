import bodyIndex from 'virtual:content-text';

import type { EntryId } from './catalog';

/** Only search and the filterable indexes need the full-text corpus. */
export const bodyText = (id: EntryId): string => bodyIndex[id] ?? '';
