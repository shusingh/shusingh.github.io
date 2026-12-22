export const SEARCH_STRINGS = {
  button: 'Search',
  dialogTitle: 'Search',
  /** The field's placeholder and also its accessible name, so the words a reader sees are the words that name it. */
  field: 'Search work, projects, essays',
  /** The same, below 360 px wide, where the longer text would be cut off. */
  fieldNarrow: 'Search everything',
  close: 'Close',
  closeHint: 'Esc',
  loading: 'Loading search…',
  unavailable: 'Search could not load. Reopen search to try again or browse below.',
  resultsLabel: 'Results',
  resultsFor: (n: number, q: string) => `${n === 1 ? '1 result' : `${n} results`} for “${q}”`,
  groupCount: (n: number) => (n === 1 ? '1 result' : `${n} results`),
  inSection: 'Section',
  /* Empty search */
  goTo: 'Go to',
  saved: 'Saved',
  savedCount: (n: number) => (n === 0 ? 'Nothing saved yet' : n === 1 ? '1 item' : `${n} items`),
  topics: 'All topics',
  topicsHint: 'Collections by subject',
  topicsLabel: 'Topics',
  recent: 'Recent searches',
  clearRecent: 'Clear',
  clearRecentLabel: 'Clear recent searches',
  continueReading: 'Continue reading',
  /* No results */
  noResults: (q: string) => `Nothing matches “${q}”.`,
  noTerms: 'Type a word or two to search.',
  noResultsHint: 'Try fewer or shorter words, or browse instead.',
  clearSearch: 'Clear the search',
  browse: [
    { to: '/topics', label: 'Topics' },
    { to: '/work', label: 'Case studies' },
    { to: '/projects', label: 'Projects' },
    { to: '/writing', label: 'Writing' },
  ],
  browseLabel: 'Browse',
  /* Shortcut hint on the header button */
  shortcutMac: '⌘K',
  shortcutOther: 'Ctrl K',
} as const;
