/* The switch between the topic directory and the map. Loaded with /topics, so it stays small; the map itself is lazy. */

export const MAP_VIEW = 'map';

/** The directory is the default: anything but `?view=map` shows it. */
export const isMapView = (params: URLSearchParams): boolean => params.get('view') === MAP_VIEW;

export const MAP_ENTRY_STRINGS = {
  open: 'See how the work connects',
  close: 'Back to the list of topics',
  pageTitle: 'A map of related work',
  metaDescription: 'How the case studies, projects and essays connect: by topic, and by the links between them.',
  loading: 'Loading the map…',
  failed: 'The map did not load. The list of topics has the same work.',
} as const;
