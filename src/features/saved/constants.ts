import type { Persistence } from '@/lib/storage';

export const SAVE_TOGGLE_STRINGS = {
  save: 'Save',
  saved: 'Saved',
} as const;

export const SAVED_STRINGS = {
  eyebrow: 'Saved',
  pageTitle: 'Saved',
  metaDescription: 'Case studies, projects and essays saved for later in this browser.',
  title: 'Saved for later',
  lede: 'Case studies, projects and essays you saved, to come back to.',
  persistence: {
    local: 'Saved in this browser.',
    session: 'Saved until you close this tab, because this browser blocks long-term storage.',
    memory: 'Not saved after you leave this page, because this browser blocks storage.',
  } satisfies Record<Persistence, string>,
  device: 'Saved items stay on this device and are not shared across browsers or devices.',
  deviceMemory: 'They are not shared across browsers or devices.',

  items: 'Saved items',
  itemsCount: (n: number) => (n === 0 ? 'None yet' : n === 1 ? '1 saved' : `${n} saved`),
  remove: 'Remove',
  removeLabel: (title: string) => `Remove ${title} from saved`,
  removed: (title: string) => `Removed ${title}.`,
  restored: (title: string) => `Restored ${title}.`,
  empty: 'Nothing saved yet. Use Save under the title of any case study, project or essay.',
  discover: 'Find something to read',
  discovery: [
    { to: '/work', label: 'Work' },
    { to: '/projects', label: 'Projects' },
    { to: '/writing', label: 'Writing' },
    { to: '/topics', label: 'Topics' },
  ],

  history: 'Recently read',
  historyCount: (n: number) => (n === 1 ? '1 entry' : `${n} entries`),
  historyOff: 'Off',
  historySwitch: 'Keep a list of what I read',
  historyHint: (cap: number) => `Off by default. Keeps the last ${cap} entries you open, newest first, in this browser only.`,
  historyEmptyOn: 'Nothing yet. Entries you open will appear here.',
  historyPaused: 'Paused. Nothing new is added while this is off.',
  clearHistory: 'Clear recently read',
  historyCleared: 'Recently read cleared. Saved items are unchanged.',
  historyRestored: 'Recently read restored.',

  other: 'Searches and positions',
  otherHint: 'The site also remembers your recent searches and where you stopped reading.',
  searches: (n: number) => (n === 0 ? 'No recent searches' : n === 1 ? '1 recent search' : `${n} recent searches`),
  clearSearches: 'Clear recent searches',
  searchesCleared: 'Recent searches cleared.',
  searchesRestored: 'Recent searches restored.',
  positions: (n: number) => (n === 0 ? 'No reading positions' : n === 1 ? 'Reading position in 1 entry' : `Reading positions in ${n} entries`),
  clearPositions: 'Clear reading positions',
  positionsCleared: 'Reading positions cleared.',
  positionsRestored: 'Reading positions restored.',

  undo: 'Undo',
} as const;
